import RAPIER from '@dimforge/rapier3d-compat';
import { Island } from '../entities/Island';
import { Level } from './Level';
import { LevelData } from './types';
import { loadLevel } from './LevelLoader';
import { campaign } from './campaign';

export class LevelManager {
  private index = 0;
  current!: Level;

  constructor(private island: Island, private world: RAPIER.World) {}

  loadCurrent(): Level {
    this.island.clear();
    this.current = loadLevel(this.island, this.world, campaign[this.index]);
    return this.current;
  }

  // Move to the next level (wraps to 0). Returns true if we wrapped.
  advance(): boolean {
    this.index = (this.index + 1) % campaign.length;
    return this.index === 0;
  }

  setIndex(index: number): void {
    if (index < 0 || index >= campaign.length) return;
    this.index = index;
  }

  // Read-only metadata for any level; used by the level-select grid.
  peek(index: number): LevelData | null {
    return campaign[index] ?? null;
  }

  get currentIndex(): number { return this.index; }
  get total(): number { return campaign.length; }
  get isLast(): boolean { return this.index === campaign.length - 1; }
}
