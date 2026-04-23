import RAPIER from '@dimforge/rapier3d-compat';
import { Block, BoxBlockOptions } from './Block';
import { Island } from '../Island';

// Ramp is just an angled box. Pass `rotationEulerXYZ` to set the slope.
// Warm amber accent so the player's eye reads it as a ramp/path element.
export class Ramp extends Block {
  constructor(island: Island, world: RAPIER.World, opts: BoxBlockOptions) {
    super(island, world, {
      color: 0xd6a06a,
      roughness: 0.55,
      metalness: 0.18,
      envMapIntensity: 0.85,
      emissive: 0x4a2a10,
      emissiveIntensity: 0.15,
      friction: 0.55,
      restitution: 0.05,
      ...opts,
    });
  }
}
