// Small interface pictograms share a single stroke weight and viewport.
const paths = {
  orbit:
    '<circle cx="12" cy="12" r="6.5"/><ellipse cx="12" cy="12" rx="12" ry="3.9" transform="rotate(-34 12 12)"/><circle cx="18" cy="3.5" r="1" fill="currentColor" stroke="none"/>',
  play: '<path d="M7 4.5 20 12 7 19.5Z" fill="currentColor" stroke="none"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4zM16 9l6 6m0-6-6 6"/>',
  grid: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.3"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.3"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.3"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.3"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  flag: '<path d="M5 21V4m0 1c5-5 9 3 15-1v10c-6 4-10-4-15 1"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9m-3-7h6m-3 0v3m6 2 2-2"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v3"/>',
  keys: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m3 0h1m3 0h1m3 0h.1M6 12h1m3 0h1m3 0h1m3 0h.1M8 15h8"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="3"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m12-6v6h-6"/>',
  retry: '<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  lock: '<rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  sliders:
    '<path d="M4 7h7m5 0h4M4 17h3m5 0h8"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.2-1.5 2.8m0 2.7v.1"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 1v3m11 8h-3m-8 11v-3M1 12h3"/>',
};
export function icon(name: keyof typeof paths): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
