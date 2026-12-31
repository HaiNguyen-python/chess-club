// Sounds made in the browser (no audio files): soft wooden clicks, a capture pop, a check chime and a fanfare.
let ac = null, muted = false;
try { muted = localStorage.getItem('gc.muted') === '1'; } catch { /* storage blocked */ }

function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

/** The one audio context of the site (the background music uses it too). */
export const audioContext = () => ctx();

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
  // A heavy hit, then small fragments ticking away.
  smash() {
    noise(0.18, { vol: 0.5, freq: 900 }); noise(0.45, { vol: 0.28, freq: 3400, delay: 0.02 });
    tone(110, 0.34, { type: 'sine', vol: 0.4, slide: -70 });
    [0.12, 0.17, 0.24, 0.33].forEach((d, i) => tone(2100 + i * 370, 0.05, { type: 'triangle', vol: 0.035, delay: d }));
  },
  // A crack of thunder with a low warning note.
  check() { noise(0.09, { vol: 0.45, freq: 5200 }); noise(0.6, { vol: 0.3, freq: 320, delay: 0.05 }); tone(147, 0.5, { type: 'sawtooth', vol: 0.06 }); tone(220, 0.45, { type: 'triangle', vol: 0.12, delay: 0.04 }); },
  // Checkmate: thunder, a rising tremble, and the king breaking.
  mate() {
    this.check();
    tone(70, 0.95, { type: 'sawtooth', vol: 0.08, slide: 150, delay: 0.25 }); noise(0.9, { vol: 0.14, freq: 700, delay: 0.3 });
    noise(0.3, { vol: 0.6, freq: 700, delay: 1.12 }); noise(1.1, { vol: 0.32, freq: 3800, delay: 1.14 }); tone(82, 0.9, { type: 'sine', vol: 0.5, slide: -45, delay: 1.12 });
    [1.2, 1.29, 1.4, 1.54, 1.7].forEach((d, i) => tone(1700 + i * 420, 0.07, { type: 'triangle', vol: 0.04, delay: d }));
  },
  drop() { tone(300, 0.18, { type: 'triangle', vol: 0.18, slide: -150 }); },
  wrong() { tone(200, 0.15, { type: 'sawtooth', vol: 0.05, slide: -40 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.14, delay: i * 0.11 })); tone(1319, 0.5, { vol: 0.1, delay: 0.46 }); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.1, delay: i * 0.16 })); },
  pop() { tone(900, 0.07, { vol: 0.08, slide: 300 }); },
};
