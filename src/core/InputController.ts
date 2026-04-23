import { Config } from './Config';
import { clamp } from '../utils/math';

// Mouse position -> target tilt (roll around Z, pitch around X), in radians.
export class InputController {
  targetRoll = 0;
  targetPitch = 0;
  private maxRoll = Config.island.maxTiltRadians;
  private maxPitch = Config.island.maxTiltRadians;
  private sensitivity = 1.0;

  constructor(target: HTMLElement = window.document.body) {
    target.addEventListener('mousemove', (e) => this.onMouseMove(e));
    target.addEventListener('mouseleave', () => {
      this.targetRoll = 0;
      this.targetPitch = 0;
    });
  }

  setLimits(roll: number, pitch: number): void {
    this.maxRoll = roll;
    this.maxPitch = pitch;
  }

  setSensitivity(s: number): void { this.sensitivity = s; }

  private onMouseMove(e: MouseEvent): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Sensitivity scales the mouse offset; clamp keeps it within [-1, 1]
    // so high sensitivity just means the corners of the screen are reached
    // sooner, not that the tilt exceeds maxTiltRadians.
    const nx = clamp(((e.clientX / w) * 2 - 1) * this.sensitivity, -1, 1);
    const ny = clamp(((e.clientY / h) * 2 - 1) * this.sensitivity, -1, 1);
    this.targetRoll = -nx * this.maxRoll;
    this.targetPitch = ny * this.maxPitch;
  }
}
