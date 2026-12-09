import type { MotionState } from '../core/InputController';
import { icon } from './icons';
import { formatTime } from '../core/Progress';

export class HUD {
  private el = document.createElement('section');
  private clock: HTMLElement;
  private hint: HTMLElement;
  constructor(parent: HTMLElement, opts: { onMenu(): void; onReset(): void; onRecenter(): void }) {
    this.el.className = 'hud';
    this.el.hidden = true;
    this.el.innerHTML = `<div class="hud-level"><div class="eyebrow"></div><strong></strong></div>
      <div class="hud-time">${icon('clock')}<span></span></div>
      <div class="hud-tools"><button class="icon-button" title="Restart level (R)" aria-label="Restart level">${icon('retry')}</button><button class="icon-button" title="Pause (Esc)" aria-label="Pause game">${icon('pause')}</button></div>
      <div class="hud-motion" hidden><span role="status"></span><button type="button" hidden>Recenter tilt</button></div>
      <div class="hud-objective"><span class="goal-dot"></span><span></span></div>`;
    parent.append(this.el);
    this.clock = this.el.querySelector('.hud-time span')!;
    this.hint = this.el.querySelector('.hud-objective span:last-child')!;
    const buttons = this.el.querySelectorAll('button');
    buttons[0].onclick = opts.onReset;
    buttons[1].onclick = opts.onMenu;
    buttons[2].onclick = opts.onRecenter;
  }
  setMotion(state: MotionState): void {
    const controls = this.el.querySelector<HTMLElement>('.hud-motion')!;
    controls.hidden = state === 'off';
    controls.querySelector('button')!.hidden = state !== 'active';
    const messages = {
      off: '', active: '', waiting: 'Hold steady to center tilt',
      denied: 'Motion access is off · Touch to steer',
      unavailable: 'Touch the board to steer',
    };
    controls.querySelector('span')!.textContent = messages[state];
  }
  setLevel(i: number, total: number, name: string): void {
    this.el.querySelector('.eyebrow')!.textContent = `Level ${String(i + 1).padStart(2, '0')} / ${total}`;
    this.el.querySelector('strong')!.textContent = name;
    this.setTime(0);
  }
  setCollectibles(n: number, total: number): void {
    this.hint.textContent =
      total && n < total
        ? `Crystals ${n} / ${total} · Collect all to unlock the goal`
        : 'Guide the marble into the gold ring';
  }
  setTime(time: number): void {
    this.clock.textContent = formatTime(time);
  }
  show(): void {
    this.el.hidden = false;
  }
  hide(): void {
    this.el.hidden = true;
  }
}
