import { Config } from './Config';
import { clamp } from '../utils/math';
import { InputMode } from './Settings';

// Mouse / touch / device-orientation -> target tilt (roll around Z, pitch
// around X), in radians. Pointer modes (mouse + touch) map screen position
// to tilt amount; tilt mode reads the device's accelerometer.
export class InputController {
  targetRoll = 0;
  targetPitch = 0;
  private maxRoll = Config.island.maxTiltRadians;
  private maxPitch = Config.island.maxTiltRadians;
  private sensitivity = 1.0;
  private mode: InputMode = 'auto';
  private orientationCalibrated = false;
  private orientationOffsetBeta = 0;
  private orientationOffsetGamma = 0;
  private orientationActive = false;

  constructor() {
    window.addEventListener('mousemove', (e) => this.onPointer(e.clientX, e.clientY));
    window.addEventListener('mouseleave', () => this.zero());
    window.addEventListener('touchstart', (e) => this.onTouch(e), { passive: true });
    window.addEventListener('touchmove',  (e) => this.onTouch(e), { passive: true });
    window.addEventListener('touchend',   () => this.zero());
    window.addEventListener('touchcancel',() => this.zero());
  }

  setLimits(roll: number, pitch: number): void {
    this.maxRoll = roll;
    this.maxPitch = pitch;
  }

  setSensitivity(s: number): void { this.sensitivity = s; }

  // Switch between input modes. 'tilt' attempts to attach the
  // DeviceOrientation listener (and asks permission on iOS).
  async setMode(mode: InputMode): Promise<void> {
    this.mode = mode;
    if (this.useTilt()) {
      await this.enableOrientation();
    } else {
      this.disableOrientation();
    }
  }

  // True if the resolved input mode uses the accelerometer.
  private useTilt(): boolean {
    if (this.mode === 'tilt') return true;
    return false;
  }

  recalibrateOrientation(): void { this.orientationCalibrated = false; }

  private async enableOrientation(): Promise<void> {
    if (this.orientationActive) return;
    type IOSPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };
    const ctor = (window as unknown as { DeviceOrientationEvent?: IOSPermission }).DeviceOrientationEvent;
    if (ctor && typeof ctor.requestPermission === 'function') {
      try {
        const result = await ctor.requestPermission();
        if (result !== 'granted') return;
      } catch {
        return;
      }
    }
    window.addEventListener('deviceorientation', this.handleOrientation);
    this.orientationActive = true;
    this.orientationCalibrated = false;
  }

  private disableOrientation(): void {
    if (!this.orientationActive) return;
    window.removeEventListener('deviceorientation', this.handleOrientation);
    this.orientationActive = false;
  }

  private handleOrientation = (e: DeviceOrientationEvent): void => {
    if (e.beta == null || e.gamma == null) return;
    if (!this.orientationCalibrated) {
      this.orientationOffsetBeta = e.beta;
      this.orientationOffsetGamma = e.gamma;
      this.orientationCalibrated = true;
      return;
    }
    // beta = front/back, gamma = left/right (degrees). Normalize against
    // the angle the user was holding the device when calibration captured.
    const dBeta = (e.beta - this.orientationOffsetBeta) / 30;   // ~30° = full
    const dGamma = (e.gamma - this.orientationOffsetGamma) / 30;
    this.targetRoll = clamp(-dGamma * this.sensitivity, -1, 1) * this.maxRoll;
    this.targetPitch = clamp(dBeta * this.sensitivity, -1, 1) * this.maxPitch;
  };

  private onPointer(x: number, y: number): void {
    if (this.useTilt()) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const nx = clamp(((x / w) * 2 - 1) * this.sensitivity, -1, 1);
    const ny = clamp(((y / h) * 2 - 1) * this.sensitivity, -1, 1);
    this.targetRoll = -nx * this.maxRoll;
    this.targetPitch = ny * this.maxPitch;
  }

  private onTouch(e: TouchEvent): void {
    if (this.useTilt()) return;
    const t = e.touches[0];
    if (!t) return;
    this.onPointer(t.clientX, t.clientY);
  }

  private zero(): void {
    this.targetRoll = 0;
    this.targetPitch = 0;
  }
}
