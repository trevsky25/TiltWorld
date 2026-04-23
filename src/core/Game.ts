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
import { DevPanel } from '../ui/DevPanel';
import { MainMenu } from '../ui/MainMenu';
import { LevelSelect } from '../ui/LevelSelect';
import { PauseMenu } from '../ui/PauseMenu';
import { SettingsPanel } from '../ui/SettingsPanel';

export type GameState = 'menu' | 'playing' | 'paused' | 'complete';

// Auto-resolves to 'tilt' on touch devices that have an accelerometer,
// otherwise 'pointer' (mouse + touch screen position).
const resolveInputMode = (mode: 'auto' | 'pointer' | 'tilt'): 'pointer' | 'tilt' => {
  if (mode !== 'auto') return mode;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return isTouch ? 'tilt' : 'pointer';
};

export class Game {
  private renderer: Renderer;
  private post!: PostProcessing;
  private physics: PhysicsWorld;
  private input: InputController;
  private settings: Settings;
  private progress: Progress;
  private audio: AudioManager;
  private island!: Island;
  private marble!: Marble;
  private trail!: MarbleTrail;
  private dust!: AmbientDust;
  private impacts!: ImpactFlash;
  private levels!: LevelManager;
  private level!: Level;

  private hud: HUD;
  private overlay: LevelComplete;
  private devPanel!: DevPanel;
  private mainMenu!: MainMenu;
  private levelSelect!: LevelSelect;
  private pauseMenu!: PauseMenu;
  private settingsPanel!: SettingsPanel;

  private padByHandle = new Map<number, Pad>();
  private collectibleByHandle = new Map<number, Collectible>();

  private ghostRecorder = new GhostRecorder();
  private ghost: GhostMarble | null = null;

  private respawnBuffer = new THREE.Vector3();
  private marblePosBuffer = new THREE.Vector3();
  private velBuffer = new THREE.Vector3();
  private contactBuffer = new THREE.Vector3();

  private cameraHome = new THREE.Vector3();
  private shakeAmount = 0;
  private impactsThisFrame: { pos: THREE.Vector3; magnitude: number }[] = [];

  // State machine
  private state: GameState = 'menu';
  private elapsed = 0;          // wall clock for animations
  private levelStartTime = 0;   // performance.now() when level became playable
  private levelTimeAccum = 0;   // seconds the player has actively spent on the level
  private lastTime = 0;
  private running = false;

  private constructor(container: HTMLElement, physics: PhysicsWorld) {
    this.renderer = new Renderer(container);
    this.physics = physics;
    this.settings = new Settings();
    this.progress = new Progress();
    this.audio = new AudioManager();
    this.audio.setMuted(this.settings.data.audioMuted);
    this.input = new InputController();
    this.input.setSensitivity(this.settings.data.tiltSensitivity);
    this.input.setMode(resolveInputMode(this.settings.data.inputMode));
    this.settings.onChange((s) => {
      this.input.setSensitivity(s.tiltSensitivity);
      this.input.setMode(resolveInputMode(s.inputMode));
      this.audio.setMuted(s.audioMuted);
    });
    this.hud = new HUD(container, { onMenu: () => this.pauseGame() });
    this.overlay = new LevelComplete(container);
    this.cameraHome.copy(this.renderer.camera.position);
  }

  static async start(container: HTMLElement): Promise<Game> {
    const physics = await PhysicsWorld.create();
    const game = new Game(container, physics);
    game.island = new Island(game.renderer.scene, physics.world);
    game.marble = new Marble(game.renderer.scene, physics.world);
    game.trail = new MarbleTrail(game.renderer.scene);
    game.dust = new AmbientDust(game.renderer.scene);
    game.impacts = new ImpactFlash(game.renderer.scene);
    game.post = new PostProcessing(
      game.renderer.renderer, game.renderer.scene, game.renderer.camera,
    );
    game.levels = new LevelManager(game.island, physics.world);
    game.devPanel = new DevPanel({
      onMarbleChange: () => game.marble.applyTuning(),
      onTiltChange: (roll, pitch) => game.input.setLimits(roll, pitch),
    });
    game.mainMenu = new MainMenu(container, {
      onPlay: () => game.startLevel(game.progress.lastPlayedIndex),
      onLevelSelect: () => game.openLevelSelect(),
      onSettings: () => game.openSettings(),
    });
    game.levelSelect = new LevelSelect(container, game.levels, game.progress, {
      onPickLevel: (i) => game.startLevel(i),
      onBack: () => game.openMainMenu(),
    });
    game.pauseMenu = new PauseMenu(container, {
      onResume: () => game.resumeFromPause(),
      onRestart: () => game.restartLevel(),
      onLevelSelect: () => { game.pauseMenu.hide(); game.openLevelSelect(); },
      onMainMenu: () => { game.pauseMenu.hide(); game.openMainMenu(); },
    });
    game.settingsPanel = new SettingsPanel(container, game.settings, game.progress, {
      onBack: () => game.openMainMenu(),
    });

    // Boot into the menu, with level 1 loaded as a calm backdrop scene.
    game.levels.setIndex(0);
    game.loadLevel(false);
    game.openMainMenu();
    game.installKeyBindings();
    game.run();
    return game;
  }

