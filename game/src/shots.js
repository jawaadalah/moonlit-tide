// The screenshot scenes behind ?shot=start|play|dim|breath&seed=1.
// Each one plays the real rules forward from a fresh puzzle, steered by a
// simple autopilot that turns the ring toward the nearest unsettled
// stone, so the frame is what a short real session looks like and the
// same seed always gives the same frame.
import { PHASE_BREATH, PHASE_PLAY, createPuzzle, settledCount, stepPuzzle, turnRing, turnTowardNearest, settle } from './puzzle.js';
import { TURN_SPEED_DEG_PER_SECOND } from './config.js';

const STEP = 1 / 60;
const MAX_SECONDS = 600;

/** Turn gently until `target` stones have settled (or time runs out). */
function playTo(puzzle, target) {
  const stepDeg = TURN_SPEED_DEG_PER_SECOND * STEP;
  for (let t = 0; t < MAX_SECONDS; t += STEP) {
    turnTowardNearest(puzzle, stepDeg);
    settle(puzzle);
    stepPuzzle(puzzle, STEP);
    if (settledCount(puzzle) >= target) return;
  }
}

/**
 * Park the ring so no unsettled stone rests within the settle window:
 * the live page settles every frame, and without this the scene would
 * keep locking stones after the shot was staged. Turns the ring until
 * the nearest unsettled stone sits 15 degrees from its slot — the
 * farthest any stone can be from a slot, since slots are 30 degrees apart.
 */
function parkRing(puzzle) {
  let nearest = null;
  let nearestDiff = Infinity;
  for (const stone of puzzle.stones) {
    if (stone.locked) continue;
    let diff = (stone.slotAngle - stone.angle) % 360;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < Math.abs(nearestDiff)) {
      nearestDiff = diff;
      nearest = stone;
    }
  }
  if (nearest === null) return;
  turnRing(puzzle, nearestDiff - 15);
}

/**
 * Set `puzzle` to the named scene (start, play, dim or breath; any other
 * name is start) and return the phase the frame should be drawn in.
 */
export function stageShot(name, seed) {
  const puzzle = createPuzzle(seed);
  if (name === 'play') {
    puzzle.phase = PHASE_PLAY;
    playTo(puzzle, 5);
    parkRing(puzzle);
    return puzzle;
  }
  if (name === 'dim') {
    puzzle.phase = PHASE_PLAY;
    playTo(puzzle, 10);
    parkRing(puzzle);
    return puzzle;
  }
  if (name === 'breath') {
    puzzle.phase = PHASE_PLAY;
    playTo(puzzle, 12);
    // Two seconds into the first inhale: the moon mid-breath.
    for (let t = 0; t < 2; t += STEP) stepPuzzle(puzzle, STEP);
    return puzzle;
  }
  // start: a fresh puzzle on the title screen, untouched.
  return puzzle;
}
