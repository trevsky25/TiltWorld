import { Config } from './Config';
import { clamp } from '../utils/math';
import type { InputMode } from './Settings';

export type MotionState = 'off' | 'waiting' | 'active' | 'denied' | 'unavailable';

export class InputController {
  motionState: MotionState = 'off';
  onMotionChange?: (state: MotionState) => void;
  targetRoll = 0;
  targetPitch = 0;
  private maxRoll = Config.island.maxTiltRadians;
  private maxPitch = Config.island.maxTiltRadians;
  private sensitivity = 1;
  private active = false;
  private keys = new Set<string>();
  private listening = false;
  private neutral: { roll: number; pitch: number; angle: number } | null = null;
  private sensorWait?: number;
  private modeRevision = 0;
  private mode: InputMode = 'auto';

  constructor() {
    const pointer = (e: PointerEvent) => {
      if (!this.active || (e.target instanceof Element && e.target.closest('button, input, select'))) return;
      if (this.neutral && e.pointerType !== 'mouse') return;
      this.setAxes((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', pointer);
    window.addEventListener('pointerdown', pointer);
    window.addEventListener('pointerup', (e) => {
      if (!this.neutral && e.pointerType !== 'mouse') this.center();
    });
    const releasePointer = () => {
      if (!this.neutral) this.center();
    };
    window.addEventListener('pointercancel', releasePointer);
    document.addEventListener('pointerleave', releasePointer);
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
    this.recenterTilt();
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
    this.modeRevision++;
    window.removeEventListener('deviceorientation', this.orientation);
    this.listening = false;
    this.recenterTilt();
    this.setMotionState('off');
  }

  private setMotionState(state: MotionState): void {
    if (this.motionState === state) return;
    this.motionState = state;
    this.onMotionChange?.(state);
  }

  recenterTilt(): void {
    this.neutral = null;
    this.center();
    window.clearTimeout(this.sensorWait);
    if (this.active && this.listening) {
      this.setMotionState('waiting');
      this.sensorWait = window.setTimeout(() => this.setMotionState('unavailable'), Config.input.sensorWaitMs);
    }
  }

  // Safari requires requestPermission to run directly from the Start game tap.
  async enableOrientation(): Promise<void> {
    if (this.mode === 'pointer' || this.listening || this.motionState === 'denied') return;
    if (this.mode === 'auto' && navigator.maxTouchPoints === 0) return;
    const ctor = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>;
    }) | undefined;
    if (!ctor) {
      this.setMotionState('unavailable');
      return;
    }
    const revision = this.modeRevision;
    try {
      const permission = ctor.requestPermission ? await ctor.requestPermission() : 'granted';
      if (revision !== this.modeRevision) return;
      if (permission !== 'granted') {
        this.setMotionState('denied');
        return;
      }
      window.addEventListener('deviceorientation', this.orientation);
      this.listening = true;
    } catch {
      if (revision === this.modeRevision) this.setMotionState('unavailable');
    }
  }

  private orientation = (e: DeviceOrientationEvent): void => {
    if (!this.active || e.beta == null || e.gamma == null || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    const toRad = Math.PI / 180;
    const beta = e.beta * toRad;
    const gamma = e.gamma * toRad;
    const angle = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360;
    const a = angle * toRad;

    // Project gravity onto the display before measuring slope. Equivalent Euler
    // representations on either side of upright then give the same steering.
    const dx = Math.sin(gamma) * Math.cos(beta);
    const dy = Math.sin(beta);
    const back = Math.cos(beta) * Math.cos(gamma);
    const roll = Math.asin(clamp(dx * Math.cos(a) + dy * Math.sin(a), -1, 1));
    const pitch = Math.atan2(dy * Math.cos(a) - dx * Math.sin(a), back);
    if (!this.neutral || this.neutral.angle !== angle) {
      this.neutral = { roll, pitch, angle };
      window.clearTimeout(this.sensorWait);
      this.setMotionState('active');
    }

    this.setAxes(tiltResponse(roll - this.neutral.roll), tiltResponse(pitch - this.neutral.pitch));
  };
}

function tiltResponse(delta: number): number {
  const degrees = Math.atan2(Math.sin(delta), Math.cos(delta)) * 180 / Math.PI;
  const { deadZoneDegrees, fullTiltDegrees } = Config.input;
  return Math.sign(degrees) * Math.max(0, Math.abs(degrees) - deadZoneDegrees) / (fullTiltDegrees - deadZoneDegrees);
}
