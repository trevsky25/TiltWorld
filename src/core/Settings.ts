import { Storage } from './Storage';

export type InputMode = 'auto' | 'pointer' | 'tilt';

export interface SettingsData {
  tiltSensitivity: number;       // 0.4 (low) .. 1.6 (high), default 1.0
  audioMuted: boolean;
  autoRestartOnFall: boolean;    // respawn vs. wait-for-R when marble falls
  inputMode: InputMode;          // 'auto' = touch on phone, mouse on desktop
}

const DEFAULT: SettingsData = {
  tiltSensitivity: 1.0,
  audioMuted: false,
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
    this.data = { ...DEFAULT, ...stored };
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]): void {
    this.data[key] = value;
    Storage.setJSON(KEY, this.data);
    for (const fn of this.listeners) fn(this.data);
  }

  onChange(fn: Listener): void { this.listeners.push(fn); }
}
