// Lullock — Moonlit Tide: boot and the game loop.
// One puzzle, one canvas, one requestAnimationFrame loop. A screenshot
// query (?shot=start|play|dim|breath&seed=1) stages a real scene instead
// of starting a fresh game; otherwise the player starts on the title.
import { CANVAS } from './config.js';
import { PHASE_DONE, PHASE_PLAY, createPuzzle, settle, stepPuzzle } from './puzzle.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { chime, updateAudio, wakeAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');

let puzzle = shot ? stageShot(shot, seed) : createPuzzle(seed);
let lastTime = performance.now();

function onSettle() {
  const fresh = settle(puzzle);
  for (let i = 0; i < fresh.length; i += 1) chime();
  updateAudio(puzzle);
}

const input = bindInput(canvas, puzzle, {
  wake() {
    wakeAudio(puzzle);
  },
  onSettle,
  onReset() {
    // Keep the same object (input holds a reference to it) and refill it.
    const fresh = createPuzzle(seed);
    Object.assign(puzzle, fresh);
    puzzle.phase = PHASE_PLAY;
    wakeAudio(puzzle);
  },
});

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  input.applyKeys(dt);
  // Settle every frame, not just on input: a stone resting on its slot
  // locks even when the player's hand has stopped.
  onSettle();
  stepPuzzle(puzzle, dt);
  render(ctx, puzzle, now / 1000);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
