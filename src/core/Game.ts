import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Renderer } from './Renderer';
import { PhysicsWorld } from './PhysicsWorld';
import { InputController } from './InputController';
import { PostProcessing } from './PostProcessing';
import { Config } from './Config';
import { Settings } from './Settings';
import { Progress } from './Progress';
import { AudioManager } from './AudioManager';
import { GhostRecorder } from './GhostRecorder';
import { GhostMarble } from '../entities/GhostMarble';
import { Island } from '../entities/Island';
import { Marble } from '../entities/Marble';
import { MarbleTrail } from '../entities/MarbleTrail';
import { AmbientDust } from '../entities/AmbientDust';
import { ImpactFlash } from '../entities/ImpactFlash';
import { Collectible } from '../entities/Collectible';
import { Pad } from '../entities/blocks/Pad';
import { LevelManager } from '../levels/LevelManager';
import { Level } from '../levels/Level';
import { HUD } from '../ui/HUD';
import { LevelComplete } from '../ui/LevelComplete';
import type { DevPanel } from '../ui/DevPanel';
import { PauseMenu } from '../ui/PauseMenu';

export type GameState = 'menu' | 'playing' | 'paused' | 'fallen' | 'complete';

export class Game {
  private renderer: Renderer;
  private post!: PostProcessing;
  private physics: PhysicsWorld;
  private island!: Island;
  private marble!: Marble;
  private trail!: MarbleTrail;
  private dust!: AmbientDust;
  private impacts!: ImpactFlash;
  private levels!: LevelManager;
  private level!: Level;

  private hud: HUD;
  private overlay: LevelComplete;
  private devPanel?: Promise<DevPanel>;
  private pauseMenu!: PauseMenu;

  private padByHandle = new Map<number, Pad>();
  private collectibleByHandle = new Map<number, Collectible>();

  private ghostRecorder = new GhostRecorder();
  private ghost: GhostMarble | null = null;

  private respawnBuffer = new THREE.Vector3();
  private marblePosBuffer = new THREE.Vector3();
  private velBuffer = new THREE.Vector3();
  private contactBuffer = new THREE.Vector3();

  private padNormal = new THREE.Vector3();
  private queuedPickups: Collectible[] = [];
  private queuedPads: Pad[] = [];
  private shakeAmount = 0;
  private impactsThisFrame: { pos: THREE.Vector3; magnitude: number }[] = [];

  // State machine
  private state: GameState = 'menu';
  private elapsed = 0;
  private lastTime = 0;

  private constructor(
    container: HTMLElement,
    physics: PhysicsWorld,
    private settings: Settings,
    private progress: Progress,
    private audio: AudioManager,
    private input: InputController,
    private onMenu: (page: 'home' | 'levels') => void,
  ) {
    this.renderer = new Renderer(container);
    this.physics = physics;
    this.hud = new HUD(container, {
      onMenu: () => this.pauseGame(),
      onReset: () => this.restartLevel(),
      onRecenter: () => this.input.recenterTilt(),
    });
    input.onMotionChange = (state) => this.hud.setMotion(state);
    this.hud.setMotion(input.motionState);
    this.overlay = new LevelComplete(
      container,
      () => this.nextLevel(),
      () => this.restartLevel(),
    );
  }

  static async start(
    container: HTMLElement,
    settings: Settings,
    progress: Progress,
    audio: AudioManager,
    input: InputController,
    onMenu: (page: 'home' | 'levels') => void,
  ): Promise<Game> {
    const physics = await PhysicsWorld.create();
    const game = new Game(container, physics, settings, progress, audio, input, onMenu);
    game.island = new Island(game.renderer.scene, physics.world);
    game.marble = new Marble(game.renderer.scene, physics.world);
    game.trail = new MarbleTrail(game.renderer.scene);
    game.dust = new AmbientDust(game.renderer.scene);
    game.impacts = new ImpactFlash(game.renderer.scene);
    game.post = new PostProcessing(game.renderer.renderer, game.renderer.scene, game.renderer.camera);
    game.levels = new LevelManager(game.island, physics.world);
    game.pauseMenu = new PauseMenu(container, {
      onResume: () => game.resumeFromPause(),
      onRestart: () => game.restartLevel(),
      onLevelSelect: () => game.exit('levels'),
      onMainMenu: () => game.exit('home'),
    });
    game.installKeyBindings();
    game.run();
    return game;
  }

  private exit(page: 'home' | 'levels'): void {
    this.state = 'menu';
    this.audio.setAmbience(false);
    this.input.setActive(false);
    this.audio.setRollSpeed(0);
    this.hud.hide();
    this.overlay.hide();
    this.pauseMenu.hide();
    this.onMenu(page);
  }

  startLevel(index: number): void {
    const i = Math.min(this.progress.unlockedIndex, this.normalizeLevelIndex(index));
    this.audio.setAmbience(true);
    this.levels.setIndex(i);
    this.restartLevel();
  }

