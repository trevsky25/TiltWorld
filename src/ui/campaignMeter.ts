import { chapters } from '../levels/campaign';

// One segment per chapter keeps the meter legible at phone sizes.
export function campaignMeter(hasLevel: (index: number) => boolean): string {
  return chapters.map(({ first, last }) => {
    let filled = 0;
    for (let i = first - 1; i < last; i++) if (hasLevel(i)) filled++;
    const percent = filled * 100 / (last - first + 1);
    return `<i style="--fill:${percent}%"></i>`;
  }).join('');
}
