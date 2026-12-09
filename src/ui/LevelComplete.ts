import { formatTime } from '../core/Progress';
import { icon } from './icons';

export class LevelComplete {
  private el = document.createElement('section');
  constructor(parent: HTMLElement, next: () => void, retry: () => void) {
    this.el.className = 'veil';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'Level complete');
    this.el.innerHTML = `<div class="panel result"><div class="result-mark">${icon('flag')}</div><div class="eyebrow"></div><h2>Level complete</h2>
      <div class="result-time"></div><div class="record"></div><div class="panel-actions">
      <button class="action primary" data-next></button><button class="action secondary" data-retry>${icon('retry')}Replay level</button></div></div>`;
    this.el.querySelector<HTMLButtonElement>('[data-next]')!.onclick = next;
    this.el.querySelector<HTMLButtonElement>('[data-retry]')!.onclick = retry;
    parent.append(this.el);
  }
  show(name: string, time: number, previous: number | null, best: boolean, last: boolean): void {
    this.el.querySelector('.eyebrow')!.textContent = name;
    this.el.querySelector('h2')!.textContent = last ? 'Campaign complete' : 'Level complete';
    this.el.querySelector('.result-time')!.textContent = formatTime(time);
    this.el.querySelector('.record')!.textContent = best
      ? 'Personal best'
      : 'Best  ' + formatTime(previous ?? time);
    const next = this.el.querySelector<HTMLButtonElement>('[data-next]')!;
    next.innerHTML = (last ? 'Main menu' : 'Next level') + icon('arrow');
    this.el.hidden = false;
    next.focus({ preventScroll: true });
  }
  hide(): void {
    this.el.hidden = true;
  }
}
