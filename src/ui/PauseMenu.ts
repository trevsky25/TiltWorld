import { icon } from './icons';

export class PauseMenu {
  private el = document.createElement('section');
  constructor(
    parent: HTMLElement,
    cb: { onResume(): void; onRestart(): void; onLevelSelect(): void; onMainMenu(): void },
  ) {
    this.el.className = 'veil';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'Game paused');
    this.el.innerHTML = `<div class="panel"><div class="eyebrow">Run paused</div><h2>Paused</h2>
      <div class="panel-actions"><button class="action primary">${icon('play')}Resume</button><button class="action secondary">${icon('retry')}Restart level</button><button class="action secondary">${icon('grid')}Level select</button><button class="text-button">Main menu</button></div></div>`;
    parent.append(this.el);
    const actions = [cb.onResume, cb.onRestart, cb.onLevelSelect, cb.onMainMenu];
    this.el.querySelectorAll('button').forEach((b, i) => (b.onclick = actions[i]));
  }
  show(fallen = false): void {
    this.el.hidden = false;
    this.el.setAttribute('aria-label', fallen ? 'Marble lost' : 'Game paused');
    this.el.querySelector('h2')!.textContent = fallen ? 'Marble lost' : 'Paused';
    this.el.querySelector('.eyebrow')!.textContent = fallen ? 'Off the island' : 'Run paused';
    const [resume, retry] = this.el.querySelectorAll('button');
    resume.hidden = fallen;
    (fallen ? retry : resume).focus({ preventScroll: true });
  }
  hide(): void {
    this.el.hidden = true;
  }
}
