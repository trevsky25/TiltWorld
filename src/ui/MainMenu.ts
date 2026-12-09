import { campaignMeter } from './campaignMeter';
import { icon } from './icons';
import { lightGlass } from './glass';
import { Progress, formatTime } from '../core/Progress';
import { Settings } from '../core/Settings';
import { campaign } from '../levels/campaign';
import { LevelSelect } from './LevelSelect';
import { SettingsPanel } from './SettingsPanel';

type Page = 'home' | 'levels' | 'settings';
const digits = (n: number) => String(n).padStart(2, '0');

export class MainMenu {
  private el = document.createElement('main');
  private home: HTMLElement;
  private select: LevelSelect;
  private options: SettingsPanel;
  private guide: HTMLDialogElement;
  private mute: HTMLButtonElement;
  private play: HTMLButtonElement;

  constructor(
    parent: HTMLElement,
    private progress: Progress,
    settings: Settings,
    previewAudio: () => Promise<void>,
    onPlay: (index: number) => void,
  ) {
    this.el.className = 'lobby';
    this.el.innerHTML = `
      <header class="masthead">
        <button class="wordmark" data-page="home" aria-label="Tilt World home"><img src="/tilt-mark.svg" width="43" height="43" alt=""><span>Tilt World</span></button>
        <nav aria-label="Main navigation">
          <button data-page="home">Overview</button><button data-page="levels">Level select</button><button data-page="settings">Settings</button>
        </nav>
        <div class="tools"><button class="sound" aria-label="Mute sound"></button><span class="tool-divider"></span><button class="icon-button fullscreen" aria-label="Enter fullscreen" title="Fullscreen">${icon('expand')}</button></div>
      </header>
      <section class="home">
        <div class="hero">
          <div class="hero-art" role="img" aria-label="A chrome marble on a floating lunar labyrinth above a violet nebula"></div>
          <div class="hero-copy">
            <div class="eyebrow hero-kicker"><i></i> Orbital physics puzzler</div>
            <h1><img src="/tilt-title.svg" alt="Tilt World" width="339" height="104"></h1>
            <p>Tilt the island. Guide the marble.<br>Master gravity across ${campaign.length} floating worlds.</p>
            <div class="hero-actions"><button class="action primary" data-play>${icon('play')}<span>Start game</span></button><button class="action secondary" data-guide>${icon('help')}How to play</button></div>
            <div class="load-status" role="status"></div>
          </div>
        </div>
        <div class="telemetry">
          <section class="glass"><div class="stat-icon">${icon('layers')}</div><div class="stat-copy"><div class="eyebrow">Campaign progress</div><div class="stat-value"><b data-cleared></b><small> / ${digits(campaign.length)} levels</small></div><div class="segments"></div></div></section>
          <section class="glass"><div class="stat-icon">${icon('flag')}</div><div class="stat-copy"><div class="eyebrow">Current level</div><div class="stat-value"><small class="level-index"></small> <b data-current></b></div></div></section>
          <section class="glass"><div class="stat-icon">${icon('clock')}</div><div class="stat-copy"><div class="eyebrow">Personal best</div><div class="stat-value" data-best></div></div></section>
        </div>
        <footer><div class="shortcuts"><span>${icon('mouse')}<span class="desktop-hint">Mouse to tilt</span><span class="touch-hint">Tilt or touch</span></span><span><kbd>R</kbd> Restart</span><span><kbd>Esc</kbd> Pause</span></div><span class="save-note"><i></i> Local save</span></footer>
      </section>`;
    parent.append(this.el);
    lightGlass(this.el);
    this.home = this.el.querySelector('.home')!;
    this.play = this.el.querySelector('[data-play]')!;
    this.mute = this.el.querySelector('.sound')!;
    this.select = new LevelSelect(this.el, progress, onPlay);
    this.options = new SettingsPanel(this.el, settings, progress, previewAudio);
    this.guide = document.createElement('dialog');
    this.guide.className = 'guide panel';
    this.guide.setAttribute('aria-labelledby', 'help-title');
    this.guide.innerHTML = `<button class="icon-button dialog-close" aria-label="Close instructions">${icon('close')}</button>
      <div class="eyebrow">Controls</div><h2 id="help-title">How to play</h2>
      <div class="guide-row">${icon('mouse')}<div><strong>Tilt the island</strong><p>Move your pointer or touch the screen to lower that edge. Return to the center to level the island. Arrow keys also tilt. On iPhone, allow motion when you start. Hold your phone comfortably, then lower an edge to roll that way. Tap Recenter tilt to set a new resting angle.</p></div></div>
      <div class="guide-row">${icon('target')}<div><strong>Find the gold ring</strong><p>Roll into the cup to finish. On gem levels, collect every crystal to light the ring.</p></div></div>
      <div class="guide-row">${icon('keys')}<div><strong>Take another run</strong><p>Press R to restart. Space or Esc pauses the game.</p></div></div>
      <button class="action primary guide-done">Got it ${icon('check')}</button>`;
    parent.append(this.guide);
    this.guide.querySelectorAll('button').forEach((b) => (b.onclick = () => this.guide.close()));
    this.guide.onclick = (e) => {
      if (e.target === this.guide) this.guide.close();
    };
    this.el.querySelector<HTMLButtonElement>('[data-guide]')!.onclick = () => this.guide.showModal();
    this.el.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) => {
      b.onclick = () => this.show(b.dataset.page as Page);
    });
    this.play.onclick = () => onPlay(this.currentIndex);
    this.mute.onclick = () => settings.set('audioMuted', !settings.data.audioMuted);
    const syncAudio = () => {
      const muted = settings.data.audioMuted;
      this.mute.innerHTML = icon(muted ? 'mute' : 'sound') + `<span>Sound ${muted ? 'off' : 'on'}</span>`;
      this.mute.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
      this.mute.setAttribute('aria-pressed', String(!muted));
    };
    settings.onChange(syncAudio);
    syncAudio();
    const full = this.el.querySelector<HTMLButtonElement>('.fullscreen')!;
    full.hidden = !document.fullscreenEnabled;
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        this.status('Fullscreen is unavailable in this window.');
      }
    };
    document.addEventListener('fullscreenchange', () =>
      full.setAttribute('aria-label', document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'),
    );
    this.show();
  }

  private get currentIndex(): number {
    return Math.min(this.progress.lastPlayedIndex, this.progress.unlockedIndex, campaign.length - 1);
  }

  show(page: Page = 'home'): void {
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.home.hidden = page !== 'home';
    this.select.show(page === 'levels');
    this.options.show(page === 'settings');
    this.el.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) => {
      if (b.dataset.page === page) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    const done = campaign.filter((_, i) => this.progress.bestTime(i) !== null).length;
    this.el.querySelector('[data-cleared]')!.textContent = digits(done);
    this.el.querySelector('.segments')!.innerHTML = campaignMeter(i => this.progress.bestTime(i) !== null);
    this.el.querySelector('.level-index')!.textContent = digits(this.currentIndex + 1) + ' /';
    this.el.querySelector('[data-current]')!.textContent = campaign[this.currentIndex].name;
    const best = this.progress.bestTime(this.currentIndex);
    this.el.querySelector('[data-best]')!.textContent = best === null ? '—' : formatTime(best);
    this.play.querySelector('span')!.textContent = done > 0 ? 'Continue game' : 'Start game';
    this.status('');
  }

  status(message: string): void {
    this.el.querySelector('.load-status')!.textContent = message;
  }
  busy(value: boolean): void {
    this.el.setAttribute('aria-busy', String(value));
    if (value) {
      const launch = this.el.querySelector<HTMLButtonElement>('.launch-course')!;
      if (!this.home.hidden) this.play.querySelector('span')!.textContent = 'Starting…';
      else launch.textContent = 'Starting…';
    }
    this.el.inert = value;
  }
  hide(): void {
    this.el.hidden = true;
  }
}
