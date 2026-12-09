export const clamp = (v: number, min: number, max: number): number =>
  v < min ? min : v > max ? max : v;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// Frame-rate independent damping factor for smoothing/lerp.
// `smoothing` is the fraction of the gap remaining after 1 second.
export const damp = (a: number, b: number, smoothing: number, dt: number): number =>
  lerp(a, b, 1 - Math.pow(smoothing, dt));

// Keep the revolution period while easing velocity to zero at each docking angle.
export const rotationAngle = (phase: number, stops = 0): number =>
  stops > 0 ? phase - Math.sin(phase * stops) / stops : phase;

// Phase zero crosses the midpoint. A docking interval holds each end still,
// then a cosine curve starts and stops the deck without a velocity discontinuity.
export function oscillationOffset(phase: number, dwellFraction = 0): number {
  if (!dwellFraction) return Math.sin(phase);
  const cycles = phase / (2 * Math.PI) + 0.25;
  const half = (cycles - Math.floor(cycles)) * 2;
  const travel = clamp((Math.min(half, 2 - half) - dwellFraction) / (1 - 2 * dwellFraction), 0, 1);
  return -Math.cos(Math.PI * travel);
}
