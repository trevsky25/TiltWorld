import * as THREE from 'three';
import { Island } from './Island';

// One sample of a ghost run, in island-LOCAL coordinates so it survives any
// later tilt change. Time is seconds since level start.
export interface GhostSample {
  t: number;        // seconds
  x: number; y: number; z: number;
}

export interface GhostRun {
  duration: number;
  samples: GhostSample[];
}

// Translucent marble that follows a previously recorded path, parented to
// the island so it tilts with the world the same way the real marble does.
export class GhostMarble {
  readonly mesh: THREE.Mesh;
  private run: GhostRun;
  private nextIndex = 0;
  private readonly tmpA = new THREE.Vector3();
  private readonly tmpB = new THREE.Vector3();

  constructor(island: Island, run: GhostRun, radius: number) {
    this.run = run;
    const geometry = new THREE.SphereGeometry(radius, 32, 24);
    const material = new THREE.MeshBasicMaterial({
      color: 0x66ffd0,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    island.group.add(this.mesh);
  }

  // Move the ghost to wherever it was at time `t` in the recorded run.
  // Linear interpolation between adjacent samples; positions are in island-
  // local space so the parenting handles tilt automatically.
  update(t: number): void {
    const samples = this.run.samples;
    if (samples.length === 0) return;
    if (t >= this.run.duration) {
      // Hold at the final sample — represents the ghost finishing the level.
      const last = samples[samples.length - 1];
      this.mesh.position.set(last.x, last.y, last.z);
      this.mesh.visible = true;
      return;
    }

    // Advance the cursor; samples are time-ordered.
    while (this.nextIndex < samples.length && samples[this.nextIndex].t <= t) {
      this.nextIndex += 1;
    }
    const i = Math.max(1, this.nextIndex);
    const a = samples[i - 1];
    const b = samples[i] ?? a;
    const span = (b.t - a.t) || 1;
    const alpha = (t - a.t) / span;
    this.tmpA.set(a.x, a.y, a.z);
    this.tmpB.set(b.x, b.y, b.z);
    this.mesh.position.lerpVectors(this.tmpA, this.tmpB, alpha);
    this.mesh.visible = true;
  }

  reset(): void {
    this.nextIndex = 0;
    this.mesh.visible = false;
  }
}
