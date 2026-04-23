import RAPIER from '@dimforge/rapier3d-compat';
import { Block, BoxBlockOptions } from './Block';
import { Island } from '../Island';

export class Wall extends Block {
  constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    super(island, world, {
      // Darker, slightly bluer than the platform — recedes visually.
      color: 0x2c344a,
      roughness: 0.6,
      metalness: 0.3,
      envMapIntensity: 0.9,
      friction: 0.35,
      restitution: 0.32,
      ...opts,
    });
  }
}
