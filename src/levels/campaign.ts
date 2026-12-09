/// <reference types="vite/client" />
import { validateLevelData } from './LevelValidator';

const files = import.meta.glob<unknown>('./data/*.json', { eager: true, import: 'default' });

// The numeric prefix is the persistent save slot. New courses append to the campaign.
export const campaign = Object.entries(files).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
  .map(([path, data], index) => {
    const filename = path.slice(path.lastIndexOf('/') + 1);
    if (Number(filename.split('-')[0]) !== index + 1) throw new Error('Unexpected campaign slot: ' + filename);
    return validateLevelData(data, filename);
  });

export const chapters = [
  { name: 'Flight School', first: 1, last: 7 },
  { name: 'Orbital Works', first: 8, last: 14 },
  { name: 'Rift Survey', first: 15, last: 26 },
  { name: 'Tidal Engines', first: 27, last: 38 },
  { name: 'Event Horizon', first: 39, last: campaign.length },
];
