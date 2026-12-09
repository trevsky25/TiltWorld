export type Vec3 = [number, number, number];

export type BlockType = 'platform' | 'wall' | 'ramp' | 'pad';
export type Surface = 'normal' | 'ice' | 'sticky';
export type MotionKind = 'oscillate' | 'rotate';

export interface BlockMaterial {
  color?: number;
  friction?: number;
  restitution?: number;
}

export interface BlockMotion {
  kind: MotionKind;
  axis: Vec3;          // unit direction (oscillate) / rotation axis
  amplitude?: number;  // distance for oscillate (units)
  frequency: number;   // Hz
  dwellFraction?: number; // fraction of each oscillation spent at each dock
  dockingStops?: number;  // equally spaced headings where the rotor slows for boarding
  phase?: number;      // radians
}

export interface BlockData {
  type: BlockType;
  position: Vec3;
  size: Vec3;
  rotation?: Vec3;
  surface?: Surface;
  material?: BlockMaterial;
  motion?: BlockMotion;
  // Pad-specific.
  jumpStrength?: number;
}

export interface CollectibleData {
  position: Vec3;
  radius?: number;
}

export interface GoalData {
  position: Vec3;
  size: Vec3;
  holeRadius?: number;
  color?: number;
}

export interface TiltLimits { roll: number; pitch: number; }

export interface LevelData {
  name: string;
  tip?: string;
  marbleStart: Vec3;
  goal: GoalData;
  blocks: BlockData[];
  collectibles?: CollectibleData[];
  tiltLimits?: TiltLimits;
}
