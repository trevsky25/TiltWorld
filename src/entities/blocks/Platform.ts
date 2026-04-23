import RAPIER from '@dimforge/rapier3d-compat';
import { Block, BoxBlockOptions } from './Block';
import { Island } from '../Island';

export class Platform extends Block {
  constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    super(island, world, {
      // Cool-grey stone with a violet undertone.
      color: 0x7c8aa0,
      roughness: 0.78,
      metalness: 0.08,
      envMapIntensity: 0.55,
      friction: 0.6,
      restitution: 0.05,
      ...opts,
    });
  }
}
