import {
  BlockData,
  BlockMaterial,
  BlockMotion,
  BlockType,
  CollectibleData,
  GoalData,
  LevelData,
  MotionKind,
  Surface,
  TiltLimits,
  Vec3,
} from './types';

const BLOCK_TYPES = new Set<BlockType>(['platform', 'wall', 'ramp', 'pad']);
const SURFACES = new Set<Surface>(['normal', 'ice', 'sticky']);
const MOTION_KINDS = new Set<MotionKind>(['oscillate', 'rotate']);

export function validateLevelData(raw: unknown, label: string): LevelData {
  const errors: string[] = [];
  if (!isRecord(raw)) {
    throw new Error(`${label}: level must be an object`);
  }

  const data = raw as Partial<LevelData>;
  if (data.tip !== undefined) requireString(data.tip, `${label}.tip`, errors);
  requireString(data.name, `${label}.name`, errors);
  requireVec3(data.marbleStart, `${label}.marbleStart`, errors);
  validateGoal(data.goal, `${label}.goal`, errors);

  if (!Array.isArray(data.blocks)) {
    errors.push(`${label}.blocks must be an array`);
  } else {
    data.blocks.forEach((block, index) => validateBlock(block, `${label}.blocks[${index}]`, errors));
  }

  if (data.collectibles !== undefined) {
    if (!Array.isArray(data.collectibles)) {
      errors.push(`${label}.collectibles must be an array`);
    } else {
      data.collectibles.forEach((item, index) => (
        validateCollectible(item, `${label}.collectibles[${index}]`, errors)
      ));
    }
  }

  if (data.tiltLimits !== undefined) validateTiltLimits(data.tiltLimits, `${label}.tiltLimits`, errors);

  if (errors.length > 0) {
    throw new Error(`Invalid level data:\n${errors.map((e) => `- ${e}`).join('\n')}`);
  }
  return data as LevelData;
}

function validateGoal(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const goal = value as Partial<GoalData>;
  requireVec3(goal.position, `${path}.position`, errors);
  requirePositiveVec3(goal.size, `${path}.size`, errors);
  optionalPositiveNumber(goal.holeRadius, `${path}.holeRadius`, errors);
  optionalColor(goal.color, `${path}.color`, errors);
}

function validateBlock(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const block = value as Partial<BlockData>;
  if (!isString(block.type) || !BLOCK_TYPES.has(block.type as BlockType)) {
    errors.push(`${path}.type must be one of ${Array.from(BLOCK_TYPES).join(', ')}`);
  }
  requireVec3(block.position, `${path}.position`, errors);
  requirePositiveVec3(block.size, `${path}.size`, errors);
  if (block.rotation !== undefined) requireVec3(block.rotation, `${path}.rotation`, errors);
  if (block.surface !== undefined && (!isString(block.surface) || !SURFACES.has(block.surface as Surface))) {
    errors.push(`${path}.surface must be one of ${Array.from(SURFACES).join(', ')}`);
  }
  if (block.material !== undefined) validateMaterial(block.material, `${path}.material`, errors);
  if (block.motion !== undefined) validateMotion(block.motion, `${path}.motion`, errors);
  optionalPositiveNumber(block.jumpStrength, `${path}.jumpStrength`, errors);
}

function validateMaterial(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const material = value as Partial<BlockMaterial>;
  optionalColor(material.color, `${path}.color`, errors);
  optionalNonNegativeNumber(material.friction, `${path}.friction`, errors);
  optionalNonNegativeNumber(material.restitution, `${path}.restitution`, errors);
}

function validateMotion(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const motion = value as Partial<BlockMotion>;
  if (!isString(motion.kind) || !MOTION_KINDS.has(motion.kind as MotionKind)) {
    errors.push(`${path}.kind must be one of ${Array.from(MOTION_KINDS).join(', ')}`);
  }
  requireVec3(motion.axis, `${path}.axis`, errors);
  optionalNonNegativeNumber(motion.amplitude, `${path}.amplitude`, errors);
  requirePositiveNumber(motion.frequency, `${path}.frequency`, errors);
  optionalFiniteNumber(motion.phase, `${path}.phase`, errors);
  const dwell = motion.dwellFraction;
  if (dwell !== undefined && (motion.kind !== 'oscillate' || !isFiniteNumber(dwell) || dwell < 0 || dwell >= 0.5)) {
    errors.push(`${path}.dwellFraction must be in [0, 0.5) on an oscillating block`);
  }
  const stops = motion.dockingStops;
  if (stops !== undefined && (motion.kind !== 'rotate' || !Number.isInteger(stops) || stops < 1)) {
    errors.push(`${path}.dockingStops must be a positive integer on a rotating block`);
  }
}

function validateCollectible(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const collectible = value as Partial<CollectibleData>;
  requireVec3(collectible.position, `${path}.position`, errors);
  optionalPositiveNumber(collectible.radius, `${path}.radius`, errors);
}

function validateTiltLimits(value: unknown, path: string, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const limits = value as Partial<TiltLimits>;
  requirePositiveNumber(limits.roll, `${path}.roll`, errors);
  requirePositiveNumber(limits.pitch, `${path}.pitch`, errors);
}

function requireString(value: unknown, path: string, errors: string[]): void {
  if (!isString(value) || value.trim().length === 0) errors.push(`${path} must be a non-empty string`);
}

function requireVec3(value: unknown, path: string, errors: string[]): void {
  if (!isVec3(value)) errors.push(`${path} must be [number, number, number]`);
}

function requirePositiveVec3(value: unknown, path: string, errors: string[]): void {
  if (!isVec3(value) || value.some((n) => n <= 0)) {
    errors.push(`${path} must be three positive numbers`);
  }
}

function requirePositiveNumber(value: unknown, path: string, errors: string[]): void {
  if (!isFiniteNumber(value) || value <= 0) errors.push(`${path} must be a positive number`);
}

function optionalPositiveNumber(value: unknown, path: string, errors: string[]): void {
  if (value !== undefined) requirePositiveNumber(value, path, errors);
}

function optionalNonNegativeNumber(value: unknown, path: string, errors: string[]): void {
  if (value !== undefined && (!isFiniteNumber(value) || value < 0)) {
    errors.push(`${path} must be a non-negative number`);
  }
}

function optionalFiniteNumber(value: unknown, path: string, errors: string[]): void {
  if (value !== undefined && !isFiniteNumber(value)) errors.push(`${path} must be a finite number`);
}

function optionalColor(value: unknown, path: string, errors: string[]): void {
  if (
    value !== undefined
    && (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 0xffffff)
  ) {
    errors.push(`${path} must be a 24-bit integer color`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}
