import * as THREE from 'three';
import { Island } from '../entities/Island';
import { GhostRun, GhostSample } from '../entities/GhostMarble';

// Samples the marble's island-local position at a fixed rate during a run.
// finish() returns the recorded run for storage.
export class GhostRecorder {
  private samples: GhostSample[] = [];
  private elapsed = 0;
  private accum = 0;
  private readonly interval = 1 / 30; // 30 Hz capture
  private readonly tmp = new THREE.Vector3();

  reset(): void {
    this.samples.length = 0;
    this.elapsed = 0;
    this.accum = 0;
  }

  get currentTime(): number { return this.elapsed; }

  // dt: seconds since last frame. marbleWorldPos: world coordinates.
  // The recorder converts into island-local so playback survives any tilt.
  update(dt: number, marbleWorldPos: THREE.Vector3, island: Island): void {
    this.elapsed += dt;
    this.accum += dt;
    while (this.accum >= this.interval) {
      this.accum -= this.interval;
      this.tmp.copy(marbleWorldPos);
      island.group.worldToLocal(this.tmp);
      this.samples.push({
        t: this.elapsed,
        x: round(this.tmp.x),
        y: round(this.tmp.y),
        z: round(this.tmp.z),
      });
    }
  }

  finish(): GhostRun {
    return { duration: this.elapsed, samples: this.samples.slice() };
  }
}

function round(n: number): number { return Math.round(n * 1000) / 1000; }
