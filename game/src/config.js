// Slackwater Ledger — shared constants: canvas, day clock, zones, palette keyframes.
export const W = 1280;
export const H = 800;
export const SURFACE_Y = 338;          // waterline
export const BOAT_X = 292;             // fisher stands here
export const ROD_BASE = { x: 318, y: 252 };
export const DAY_START = 360;          // 06:00 in minutes
export const DAY_END = 1200;           // 20:00
export const DAY_SECONDS = 480;        // one full day = 8 real minutes
export const MIN_PER_SEC = (DAY_END - DAY_START) / DAY_SECONDS;

// Cast landing x decides the fishing zone.
export const ZONES = [
  { id: 'shallows', name: 'Sunny Shallows', x0: 430, x1: 600, depth: 0.35, blurb: 'Warm sand, small fry' },
  { id: 'reeds',    name: 'Reed Beds',      x0: 600, x1: 830, depth: 0.55, blurb: 'Perch country' },
  { id: 'channel',  name: 'Deep Channel',   x0: 830, x1: 1060, depth: 0.85, blurb: 'Cold, dark, heavy' },
  { id: 'wreck',    name: 'Old Wreck',      x0: 1060, x1: 1280, depth: 1.0, blurb: 'Things live in the hull' },
];
export function zoneAtX(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

// Sky/water palettes keyed by hour; render-scene lerps between stops.
export const SKY_STOPS = [
  { h: 6,  skyTop: '#2e4470', skyMid: '#7a6a9e', skyLow: '#f2a65e', sun: '#ffd9a0', waterTop: '#3d6e7e', waterDeep: '#16303e', hillFar: '#4a5d7e', hillNear: '#2f4a44', glow: 0.9 },
  { h: 8,  skyTop: '#4a90c4', skyMid: '#8fc3dd', skyLow: '#f7dcb0', sun: '#fff0c8', waterTop: '#2e7d8c', waterDeep: '#123a44', hillFar: '#5d84a0', hillNear: '#35604e', glow: 0.55 },
  { h: 12, skyTop: '#3d8fd1', skyMid: '#93d0e8', skyLow: '#eaf6ef', sun: '#fff8dc', waterTop: '#1f8a96', waterDeep: '#0d3d4a', hillFar: '#6b9db4', hillNear: '#3c6e54', glow: 0.35 },
  { h: 16, skyTop: '#4a86c0', skyMid: '#a8c8d8', skyLow: '#f5d9a8', sun: '#ffe9b0', waterTop: '#2a7d8a', waterDeep: '#123a44', hillFar: '#5d84a0', hillNear: '#35604e', glow: 0.5 },
  { h: 18.5, skyTop: '#3a4a7e', skyMid: '#b06a7e', skyLow: '#ff9e57', sun: '#ffb36b', waterTop: '#356a7a', waterDeep: '#142c3c', hillFar: '#4a5578', hillNear: '#2c443e', glow: 0.95 },
  { h: 20, skyTop: '#1d2a4e', skyMid: '#4a4470', skyLow: '#c46a5e', sun: '#ff9e6b', waterTop: '#274e60', waterDeep: '#0c2230', hillFar: '#333f5e', hillNear: '#1e332e', glow: 0.7 },
];

export const INK = '#2b2118';
export const PARCH = '#f6e8c8';
export const PARCH_DARK = '#e8d5a8';
export const TEAL = '#14666e';
export const AMBER = '#e8930c';
export const RED = '#c0392b';

export function fmtClock(minutes) {
  const m = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(a, b, v) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
