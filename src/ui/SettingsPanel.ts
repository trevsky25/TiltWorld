import { Config } from '../core/Config';
import { Settings, type InputMode } from '../core/Settings';
import { Progress } from '../core/Progress';
import { campaign } from '../levels/campaign';
import { icon } from './icons';

function toggle(id: string, name: string, hint: string): string {
  return `<label class="toggle-row"><span><strong>${name}</strong><small>${hint}</small></span><input type="checkbox" role="switch" id="${id}" aria-label="${name}"></label>`;
}

export class SettingsPanel {
  private el = document.createElement('section');
  private previewX = 0;
  private previewY = 0;

  constructor(parent: HTMLElement, private settings: Settings, private progress: Progress, previewAudio: () => Promise<void>) {
    this.el.className = 'menu-page preferences';
    this.el.setAttribute('aria-labelledby', 'settings-title');
    this.el.innerHTML = `<div class="menu-inner"><header class="page-heading"><div><div class="eyebrow">Preferences</div><h2 id="settings-title">Settings</h2></div></header>
      <div class="settings-layout">
        <section class="glass settings-card controls-card">
          <h3>${icon('sliders')}Controls</h3>
          <div class="tilt-preview" tabindex="0" role="group" aria-label="Tilt preview. Use the arrow keys or move your pointer here.">
            <div class="preview-label"><span class="eyebrow">Tilt preview</span><span class="tilt-degrees" aria-hidden="true"></span></div>
            <div class="test-orbit" aria-hidden="true"></div><div class="test-rig" aria-hidden="true"><div class="test-deck"><i></i></div><span class="test-marble"></span></div>
          </div>
          <p class="preview-hint">Move, drag, or use the arrow keys inside the preview.</p>
          <div class="slider-wrapper"><label for="sensitivity">Tilt sensitivity</label><output for="sensitivity"></output>
            <input id="sensitivity" type="range" min="0.4" max="1.6" step="0.05"></div>
          <fieldset class="input-modes"><legend>Input method</legend><div>
            <label><input name="steering" type="radio" value="auto">Automatic</label><label><input name="steering" type="radio" value="pointer">Mouse / touch</label><label><input name="steering" type="radio" value="tilt">Device tilt</label>
          </div><small class="mode-note"></small></fieldset>
        </section>
        <div class="settings-stack">
          <section class="glass settings-card"><h3>${icon('sound')}Sound</h3>
            ${toggle('game-sound', 'Game audio', 'Rolling, impacts, and the ambient score.')}
            <div class="volume-line"><div class="slider-wrapper"><label for="volume">Master volume</label><output for="volume"></output><input id="volume" type="range" min="0" max="100" step="1"></div>
             <button class="quiet-button sound-test">${icon('play')}Test sound</button></div><small class="audio-error" role="status"></small>
          </section>
          <section class="glass settings-card"><h3>${icon('target')}Gameplay</h3>
            ${toggle('respawn', 'Auto-respawn', 'Return to the start after a fall.')}
            ${toggle('ghost', 'Personal best ghost', 'Race the marble from your fastest run.')}
            ${toggle('shake', 'Camera shake', 'Add a slight jolt on heavy impacts.')}
          </section>
        </div>
        <section class="glass save-card"><div class="save-heading">${icon('flag')}<div><h3>Local save</h3><small class="save-detail"></small></div></div><button class="quiet-button reset-save">Reset progress</button></section>
      </div></div>
      <dialog class="panel reset-dialog" aria-labelledby="reset-title"><div class="eyebrow">Local save</div><h2 id="reset-title">Reset progress?</h2><p>This erases your best times, ghost runs, and level unlocks on this device.</p>
        <form method="dialog" class="dialog-options"><button class="quiet-button" value="cancel" autofocus>Keep progress</button><button class="quiet-button danger-button" value="reset">Erase progress</button></form></dialog>`;
    parent.append(this.el);
    const input = (id: string) => this.el.querySelector<HTMLInputElement>('#' + id)!;
    input('sensitivity').oninput = () => settings.set('tiltSensitivity', input('sensitivity').valueAsNumber);
    input('volume').oninput = () => settings.set('volume', input('volume').valueAsNumber / 100);
    this.el.querySelectorAll<HTMLInputElement>('[name=steering]').forEach(radio => {
      radio.onchange = () => settings.set('inputMode', radio.value as InputMode);
    });
    input('game-sound').onchange = () => settings.set('audioMuted', !input('game-sound').checked);
    input('respawn').onchange = () => settings.set('autoRestartOnFall', input('respawn').checked);
    input('ghost').onchange = () => settings.set('showGhost', input('ghost').checked);
    input('shake').onchange = () => settings.set('cameraShake', input('shake').checked);
    this.el.querySelector<HTMLButtonElement>('.sound-test')!.onclick = async () => {
      const error = this.el.querySelector('.audio-error')!;
      try { await previewAudio(); error.textContent = ''; }
      catch { error.textContent = 'Audio playback is unavailable in this browser.'; }
    };
    const dialog = this.el.querySelector('dialog')!;
    this.el.querySelector<HTMLButtonElement>('.reset-save')!.onclick = () => {
      dialog.returnValue = '';
      dialog.showModal();
    };
    dialog.onclose = () => {
      if (dialog.returnValue === 'reset') {
        progress.reset();
        this.sync();
      }
    };
    this.bindPreview();
    settings.onChange(() => this.sync());
  }

