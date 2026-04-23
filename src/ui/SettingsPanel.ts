import { injectMenuStyles } from './menuStyles';
import { Settings } from '../core/Settings';
import { Progress } from '../core/Progress';

export interface SettingsCallbacks {
  onBack: () => void;
}

// Settings overlay. Tilt sensitivity, fall behavior, audio mute (placeholder),
// reset progress. All persisted via Settings/Progress immediately on change.
export class SettingsPanel {
  private el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private settings: Settings,
    private progress: Progress,
    cb: SettingsCallbacks,
  ) {
    injectMenuStyles();
    injectSettingsStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-screen';
    this.el.innerHTML = `
      <button class="tw-back" data-act="back">← Back</button>
      <div class="tw-screen-inner">
        <div class="tw-screen-title" style="font-size:48px; letter-spacing:10px;">SETTINGS</div>

        <div class="tw-settings">
          <label class="tw-setting">
            <span class="tw-setting-label">Tilt sensitivity</span>
            <span class="tw-setting-control">
              <input type="range" min="0.4" max="1.6" step="0.05" data-key="tiltSensitivity">
              <span class="tw-setting-value" data-value="tiltSensitivity"></span>
            </span>
          </label>

          <label class="tw-setting">
            <span class="tw-setting-label">Input</span>
            <span class="tw-setting-control">
              <select data-key="inputMode">
                <option value="auto">Auto</option>
                <option value="pointer">Mouse / touch</option>
                <option value="tilt">Tilt the device</option>
              </select>
            </span>
          </label>

          <label class="tw-setting">
            <span class="tw-setting-label">Auto-restart on fall</span>
            <span class="tw-setting-control">
              <input type="checkbox" data-key="autoRestartOnFall">
            </span>
          </label>

          <label class="tw-setting">
            <span class="tw-setting-label">Mute audio</span>
            <span class="tw-setting-control">
              <input type="checkbox" data-key="audioMuted">
            </span>
          </label>
        </div>

        <div class="tw-buttons" style="margin-top:24px;">
          <button class="tw-btn tw-btn-ghost" data-act="reset">Reset progress</button>
        </div>
      </div>
    `;
    parent.appendChild(this.el);

    this.el.querySelector<HTMLButtonElement>('[data-act="back"]')!
      .addEventListener('click', cb.onBack);
    this.el.querySelector<HTMLButtonElement>('[data-act="reset"]')!
      .addEventListener('click', () => {
        if (confirm('Reset all progress, best times, and unlocks?')) {
          this.progress.reset();
        }
      });

    const tilt = this.el.querySelector<HTMLInputElement>('[data-key="tiltSensitivity"]')!;
    const tiltVal = this.el.querySelector<HTMLSpanElement>('[data-value="tiltSensitivity"]')!;
    tilt.value = String(this.settings.data.tiltSensitivity);
    tiltVal.textContent = tilt.value;
    tilt.addEventListener('input', () => {
      const v = parseFloat(tilt.value);
      this.settings.set('tiltSensitivity', v);
      tiltVal.textContent = v.toFixed(2);
    });

    const autoR = this.el.querySelector<HTMLInputElement>('[data-key="autoRestartOnFall"]')!;
    autoR.checked = this.settings.data.autoRestartOnFall;
    autoR.addEventListener('change', () => {
      this.settings.set('autoRestartOnFall', autoR.checked);
    });

    const mute = this.el.querySelector<HTMLInputElement>('[data-key="audioMuted"]')!;
    mute.checked = this.settings.data.audioMuted;
    mute.addEventListener('change', () => {
      this.settings.set('audioMuted', mute.checked);
    });

    const inputMode = this.el.querySelector<HTMLSelectElement>('[data-key="inputMode"]')!;
    inputMode.value = this.settings.data.inputMode;
    inputMode.addEventListener('change', () => {
      this.settings.set('inputMode', inputMode.value as 'auto' | 'pointer' | 'tilt');
    });
  }

  show(): void { this.el.classList.add('tw-screen-visible'); }
  hide(): void { this.el.classList.remove('tw-screen-visible'); }
  get visible(): boolean { return this.el.classList.contains('tw-screen-visible'); }
}

let stylesInjected = false;
function injectSettingsStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .tw-settings {
      margin-top: 36px;
      width: 100%; max-width: 540px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .tw-setting {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 18px;
      background: rgba(214,224,244,0.04);
      border: 1px solid rgba(214,224,244,0.12);
      pointer-events: auto;
    }
    .tw-setting-label {
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 13px; letter-spacing: 3px; text-transform: uppercase;
      color: #d6e0f4; opacity: 0.85;
    }
    .tw-setting-control {
      display: flex; align-items: center; gap: 12px;
      font-family: 'SF Mono', monospace; font-size: 12px; color: #94c8c0;
    }
    .tw-setting-control input[type="range"] {
      width: 180px; accent-color: #66ffd0;
    }
    .tw-setting-control input[type="checkbox"] {
      accent-color: #66ffd0; width: 18px; height: 18px;
    }
    .tw-setting-control select {
      background: rgba(8,12,28,0.7);
      color: #d6e0f4;
      border: 1px solid rgba(214,224,244,0.3);
      padding: 6px 10px;
      font-family: 'SF Mono', monospace;
      font-size: 12px;
    }
    .tw-setting-value { min-width: 36px; text-align: right; }
    .tw-setting-disabled { opacity: 0.4; }
  `;
  document.head.appendChild(style);
}
