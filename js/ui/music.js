// Background music for Lô tô, made in the browser (no audio file): a cheerful fair tune written for this
// site, in a five-note scale, with a bamboo-flute lead, a plucked string, a wood block, a shaker and a drum.
// music.set(true) starts it (after the first tap, as browsers ask), music.stop() ends it softly.
import { audioContext, sound } from './sound.js';

const BPM = 116;
const STEP = 60 / BPM / 2; // one eighth note
const LEVEL = 0.4; // the music stays under the game sounds and the caller's voice
// D major five-note scale over two octaves.
const N = { D4: 293.66, E4: 329.63, F4: 369.99, A4: 440, B4: 493.88, D5: 587.33, E5: 659.25, F5: 739.99, A5: 880 };
// Bars of 2/4, four eighth notes a bar. '-' holds the note before it, '.' is a rest.
// Part one walks up and down the scale; part two answers with a bouncing figure. Each is 16 bars.
const PART_ONE = [
  'A4 B4 D5 -', 'B4 A4 F4 -', 'E4 F4 A4 B4', 'A4 - - .',
  'D5 E5 D5 B4', 'A4 B4 A4 F4', 'E4 F4 E4 D4', 'D4 - - .',
  'F5 E5 D5 B4', 'D5 - B4 A4', 'B4 D5 E5 D5', 'B4 - - .',
  'A4 B4 D5 E5', 'F5 E5 D5 B4', 'A4 F4 E4 F4', 'D4 - D5 .',
];
const PART_TWO = [
  'D5 D5 B4 D5', 'E5 - D5 B4', 'A4 A4 F4 A4', 'B4 - A4 .',
  'D5 D5 B4 D5', 'E5 F5 E5 D5', 'B4 A4 B4 D5', 'A4 - - .',
  'F5 - E5 D5', 'E5 - D5 B4', 'D5 B4 A4 F4', 'A4 - - .',
  'E4 F4 A4 B4', 'D5 E5 F5 E5', 'D5 B4 A4 B4', 'D5 - - .',
];
const TUNE = [...PART_ONE, ...PART_TWO].flatMap((bar) => bar.split(' '));
// The string plays the root and the fifth of each bar (open fifths, as on a folk lute).
const D = 146.83, A = 110, B = 123.47;
const ROOTS = [
  D, D, A, A, D, B, A, D, D, B, B, A, D, D, A, D,
  D, D, D, A, D, D, B, A, D, A, B, A, A, D, A, D,
];
const LOOKAHEAD = 0.35;

let master = null, timer = null, next = 0, step = 0, wanted = false, waiting = false;

// The flute: a round tone with a little of the second and third harmonic, as a bamboo flute has.
let reed = null, reedOf = null;
function fluteWave(a) {
  if (reedOf !== a) { reed = a.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.2, 0.07])); reedOf = a; }
  return reed;
}
/**
 * One note. `shape` says how it lives: 'blow' stays until the end (the flute), 'pluck' rings and dies away
 * (the string), 'tick' is over at once (the wood block).
 */