  private restartLevel(): void {
    this.progress.setLastPlayed(this.levels.currentIndex);
    this.level = this.levels.loadCurrent();
    this.physics.reset();
    this.elapsed = 0;
    const limits = this.level.data.tiltLimits;
    this.input.setLimits(
      limits?.roll ?? Config.island.maxTiltRadians,
      limits?.pitch ?? Config.island.maxTiltRadians,
    );
    this.renderer.frame(this.level.data);
    this.hud.setLevel(this.levels.currentIndex, this.levels.total, this.level.name);
    this.hud.setCollectibles(0, this.level.totalCollectibles);
    this.padByHandle.clear();
    this.collectibleByHandle.clear();
    for (const p of this.level.pads) this.padByHandle.set(p.collider.handle, p);
    for (const c of this.level.collectibles) this.collectibleByHandle.set(c.collider.handle, c);
    const saved = this.progress.ghost(this.levels.currentIndex);
    this.ghost = saved && this.settings.data.showGhost ? new GhostMarble(this.island, saved, Config.marble.radius) : null;
    this.island.resetTilt();
    this.island.animateAll(0);
    this.island.syncPhysics(true);
    this.respawnMarble();
    this.resetRunTracking();
    this.shakeAmount = 0;
    this.hud.show();
    this.pauseMenu.hide();
    this.overlay.hide();
    this.resumePlay();
  }

  private resumePlay(): void {
    this.input.setActive(true);
    this.state = 'playing';
    this.lastTime = performance.now();
  }

  private pauseGame(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.setActive(false);
    this.audio.setRollSpeed(0);
    this.hud.hide();
    this.pauseMenu.show();
  }

  private resumeFromPause(): void {
    if (this.state !== 'paused') return;
    this.pauseMenu.hide();
    this.hud.show();
    this.resumePlay();
  }

  private respawnMarble(): void {
    this.island.localToWorld(this.level.marbleStartLocal, this.respawnBuffer);
    this.marble.respawn(this.respawnBuffer);
    this.trail.reset();
  }

  private resetRunTracking(): void {
    this.ghostRecorder.reset();
    this.ghost?.reset();
  }

  private normalizeLevelIndex(index: number): number {
    if (!Number.isFinite(index)) return 0;
    return Math.min(Math.max(Math.trunc(index), 0), this.levels.total - 1);
  }

