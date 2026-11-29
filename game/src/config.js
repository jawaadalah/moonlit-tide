// Lullock — Moonlit Tide: every number the game runs on, in one place.
// The whole session is slow on purpose: the ring turns gently, the night
// dims a little with every stone that settles, and the breathing cue runs
// on slow breaths. Nothing here is a score, a timer or a fail state.
export const CANVAS = { width: 1280, height: 800 };
export const CENTRE = { x: 640, y: 400 };
export const RING_RADIUS = 250;
export const STONE_RADIUS = 27;
export const MOON_RADIUS = 92;
export const STONE_COUNT = 12;
// A stone settles when its angle is this close to its slot, in degrees.
export const SETTLE_WINDOW_DEG = 5;
// Gentle turning: keyboard and nudge buttons move the ring this fast.
export const TURN_SPEED_DEG_PER_SECOND = 36;
// How dark the night gets: overlay alpha at 0 locks -> at 12 locks.
export const DIM_START = 0.12;
export const DIM_END = 0.58;
// How quiet the pad gets: volume at 0 locks -> at 12 locks.
export const VOLUME_START = 0.5;
export const VOLUME_END = 0.14;
// Breathing cue: seconds in, seconds out, breaths before good night.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

export const PALETTE = {
  skyTop: '#232c52',
  skyBottom: '#0c1124',
  moon: '#f2e8c9',
  moonGlow: 'rgba(242, 232, 201, 0.20)',
  ring: 'rgba(190, 200, 235, 0.35)',
  slot: 'rgba(190, 200, 235, 0.28)',
  stone: '#2c3a68',
  stoneEdge: '#8fa0cc',
  stoneSettled: '#3f5a94',
  star: '#e8ecff',
  text: '#dfe6ff',
  textDim: '#9aa6cc',
  hint: '#7e8cb8',
};

// Twelve tide marks, one per stone: stone i carries i + 1 small dots in a
// ring, and its slot shows the same dots faintly. Distinct marks, so every
// stone has exactly one home. The moon itself waxes as stones settle.
export const MARKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