  // --- State transitions --------------------------------------------------

  private openMainMenu(): void {
    this.state = 'menu';
    this.hud.hide();
    this.overlay.hide();
    this.pauseMenu.hide();
    this.levelSelect.hide();
    this.settingsPanel.hide();
    this.mainMenu.show();
  }

  private openLevelSelect(): void {
    this.state = 'menu';
    this.mainMenu.hide();
    this.settingsPanel.hide();
    this.pauseMenu.hide();
    this.levelSelect.show();
  }

  private openSettings(): void {
    this.state = 'menu';
    this.mainMenu.hide();
    this.levelSelect.hide();
    this.pauseMenu.hide();
    this.settingsPanel.show();
  }

  private startLevel(index: number): void {
    // Browsers require a user gesture to unlock the audio context.
    this.audio.ensureStarted();

    this.levels.setIndex(index);
    this.progress.setLastPlayed(index);
    this.loadLevel(true);
    this.mainMenu.hide();
    this.levelSelect.hide();
    this.settingsPanel.hide();
    this.pauseMenu.hide();
    this.overlay.hide();
    this.hud.show();
    this.beginPlay();
  }

  private restartLevel(): void {
    this.loadLevel(true);
    this.pauseMenu.hide();
    this.overlay.hide();
    this.hud.show();
    this.beginPlay();
  }

  private beginPlay(): void {
    this.state = 'playing';
    this.levelTimeAccum = 0;
    this.levelStartTime = performance.now();
  }

  private pauseGame(): void {
    if (this.state !== 'playing') return;
    // Roll the elapsed time into the accumulator and freeze.
    this.levelTimeAccum += (performance.now() - this.levelStartTime) / 1000;
    this.state = 'paused';
    this.pauseMenu.show();
  }

  private resumeFromPause(): void {
    if (this.state !== 'paused') return;
    this.pauseMenu.hide();
    this.state = 'playing';
    this.levelStartTime = performance.now();
  }

  // --- Level lifecycle ----------------------------------------------------

  private loadLevel(showHUD: boolean): void {
    this.level = this.levels.loadCurrent();
    const limits = this.level.data.tiltLimits;
    this.input.setLimits(
      limits?.roll ?? Config.island.maxTiltRadians,
      limits?.pitch ?? Config.island.maxTiltRadians,
    );
    this.hud.setLevel(this.levels.currentIndex, this.levels.total, this.level.name);
    this.hud.setCollectibles(0, this.level.totalCollectibles);
    if (!showHUD) this.hud.hide();

    this.padByHandle.clear();
    this.collectibleByHandle.clear();
    for (const p of this.level.pads) this.padByHandle.set(p.collider.handle, p);
    for (const c of this.level.collectibles) this.collectibleByHandle.set(c.collider.handle, c);

    // Spawn ghost from the saved best run for this level (if one exists).
    // GhostMarble parents under island.group so island.clear() disposes it
    // along with everything else next time we load a level.
    this.ghost = null;
    const savedGhost = this.progress.ghost(this.levels.currentIndex);
    if (savedGhost) {
      this.ghost = new GhostMarble(this.island, savedGhost, Config.marble.radius);
      this.ghost.reset();
    }
    this.ghostRecorder.reset();

    this.island.resetTilt();
    this.respawnMarble();
    this.trail.reset();
    this.shakeAmount = 0;
    this.renderer.camera.position.copy(this.cameraHome);
  }

  private respawnMarble(): void {
    this.island.localToWorld(this.level.marbleStartLocal, this.respawnBuffer);
    this.marble.respawn(this.respawnBuffer);
    this.trail.reset();
    this.ghostRecorder.reset();
    this.ghost?.reset();
  }

