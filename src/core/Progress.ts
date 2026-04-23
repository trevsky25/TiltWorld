import { Storage } from './Storage';
import { GhostRun } from '../entities/GhostMarble';

interface ProgressData {
  unlockedIndex: number;                    // highest level index unlocked (0-based)
  bestTimes: Record<number, number>;        // index -> best time in seconds
  lastPlayedIndex: number;                  // last level the player loaded
  ghosts: Record<number, GhostRun>;         // index -> recorded best run
}

const DEFAULT: ProgressData = {
  unlockedIndex: 0,
  bestTimes: {},
  lastPlayedIndex: 0,
  ghosts: {},
};

const KEY = 'progress';

export class Progress {
  private data: ProgressData;

  constructor() {
    const stored = Storage.getJSON<Partial<ProgressData>>(KEY, {});
    this.data = {
      unlockedIndex: stored.unlockedIndex ?? DEFAULT.unlockedIndex,
      bestTimes: stored.bestTimes ?? {},
      lastPlayedIndex: stored.lastPlayedIndex ?? DEFAULT.lastPlayedIndex,
      ghosts: stored.ghosts ?? {},
    };
  }

  isUnlocked(index: number): boolean { return index <= this.data.unlockedIndex; }
  bestTime(index: number): number | null { return this.data.bestTimes[index] ?? null; }
  get unlockedIndex(): number { return this.data.unlockedIndex; }
  get lastPlayedIndex(): number { return this.data.lastPlayedIndex; }

  unlock(index: number): void {
    if (index > this.data.unlockedIndex) {
      this.data.unlockedIndex = index;
      this.save();
    }
  }

  setLastPlayed(index: number): void {
    if (this.data.lastPlayedIndex !== index) {
      this.data.lastPlayedIndex = index;
      this.save();
    }
  }

  // Returns whether this run set a new best, plus the previous best.
  recordTime(index: number, time: number): { isBest: boolean; previousBest: number | null } {
    const prev = this.data.bestTimes[index] ?? null;
    if (prev === null || time < prev) {
      this.data.bestTimes[index] = time;
      this.save();
      return { isBest: true, previousBest: prev };
    }
    return { isBest: false, previousBest: prev };
  }

  ghost(index: number): GhostRun | null {
    return this.data.ghosts[index] ?? null;
  }

  saveGhost(index: number, run: GhostRun): void {
    this.data.ghosts[index] = run;
    this.save();
  }

  reset(): void {
    this.data = { unlockedIndex: 0, bestTimes: {}, lastPlayedIndex: 0, ghosts: {} };
    this.save();
  }

  private save(): void { Storage.setJSON(KEY, this.data); }
}

// mm:ss.cs (e.g. "1:23.45", "0:03.78")
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = (seconds - m * 60).toFixed(2).padStart(5, '0');
  return `${m}:${s}`;
}
