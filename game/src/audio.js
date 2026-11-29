// Lullock — Moonlit Tide: sound, kept as quiet as the picture.
// A soft two-oscillator pad that starts on the first touch (browsers ask
// for a gesture first) and quiets as the night dims; one gentle chime per
// settled stone. Nothing here ever gets louder, faster or sharper.
import { VOLUME_END, VOLUME_START } from './config.js';
import { progress } from './puzzle.js';

let context = null;
let padGain = null;
let padNodes = [];

function ensure() {
  if (context !== null) return true;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  context = new AudioCtx();
  padGain = context.createGain();
  padGain.gain.value = 0;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  padGain.connect(filter);
  filter.connect(context.destination);
  for (const [freq, gain] of [[110, 0.5], [164.81, 0.28], [220, 0.16]]) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = context.createGain();
    g.gain.value = gain;
    osc.connect(g);
    g.connect(padGain);
    osc.start();
    padNodes.push(osc);
  }
  return true;
}

/** Start (or resume) the pad after the player's first touch. */
export function wakeAudio(puzzle) {
  if (!ensure()) return;
  if (context.state === 'suspended') void context.resume();
  const target = VOLUME_START + (VOLUME_END - VOLUME_START) * progress(puzzle);
  padGain.gain.setTargetAtTime(target, context.currentTime, 1.2);
}

/** Follow the dimming: quieter with every settled stone. */
export function updateAudio(puzzle) {
  if (context === null || padGain === null) return;
  const target = VOLUME_START + (VOLUME_END - VOLUME_START) * progress(puzzle);
  padGain.gain.setTargetAtTime(target, context.currentTime, 1.5);
}

/** One soft chime for a stone that just settled. */
export function chime() {
  if (!ensure()) return;
  const now = context.currentTime;
  for (const [freq, when] of [[523.25, 0], [783.99, 0.12]]) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = context.createGain();
    g.gain.setValueAtTime(0, now + when);
    g.gain.linearRampToValueAtTime(0.12, now + when + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + when + 1.8);
    osc.connect(g);
    g.connect(context.destination);
    osc.start(now + when);
    osc.stop(now + when + 2);
  }
}
