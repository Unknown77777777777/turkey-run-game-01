// config.js — all tuning, palette and biome data for Turkey Run.
// One job: constants. No logic, no DOM, no audio.
export const CFG = {
  // Movement & physics (logical px, scaled by S = canvasH / 720 at draw time).
  baseSpeed: 380,          // px/s at 0 m
  speedPer100m: 18,        // px/s added per 100 m travelled
  maxSpeed: 760,
  dashSpeedMult: 1.6,
  pxPerMeter: 50,
  gravity: 2400,           // px/s^2
  jumpVel: -1150,          // px/s — ~0.96 s air time, clears wide tractors
  coyoteMs: 100,
  jumpBufferMs: 120,
  slideMs: 1200,      // max slide hold; ends ~150 ms after key release
  invulnMs: 1200,
  dashMs: 5000,
  maxHearts: 3,
  escapeMeters: 2500,
  biomeMeters: 1000,

  // Scoring.
  featherScore: 10,
  nearMissScore: 25,
  dashSmashScore: 5,
  ragePerFeather: 12,
  maxCombo: 5,

  // Player size (unscaled, at 720p reference).
  playerW: 64,
  playerH: 88,
  slideH: 40,
};

// Fraction of screen width where the turkey runs.
export const PLAYER_X_FRAC = 0.28;

export const PALETTE = {
  skyTop: '#FF8C42',
  skyMid: '#FFB347',
  skyBot: '#FFD166',
  ground: '#8D6E3F',
  groundDark: '#6E552F',
  turkeyBody: '#8B3A2B',
  turkeyChest: '#E8B4A0',
  turkeyDark: '#5E2718',
  featherGold: '#FFD700',
  obstacle: '#3E5641',
  obstacleDark: '#2B3D2E',
  uiWhite: '#FFFFFF',
  uiInk: '#1A1A1A',
  accent: '#D94F30',
  rage: '#FFB800',
};

// Biome definitions: sky tint, ground tint, scenery, obstacle pool.
export const BIOMES = [
  {
    name: 'THE FARM',
    sub: 'Thanksgiving is coming… run!',
    skyTop: '#FF8C42', skyBot: '#FFD166', ground: '#8D6E3F',
    hill: '#A97B2F', tree: '#4A7A3A',
    obstacles: ['fence', 'hay', 'windmill'],
  },
  {
    name: 'THE ROAD',
    sub: 'Past the kitchen — watch the knives!',
    skyTop: '#E86A4A', skyBot: '#FFC46B', ground: '#7A6A55',
    hill: '#8A6B4A', tree: '#5A6E35',
    obstacles: ['tractor', 'oven', 'knife', 'fence'],
  },
  {
    name: 'THE FOREST',
    sub: 'Almost free — the woods are near!',
    skyTop: '#C96A3A', skyBot: '#E8A85C', ground: '#6B5A34',
    hill: '#5E7A3A', tree: '#2F5233',
    obstacles: ['branch', 'knife', 'hayRoll', 'tractor'],
  },
];

// Obstacle catalogue: w/h in reference px, kind = 'jump' | 'slide' | 'rolling'.
export const OBSTACLES = {
  fence:    { kind: 'jump',  w: 46,  h: 56,  label: 'Fence' },
  hay:      { kind: 'jump',  w: 78,  h: 66,  label: 'Hay bale' },
  tractor:  { kind: 'jump',  w: 150, h: 96,  label: 'Tractor' },
  oven:     { kind: 'jump',  w: 110, h: 112, label: 'Oven' },
  windmill: { kind: 'slide', w: 70,  h: 150, label: 'Windmill' },
  branch:   { kind: 'slide', w: 120, h: 150, label: 'Low branch' },
  knife:    { kind: 'slide', w: 34,  h: 170, label: 'Carving knife' },
  hayRoll:  { kind: 'jump',  w: 74,  h: 74,  label: 'Rolling hay', move: true },
};

// Deterministic RNG (mulberry32) so ?seed= replays the same world.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
