// Lullock — Moonlit Tide: the puzzle state, pure logic, no browser APIs.
// A ring of twelve tide-stones turns around a sleeping moon. Each stone
// carries a tide mark (1..12 dots); each slot on the ring's rim wants one
// mark. Turn the ring until a stone rests on its matching slot and it
// settles there with a soft chime. Settled stones stay put while the ring
// keeps turning beneath them. Settle all twelve and the moon breathes.
import {
  BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, DIM_END, DIM_START,
  SETTLE_WINDOW_DEG, STONE_COUNT, TURN_SPEED_DEG_PER_SECOND,
} from './config.js';
import { mulberry32, shuffledRange } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

const STEP = 1 / 60;

function normDeg(a) {
  let d = a % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** A fresh puzzle for `seed`: stones shuffled around the ring. */
export function createPuzzle(seed) {
  const rand = mulberry32(seed);
  // A derangement: no stone starts on its own slot.
  let slots = shuffledRange(STONE_COUNT, rand);
  let guard = 0;
  while (slots.some((s, i) => s === i) && guard < 200) {
    slots = shuffledRange(STONE_COUNT, rand);
    guard += 1;
  }
  const stones = [];
  for (let i = 0; i < STONE_COUNT; i += 1) {
    stones.push({
      mark: i + 1,
      // Stone i starts at the slot of stone slots[i]: shuffled, never home.
      angle: slots[i] * (360 / STONE_COUNT),
      slotAngle: i * (360 / STONE_COUNT),
      locked: false,
      lockGlow: 0,
    });
  }
  return {
    seed,
    stones,
    ringAngle: 0,
    phase: PHASE_TITLE,
    breathTime: 0,
    breathsDone: 0,
    // Seconds the ring has been turning in the current drag/key press.
    turning: 0,
  };
}

/** Stones settled so far, 0..12. */
export function settledCount(puzzle) {
  return puzzle.stones.reduce((n, s) => n + (s.locked ? 1 : 0), 0);
}

/** 0..1 across the session, for dimming and quieting. */
export function progress(puzzle) {
  return settledCount(puzzle) / STONE_COUNT;
}

/** Night overlay alpha right now. */
export function dimLevel(puzzle) {
  return DIM_START + (DIM_END - DIM_START) * progress(puzzle);
}

/** Turn the ring by `deg` (positive clockwise). Locked stones stay home. */
export function turnRing(puzzle, deg) {
  if (puzzle.phase !== PHASE_PLAY && puzzle.phase !== PHASE_TITLE) return;
  puzzle.ringAngle = normDeg(puzzle.ringAngle + deg);
  for (const stone of puzzle.stones) {
    if (!stone.locked) stone.angle = normDeg(stone.angle + deg);
  }
  puzzle.turning += Math.abs(deg);
}

/**
 * Settle the stone resting closest to its slot, at most one per call, so
 * each lock gets its own chime moment (two stones can share an offset and
 * arrive together). Returns the mark that just settled, or [].
 */
export function settle(puzzle) {
  if (puzzle.phase !== PHASE_PLAY) return [];
  let best = null;
  let bestDiff = Infinity;
  for (const stone of puzzle.stones) {
    if (stone.locked) continue;
    const diff = Math.abs(normDeg(stone.angle - stone.slotAngle));
    if (diff <= SETTLE_WINDOW_DEG && diff < bestDiff) {
      best = stone;
      bestDiff = diff;
    }
  }
  if (best === null) return [];
  best.locked = true;
  best.angle = best.slotAngle;
  best.lockGlow = 1;
  if (settledCount(puzzle) === STONE_COUNT) {
    puzzle.phase = PHASE_BREATH;
    puzzle.breathTime = 0;
    puzzle.breathsDone = 0;
  }
  return [best.mark];
}

/** One simulation step (dt seconds): glow decay + breathing clock. */
export function stepPuzzle(puzzle, dt) {
  for (const stone of puzzle.stones) {
    if (stone.lockGlow > 0) stone.lockGlow = Math.max(0, stone.lockGlow - dt * 0.5);
  }
  if (puzzle.phase === PHASE_BREATH) {
    puzzle.breathTime += dt;
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    puzzle.breathsDone = Math.floor(puzzle.breathTime / cycle);
    if (puzzle.breathsDone >= BREATH_COUNT) puzzle.phase = PHASE_DONE;
  }
}

/** 0..1 through the current breath (0 = start of the inhale). */
export function breathPhase(puzzle) {
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  return (puzzle.breathTime % cycle) / cycle;
}

/** True while the moon is breathing in (growing), false while breathing out. */
export function breathingIn(puzzle) {
  return breathPhase(puzzle) < BREATH_IN_SECONDS / (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
}

/** Rotate toward the nearest unsettled stone's slot by at most `deg`. */
export function turnTowardNearest(puzzle, deg) {
  let best = null;
  let bestDiff = Infinity;
  for (const stone of puzzle.stones) {
    if (stone.locked) continue;
    const diff = normDeg(stone.slotAngle - stone.angle);
    if (Math.abs(diff) < Math.abs(bestDiff)) {
      bestDiff = diff;
      best = stone;
    }
  }
  if (best === null) return 0;
  const step = Math.max(-deg, Math.min(deg, bestDiff));
  turnRing(puzzle, step);
  return step;
}

export { STEP, TURN_SPEED_DEG_PER_SECOND };
