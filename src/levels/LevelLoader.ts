import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Island } from '../entities/Island';
import { Goal } from '../entities/Goal';
import { Collectible } from '../entities/Collectible';
import { Platform } from '../entities/blocks/Platform';
import { Wall } from '../entities/blocks/Wall';
import { Ramp } from '../entities/blocks/Ramp';
import { Pad } from '../entities/blocks/Pad';
import { BoxBlockOptions } from '../entities/blocks/Block';
import { BlockData, LevelData, Surface, Vec3 } from './types';
import { Level } from './Level';

const v = ([x, y, z]: Vec3) => ({ x, y, z });

export function loadLevel(island: Island, world: RAPIER.World, data: LevelData): Level {
  const pads: Pad[] = [];
  for (const block of data.blocks) {
    const p = instantiateBlock(island, world, block);
    if (p) pads.push(p);
  }
  const goal = new Goal(island, world, {
    position: v(data.goal.position),
    size: v(data.goal.size),
    holeRadius: data.goal.holeRadius,
    color: data.goal.color,
  });

  const collectibles: Collectible[] = [];
  for (const c of data.collectibles ?? []) {
    collectibles.push(new Collectible(island, world, {
      position: v(c.position),
      radius: c.radius,
    }));
  }

  // Goal locked until all collectibles are picked up.
  goal.setArmed(collectibles.length === 0);

  const [mx, my, mz] = data.marbleStart;
  return new Level(
    data,
    goal,
    new THREE.Vector3(mx, my, mz),
    collectibles,
    pads,
  );
}

function instantiateBlock(
  island: Island, world: RAPIER.World, b: BlockData,
): Pad | null {
  if (b.type === 'pad') {
    return new Pad(island, world, {
      position: v(b.position),
      size: v(b.size),
      rotationEulerXYZ: b.rotation ? v(b.rotation) : undefined,
      jumpStrength: b.jumpStrength,
      motion: b.motion,
    });
  }

  let opts: BoxBlockOptions = {
    position: v(b.position),
    size: v(b.size),
  };
  if (b.rotation) opts.rotationEulerXYZ = v(b.rotation);
  if (b.motion) opts.motion = b.motion;
  // Apply surface preset first, then per-block material overrides on top.
  opts = { ...opts, ...surfacePreset(b.surface) };
  if (b.material) {
    if (b.material.color !== undefined) opts.color = b.material.color;
    if (b.material.friction !== undefined) opts.friction = b.material.friction;
    if (b.material.restitution !== undefined) opts.restitution = b.material.restitution;
  }
  switch (b.type) {
    case 'platform': new Platform(island, world, opts); break;
    case 'wall':     new Wall(island, world, opts); break;
    case 'ramp':     new Ramp(island, world, opts); break;
  }
  return null;
}

function surfacePreset(surface?: Surface): Partial<BoxBlockOptions> {
  switch (surface) {
    case 'ice':
      return {
        color: 0xb8e0ff,
        friction: 0.04,
        restitution: 0.0,
        roughness: 0.18,
        metalness: 0.45,
        envMapIntensity: 1.1,
      };
    case 'sticky':
      return {
        color: 0x3a2418,
        friction: 1.6,
        restitution: 0.0,
        roughness: 1.0,
        metalness: 0.0,
        envMapIntensity: 0.2,
      };
    default:
      return {};
  }
}
