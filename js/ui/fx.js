// Confetti and sparkles on one full-screen canvas. Respects the "calm effects" setting.
let canvas = null, c2 = null, parts = [], running = false;

export const calm = () => {
  try { const v = localStorage.getItem('gc.calm'); if (v !== null) return v === '1'; } catch { /* ignore */ }
  return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
};

function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'fx-layer';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  c2 = canvas.getContext('2d');
  const size = () => { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; };
  size();
  addEventListener('resize', size);
}

const COLORS = ['#ff5d8f', '#ffd23f', '#3ddc97', '#4cc9f0', '#9b5de5', '#ff8c42'];

function loop() {
  if (!parts.length) { running = false; c2.clearRect(0, 0, canvas.width, canvas.height); return; }
  running = true;
  c2.clearRect(0, 0, canvas.width, canvas.height);
  const d = devicePixelRatio;
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    c2.save();
    c2.globalAlpha = Math.min(1, p.life / 30);
    c2.translate(p.x * d, p.y * d); c2.rotate(p.rot);
    c2.fillStyle = p.color;
    if (p.star) { c2.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 3 : 7) * d; c2.lineTo(Math.cos((k * Math.PI) / 5) * r, Math.sin((k * Math.PI) / 5) * r); } c2.fill(); }
    else c2.fillRect(-4 * d, -2.5 * d, 8 * d, 5 * d);
    c2.restore();
  }
  requestAnimationFrame(loop);
}

export function confetti(n = 140) {
  ensure();
  const count = calm() ? Math.round(n / 4) : n;
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    parts.push({
      x: fromLeft ? 0 : innerWidth, y: innerHeight * 0.75,
      vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 9), vy: -10 - Math.random() * 9, g: 0.32,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 120 + Math.random() * 60,
      color: COLORS[i % COLORS.length], star: i % 5 === 0,
    });
  }
  if (!running) loop();
}

/** A small burst of stars at a screen point (a captured piece). */
export function sparkle(x, y, n = 16) {
  if (calm()) return;
  ensure();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    parts.push({ x, y, vx: Math.cos(a) * (2 + Math.random() * 3), vy: Math.sin(a) * (2 + Math.random() * 3) - 1, g: 0.08, rot: 0, vr: 0.2, life: 40 + Math.random() * 20, color: COLORS[i % COLORS.length], star: true });
  }
  if (!running) loop();
}
