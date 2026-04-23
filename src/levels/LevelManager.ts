import RAPIER from '@dimforge/rapier3d-compat';
import { Island } from '../entities/Island';
import { Level } from './Level';
import { LevelData } from './types';
import { loadLevel } from './LevelLoader';

import level01 from './data/01-first-tilt.json';
import level02 from './data/02-the-gap.json';
import level03 from './data/03-threading.json';
import level04 from './data/04-switchback.json';
import level05 from './data/05-ice-slide.json';
import level06 from './data/06-treasure.json';
import level07 from './data/07-bounce.json';
import level08 from './data/08-carousel.json';
import level09 from './data/09-tarpit-drift.json';
import level10 from './data/10-spiral-up.json';
import level11 from './data/11-garden.json';
import level12 from './data/12-the-maze.json';
import level13 from './data/13-ramp-loop.json';
import level14 from './data/14-orbital.json';

const CAMPAIGN: LevelData[] = [
  level01 as LevelData,
  level02 as LevelData,
  level03 as LevelData,
  level04 as LevelData,
  level05 as LevelData,
  level06 as LevelData,
  level07 as LevelData,
  level08 as LevelData,
  level09 as LevelData,
  level10 as LevelData,
  level11 as LevelData,
  level12 as LevelData,
  level13 as LevelData,
  level14 as LevelData,
];

export class LevelManager {
  private index = 0;
  current!: Level;

  constructor(private island: Island, private world: RAPIER.World) {}

  loadCurrent(): Level {
    this.island.clear();
    this.current = loadLevel(this.island, this.world, CAMPAIGN[this.index]);
    return this.current;
  }

  // Move to the next level (wraps to 0). Returns true if we wrapped.
  advance(): boolean {
    this.index = (this.index + 1) % CAMPAIGN.length;
    return this.index === 0;
  }

  setIndex(index: number): void {
    if (index < 0 || index >= CAMPAIGN.length) return;
    this.index = index;
  }

  // Read-only metadata for any level; used by the level-select grid.
  peek(index: number): LevelData | null {
    return CAMPAIGN[index] ?? null;
  }

  get currentIndex(): number { return this.index; }
  get total(): number { return CAMPAIGN.length; }
  get isLast(): boolean { return this.index === CAMPAIGN.length - 1; }
}
