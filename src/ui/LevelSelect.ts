import { campaignMeter } from './campaignMeter';
import { campaign, chapters } from '../levels/campaign';
import { Progress, formatTime } from '../core/Progress';
import { icon } from './icons';

const number = (n: number) => String(n).padStart(2, '0');
const imagePath = (i: number) => '/art/courses/' + number(i + 1) + '.webp';
type Filter = 'all' | 'playable' | 'cleared';

export class LevelSelect {
  private el = document.createElement('section');
  private list: HTMLElement;
  private preview: HTMLElement;
  private selected = 0;
  private filter: Filter = 'all';
  private chapterSelect: HTMLSelectElement;
  private rows: HTMLButtonElement[];

  constructor(parent: HTMLElement, private progress: Progress, onPick: (index: number) => void) {
    this.el.className = 'menu-page atlas';
    this.el.setAttribute('aria-labelledby', 'atlas-title');
    this.el.innerHTML = `<div class="menu-inner">
      <header class="page-heading"><div><div class="eyebrow">Campaign</div><h2 id="atlas-title">Level select</h2></div>
        <div class="atlas-progress"><span data-unlocked></span><div class="segments" aria-hidden="true"></div></div></header>
      <div class="atlas-layout">
        <article class="glass course-preview" aria-labelledby="course-name">
          <div class="course-stage">
            <div class="preview-meta"><span class="eyebrow course-index"></span><span class="availability"></span></div>
            <button class="preview-step prev" aria-label="Previous course">${icon('arrow')}</button><button class="preview-step next" aria-label="Next course">${icon('arrow')}</button>
            <div class="stage-orbits" aria-hidden="true"></div><img class="course-art" alt="" width="900" height="440">
          </div>
          <div class="preview-copy"><div class="eyebrow preview-chapter"></div><h3 id="course-name"></h3><p class="course-tip"></p>
            <div class="preview-actions"><button class="action primary launch-course"></button><span class="course-record"></span></div>
          </div>
        </article>
        <section class="glass course-browser" aria-label="Course directory">
          <label class="chapter-pick"><span class="eyebrow">Chapter</span><select aria-label="Campaign chapter">
            <option value="all">All chapters</option>
            ${chapters.map((chapter, i) => `<option value="${i}">${chapter.name} · ${number(chapter.first)}–${number(chapter.last)}</option>`).join('')}
          </select></label>
          <div class="directory-filters" role="group" aria-label="Filter courses">
            <button data-filter="all">All courses</button><button data-filter="playable">Playable</button><button data-filter="cleared">Cleared</button>
          </div>
          <div class="course-list"></div><div class="empty-courses" hidden>${icon('flag')}<strong>Your first finish goes here.</strong><p>Reach the gold cup to record a clear.</p><button class="text-button">Browse all courses</button></div>
        </section>
      </div></div>`;
    this.chapterSelect = this.el.querySelector('.chapter-pick select')!;
    this.chapterSelect.onchange = () => this.applyFilter(this.filter);
    this.list = this.el.querySelector('.course-list')!;
    this.preview = this.el.querySelector('.course-preview')!;
    this.rows = campaign.map((level, i) => {
      const row = document.createElement('button');
      row.className = 'directory-row';
      row.innerHTML = `<span class="row-index">${number(i + 1)}</span><span class="row-thumb"><img alt="" loading="lazy" width="90" height="44" src="${imagePath(i)}"></span><strong></strong><span class="row-state"></span>`;
      row.querySelector('strong')!.textContent = level.name;
      row.onclick = () => {
        this.select(i);
        if (matchMedia('(max-width: 760px)').matches) this.preview.scrollIntoView({ block: 'nearest' });
      };
      this.list.append(row);
      return row;
    });
    this.preview.querySelectorAll<HTMLButtonElement>('.preview-step').forEach(button => {
      button.onclick = () => {
        const direction = button.classList.contains('prev') ? -1 : 1;
        const next = this.adjacent(direction);
        if (next !== undefined) {
          this.select(next);
          this.revealRow();
        }
      };
    });
    this.el.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(button => {
      button.onclick = () => this.applyFilter(button.dataset.filter as Filter);
    });
    this.el.querySelector<HTMLButtonElement>('.empty-courses button')!.onclick = () => {
      this.chapterSelect.value = 'all';
      this.applyFilter('all');
      this.el.querySelector<HTMLButtonElement>('[data-filter="all"]')!.focus({ preventScroll: true });
    };
    this.el.querySelector<HTMLButtonElement>('.launch-course')!.onclick = () => {
      if (this.progress.isUnlocked(this.selected)) onPick(this.selected);
    };
    parent.append(this.el);
  }

  private adjacent(direction: number): number | undefined {
    for (let i = this.selected + direction; i >= 0 && i < this.rows.length; i += direction) {
      if (!this.rows[i].hidden) return i;
    }
    return undefined;
  }

