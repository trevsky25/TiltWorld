import { injectMenuStyles } from './menuStyles';

export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

// Esc-triggered overlay shown during gameplay. Physics is frozen by Game
// while this is visible.
export class PauseMenu {
  private el: HTMLDivElement;

  constructor(parent: HTMLElement, cb: PauseCallbacks) {
    injectMenuStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-screen';
    this.el.innerHTML = `
      <div class="tw-screen-inner">
        <div class="tw-screen-title" style="font-size:64px; letter-spacing:14px;">PAUSED</div>
        <div class="tw-buttons">
          <button class="tw-btn tw-btn-primary" data-act="resume">Resume</button>
          <button class="tw-btn" data-act="restart">Restart Level</button>
          <button class="tw-btn" data-act="select">Level Select</button>
          <button class="tw-btn tw-btn-ghost" data-act="menu">Main Menu</button>
        </div>
      </div>
    `;
    parent.appendChild(this.el);

    this.el.querySelector<HTMLButtonElement>('[data-act="resume"]')!
      .addEventListener('click', cb.onResume);
    this.el.querySelector<HTMLButtonElement>('[data-act="restart"]')!
      .addEventListener('click', cb.onRestart);
    this.el.querySelector<HTMLButtonElement>('[data-act="select"]')!
      .addEventListener('click', cb.onLevelSelect);
    this.el.querySelector<HTMLButtonElement>('[data-act="menu"]')!
      .addEventListener('click', cb.onMainMenu);
  }

  show(): void { this.el.classList.add('tw-screen-visible'); }
  hide(): void { this.el.classList.remove('tw-screen-visible'); }
  get visible(): boolean { return this.el.classList.contains('tw-screen-visible'); }
}
