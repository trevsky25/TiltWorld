// Minimalist HUD: level label, optional collectible counter, menu button.
export class HUD {
  private el: HTMLDivElement;
  private indexEl: HTMLSpanElement;
  private nameEl: HTMLSpanElement;
  private gemsEl: HTMLDivElement;
  private menuBtn: HTMLButtonElement;

  constructor(parent: HTMLElement, opts: { onMenu: () => void }) {
    injectStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-hud';
    this.indexEl = document.createElement('span');
    this.indexEl.className = 'tw-hud-index';
    this.nameEl = document.createElement('span');
    this.nameEl.className = 'tw-hud-name';
    this.el.appendChild(this.indexEl);
    this.el.appendChild(this.nameEl);
    parent.appendChild(this.el);

    this.gemsEl = document.createElement('div');
    this.gemsEl.className = 'tw-hud-gems';
    this.gemsEl.style.display = 'none';
    parent.appendChild(this.gemsEl);

    this.menuBtn = document.createElement('button');
    this.menuBtn.className = 'tw-hud-menu';
    this.menuBtn.setAttribute('aria-label', 'Pause / menu');
    this.menuBtn.innerHTML = `
      <span class="tw-hud-menu-icon">
        <span></span><span></span><span></span>
      </span>
      <span class="tw-hud-menu-label">Menu</span>
    `;
    this.menuBtn.addEventListener('click', opts.onMenu);
    parent.appendChild(this.menuBtn);
  }

  setLevel(index: number, total: number, name: string): void {
    this.indexEl.textContent = `${pad(index + 1)} / ${pad(total)}`;
    this.nameEl.textContent = name;
    this.el.classList.remove('tw-hud-flash');
    void this.el.offsetWidth;
    this.el.classList.add('tw-hud-flash');
  }

  setCollectibles(collected: number, total: number): void {
    if (total === 0) {
      this.gemsEl.style.display = 'none';
      return;
    }
    this.gemsEl.style.display = 'block';
    this.gemsEl.textContent = `${collected} / ${total}  ◆`;
    this.gemsEl.classList.toggle('tw-hud-gems-done', collected >= total);
  }

  show(): void {
    this.el.style.display = '';
    this.menuBtn.style.display = '';
  }
  hide(): void {
    this.el.style.display = 'none';
    this.gemsEl.style.display = 'none';
    this.menuBtn.style.display = 'none';
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .tw-hud {
      position: fixed; top: 22px; left: 28px;
      display: flex; align-items: baseline; gap: 14px;
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      pointer-events: none; z-index: 5;
      color: #d6e0f4;
      text-shadow: 0 1px 6px rgba(0,0,0,0.6);
    }
    .tw-hud-index {
      font-size: 11px; letter-spacing: 3px; opacity: 0.55;
      padding: 4px 8px;
      border: 1px solid rgba(214,224,244,0.18);
      border-radius: 2px;
    }
    .tw-hud-name {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: 13px; letter-spacing: 5px;
      text-transform: uppercase; font-weight: 500; opacity: 0.85;
    }
    @keyframes tw-hud-flash {
      0%   { opacity: 0; transform: translateY(-4px); }
      40%  { opacity: 1; transform: translateY(0); }
      100% { opacity: 1; }
    }
    .tw-hud-flash { animation: tw-hud-flash 600ms cubic-bezier(.2,.8,.2,1) both; }
    .tw-hud-gems {
      position: fixed; top: 60px; left: 30px;
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 12px; letter-spacing: 4px;
      color: #ffe080;
      text-shadow: 0 0 12px rgba(255,200,80,0.6), 0 1px 6px rgba(0,0,0,0.6);
      opacity: 0.85;
      pointer-events: none; z-index: 5;
      transition: color 240ms ease;
    }
    .tw-hud-gems-done { color: #66ffd0; text-shadow: 0 0 14px rgba(102,255,208,0.7); }

    .tw-hud-menu {
      position: fixed; top: 18px; right: 22px;
      display: flex; align-items: center; gap: 10px;
      pointer-events: auto; z-index: 6;
      background: rgba(214,224,244,0.04);
      border: 1px solid rgba(214,224,244,0.18);
      color: #d6e0f4;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: 11px; letter-spacing: 4px; text-transform: uppercase;
      padding: 8px 14px;
      cursor: pointer;
      backdrop-filter: blur(2px);
      transition: background 200ms, border-color 200ms, color 200ms;
    }
    .tw-hud-menu:hover {
      background: rgba(102,255,208,0.08);
      border-color: rgba(102,255,208,0.5);
      color: #d6fff0;
    }
    .tw-hud-menu-icon {
      display: inline-flex; flex-direction: column; gap: 3px;
      width: 14px;
    }
    .tw-hud-menu-icon span {
      display: block; height: 1.5px; width: 100%;
      background: currentColor;
      border-radius: 1px;
    }
  `;
  document.head.appendChild(style);
}
