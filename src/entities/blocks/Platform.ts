import { dressStone, addFoundation } from '../LunarSurface';
import RAPIER from '@dimforge/rapier3d-compat';
import { Block, BoxBlockOptions } from './Block';
import { Island } from '../Island';

export class Platform extends Block {
  constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    super(island, world, {
      // Cool-grey stone with a violet undertone.
      color: 0xb7a6c2,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.28,
      friction: 0.6,
      restitution: 0.05,
      ...opts,
    });
    dressStone(this.mesh);
    addFoundation(this.mesh, opts.size);
  }
}
