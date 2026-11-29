// Lullock — Moonlit Tide: every pixel the player sees.
// One canvas, one calm palette: a deep indigo sky, a sleeping moon that
// waxes as stones settle, a faint ring of slots, twelve tide-stones, and
// a night that deepens with progress. No flashing, no hard edges.
import {
  BREATH_IN_SECONDS, BREATH_OUT_SECONDS, CANVAS, CENTRE, MARKS,
  MOON_RADIUS, PALETTE, RING_RADIUS, STONE_RADIUS,
} from './config.js';
import {
  PHASE_BREATH, PHASE_DONE, PHASE_PLAY, PHASE_TITLE, breathPhase,
  dimLevel, progress, settledCount,
} from './puzzle.js';
import { mulberry32 } from './random.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// Ninety stars, fixed by seed, twinkling almost too slowly to notice.
const STARS = (() => {
  const rand = mulberry32(20261129);
  const out = [];
  for (let i = 0; i < 90; i += 1) {
    out.push({
      x: rand() * CANVAS.width,
      y: rand() * (CANVAS.height - 120),
      r: 0.6 + rand() * 1.4,
      phase: rand() * TAU,
      speed: 0.1 + rand() * 0.25,
    });
  }
  return out;
})();

function dotMarks(ctx, x, y, count, radius, colour) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * radius, y + Math.sin(a) * radius, 2.2, 0, TAU);
    ctx.fillStyle = colour;
    ctx.fill();
  }
}