  private revealRow(): void {
    const row = this.rows[this.selected].getBoundingClientRect();
    const list = this.list.getBoundingClientRect();
    if (row.bottom > list.bottom) this.list.scrollTop += row.bottom - list.bottom + 5;
    else if (row.top < list.top) this.list.scrollTop += row.top - list.top - 5;
  }

  private select(i: number): void {
    this.selected = i;
    this.preview.querySelector<HTMLButtonElement>('.prev')!.disabled = this.adjacent(-1) === undefined;
    this.preview.querySelector<HTMLButtonElement>('.next')!.disabled = this.adjacent(1) === undefined;
    const level = campaign[i];
    const unlocked = this.progress.isUnlocked(i);
    const best = this.progress.bestTime(i);
    this.rows.forEach((row, index) => row.setAttribute('aria-pressed', String(index === i)));
    this.preview.querySelector('.course-index')!.textContent = 'COURSE ' + number(i + 1) + ' / ' + number(campaign.length);
    this.preview.querySelector('.availability')!.innerHTML = !unlocked ? icon('lock') + 'Locked'
      : best === null ? '<i></i>Ready to play' : icon('check') + 'Cleared';
    this.preview.querySelector<HTMLImageElement>('.course-art')!.src = imagePath(i);
    const chapterIndex = chapters.findIndex(chapter => i + 1 <= chapter.last);
    this.preview.querySelector('.preview-chapter')!.textContent = 'Chapter ' + number(chapterIndex + 1) + ' · ' + chapters[chapterIndex].name;
    this.preview.querySelector('h3')!.textContent = level.name;
    this.preview.querySelector('.course-tip')!.textContent = level.tip ?? (level.collectibles?.length ? 'Gather the crystals to unlock the gold cup.' : 'Guide the marble to the gold cup.');
    const launch = this.preview.querySelector<HTMLButtonElement>('.launch-course')!;
    launch.disabled = !unlocked;
    launch.innerHTML = !unlocked ? icon('lock') + 'Locked' : icon('play') + (best === null ? 'Play level' : 'Replay level');
    const record = this.preview.querySelector('.course-record')!;
    record.textContent = !unlocked ? 'Finish ' + campaign[i - 1].name + ' to unlock.' : best === null ? '' : 'Best  ' + formatTime(best);
  }

  private applyFilter(filter: Filter): void {
    this.filter = filter;
    this.el.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    const chapter = this.chapterSelect.value === 'all' ? null : chapters[Number(this.chapterSelect.value)];
    for (const [i, row] of this.rows.entries()) {
      const outsideChapter = chapter !== null && (i + 1 < chapter.first || i + 1 > chapter.last);
      row.hidden = outsideChapter || (filter === 'cleared' ? this.progress.bestTime(i) === null : filter === 'playable' && !this.progress.isUnlocked(i));
    }
    const first = this.rows.findIndex(row => !row.hidden);
    this.list.hidden = first < 0;
    const empty = this.el.querySelector<HTMLElement>('.empty-courses')!;
    empty.hidden = first >= 0;
    if (first < 0) {
      empty.querySelector('strong')!.textContent = filter === 'cleared' ? 'No cleared courses here yet.' : 'This chapter is still locked.';
      empty.querySelector('p')!.textContent = filter === 'cleared' ? 'Reach the gold cup to record a clear.' : 'Complete the preceding courses to unlock this chapter.';
    }
    const fallback = chapter ? chapter.first - 1 : this.selected;
    this.select(first < 0 ? fallback : this.rows[this.selected].hidden ? first : this.selected);
    this.list.scrollTop = 0;
    if (first >= 0) this.revealRow();
  }

  show(visible: boolean): void {
    this.el.hidden = !visible;
    if (!visible) return;
    const unlocked = Math.min(campaign.length, this.progress.unlockedIndex + 1);
    this.selected = Math.min(this.progress.lastPlayedIndex, unlocked - 1);
    this.el.querySelector('[data-unlocked]')!.textContent = number(unlocked) + ' / ' + number(campaign.length) + ' unlocked';
    this.el.querySelector('.segments')!.innerHTML = campaignMeter(i => i < unlocked);
    this.rows.forEach((row, i) => {
      const state = this.progress.isUnlocked(i) ? (this.progress.bestTime(i) === null ? 'Playable' : 'Cleared') : 'Locked';
      row.querySelector('.row-state')!.innerHTML = icon(state === 'Locked' ? 'lock' : state === 'Cleared' ? 'check' : 'arrow');
      row.setAttribute('aria-label', 'Course ' + (i + 1) + ', ' + campaign[i].name + ', ' + state);
    });
    this.applyFilter(this.filter === 'cleared' && this.rows.every((_, i) => this.progress.bestTime(i) === null) ? 'all' : this.filter);
  }
}
