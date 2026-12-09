import { Config } from './Config';
import { clamp } from '../utils/math';
import type { InputMode } from './Settings';

export class InputController {
  targetRoll = 0;
  targetPitch = 0;
  private maxRoll = Config.island.maxTiltRadians;
  private maxPitch = Config.island.maxTiltRadians;
  private sensitivity = 1;
  private active = false;
  private keys = new Set<string>();
  private listening = false;
  private calibrated = false;
  private beta = 0;
  private gamma = 0;
  private mode: InputMode = 'auto';

  constructor() {
    const pointer = (e: PointerEvent) => {
      if (!this.active || (e.target instanceof Element && e.target.closest('button, input, select'))) return;
      if (this.mode !== 'pointer' && this.calibrated && e.pointerType !== 'mouse') return;
      this.setAxes((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', pointer);
    window.addEventListener('pointerdown', pointer);
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') this.center();
    });
    window.addEventListener('pointercancel', () => this.center());
    document.addEventListener('pointerleave', () => this.center());
    const key = (e: KeyboardEvent) => {
      if (!this.active || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      if (e.type === 'keydown') this.keys.add(e.key);
      else this.keys.delete(e.key);
      this.setAxes(
        Number(this.keys.has('ArrowRight')) - Number(this.keys.has('ArrowLeft')),
        Number(this.keys.has('ArrowDown')) - Number(this.keys.has('ArrowUp')),
      );
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
  }

  setActive(value: boolean): void {
    this.active = value;
    this.center();
    this.calibrated = false;
  }
  setLimits(roll: number, pitch: number): void {
    this.maxRoll = roll;
    this.maxPitch = pitch;
  }
  setSensitivity(value: number): void {
    this.sensitivity = value;
  }
  center(): void {
    this.targetRoll = this.targetPitch = 0;
    this.keys.clear();
  }

  private setAxes(x: number, y: number): void {
    // Transform the screen-space slope into board axes for the fixed camera heading.
    const yaw = Config.camera.heading;
    const right = x * Math.cos(yaw) + y * Math.sin(yaw);
    const near = y * Math.cos(yaw) - x * Math.sin(yaw);
    this.targetRoll = -clamp(right * this.sensitivity, -1, 1) * this.maxRoll;
    this.targetPitch = clamp(near * this.sensitivity, -1, 1) * this.maxPitch;
  }

  setMode(mode: InputMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    if (mode === 'pointer' && this.listening) {
      window.removeEventListener('deviceorientation', this.orientation);
      this.listening = false;
    }
    this.calibrated = false;
  }

  // Call from a player gesture. Touch remains usable on devices without motion data.
  async enableOrientation(): Promise<void> {
    if (this.mode === 'pointer' || this.listening || !('DeviceOrientationEvent' in window)) return;
    if (this.mode === 'auto' && navigator.maxTouchPoints === 0) return;
    const ctor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>;
    };
    try {
      if (ctor.requestPermission && (await ctor.requestPermission()) !== 'granted') return;
      if ((this.mode as InputMode) === 'pointer') return;
      window.addEventListener('deviceorientation', this.orientation);
      this.listening = true;
    } catch {
      /* Pointer input remains active. */
    }
  }

  private orientation = (e: DeviceOrientationEvent): void => {
    if (!this.active || e.beta === null || e.gamma === null) return;
    if (!this.calibrated) {
      this.beta = e.beta;
      this.gamma = e.gamma;
      this.calibrated = true;
    }
    const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
    const x = (e.gamma - this.gamma) / 30,
      y = (e.beta - this.beta) / 30;
    this.setAxes(x * Math.cos(angle) + y * Math.sin(angle), y * Math.cos(angle) - x * Math.sin(angle));
  };
}
