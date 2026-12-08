// Sounds made in the browser (no audio files): soft wooden clicks, a capture pop, a check chime and a fanfare.
let ac = null, muted = false;
try { muted = localStorage.getItem('gc.muted') === '1'; } catch { /* storage blocked */ }

function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function tone(freq, dur, { type = 'sine', vol = 0.15, delay = 0, slide = 0 } = {}) {
  const a = ctx();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

// A short burst of filtered noise: the crack of a piece being taken.
function noise(dur, { vol = 0.2, delay = 0, freq = 1800 } = {}) {
  const a = ctx();
  if (!a || muted) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sound = {
  get muted() { return muted; },
  setMuted(on) { muted = !!on; try { localStorage.setItem('gc.muted', muted ? '1' : '0'); } catch { /* ignore */ } },
  unlock() { ctx(); },
  pick() { tone(660, 0.06, { type: 'triangle', vol: 0.08 }); },
  move() { tone(220, 0.08, { type: 'triangle', vol: 0.2, slide: -60 }); tone(440, 0.05, { type: 'sine', vol: 0.05, delay: 0.01 }); },
  capture() { tone(520, 0.12, { type: 'square', vol: 0.06, slide: 400 }); tone(180, 0.12, { type: 'triangle', vol: 0.2, slide: -80, delay: 0.02 }); },
  smash() { noise(0.25, { vol: 0.35, freq: 2200 }); tone(90, 0.3, { type: 'sine', vol: 0.25, slide: -40 }); },
  check() { tone(196, 0.35, { type: 'sawtooth', vol: 0.05, slide: -30 });  tone(880, 0.15, { vol: 0.12 }); tone(1175, 0.2, { vol: 0.1, delay: 0.12 }); },
  drop() { tone(300, 0.18, { type: 'triangle', vol: 0.18, slide: -150 }); },
  wrong() { tone(200, 0.15, { type: 'sawtooth', vol: 0.05, slide: -40 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.14, delay: i * 0.11 })); tone(1319, 0.5, { vol: 0.1, delay: 0.46 }); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.1, delay: i * 0.16 })); },
  pop() { tone(900, 0.07, { vol: 0.08, slide: 300 }); },
};
