import { campaign } from '../levels/campaign';
import type { LevelData } from '../levels/types';
import { Progress, formatTime } from '../core/Progress';
import { icon } from './icons';

export class LevelSelect {
  private el = document.createElement('section');
  private grid: HTMLElement;

  constructor(
    parent: HTMLElement,
    private progress: Progress,
    onPick: (index: number) => void,
  ) {
    this.el.className = 'menu-page atlas';
    this.el.innerHTML = `<div class="page-heading"><div class="eyebrow">Campaign</div><h2>Level select</h2><p>Complete each course to unlock the next.</p></div><div class="course-grid"></div>`;
    this.grid = this.el.querySelector('.course-grid')!;
    for (const [i, level] of campaign.entries()) {
      const button = document.createElement('button');
      button.className = 'course-card';
      button.innerHTML = `<span class="course-num">LEVEL ${String(i + 1).padStart(2, '0')}</span><span class="course-state"></span><canvas width="320" height="124" aria-hidden="true"></canvas><strong></strong><small></small>`;
      button.querySelector('strong')!.textContent = level.name;
      drawMap(button.querySelector('canvas')!, level);
      button.onclick = () => onPick(i);
      this.grid.append(button);
    }
    parent.append(this.el);
  }

  show(visible: boolean): void {
    this.el.hidden = !visible;
    if (!visible) return;
    this.grid.querySelectorAll<HTMLButtonElement>('button').forEach((card, i) => {
      card.disabled = !this.progress.isUnlocked(i);
      const time = this.progress.bestTime(i);
      card.querySelector('small')!.textContent = card.disabled
        ? 'Locked'
        : time === null
          ? 'Ready to play'
          : 'Best  ' + formatTime(time);
      card.querySelector('.course-state')!.innerHTML = icon(
        card.disabled ? 'lock' : time === null ? 'arrow' : 'check',
      );
    });
  }
}

// Course previews are drawn from the same footprints, rotations and spawn points as the game.
function drawMap(canvas: HTMLCanvasElement, level: LevelData): void {
  const ctx = canvas.getContext('2d')!;
  const pieces = [...level.blocks, level.goal];
  const left = Math.min(...pieces.map((b) => b.position[0] - b.size[0] / 2));
  const right = Math.max(...pieces.map((b) => b.position[0] + b.size[0] / 2));
  const top = Math.min(...pieces.map((b) => b.position[2] - b.size[2] / 2));
  const bottom = Math.max(...pieces.map((b) => b.position[2] + b.size[2] / 2));
  const scale = Math.min(240 / (right - left), 101 / (bottom - top));
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(left + right) / 2, -(top + bottom) / 2);
  ctx.lineWidth = 1.4 / scale;
  for (const block of [...pieces].sort((a, b) => a.position[1] - b.position[1])) {
    ctx.save();
    ctx.translate(block.position[0], block.position[2]);
    if ('rotation' in block && block.rotation) ctx.rotate(-block.rotation[1]);
    ctx.fillStyle = 'type' in block && block.type === 'wall' ? '#ac9ac6' : '#493b60';
    ctx.strokeStyle = '#b49fc7';
    ctx.beginPath();
    ctx.rect(-block.size[0] / 2, -block.size[2] / 2, block.size[0], block.size[2]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const [pos, color] of [
    [level.marbleStart, '#fbf6ff'],
    [level.goal.position, '#f4c674'],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pos[0], pos[2], 0.27, 0, Math.PI * 2);
    ctx.fill();
  }
}
