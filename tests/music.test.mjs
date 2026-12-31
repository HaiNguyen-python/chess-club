// The Lô tô music is made of notes scheduled on the audio clock. This test plays it on a pretend audio
// context and reads what was scheduled: the flute stays in the five-note scale, never plays two notes at
// once, the tune comes round again after 32 bars, and turning the sound off stops it.
import test from 'node:test';
import assert from 'node:assert/strict';

const log = [];
let now = 0;
const param = (owner, name) => ({
  value: 0,
  setValueAtTime(v, t) { if (name === 'frequency') owner.freq = v; owner.events.push([name, 'set', v, t]); },
  exponentialRampToValueAtTime(v, t) { owner.events.push([name, 'exp', v, t]); },
  linearRampToValueAtTime(v, t) { owner.events.push([name, 'lin', v, t]); },
  setTargetAtTime(v, t) { owner.events.push([name, 'target', v, t]); },
  cancelScheduledValues() {},
});
const node = (kind) => {
  const n = { kind, events: [], connect(to) { n.to = to; return to; }, disconnect() {} };
  n.frequency = param(n, 'frequency'); n.gain = param(n, 'gain'); n.Q = param(n, 'Q');
  n.start = (t) => { n.at = t; log.push(n); };
  n.stop = (t) => { n.end = t; };
  n.setPeriodicWave = (w) => { n.wave = w; };
  return n;
};
class FakeAudio {
  constructor() { this.state = 'running'; this.sampleRate = 44100; this.destination = { kind: 'out' }; }
  get currentTime() { return now; }
  resume() { return Promise.resolve(); }
  createOscillator() { return node('osc'); }
  createGain() { return node('gain'); }
  createBiquadFilter() { return node('filter'); }
  createBufferSource() { return node('noise'); }
  createBuffer(_c, len) { return { sampleRate: 44100, getChannelData: () => new Float32Array(len) }; }
  createPeriodicWave() { return { flute: true }; }
}
globalThis.window = { AudioContext: FakeAudio };
const { music } = await import('../js/ui/music.js');
const { sound } = await import('../js/ui/sound.js');

const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880];
const flute = () => log.filter((n) => n.kind === 'osc' && n.wave).map((n) => ({ at: n.at, end: n.end, freq: n.freq }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('the tune: five notes, one flute note at a time, the same again after 32 bars', async () => {
  sound.setMuted(false);
  music.set(true);
  assert.equal(music.playing, true);
  // Let the audio clock run for a little more than two rounds of the tune.
  const step = 60 / 116 / 2, round = 32 * 4 * step;
  while (now < round * 2 + 2) { now += 0.1; await wait(0); if (Math.round(now * 10) % 20 === 0) await wait(105); }
  music.stop();
  assert.equal(music.playing, false);
  const notes = flute();
  assert.ok(notes.length > 150, `the flute played ${notes.length} notes`);
  for (const n of notes) assert.ok(SCALE.some((f) => Math.abs(f - n.freq) < 0.01), `${n.freq} Hz is in the scale`);
  for (let i = 1; i < notes.length; i++) {
    assert.ok(notes[i].at > notes[i - 1].at, 'notes come one after another');
    assert.ok(notes[i - 1].end <= notes[i].at + 0.06, `note ${i - 1} is over when note ${i} starts`);
  }
  // The second round is the first one again, one round later.
  const first = notes.filter((n) => n.at < notes[0].at + round - 0.01);
  const second = notes.filter((n) => n.at >= notes[0].at + round - 0.01 && n.at < notes[0].at + round * 2 - 0.01);
  assert.equal(second.length, first.length);
  first.forEach((n, i) => { assert.equal(second[i].freq, n.freq); assert.ok(Math.abs(second[i].at - n.at - round) < 0.001); });
  // Nothing was scheduled in the past: every note starts at or after the moment it was written.
  assert.ok(log.every((n) => n.at >= 0.09));
  // Drums and the plucked string play too.
  assert.ok(log.filter((n) => n.kind === 'osc' && !n.wave).length > notes.length);
  assert.ok(log.some((n) => n.kind === 'noise'), 'the shaker joins in part two');
});

test('sound off means no music, and it comes back with the sound', () => {
  sound.setMuted(true);
  music.set(true);
  assert.equal(music.playing, false);
  sound.setMuted(false);
  music.set(true);
  assert.equal(music.playing, true);
  music.set(false);
  assert.equal(music.playing, false);
  music.stop();
});