function note(a, out, freq, t, dur, { type = 'sine', vol = 0.2, vibrato = 0, attack = 0.02, shape = 'tick' } = {}) {
  const o = a.createOscillator(), g = a.createGain();
  if (type === 'flute') o.setPeriodicWave(fluteWave(a)); else o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (vibrato) {
    const l = a.createOscillator(), lg = a.createGain();
    l.frequency.value = 5.5; lg.gain.value = vibrato;
    l.connect(lg).connect(o.frequency);
    l.start(t + 0.08); l.stop(t + dur + 0.1);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  if (shape === 'blow') {
    const release = Math.min(0.07, dur * 0.3);
    g.gain.linearRampToValueAtTime(vol * 0.82, t + dur - release);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
  } else if (shape === 'pluck') {
    g.gain.exponentialRampToValueAtTime(vol * 0.12, t + dur * 0.75);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
  } else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.05);
}
function drum(a, out, t, big) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(big ? 150 : 210, t);
  o.frequency.exponentialRampToValueAtTime(big ? 62 : 110, t + 0.16);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(big ? 0.34 : 0.16, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 0.3 : 0.16));
  o.connect(g).connect(out);
  o.start(t); o.stop(t + 0.35);
}
// A bamboo shaker: a very short hiss. One buffer of noise is made once and played again and again.
let hiss = null;
function shaker(a, out, t, vol) {
  if (!hiss || hiss.sampleRate !== a.sampleRate) {
    hiss = a.createBuffer(1, Math.floor(a.sampleRate * 0.06), a.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = hiss; f.type = 'highpass'; f.frequency.value = 5200; g.gain.value = vol;
  src.connect(f).connect(g).connect(out);
  src.start(t);
}
function block(a, out, t) { note(a, out, 1480, t, 0.05, { type: 'triangle', vol: 0.08, attack: 0.003 }); note(a, out, 2210, t, 0.03, { type: 'sine', vol: 0.035, attack: 0.003 }); }

function schedule() {
  const a = audioContext();
  if (!a || !master) return;
  while (next < a.currentTime + LOOKAHEAD) {
    const i = step % TUNE.length, bar = Math.floor(i / 4), beat = i % 4;
    const second = bar >= PART_ONE.length; // part two: the shaker joins in
    const sym = TUNE[i];
    if (N[sym]) {
      let len = 1;
      while (TUNE[(i + len) % TUNE.length] === '-' && len < 4) len++;
      note(a, master, N[sym], next, STEP * len * 0.94, { type: 'flute', vol: 0.2, vibrato: 4, attack: 0.03, shape: 'blow' });
    }
    const root = ROOTS[bar];
    note(a, master, beat % 2 === 0 ? root : root * 1.5, next, STEP * 1.8, { type: 'triangle', vol: 0.13, attack: 0.005, shape: 'pluck' });
    if (beat === 0) drum(a, master, next, true);
    if (beat === 2) drum(a, master, next, false);
    if (beat % 2 === 1) block(a, master, next);
    if (second) { shaker(a, master, next, beat % 2 === 1 ? 0.07 : 0.04); shaker(a, master, next + STEP / 2, 0.03); }
    // A little roll at the end of every eight bars, as the fair drummer would do.
    if (bar % 8 === 7 && beat === 3) { drum(a, master, next, false); drum(a, master, next + STEP / 2, true); }
    next += STEP; step++;
  }
}

function begin() {
  const a = audioContext();
  if (!a || timer || !wanted || sound.muted) return;
  if (a.state !== 'running') {
    // Browsers start sound only after a tap or a key: ask now, and ask again at the next one.
    a.resume().then(() => { if (a.state === 'running') begin(); }).catch(() => {});
    if (!waiting) {
      waiting = true;
      const go = () => { waiting = false; removeEventListener('pointerdown', go); removeEventListener('keydown', go); begin(); };
      addEventListener('pointerdown', go); addEventListener('keydown', go);
    }
    return;
  }
  master = a.createGain();
  master.gain.setValueAtTime(0.0001, a.currentTime);
  master.gain.exponentialRampToValueAtTime(LEVEL, a.currentTime + 0.6);
  master.connect(a.destination);
  next = a.currentTime + 0.1; step = 0;
  schedule();
  timer = setInterval(schedule, 100);
}
function end() {
  if (timer) { clearInterval(timer); timer = null; }
  const a = audioContext(), m = master;
  master = null;
  if (a && m) {
    try { m.gain.cancelScheduledValues(a.currentTime); m.gain.setValueAtTime(Math.max(0.0001, m.gain.value), a.currentTime); m.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4); } catch { /* ignore */ }
    setTimeout(() => { try { m.disconnect(); } catch { /* ignore */ } }, 600);
  }
}
// A page in the background gets slow timers and the tune would stutter: stop there, start again on return.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') end(); else begin(); });
}

export const music = {
  get playing() { return !!timer; },
  /** Play (or keep playing) while `on` is true and sound is not muted; stop otherwise. */
  set(on) { wanted = !!on; if (wanted && !sound.muted) begin(); else end(); },
  stop() { wanted = false; end(); },
  /** Softer while the caller speaks, back to normal after. */
  duck(on) {
    const a = audioContext();
    if (!a || !master) return;
    try {
      master.gain.cancelScheduledValues(a.currentTime);
      master.gain.setTargetAtTime(on ? LEVEL * 0.3 : LEVEL, a.currentTime, 0.15);
      // Some phones never say that the voice has finished: come back by itself after a few seconds.
      if (on) master.gain.setTargetAtTime(LEVEL, a.currentTime + 4, 0.4);
    } catch { /* ignore */ }
  },
};