function drawMoon(ctx, puzzle, time) {
  const lit = 0.25 + 0.75 * progress(puzzle);
  const breathe = puzzle.phase === PHASE_BREATH || puzzle.phase === PHASE_DONE
    ? 1 + 0.05 * Math.sin(breathPhase(puzzle) * Math.PI)
    : 1;
  const r = MOON_RADIUS * breathe;
  const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, r * 0.4, CENTRE.x, CENTRE.y, r * 2.4);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(242, 232, 201, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, r * 2.4, 0, TAU);
  ctx.fill();
  // Lit disc, then a shadow disc sliding off to the right as the moon
  // waxes: a thin crescent at the start, full by the twelfth stone.
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, r, 0, TAU);
  ctx.fillStyle = PALETTE.moon;
  ctx.fill();
  const shadowX = CENTRE.x + lit * r * 2;
  ctx.beginPath();
  ctx.arc(shadowX, CENTRE.y, r * 0.98, 0, TAU);
  ctx.fillStyle = PALETTE.skyBottom;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Sleeping face: two closed eyes and a small calm mouth.
  ctx.strokeStyle = '#6b5f3f';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (const dx of [-30, 30]) {
    ctx.beginPath();
    ctx.arc(CENTRE.x + dx, CENTRE.y - 8, 13, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y + 30, 11, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

function drawSlots(ctx, puzzle) {
  ctx.save();
  ctx.strokeStyle = PALETTE.slot;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, RING_RADIUS, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 12; i += 1) {
    const a = i * 30 * DEG - Math.PI / 2;
    const x = CENTRE.x + Math.cos(a) * RING_RADIUS;
    const y = CENTRE.y + Math.sin(a) * RING_RADIUS;
    ctx.beginPath();
    ctx.arc(x, y, STONE_RADIUS + 7, 0, TAU);
    ctx.strokeStyle = PALETTE.slot;
    ctx.stroke();
    dotMarks(ctx, x, y, MARKS[i], 13, 'rgba(223, 230, 255, 0.45)');
  }
  ctx.restore();
}

function drawStones(ctx, puzzle) {
  for (const stone of puzzle.stones) {
    const a = stone.angle * DEG - Math.PI / 2;
    const x = CENTRE.x + Math.cos(a) * RING_RADIUS;
    const y = CENTRE.y + Math.sin(a) * RING_RADIUS;
    if (stone.locked) {
      const glow = ctx.createRadialGradient(x, y, 4, x, y, STONE_RADIUS + 18);
      glow.addColorStop(0, `rgba(242, 232, 201, ${0.35 + 0.25 * stone.lockGlow})`);
      glow.addColorStop(1, 'rgba(242, 232, 201, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, STONE_RADIUS + 18, 0, TAU);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, STONE_RADIUS, 0, TAU);
    ctx.fillStyle = stone.locked ? PALETTE.stoneSettled : PALETTE.stone;
    ctx.fill();
    ctx.lineWidth = stone.locked ? 2.5 : 1.5;
    ctx.strokeStyle = PALETTE.stoneEdge;
    ctx.stroke();
    dotMarks(ctx, x, y, stone.mark, 12, stone.locked ? '#ffeec2' : PALETTE.text);
  }
}

function drawHud(ctx, puzzle) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Lullock — Moonlit Tide', 36, 48);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('One slow ring · settle each stone on its matching star', 36, 74);
  // Twelve small stars, one per settled stone: progress, not a score.
  for (let i = 0; i < 12; i += 1) {
    const x = CANVAS.width - 36 - i * 24;
    const y = 44;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, TAU);
    ctx.fillStyle = i < settledCount(puzzle) ? '#ffeec2' : 'rgba(223, 230, 255, 0.25)';
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.hint;
  if (puzzle.phase === PHASE_TITLE) {
    ctx.fillText('Drag the ring, or use ← → · the night dims as stones settle', CENTRE.x, CANVAS.height - 84);
  } else if (puzzle.phase === PHASE_PLAY) {
    ctx.fillText('Slowly does it — there is nowhere to hurry to', CENTRE.x, CANVAS.height - 84);
  }
  ctx.textAlign = 'left';
}

function drawBreath(ctx, puzzle, time) {
  const total = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const t = puzzle.breathTime % total;
  const inhale = t < BREATH_IN_SECONDS;
  const k = inhale ? t / BREATH_IN_SECONDS : 1 - (t - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  const label = inhale ? 'breathe in…' : 'breathe out…';
  const n = Math.floor(puzzle.breathTime / total) + 1;
  ctx.textAlign = 'center';
  ctx.font = '300 44px Georgia, serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(label, CENTRE.x, CANVAS.height - 168);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`breath ${Math.min(n, 3)} of 3 · slow and easy`, CENTRE.x, CANVAS.height - 138);
  // A soft ring that grows with the inhale and shrinks with the exhale.
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, MOON_RADIUS + 34 + k * 26, 0, TAU);
  ctx.strokeStyle = `rgba(223, 230, 255, ${0.25 + 0.35 * k})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
}

function drawDone(ctx) {
  ctx.textAlign = 'center';
  ctx.font = '300 40px Georgia, serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Good night — the tide is asleep.', CENTRE.x, CANVAS.height - 168);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Press R or tap to play again', CENTRE.x, CANVAS.height - 138);
  ctx.textAlign = 'left';
}

/** Draw the whole scene for `puzzle` at wall-clock `time` (seconds). */
export function render(ctx, puzzle, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const star of STARS) {
    const tw = 0.45 + 0.4 * Math.sin(time * star.speed + star.phase);
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, TAU);
    ctx.fillStyle = PALETTE.star;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawSlots(ctx, puzzle);
  drawStones(ctx, puzzle);
  // The night deepens with progress: a smooth dark veil, never a jump.
  // The moon is drawn after it: the full moon is the light the dim night
  // gathers around, so it stays bright while everything else quiets.
  ctx.fillStyle = `rgba(5, 8, 20, ${dimLevel(puzzle)})`;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  drawMoon(ctx, puzzle, time);
  drawHud(ctx, puzzle);
  if (puzzle.phase === PHASE_BREATH) drawBreath(ctx, puzzle, time);
  if (puzzle.phase === PHASE_DONE) drawDone(ctx);
}
