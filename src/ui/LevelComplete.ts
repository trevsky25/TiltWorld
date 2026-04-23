import { formatTime } from '../core/Progress';

export interface CompletePayload {
  time: number;
  previousBest: number | null;
  isNewBest: boolean;
  subtitle: string;
}

// Full-screen overlay shown when the marble enters the goal.
export class LevelComplete {
  private el: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private timeEl: HTMLDivElement;
  private bestEl: HTMLDivElement;
  private newBestEl: HTMLDivElement;
  private subtitleEl: HTMLDivElement;

  constructor(parent: HTMLElement) {
    injectStyles();

    this.el = document.createElement('div');
    this.el.className = 'tw-overlay';

    const inner = document.createElement('div');
    inner.className = 'tw-overlay-inner';

    this.titleEl = document.createElement('div');
    this.titleEl.className = 'tw-overlay-title';
    this.titleEl.textContent = 'COMPLETE';

    const stats = document.createElement('div');
    stats.className = 'tw-overlay-stats';

    this.timeEl = document.createElement('div');
    this.timeEl.className = 'tw-overlay-time';

    this.bestEl = document.createElement('div');
    this.bestEl.className = 'tw-overlay-best';

    this.newBestEl = document.createElement('div');
    this.newBestEl.className = 'tw-overlay-newbest';
    this.newBestEl.textContent = 'NEW BEST';

    stats.appendChild(this.timeEl);
    stats.appendChild(this.bestEl);
    stats.appendChild(this.newBestEl);

    this.subtitleEl = document.createElement('div');
    this.subtitleEl.className = 'tw-overlay-subtitle';

    inner.appendChild(this.titleEl);
    inner.appendChild(stats);
    inner.appendChild(this.subtitleEl);
    this.el.appendChild(inner);
    parent.appendChild(this.el);
  }

  show(payload: CompletePayload, title = 'COMPLETE'): void {
    this.titleEl.textContent = title;
    this.timeEl.textContent = formatTime(payload.time);
    if (payload.previousBest !== null) {
      this.bestEl.textContent = `Best: ${formatTime(payload.previousBest)}`;
      this.bestEl.style.display = 'block';
    } else {
      this.bestEl.style.display = 'none';
    }
    this.newBestEl.style.display = payload.isNewBest && payload.previousBest !== null
      ? 'block' : 'none';
    this.subtitleEl.textContent = payload.subtitle;
    this.el.classList.add('tw-overlay-visible');
  }

  hide(): void { this.el.classList.remove('tw-overlay-visible'); }
  get visible(): boolean { return this.el.classList.contains('tw-overlay-visible'); }
}

let stylesInjected = false;
function injectStyles(): void {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    .tw-overlay {
      position: fixed; inset: 0;
      display: flex; align-items: center; justify-content: center;
      background: radial-gradient(ellipse at center, rgba(8,12,28,0.45), rgba(2,3,8,0.75));
      backdrop-filter: blur(3px);
      pointer-events: none;
      z-index: 10;
      opacity: 0; visibility: hidden;
      transition: opacity 360ms cubic-bezier(.2,.8,.2,1), visibility 360ms;
    }
    .tw-overlay-visible { opacity: 1; visibility: visible; }
    .tw-overlay-visible .tw-overlay-inner { transform: translateY(0) scale(1); opacity: 1; }
    .tw-overlay-inner {
      text-align: center;
      transform: translateY(12px) scale(0.985);
      opacity: 0;
      transition: transform 520ms cubic-bezier(.2,.8,.2,1), opacity 520ms ease;
    }
    .tw-overlay-title {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: clamp(56px, 9vw, 110px);
      font-weight: 800;
      letter-spacing: 14px;
      color: #d6fff0;
      text-shadow:
        0 0 24px rgba(102,255,208,0.55),
        0 0 80px rgba(80,255,200,0.25),
        0 6px 30px rgba(0,0,0,0.55);
    }
    .tw-overlay-stats {
      margin-top: 18px;
      display: flex; flex-direction: column; align-items: center; gap: 4px;
    }
    .tw-overlay-time {
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 28px;
      letter-spacing: 4px;
      color: #e8eef7;
      opacity: 0.95;
    }
    .tw-overlay-best {
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 12px;
      letter-spacing: 3px;
      color: #b8c8e0;
      opacity: 0.6;
    }
    .tw-overlay-newbest {
      margin-top: 6px;
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 11px; letter-spacing: 5px; font-weight: 700;
      color: #ffe080;
      text-shadow: 0 0 14px rgba(255,200,80,0.7);
    }
    .tw-overlay-subtitle {
      margin-top: 22px;
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 12px;
      letter-spacing: 5px;
      text-transform: uppercase;
      color: #b8c8e0;
      opacity: 0.7;
    }
  `;
  document.head.appendChild(style);
}
