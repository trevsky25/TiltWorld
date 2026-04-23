import * as THREE from 'three';
import { Goal } from '../entities/Goal';
import { Collectible } from '../entities/Collectible';
import { Pad } from '../entities/blocks/Pad';
import { LevelData } from './types';

// Snapshot of the currently-loaded level. Holds references the Game uses to
// drive the round (start position, goal trigger, name) plus collected count.
export class Level {
  collected = 0;

  constructor(
    readonly data: LevelData,
    readonly goal: Goal,
    readonly marbleStartLocal: THREE.Vector3,
    readonly collectibles: Collectible[],
    readonly pads: Pad[],
  ) {}

  get name(): string { return this.data.name; }
  get totalCollectibles(): number { return this.collectibles.length; }
  get allCollected(): boolean { return this.collected >= this.totalCollectibles; }
}
