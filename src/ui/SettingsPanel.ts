import { Settings } from '../core/Settings';
import { Progress } from '../core/Progress';

export class SettingsPanel {
  private el = document.createElement('section');
  constructor(
    parent: HTMLElement,
    private settings: Settings,
    progress: Progress,
  ) {
    this.el.className = 'menu-page preferences';
    this.el.innerHTML = `<div class="page-heading"><div class="eyebrow">Preferences</div><h2>Settings</h2></div>
      <div class="settings-list">
        <label><span><strong>Tilt sensitivity</strong><small>How far the island tilts for each movement.</small></span><span class="range"><input type="range" min="0.4" max="1.6" step="0.05"><output></output></span></label>
        <label><span><strong>Input method</strong><small>Arrow keys are always available.</small></span><select><option value="auto">Automatic</option><option value="pointer">Mouse / touch</option><option value="tilt">Device tilt</option></select></label>
        <label><span><strong>Auto-respawn</strong><small>Return to the start after a fall.</small></span><input type="checkbox" data-respawn></label>
        <label><span><strong>Game audio</strong><small>Rolling, impacts, and ambient sound.</small></span><input type="checkbox" data-sound></label>
      </div>
      <button class="reset-progress">Reset campaign progress</button>`;
    parent.append(this.el);
    const slider = this.el.querySelector<HTMLInputElement>('[type=range]')!;
    slider.oninput = () => settings.set('tiltSensitivity', slider.valueAsNumber);
    const mode = this.el.querySelector('select')!;
    mode.onchange = () => settings.set('inputMode', mode.value as typeof settings.data.inputMode);
    const respawn = this.el.querySelector<HTMLInputElement>('[data-respawn]')!;
    respawn.onchange = () => settings.set('autoRestartOnFall', respawn.checked);
    const sound = this.el.querySelector<HTMLInputElement>('[data-sound]')!;
    sound.onchange = () => settings.set('audioMuted', !sound.checked);
    settings.onChange(() => this.sync());
    this.el.querySelector('button')!.onclick = () => {
      if (confirm('Erase saved best times, ghost runs, and level unlocks?')) progress.reset();
    };
  }
  private sync(): void {
    const s = this.settings.data;
    this.el.querySelector('input')!.value = String(s.tiltSensitivity);
    this.el.querySelector('output')!.value = s.tiltSensitivity.toFixed(2) + '×';
    this.el.querySelector('select')!.value = s.inputMode;
    this.el.querySelector<HTMLInputElement>('[data-respawn]')!.checked = s.autoRestartOnFall;
    this.el.querySelector<HTMLInputElement>('[data-sound]')!.checked = !s.audioMuted;
  }
  show(visible: boolean): void {
    this.el.hidden = !visible;
    if (visible) this.sync();
  }
}
