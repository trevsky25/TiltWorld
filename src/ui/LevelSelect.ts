import { injectMenuStyles } from './menuStyles';
import { Progress, formatTime } from '../core/Progress';
import { LevelManager } from '../levels/LevelManager';

export interface LevelSelectCallbacks {
  onPickLevel: (index: number) => void;
  onBack: () => void;
}

// Grid of level cards. Each card shows the level number, name, lock state,
// and the player's best time.
export class LevelSelect {
  private el: HTMLDivElement;
  private gridEl: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private levels: LevelManager,
    private progress: Progress,
    private cb: LevelSelectCallbacks,
  ) {
    injectMenuStyles();
    injectGridStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-screen';
    this.el.innerHTML = `
      <button class="tw-back" data-act="back">← Back</button>
      <div class="tw-screen-inner">
        <div class="tw-screen-title" style="font-size:48px; letter-spacing:10px;">LEVEL SELECT</div>
        <div class="tw-screen-subtitle">Pick a stage to play</div>
        <div class="tw-grid"></div>
      </div>
    `;
    parent.appendChild(this.el);

    this.gridEl = this.el.querySelector('.tw-grid')!;
    this.el.querySelector<HTMLButtonElement>('[data-act="back"]')!
      .addEventListener('click', cb.onBack);
  }

  // Rebuild the grid each time it's shown so unlock + best-time state is fresh.
  show(): void {
    this.populate();
    this.el.classList.add('tw-screen-visible');
  }

  hide(): void { this.el.classList.remove('tw-screen-visible'); }
  get visible(): boolean { return this.el.classList.contains('tw-screen-visible'); }

  private populate(): void {
    this.gridEl.innerHTML = '';
    const total = this.levels.total;
    for (let i = 0; i < total; i++) {
      const data = this.levels.peek(i);
      if (!data) continue;
      const unlocked = this.progress.isUnlocked(i);
      const best = this.progress.bestTime(i);

      const card = document.createElement('button');
      card.className = 'tw-card' + (unlocked ? '' : ' tw-card-locked');
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="tw-card-num">${String(i + 1).padStart(2, '0')}</div>
        <div class="tw-card-name">${escapeHTML(data.name)}</div>
        <div class="tw-card-meta">
          ${unlocked
            ? (best !== null ? `BEST&nbsp;&nbsp;${formatTime(best)}` : '— — —')
            : '🔒 LOCKED'}
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => this.cb.onPickLevel(i));
      }
      this.gridEl.appendChild(card);
    }
  }
}

function escapeHTML(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]!));
}

let gridStylesInjected = false;
function injectGridStyles(): void {
  if (gridStylesInjected) return;
  gridStylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .tw-grid {
      margin-top: 32px;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      width: 100%;
    }
    @media (max-width: 720px) { .tw-grid { grid-template-columns: repeat(2, 1fr); } }
    .tw-card {
      pointer-events: auto;
      background: rgba(214,224,244,0.04);
      border: 1px solid rgba(214,224,244,0.16);
      color: #e8eef7;
      font-family: 'Inter', system-ui, sans-serif;
      padding: 18px 14px;
      cursor: pointer;
      text-align: left;
      transition: background 200ms, border-color 200ms, transform 120ms;
      display: flex; flex-direction: column; gap: 8px;
    }
    .tw-card:hover {
      background: rgba(102,255,208,0.08);
      border-color: rgba(102,255,208,0.5);
      transform: translateY(-2px);
    }
    .tw-card-locked {
      opacity: 0.4; cursor: not-allowed;
      background: rgba(40,48,68,0.18);
    }
    .tw-card-locked:hover {
      background: rgba(40,48,68,0.18);
      border-color: rgba(214,224,244,0.16);
      transform: none;
    }
    .tw-card-num {
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 11px; letter-spacing: 3px; opacity: 0.55;
    }
    .tw-card-name {
      font-size: 17px; font-weight: 600; letter-spacing: 1px;
      text-transform: uppercase;
    }
    .tw-card-meta {
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 10px; letter-spacing: 2px; opacity: 0.7;
      color: #94c8c0;
    }
    .tw-card-locked .tw-card-meta { color: #777; }
  `;
  document.head.appendChild(style);
}