  private installKeyBindings(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pauseGame();
    });
    window.addEventListener('keydown', (e) => {
      if (this.state === 'menu' || e.repeat || e.target instanceof HTMLInputElement) return;
      if (e.code === 'KeyG') {
        this.devPanel ??= import('../ui/DevPanel').then(
          ({ DevPanel }) =>
            new DevPanel({
              onMarbleChange: () => this.marble.applyTuning(),
              onTiltChange: (roll, pitch) => this.input.setLimits(roll, pitch),
            }),
        );
        void this.devPanel.then((panel) => panel.toggle());
        return;
      }
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement && this.state !== 'playing') return;
      if (e.code === 'Escape' || e.code === 'Space') {
        e.preventDefault();
        if (this.state === 'playing') this.pauseGame();
        else if (this.state === 'paused') this.resumeFromPause();
        else if (e.code === 'Space') this.nextLevel();
      } else if (e.code === 'KeyR' && (this.state === 'playing' || this.state === 'fallen'))
        this.restartLevel();
    });
  }

  private nextLevel(): void {
    if (this.state !== 'complete') return;
    if (this.levels.isLast) this.exit('home');
    else this.startLevel(this.levels.currentIndex + 1);
  }

  private run(): void {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      if (this.state === 'playing') {
        this.tickPlaying(dt);
        this.dust.update(dt);
        this.impacts.update(dt, this.renderer.camera);
        this.post.render();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private tickPlaying(dt: number): void {
    const step = this.physics.fixedTimestep;
    this.impactsThisFrame.length = 0;
    const alpha = this.physics.step(dt, {
      beforeStep: () => {
        this.elapsed += step;
        this.island.animateAll(this.elapsed);
        this.island.updateTilt(this.input.targetRoll, this.input.targetPitch, step);
        this.island.syncPhysics();
      },
      afterStep: (queue) => {
        this.marble.snapshotTransforms();
        this.marble.updateContact(this.physics.world);
        this.drainEvents(queue);
        for (const p of this.queuedPads) this.applyPadJump(p);
        for (const c of this.queuedPickups) this.collect(c);
        this.queuedPads.length = this.queuedPickups.length = 0;
        this.marble.worldPosition(this.marblePosBuffer);
        this.ghostRecorder.update(step, this.marblePosBuffer, this.island);
        if (this.level.goal.contains(this.marblePosBuffer, this.island)) {
          this.completeLevel();
          return false;
        }
        if (this.marblePosBuffer.y < Config.marble.fallY) {
          this.input.center();
          if (this.settings.data.autoRestartOnFall) this.respawnMarble();
          else {
            this.state = 'fallen';
            this.input.setActive(false);
            this.audio.setRollSpeed(0);
            this.hud.hide();
            this.pauseMenu.show(true);
          }
        }
        return this.state === 'playing';
      },
    });
    const blend = this.state === 'playing' ? alpha : 1;
    const renderTime = Math.max(0, this.elapsed - (1 - blend) * step);
    this.island.animateAll(renderTime);
    this.island.sync(blend);
    this.marble.sync(blend);
    this.level.goal.animate(renderTime);
    this.ghost?.update(renderTime);
    this.marble.linearVelocity(this.velBuffer);
    const speed = this.velBuffer.length();
    this.trail.update(this.marble.mesh.position, speed, dt);
    if (this.state === 'playing') this.audio.setRollSpeed(this.marble.grounded ? speed : 0);
    this.hud.setTime(this.elapsed);
    this.processImpacts();
    this.applyCameraShake(dt);
  }

  private completeLevel(): void {
    if (this.state !== 'playing') return;
    this.state = 'complete';
    this.input.setActive(false);
    const time = this.elapsed;
    const idx = this.levels.currentIndex;
    const result = this.progress.recordTime(idx, time);
    const next = Math.min(idx + 1, this.levels.total - 1);
    this.progress.unlock(next);
    this.progress.setLastPlayed(next);
    if (result.isBest) {
      // Persist this run as the new ghost so future attempts race against it.
      this.progress.saveGhost(idx, this.ghostRecorder.finish());
    }

    this.shakeAmount = Math.max(this.shakeAmount, 0.04);
    this.audio.setRollSpeed(0);
    this.audio.playWin();
    this.hud.hide();
    this.overlay.show(this.level.name, time, result.previousBest, result.isBest, this.levels.isLast);
  }

  // --- Sensor + impact event handling -------------------------------------

  private drainEvents(eventQueue: RAPIER.EventQueue): void {
    const marbleHandle = this.marble.collider.handle;

    eventQueue.drainContactForceEvents((event) => {
      const a = event.collider1();
      const b = event.collider2();
      if (a !== marbleHandle && b !== marbleHandle) return;
      const t = this.marble.body.translation();
      this.contactBuffer.set(t.x, t.y, t.z);
      this.impactsThisFrame.push({
        pos: this.contactBuffer.clone(),
        magnitude: event.totalForceMagnitude(),
      });
    });

    eventQueue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const other = h1 === marbleHandle ? h2 : h2 === marbleHandle ? h1 : -1;
      if (other === -1) return;

      const pad = this.padByHandle.get(other);
      if (pad) {
        this.queuedPads.push(pad);
        return;
      }

      const collectible = this.collectibleByHandle.get(other);
      if (collectible) {
        this.queuedPickups.push(collectible);
        return;
      }
    });
  }

  private applyPadJump(pad: Pad): void {
    const v = this.marble.body.linvel();
    this.padNormal.set(0, 1, 0).applyQuaternion(pad.body.rotation());
    const velocity = this.velBuffer.set(v.x, v.y, v.z);
    velocity.addScaledVector(this.padNormal, pad.jumpStrength - velocity.dot(this.padNormal));
    this.marble.body.setLinvel(velocity, true);
    pad.pulse();
    this.audio.playPad();
  }

  private collect(c: Collectible): void {
    if (c.collected) return;
    c.collect();
    this.level.collected += 1;
    this.hud.setCollectibles(this.level.collected, this.level.totalCollectibles);
    if (this.level.allCollected) this.level.goal.setArmed(true);
    this.audio.playCollect();
  }

  private processImpacts(): void {
    if (this.impactsThisFrame.length === 0) return;
    let totalForce = 0;
    let maxImpact: { pos: THREE.Vector3; magnitude: number } | null = null;
    for (const i of this.impactsThisFrame) {
      totalForce += i.magnitude;
      if (!maxImpact || i.magnitude > maxImpact.magnitude) maxImpact = i;
    }
    const cfg = Config.impact;
    this.shakeAmount = Math.min(cfg.shakeMax, this.shakeAmount + totalForce * cfg.shakePerForce);
    if (maxImpact && maxImpact.magnitude >= cfg.flashThreshold) {
      this.impacts.spawn(maxImpact.pos, maxImpact.magnitude * cfg.flashScale);
      this.audio.playImpact(maxImpact.magnitude);
    }
  }

  private applyCameraShake(dt: number): void {
    const cam = this.renderer.camera;
    if (!this.settings.data.cameraShake) this.shakeAmount = 0;
    if (this.shakeAmount > 0.001) {
      cam.position.x = this.renderer.home.x + (Math.random() - 0.5) * this.shakeAmount;
      cam.position.y = this.renderer.home.y + (Math.random() - 0.5) * this.shakeAmount;
      cam.position.z = this.renderer.home.z + (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= Math.pow(0.0001, dt);
    } else {
      cam.position.copy(this.renderer.home);
    }
  }
}
