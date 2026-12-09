import { LevelData } from './types';
import { validateLevelData } from './LevelValidator';

import level01 from './data/01-first-tilt.json';
import level02 from './data/02-the-gap.json';
import level03 from './data/03-threading.json';
import level04 from './data/04-switchback.json';
import level05 from './data/05-ice-slide.json';
import level06 from './data/06-treasure.json';
import level07 from './data/07-bounce.json';
import level08 from './data/08-carousel.json';
import level09 from './data/09-tarpit-drift.json';
import level10 from './data/10-spiral-up.json';
import level11 from './data/11-garden.json';
import level12 from './data/12-the-maze.json';
import level13 from './data/13-ramp-loop.json';
import level14 from './data/14-orbital.json';

export const campaign: LevelData[] = [
  validateLevelData(level01, '01-first-tilt.json'),
  validateLevelData(level02, '02-the-gap.json'),
  validateLevelData(level03, '03-threading.json'),
  validateLevelData(level04, '04-switchback.json'),
  validateLevelData(level05, '05-ice-slide.json'),
  validateLevelData(level06, '06-treasure.json'),
  validateLevelData(level07, '07-bounce.json'),
  validateLevelData(level08, '08-carousel.json'),
  validateLevelData(level09, '09-tarpit-drift.json'),
  validateLevelData(level10, '10-spiral-up.json'),
  validateLevelData(level11, '11-garden.json'),
  validateLevelData(level12, '12-the-maze.json'),
  validateLevelData(level13, '13-ramp-loop.json'),
  validateLevelData(level14, '14-orbital.json'),
];