  private installKeyBindings(): void {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyG') {
        this.devPanel.toggle();
        return;
      }
      if (e.code === 'Escape') {
        if (this.state === 'playing') this.pauseGame();
        else if (this.state === 'paused') this.resumeFromPause();
        return;
      }
      if (this.state === 'playing') {
        if (e.code === 'KeyR') this.restartLevel();
      } else if (this.state === 'complete') {
        if (e.code === 'Space') {
          e.preventDefault();
          if (this.levels.isLast) {
            this.openMainMenu();
          } else {
            this.levels.advance();
            this.startLevel(this.levels.currentIndex);
          }
        }
      }
    });
  }

  // --- Main loop ----------------------------------------------------------

  private run(): void {
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;
      this.tick(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private tick(dt: number): void {
    // Visual-only systems run in every state so the menu has a live backdrop.
    this.island.animateAll(this.elapsed);
    this.dust.update(dt);
    this.level.goal.animate(this.elapsed);
    this.impacts.update(dt, this.renderer.camera);

    if (this.state === 'playing') {
      this.tickPlaying(dt);
    } else {
      // Sync the marble mesh to wherever physics last left it (no further sim).
      this.marble.sync(0);
      this.applyCameraShake(dt);
    }

    this.post.render();
  }

  private tickPlaying(dt: number): void {
    this.island.updateTilt(this.input.targetRoll, this.input.targetPitch, dt);

    this.impactsThisFrame.length = 0;
    const alpha = this.physics.step(dt, {
      beforeStep: () => this.island.syncPhysics(),
      afterStep: (eventQueue) => {
        this.marble.snapshotTransforms();
        this.drainEvents(eventQueue);
      },
    });

    this.marble.sync(alpha);

    this.marble.worldPosition(this.marblePosBuffer);
    this.marble.linearVelocity(this.velBuffer);
    const speed = this.velBuffer.length();
    this.trail.update(this.marblePosBuffer, speed, dt);
    this.audio.setRollSpeed(speed);

    this.ghostRecorder.update(dt, this.marblePosBuffer, this.island);
    if (this.ghost) this.ghost.update(this.ghostRecorder.currentTime);

    this.processImpacts();
    this.applyCameraShake(dt);

    if (this.marblePosBuffer.y < Config.marble.fallY) {
      if (this.settings.data.autoRestartOnFall) this.respawnMarble();
    } else if (this.level.goal.contains(this.marblePosBuffer, this.island)) {
      this.completeLevel();
    }
  }

  private completeLevel(): void {
    if (this.state !== 'playing') return;
    this.state = 'complete';
    this.levelTimeAccum += (performance.now() - this.levelStartTime) / 1000;
    const time = this.levelTimeAccum;

    const idx = this.levels.currentIndex;
    const result = this.progress.recordTime(idx, time);
    this.progress.unlock(Math.min(idx + 1, this.levels.total - 1));
    if (result.isBest) {
      // Persist this run as the new ghost so future attempts race against it.
      this.progress.saveGhost(idx, this.ghostRecorder.finish());
    }

    this.shakeAmount = Math.max(this.shakeAmount, 0.04);
    this.audio.setRollSpeed(0);
    this.audio.playWin();
    const subtitle = this.levels.isLast
      ? 'Campaign complete — press SPACE for menu'
      : 'Press SPACE for next level';
    this.overlay.show({
      time,
      previousBest: result.previousBest,
      isNewBest: result.isBest,
      subtitle,
    });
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
      if (pad) { this.applyPadJump(pad); return; }

      const collectible = this.collectibleByHandle.get(other);
      if (collectible) { this.collect(collectible); return; }
    });
  }

  private applyPadJump(pad: Pad): void {
    const v = this.marble.body.linvel();
    this.marble.body.setLinvel({ x: v.x, y: pad.jumpStrength, z: v.z }, true);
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
    this.shakeAmount = Math.min(
      cfg.shakeMax,
      this.shakeAmount + totalForce * cfg.shakePerForce,
    );
    if (maxImpact && maxImpact.magnitude >= cfg.flashThreshold) {
      this.impacts.spawn(maxImpact.pos, maxImpact.magnitude * cfg.flashScale);
      this.audio.playImpact(maxImpact.magnitude);
    }
  }

  private applyCameraShake(dt: number): void {
    const cam = this.renderer.camera;
    if (this.shakeAmount > 0.001) {
      cam.position.x = this.cameraHome.x + (Math.random() - 0.5) * this.shakeAmount;
      cam.position.y = this.cameraHome.y + (Math.random() - 0.5) * this.shakeAmount;
      cam.position.z = this.cameraHome.z + (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= Math.pow(0.0001, dt);
    } else {
      cam.position.copy(this.cameraHome);
    }
  }
}
