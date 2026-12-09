import { access, readdir, readFile } from 'node:fs/promises';

const BLOCK_TYPES = new Set(['platform', 'wall', 'ramp', 'pad']);
const SURFACES = new Set(['normal', 'ice', 'sticky']);
const MOTION_KINDS = new Set(['oscillate', 'rotate']);
const dataDir = new URL('../src/levels/data/', import.meta.url);

let failures = 0;

const files = (await readdir(dataDir)).filter(name => name.endsWith('.json'))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

for (const [index, file] of files.entries()) {
  const errors = [];
  const slot = String(index + 1).padStart(2, '0');
  if (!file.startsWith(slot + '-')) errors.push('expected campaign slot ' + slot);
  try {
    await access(new URL('../public/art/courses/' + slot + '.webp', import.meta.url));
  } catch {
    errors.push('missing rendered course preview for slot ' + slot);
  }
  const raw = await readFile(new URL(file, dataDir), 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    errors.push(`invalid JSON: ${err.message}`);
  }
  if (data) validateLevel(data, file, errors);

  if (errors.length > 0) {
    failures += 1;
    console.error(`\n${file}`);
    for (const error of errors) console.error(`  - ${error}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} level file(s) failed validation.`);
  process.exit(1);
}

console.log('Validated ' + files.length + ' campaign slots, level files, and course previews.');

function validateLevel(data, label, errors) {
  if (!isRecord(data)) {
    errors.push('level must be an object');
    return;
  }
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
}

function validateGoal(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  requireVec3(value.position, `${path}.position`, errors);
  requirePositiveVec3(value.size, `${path}.size`, errors);
  optionalPositiveNumber(value.holeRadius, `${path}.holeRadius`, errors);
  optionalColor(value.color, `${path}.color`, errors);
}

function validateBlock(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  if (!BLOCK_TYPES.has(value.type)) errors.push(`${path}.type must be one of ${[...BLOCK_TYPES].join(', ')}`);
  requireVec3(value.position, `${path}.position`, errors);
  requirePositiveVec3(value.size, `${path}.size`, errors);
  if (value.rotation !== undefined) requireVec3(value.rotation, `${path}.rotation`, errors);
  if (value.surface !== undefined && !SURFACES.has(value.surface)) {
    errors.push(`${path}.surface must be one of ${[...SURFACES].join(', ')}`);
  }
  if (value.material !== undefined) validateMaterial(value.material, `${path}.material`, errors);
  if (value.motion !== undefined) validateMotion(value.motion, `${path}.motion`, errors);
  optionalPositiveNumber(value.jumpStrength, `${path}.jumpStrength`, errors);
}

function validateMaterial(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  optionalColor(value.color, `${path}.color`, errors);
  optionalNonNegativeNumber(value.friction, `${path}.friction`, errors);
  optionalNonNegativeNumber(value.restitution, `${path}.restitution`, errors);
}

function validateMotion(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  if (!MOTION_KINDS.has(value.kind)) errors.push(`${path}.kind must be one of ${[...MOTION_KINDS].join(', ')}`);
  requireVec3(value.axis, `${path}.axis`, errors);
  optionalNonNegativeNumber(value.amplitude, `${path}.amplitude`, errors);
  requirePositiveNumber(value.frequency, `${path}.frequency`, errors);
  optionalFiniteNumber(value.phase, `${path}.phase`, errors);
  const dwell = value.dwellFraction;
  if (dwell !== undefined && (value.kind !== 'oscillate' || !isFiniteNumber(dwell) || dwell < 0 || dwell >= 0.5)) {
    errors.push(`${path}.dwellFraction must be in [0, 0.5) on an oscillating block`);
  }
  const stops = value.dockingStops;
  if (stops !== undefined && (value.kind !== 'rotate' || !Number.isInteger(stops) || stops < 1)) {
    errors.push(`${path}.dockingStops must be a positive integer on a rotating block`);
  }
}

function validateCollectible(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  requireVec3(value.position, `${path}.position`, errors);
  optionalPositiveNumber(value.radius, `${path}.radius`, errors);
}

function validateTiltLimits(value, path, errors) {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return;
  }
  requirePositiveNumber(value.roll, `${path}.roll`, errors);
  requirePositiveNumber(value.pitch, `${path}.pitch`, errors);
}

function requireString(value, path, errors) {
  if (typeof value !== 'string' || value.trim().length === 0) errors.push(`${path} must be a non-empty string`);
}

function requireVec3(value, path, errors) {
  if (!isVec3(value)) errors.push(`${path} must be [number, number, number]`);
}

function requirePositiveVec3(value, path, errors) {
  if (!isVec3(value) || value.some((n) => n <= 0)) errors.push(`${path} must be three positive numbers`);
}

function requirePositiveNumber(value, path, errors) {
  if (!isFiniteNumber(value) || value <= 0) errors.push(`${path} must be a positive number`);
}

function optionalPositiveNumber(value, path, errors) {
  if (value !== undefined) requirePositiveNumber(value, path, errors);
}

function optionalNonNegativeNumber(value, path, errors) {
  if (value !== undefined && (!isFiniteNumber(value) || value < 0)) {
    errors.push(`${path} must be a non-negative number`);
  }
}

function optionalFiniteNumber(value, path, errors) {
  if (value !== undefined && !isFiniteNumber(value)) errors.push(`${path} must be a finite number`);
}

function optionalColor(value, path, errors) {
  if (value !== undefined && (!Number.isInteger(value) || value < 0 || value > 0xffffff)) {
    errors.push(`${path} must be a 24-bit integer color`);
  }
}

function isRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function isVec3(value) {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}