  private bindPreview(): void {
    const field = this.el.querySelector<HTMLElement>('.tilt-preview')!;
    const point = (event: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      this.setPreview(2 * (event.clientX - rect.left) / rect.width - 1, 2 * (event.clientY - rect.top) / rect.height - 1);
    };
    field.onpointerdown = e => {
      if (e.pointerType !== 'mouse') field.setPointerCapture(e.pointerId);
      point(e);
    };
    field.onpointermove = point;
    field.onpointerleave = field.onpointercancel = field.onblur = () => this.setPreview(0, 0);
    field.onpointerup = e => { if (e.pointerType !== 'mouse') this.setPreview(0, 0); };
    const axes: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    field.onkeydown = e => {
      if (!axes[e.key]) return;
      e.preventDefault();
      this.setPreview(...axes[e.key]);
    };
    field.onkeyup = e => { if (axes[e.key]) this.setPreview(0, 0); };
  }

  private setPreview(x: number, y: number): void {
    this.previewX = x;
    this.previewY = y;
    const max = Config.island.maxTiltRadians * 180 / Math.PI;
    const angle = (value: number) => Math.round(Math.max(-1, Math.min(1, value * this.settings.data.tiltSensitivity)) * max);
    const roll = angle(x), pitch = angle(y);
    const field = this.el.querySelector<HTMLElement>('.tilt-preview')!;
    field.style.setProperty('--roll', roll + 'deg');
    field.style.setProperty('--pitch', -pitch + 'deg');
    field.querySelector('.tilt-degrees')!.textContent = 'X ' + roll + '°  /  Y ' + pitch + '°';
  }

  private sync(): void {
    const s = this.settings.data;
    const input = (id: string) => this.el.querySelector<HTMLInputElement>('#' + id)!;
    const range = (id: string, value: number, display: string) => {
      const slider = input(id);
      slider.value = String(value);
      slider.style.setProperty('--fill', (value - Number(slider.min)) / (Number(slider.max) - Number(slider.min)) * 100 + '%');
      this.el.querySelector<HTMLOutputElement>('output[for=' + id + ']')!.value = display;
      slider.setAttribute('aria-valuetext', display);
    };
    range('sensitivity', s.tiltSensitivity, s.tiltSensitivity.toFixed(2) + '×');
    range('volume', Math.round(s.volume * 100), Math.round(s.volume * 100) + '%');
    this.el.querySelector<HTMLInputElement>('input[value=' + s.inputMode + ']')!.checked = true;
    const modeNotes = { auto: 'On iPhone, allow motion when you start to steer by tilting. Touch also works when motion is off.', pointer: 'Move your mouse or touch the screen to lower that edge.', tilt: 'Hold your device comfortably as the level starts. Lower an edge to steer, or tap Recenter tilt to change the neutral angle.' };
    this.el.querySelector('.mode-note')!.textContent = modeNotes[s.inputMode];
    input('game-sound').checked = !s.audioMuted;
    input('respawn').checked = s.autoRestartOnFall;
    input('ghost').checked = s.showGhost;
    input('shake').checked = s.cameraShake;
    this.el.querySelector<HTMLButtonElement>('.sound-test')!.disabled = s.audioMuted || s.volume === 0;
    const count = campaign.filter((_, i) => this.progress.bestTime(i) !== null).length;
    this.el.querySelector('.save-detail')!.textContent = count + ' of ' + campaign.length + ' courses cleared on this device.';
    this.setPreview(this.previewX, this.previewY);
  }

  show(visible: boolean): void {
    this.el.hidden = !visible;
    if (visible) this.sync();
    else this.setPreview(0, 0);
  }
}
