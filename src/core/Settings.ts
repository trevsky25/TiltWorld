import { Storage } from './Storage';

export type InputMode = 'auto' | 'pointer' | 'tilt';

export interface SettingsData {
  tiltSensitivity: number;       // 0.4 (low) .. 1.6 (high), default 1.0
  audioMuted: boolean;
  volume: number;
  showGhost: boolean;
  cameraShake: boolean;
  autoRestartOnFall: boolean;    // respawn vs. wait-for-R when marble falls
  inputMode: InputMode;          // 'auto' = touch on phone, mouse on desktop
}

const DEFAULT: SettingsData = {
  tiltSensitivity: 1.0,
  audioMuted: false,
  volume: 0.7,
  showGhost: true,
  cameraShake: true,
  autoRestartOnFall: true,
  inputMode: 'auto',
};

const KEY = 'settings';
type Listener = (s: SettingsData) => void;

export class Settings {
  data: SettingsData;
  private listeners: Listener[] = [];

  constructor() {
    const stored = Storage.getJSON<Partial<SettingsData>>(KEY, {});
    this.data = {
      ...DEFAULT,
      ...stored,
      volume: clampNumber(stored.volume, 0, 1, DEFAULT.volume),
      showGhost: typeof stored.showGhost === 'boolean' ? stored.showGhost : DEFAULT.showGhost,
      cameraShake: typeof stored.cameraShake === 'boolean' ? stored.cameraShake : DEFAULT.cameraShake,
    };
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    this.data[key] = value;
    Storage.setJSON(KEY, this.data);
    for (const fn of this.listeners) fn(this.data);
  }

  onChange(fn: Listener): void { this.listeners.push(fn); }
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}
