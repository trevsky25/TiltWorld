import { injectMenuStyles } from './menuStyles';

export interface MainMenuCallbacks {
  onPlay: () => void;
  onLevelSelect: () => void;
  onSettings: () => void;
}

// Title screen. Renders on top of the live scene so the island remains a
// calm backdrop behind the menu.
export class MainMenu {
  private el: HTMLDivElement;

  constructor(parent: HTMLElement, cb: MainMenuCallbacks) {
    injectMenuStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-screen';
    this.el.innerHTML = `
      <div class="tw-screen-inner">
        <div class="tw-screen-title">TILT WORLD</div>
        <div class="tw-screen-subtitle">Roll the marble. Tilt the world.</div>
        <div class="tw-buttons">
          <button class="tw-btn tw-btn-primary" data-act="play">Play</button>
          <button class="tw-btn" data-act="select">Level Select</button>
          <button class="tw-btn" data-act="settings">Settings</button>
        </div>
      </div>
    `;
    parent.appendChild(this.el);

    this.el.querySelector<HTMLButtonElement>('[data-act="play"]')!
      .addEventListener('click', cb.onPlay);
    this.el.querySelector<HTMLButtonElement>('[data-act="select"]')!
      .addEventListener('click', cb.onLevelSelect);
    this.el.querySelector<HTMLButtonElement>('[data-act="settings"]')!
      .addEventListener('click', cb.onSettings);
  }

  show(): void { this.el.classList.add('tw-screen-visible'); }
  hide(): void { this.el.classList.remove('tw-screen-visible'); }
  get visible(): boolean { return this.el.classList.contains('tw-screen-visible'); }
}
