// Lullock — Moonlit Tide: pointer, keyboard and on-screen turning.
// Dragging the ring turns it exactly where the hand goes; arrow keys and
// the two soft buttons turn it at the gentle pace from config. Every
// first touch also wakes the session (title -> play) and the sound.
import { CENTRE, TURN_SPEED_DEG_PER_SECOND } from './config.js';
import { PHASE_DONE, PHASE_PLAY, PHASE_TITLE, turnRing } from './puzzle.js';

function angleOf(x, y) {
  return (Math.atan2(y - CENTRE.y, x - CENTRE.x) * 180) / Math.PI;
}

function normDeg(a) {
  let d = a % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Wire the canvas and keys to `puzzle`. `hooks` carries what the game
 * loop owns: wake() (first touch), onSettle() (after any turn) and
 * onReset() (play again from the done screen).
 */
export function bindInput(canvas, puzzle, hooks) {
  let dragging = false;
  let lastAngle = 0;
  let keyDir = 0;
  const keys = new Set();

  function wake() {
    if (puzzle.phase === PHASE_TITLE) {
      puzzle.phase = PHASE_PLAY;
      hooks.wake();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    wake();
    if (puzzle.phase === PHASE_DONE) {
      hooks.onReset();
      return;
    }
    dragging = true;
    lastAngle = angleOf(event.offsetX, event.offsetY);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const now = angleOf(event.offsetX, event.offsetY);
    const delta = normDeg(now - lastAngle);
    lastAngle = now;
    turnRing(puzzle, delta);
    hooks.onSettle();
  });
  const endDrag = () => {
    dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      wake();
      keys.add(event.key);
      keyDir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    }
    if ((event.key === 'r' || event.key === 'R') && puzzle.phase === PHASE_DONE) {
      hooks.onReset();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    keyDir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
  });

  // The two soft buttons under the ring (HTML buttons, same gentle pace).
  for (const [id, dir] of [['turn-left', -1], ['turn-right', 1]]) {
    const button = document.getElementById(id);
    if (!button) continue;
    let timer = null;
    const start = (event) => {
      event.preventDefault();
      wake();
      timer = setInterval(() => {
        turnRing(puzzle, dir * TURN_SPEED_DEG_PER_SECOND * 0.05);
        hooks.onSettle();
      }, 50);
    };
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    button.addEventListener('pointerdown', start);
    button.addEventListener('pointerup', stop);
    button.addEventListener('pointerleave', stop);
  }

  // Keyboard turning, applied once per frame by the game loop.
  return {
    applyKeys(dt) {
      if (keyDir !== 0 && puzzle.phase === PHASE_PLAY) {
        turnRing(puzzle, keyDir * TURN_SPEED_DEG_PER_SECOND * dt);
        hooks.onSettle();
      }
    },
  };
}
