// Battle effects drawn on a canvas over the board: slashes, pieces breaking into real fragments, lightning
// for a check, a slow finish for checkmate, fire along a winning line. "Calm effects" keeps them short.
import { calm } from './fx.js';
import { DEFS } from './pieces.js';

const HOT = { core: '#fff1c9', mid: '#ff8a2b', deep: '#d93a0c', spark: ['#ffd38a', '#ff9a3c', '#ff5a12', '#ffb347'] };
const COLD = { core: '#ffffff', mid: '#7fdcff', deep: '#1f86b8', spark: ['#ffffff', '#bff0ff', '#7fdcff', '#4db8e8'] };
export const tone = (hot) => (hot ? HOT : COLD);
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (t) => 1 - (1 - t) ** 3;
const PAD = 0.2; // the canvas is larger than the board, so sparks can fly past its edge

// ---------- Soft light blobs, painted once ----------
const blobs = {};
function blob(color) {
  if (blobs[color]) return blobs[color];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalAlpha = 0.9; x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (blobs[color] = c);
}

// ---------- One stage per board ----------
const stages = new WeakMap();
function stageOf(board) {
  let s = stages.get(board);
  if (s) return s;
  const cv = document.createElement('canvas');
  cv.className = 'bfx-canvas';
  cv.setAttribute('aria-hidden', 'true');
  board.el.append(cv);
  s = { board, cv, c: cv.getContext('2d'), acts: [], parts: [], running: false, w: 0, h: 0 };
  stages.set(board, s);
  return s;
}
function fit(s) {
  const r = s.board.el.getBoundingClientRect();
  const w = s.board.el.offsetWidth || r.width, h = s.board.el.offsetHeight || r.height;
  const d = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.5 : 2);
  const W = Math.round(w * (1 + PAD * 2) * d), H = Math.round(h * (1 + PAD * 2) * d);
  if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; }
  s.w = w; s.h = h; s.d = d; s.scale = r.width / w || 1;
  return r;
}
/** Center of a cell in the board's own pixels, and the size of one square. */
function spot(s, cell) {
  const r = fit(s);
  const p = s.board.point(cell);
  if (!p) return null;
  return { x: (p.x - r.left) / s.scale, y: (p.y - r.top) / s.scale };
}
function play(s, act) {
  act.t0 = performance.now() + (act.delay || 0);
  s.acts.push(act);
  if (!s.running) { s.running = true; s.last = performance.now(); requestAnimationFrame((n) => frame(s, n)); }
}
function frame(s, now) {
  const { c, d } = s;
  const dt = Math.min(40, now - s.last) / 16.67; s.last = now;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, s.cv.width, s.cv.height);
  if (!s.board.el.isConnected) { s.running = false; s.acts = []; s.parts = []; return; }
  c.setTransform(d, 0, 0, d, s.w * PAD * d, s.h * PAD * d);
  s.acts = s.acts.filter((a) => {
    if (now < a.t0) return true;
    const t = (now - a.t0) / a.dur;
    if (!a.begun) { a.begun = true; if (a.begin) a.begin(); }
    if (t >= 1) { if (a.end) a.end(); return false; }
    if (a.draw) { c.save(); a.draw(c, t); c.restore(); }
    return true;
  });
  s.parts = s.parts.filter((p) => (p.life -= dt) > 0);
  for (const p of s.parts) {
    p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const k = Math.min(1, p.life / (p.max * 0.6));
    c.save();
    if (p.img) {
      c.globalAlpha = k; c.translate(p.x, p.y); c.rotate(p.rot += p.vr * dt);
      const q = 0.55 + 0.45 * k; c.drawImage(p.img, -p.w * q / 2, -p.h * q / 2, p.w * q, p.h * q);
    } else if (p.streak) {
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.strokeStyle = p.color; c.lineWidth = p.size; c.lineCap = 'round';
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4); c.stroke();
    } else {
      c.globalCompositeOperation = p.dust ? 'source-over' : 'lighter'; c.globalAlpha = k * (p.dust ? 0.22 : 1);
      const z = p.size * (p.dust ? 2.2 - k : 0.5 + k * 0.5);
      c.drawImage(blob(p.color), p.x - z, p.y - z, z * 2, z * 2);
    }
    c.restore();
  }
  if (s.acts.length || s.parts.length) requestAnimationFrame((n) => frame(s, n));
  else { s.running = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.cv.width, s.cv.height); }
}

// ---------- Building blocks ----------
function burst(s, x, y, unit, pal, n, power = 1) {
  const count = Math.round(n * (innerWidth < 800 ? 0.6 : 1));
  for (let k = 0; k < count; k++) {
    const a = rnd(0, Math.PI * 2), v = rnd(0.02, 0.095) * unit * power;
    const life = rnd(22, 58);
    s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - unit * 0.012, g: unit * 0.0014, drag: 0.955, life, max: life, size: rnd(0.012, 0.03) * unit, color: pal.spark[k % 4], streak: k % 3 !== 0 });
  }
}
/** Embers float up, frost drifts down. */
function drift(s, x, y, unit, hot, n, spread = 0.5) {
  const pal = tone(hot);
  for (let k = 0; k < n; k++) {
    const life = rnd(40, 95);
    s.parts.push({ x: x + rnd(-spread, spread) * unit, y: y + rnd(-spread, spread) * unit, vx: rnd(-0.006, 0.006) * unit, vy: (hot ? -1 : 0.5) * rnd(0.004, 0.018) * unit, g: hot ? -0.0002 * unit : 0.0002 * unit, drag: 0.99, life, max: life, size: rnd(0.02, 0.055) * unit, color: pal.spark[k % 4] });
  }
}
function ring(s, x, y, r0, r1, pal, { dur = 480, delay = 0, width = 0.07 } = {}) {
  play(s, { dur, delay, draw(c, t) {
    const e = ease(t), r = r0 + (r1 - r0) * e;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - t) ** 1.4;
    c.lineWidth = Math.max(1, r1 * width * (1 - e)); c.strokeStyle = pal.mid; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    c.lineWidth *= 0.4; c.strokeStyle = pal.core; c.stroke();
  } });
}
function flash(s, x, y, r, pal, { dur = 260, delay = 0 } = {}) {
  play(s, { dur, delay, draw(c, t) {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - t;
    const q = r * (0.6 + ease(t) * 0.7);
    c.drawImage(blob(pal.mid), x - q, y - q, q * 2, q * 2);
    c.drawImage(blob(pal.core), x - q * 0.55, y - q * 0.55, q * 1.1, q * 1.1);
  } });
}
/** A mark that stays on the stone for a moment: cracks and a glow. */
function scorch(s, x, y, unit, pal, delay) {
  const cracks = Array.from({ length: 7 }, (_, k) => {
    let a = (k / 7) * Math.PI * 2 + rnd(-0.3, 0.3), px = 0, py = 0; const pts = [[0, 0]];
    for (let j = 0; j < 3; j++) { a += rnd(-0.6, 0.6); const l = unit * rnd(0.1, 0.19); px += Math.cos(a) * l; py += Math.sin(a) * l; pts.push([px, py]); }
    return pts;
  });
  play(s, { dur: 1500, delay, draw(c, t) {
    c.translate(x, y); c.globalAlpha = (1 - t) ** 1.2; c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [w, col] of [[unit * 0.055, pal.deep], [unit * 0.02, pal.core]]) {
      c.lineWidth = w; c.strokeStyle = col; c.beginPath();
      for (const p of cracks) { c.moveTo(0, 0); for (const [a, b] of p.slice(1)) c.lineTo(a, b); }
      c.stroke();
    }
  } });
}
function trail(s, a, b, unit, pal, dur, delay = 0) {
  play(s, { dur: dur + 260, delay, draw(c, t) {
    const head = Math.min(1, (t * (dur + 260)) / dur), tail = Math.max(0, (t * (dur + 260) - 170) / dur);
    const L = (k) => [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
    const [hx, hy] = L(ease(head)), [tx, ty] = L(ease(Math.min(1, tail)));
    const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
    c.globalCompositeOperation = 'lighter';
    for (const [w, col, al] of [[0.3, pal.deep, 0.55], [0.15, pal.mid, 0.8], [0.05, pal.core, 1]]) {
      const ox = Math.cos(ang) * w * unit, oy = Math.sin(ang) * w * unit;
      c.globalAlpha = al * (1 - t * 0.5); c.fillStyle = col;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx + ox, hy + oy); c.lineTo(hx - ox, hy - oy); c.closePath(); c.fill();
    }
  } });
}
/** A forked bolt between two points, redrawn several times so it crackles. */
function bolt(s, a, b, unit, pal, { dur = 620, delay = 0 } = {}) {
  let path = null, forks = [], stamp = -1;
  const make = () => {
    const n = Math.max(5, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (unit * 0.28)));
    const nx = -(b.y - a.y), ny = b.x - a.x, len = Math.hypot(nx, ny) || 1;
    path = []; forks = [];
    for (let k = 0; k <= n; k++) {
      const q = k / n, off = k === 0 || k === n ? 0 : rnd(-0.22, 0.22) * unit;
      const p = [a.x + (b.x - a.x) * q + (nx / len) * off, a.y + (b.y - a.y) * q + (ny / len) * off];
      path.push(p);
      if (k > 0 && k < n && Math.random() < 0.45) forks.push([p, [p[0] + rnd(-0.5, 0.5) * unit, p[1] + rnd(-0.5, 0.5) * unit]]);
    }
  };
  play(s, { dur, delay, draw(c, t) {
    const k = Math.floor(t * 9);
    if (k !== stamp) { stamp = k; make(); }
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    const fade = t < 0.7 ? (stamp % 3 === 2 ? 0.45 : 1) : (1 - t) / 0.3;
    for (const [w, col, al] of [[0.17, pal.deep, 0.5], [0.075, pal.mid, 0.9], [0.028, '#fff', 1]]) {
      c.lineWidth = w * unit; c.strokeStyle = col; c.globalAlpha = al * fade;
      c.beginPath(); path.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
      c.lineWidth *= 0.5; c.beginPath(); for (const [p, q] of forks) { c.moveTo(...p); c.lineTo(...q); } c.stroke();
    }
  } });
}

// ---------- Breaking a piece into fragments ----------
const pics = new Map();
/** A piece drawing as a picture: a file for the painted set, the SVG itself for the others. */
function picture(src) {
  if (pics.has(src)) return pics.get(src);
  const p = new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => ok(null);
    im.src = src.startsWith('art/') ? src : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${DEFS}${src}</svg>`)}`;
  });
  pics.set(src, p);
  if (pics.size > 60) pics.delete(pics.keys().next().value);
  return p;
}
function shards(im, size, n = 5) {
  const out = [], P = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
    const e = (v) => v === 0 || v === n;
    P.push([(c + (e(c) ? 0 : rnd(-0.34, 0.34))) / n, (r + (e(r) ? 0 : rnd(-0.34, 0.34))) / n]);
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const q = [P[r * (n + 1) + c], P[r * (n + 1) + c + 1], P[(r + 1) * (n + 1) + c + 1], P[(r + 1) * (n + 1) + c]];
    const x0 = Math.min(...q.map((p) => p[0])), x1 = Math.max(...q.map((p) => p[0])), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1]));
    const cv = document.createElement('canvas'), k = 2;
    cv.width = Math.max(2, Math.ceil((x1 - x0) * size * k)); cv.height = Math.max(2, Math.ceil((y1 - y0) * size * k));
    const g = cv.getContext('2d');
    g.scale(k, k); g.translate(-x0 * size, -y0 * size);
    g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0] * size, p[1] * size) : g.moveTo(p[0] * size, p[1] * size))); g.closePath(); g.clip();
    g.drawImage(im, 0, 0, size, size);
    out.push({ cv, dx: (x0 + x1) / 2 - 0.5, dy: (y0 + y1) / 2 - 0.5, w: (x1 - x0) * size, h: (y1 - y0) * size });
  }
  return out;
}
function shatter(s, im, x, y, size, dir, power = 1) {
  for (const f of shards(im, size)) {
    const life = rnd(38, 74), v = size * 0.055 * power;
    s.parts.push({ img: f.cv, w: f.w, h: f.h, x: x + f.dx * size, y: y + f.dy * size, rot: 0, vr: rnd(-0.16, 0.16),
      vx: f.dx * v * 2.4 + dir.x * rnd(0.3, 1.1) * v + rnd(-0.2, 0.2) * v, vy: f.dy * v * 1.6 + dir.y * rnd(0.3, 1.1) * v - rnd(0.2, 1) * v, g: size * 0.0042, drag: 0.985, life, max: life });
  }
}

// ---------- DOM helpers: the board's shake and the banner ----------
function shake(board, cls = 'shake-sm') {
  if (calm()) return;
  board.el.classList.remove('shake-sm', 'shake-lg');
  void board.el.offsetWidth;
  board.el.classList.add(cls);
  setTimeout(() => board.el.classList.remove(cls), 520);
}
function banner(board, text, sub, cls, life) {
  board.el.querySelectorAll('.bfx-banner').forEach((e) => e.remove());
  const d = document.createElement('div');
  d.className = `bfx-banner ${cls}`;
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<span class="cut"></span><strong>${text}</strong>${sub ? `<small>${sub}</small>` : ''}`;
  d.style.setProperty('--life', `${life}ms`);
  board.el.append(d);
  setTimeout(() => d.remove(), life);
}

export const SLIDE = 210; // how long a piece slides before it lands

/**
 * A piece was taken on `cell` by a piece that came from `from`. The victim stands until the attacker
 * lands, then breaks apart. `art` is its picture (a file, or SVG code), `hot` the attacker's element,
 * `victimHot` the victim's; `big` is for a queen or a rook.
 */
export async function captureFx(board, cell, { from = -1, art, hot = true, victimHot = !hot, big = false, unit = 0, delay = 0 } = {}) {
  const s = stageOf(board);
  const p = spot(s, cell);
  if (!p) return;
  const u = unit || s.w / 9;
  const a = from >= 0 ? spot(s, from) : null;
  const pal = tone(hot), vp = tone(victimHot);
  const im = art ? await picture(art) : null;
  if (calm()) { ring(s, p.x, p.y, u * 0.2, u * 0.7, pal, { dur: 400 }); return; }
  const wait = delay + (a ? SLIDE : 0);
  const len = a ? Math.hypot(p.x - a.x, p.y - a.y) || 1 : 1;
  const dir = a ? { x: (p.x - a.x) / len, y: (p.y - a.y) / len } : { x: 0, y: 0 };
  if (a) {
    trail(s, a, p, u, pal, SLIDE, delay);
    if (im) play(s, { dur: SLIDE, delay, draw(c) { c.drawImage(im, p.x - u * 0.47, p.y - u * 0.47, u * 0.94, u * 0.94); } });
  }
  play(s, { dur: 1, delay: wait, begin() {
    if (im) shatter(s, im, p.x, p.y, u * 0.94, dir, big ? 1.35 : 1);
    burst(s, p.x, p.y, u, vp, big ? 70 : 40, big ? 1.4 : 1);
    burst(s, p.x, p.y, u, pal, big ? 30 : 18, 1.2);
    drift(s, p.x, p.y, u, victimHot, big ? 26 : 14);
    shake(board, big ? 'shake-lg' : 'shake-sm');
  } });
  flash(s, p.x, p.y, u * (big ? 1.5 : 1.05), pal, { delay: wait });
  ring(s, p.x, p.y, u * 0.2, u * (big ? 1.9 : 1.25), pal, { delay: wait });
  if (big) ring(s, p.x, p.y, u * 0.2, u * 2.8, vp, { delay: wait + 90, dur: 620 });
  scorch(s, p.x, p.y, u, pal, wait);
}

/** A quiet move: a little dust where the piece lands. */
export function landFx(board, cell, { hot = true, unit = 0, delay = SLIDE } = {}) {
  if (calm()) return;
  const s = stageOf(board), p = spot(s, cell);
  if (!p) return;
  const u = unit || s.w / 9, pal = tone(hot);
  play(s, { dur: 1, delay, begin() {
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, life = rnd(14, 26);
      s.parts.push({ x: p.x + Math.cos(a) * u * 0.3, y: p.y + u * 0.3 + Math.sin(a) * u * 0.1, vx: Math.cos(a) * u * 0.016, vy: Math.sin(a) * u * 0.006, g: 0, drag: 0.93, life, max: life, size: u * 0.09, color: '#b9b2a6', dust: true });
    }
    drift(s, p.x, p.y + u * 0.2, u, hot, 5, 0.28);
  } });
  ring(s, p.x, p.y, u * 0.25, u * 0.62, pal, { delay, dur: 300, width: 0.05 });
}

/** The king on `kingCell` is attacked: lightning runs to it and a sigil burns around it. */
export function checkFx(board, fromCell, kingCell, { hot = true, unit = 0, delay = SLIDE } = {}) {
  const s = stageOf(board), k = spot(s, kingCell);
  if (!k) return;
  const u = unit || s.w / 9, pal = tone(hot);
  setTimeout(() => { if (board.el.isConnected) banner(board, 'Check', '', hot ? 'hot' : 'cold', 1000); }, delay);
  if (calm()) { ring(s, k.x, k.y, u * 0.3, u * 0.9, pal, { delay, dur: 600 }); return; }
  const f = fromCell >= 0 ? spot(s, fromCell) : null;
  if (f) bolt(s, f, k, u, pal, { delay });
  flash(s, k.x, k.y, u * 1.1, pal, { delay: delay + 40 });
  play(s, { dur: 1, delay: delay + 40, begin() { burst(s, k.x, k.y, u, pal, 34); shake(board); } });
  sigil(s, k, u, pal, delay, 1300);
}
function sigil(s, k, u, pal, delay, dur) {
  play(s, { dur, delay, draw(c, t) {
    c.translate(k.x, k.y); c.rotate(t * 1.6); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, t * 6) * Math.min(1, (1 - t) * 3); c.strokeStyle = pal.mid; c.lineWidth = u * 0.045;
    const r = u * (0.95 - 0.28 * ease(Math.min(1, t * 2.4)));
    for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(0, 0, r, q * Math.PI / 2 + 0.22, (q + 1) * Math.PI / 2 - 0.22); c.stroke(); }
    c.fillStyle = pal.core;
    for (let q = 0; q < 4; q++) { c.save(); c.rotate(q * Math.PI / 2); c.beginPath(); c.moveTo(r + u * 0.13, 0); c.lineTo(r - u * 0.05, -u * 0.07); c.lineTo(r - u * 0.05, u * 0.07); c.fill(); c.restore(); }
  } });
}

/** Checkmate: the light goes down, the board leans in, the king cracks and shatters. */
export async function mateFx(board, fromCell, kingCell, { hot = true, art, unit = 0, delay = SLIDE } = {}) {
  const s = stageOf(board), k = spot(s, kingCell);
  if (!k) return;
  const u = unit || s.w / 9, pal = tone(hot), vp = tone(!hot);
  const im = art ? await picture(art) : null;
  if (!board.el.isConnected) return;
  if (calm()) { banner(board, 'Checkmate', '', `mate ${hot ? 'hot' : 'cold'}`, 1400); return; }
  const f = fromCell >= 0 ? spot(s, fromCell) : null;
  board.el.style.transformOrigin = `${(k.x / s.w) * 100}% ${(k.y / s.h) * 100}%`;
  setTimeout(() => board.el.classList.add('lean-in'), delay);
  setTimeout(() => board.el.classList.remove('lean-in'), delay + 1750);
  play(s, { dur: 2500, delay, draw(c, t) {
    const al = Math.min(1, t * 7) * Math.min(1, (1 - t) * 4) * 0.82;
    const g = c.createRadialGradient(k.x, k.y, u * 0.6, k.x, k.y, u * 3.4);
    g.addColorStop(0, 'rgba(6,5,8,0)'); g.addColorStop(1, `rgba(6,5,8,${al})`);
    c.fillStyle = g; c.fillRect(0, 0, s.w, s.h);
  } });
  if (f) { bolt(s, f, k, u, pal, { delay, dur: 520 }); bolt(s, f, k, u, pal, { delay: delay + 480, dur: 420 }); }
  sigil(s, k, u, pal, delay, 1000);
  const boom = delay + 880;
  const el = board.el.querySelector(`[data-i="${kingCell}"]`);
  if (im) {
    play(s, { dur: boom - delay, delay, begin() { if (el) el.style.opacity = 0; }, draw(c, t) {
      // The king trembles harder and harder while light leaks through its cracks.
      const q = t * t * u * 0.05, x = k.x + rnd(-q, q), y = k.y + rnd(-q, q), z = u * 0.94;
      c.translate(x, y); c.rotate(rnd(-1, 1) * t * 0.05);
      c.drawImage(im, -z / 2, -z / 2, z, z);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = t * t * 0.9;
      c.drawImage(blob(pal.mid), -z * 0.45, -z * 0.5, z * 0.9, z);
    } });
    play(s, { dur: 1, delay: boom, begin() { for (let q = 0; q < 2; q++) shatter(s, im, k.x, k.y, u * 0.94, { x: 0, y: -0.5 }, 1.5 + q * 0.7); } });
  }
  flash(s, k.x, k.y, u * 2.6, pal, { delay: boom, dur: 420 });
  play(s, { dur: 1, delay: boom, begin() { burst(s, k.x, k.y, u, vp, 110, 1.9); burst(s, k.x, k.y, u, pal, 60, 1.5); drift(s, k.x, k.y, u, hot, 46, 1.6); shake(board, 'shake-lg'); } });
  ring(s, k.x, k.y, u * 0.3, u * 2.4, pal, { delay: boom });
  ring(s, k.x, k.y, u * 0.3, u * 4.6, vp, { delay: boom + 110, dur: 850 });
  setTimeout(() => { if (board.el.isConnected) banner(board, 'Checkmate', '', `mate ${hot ? 'hot' : 'cold'}`, 1700); }, boom + 60);
}

/** A pawn (or a draught) is crowned: a column of light. */
export function crownFx(board, cell, { hot = true, unit = 0, delay = SLIDE } = {}) {
  const s = stageOf(board), p = spot(s, cell);
  if (!p) return;
  const u = unit || s.w / 9, pal = tone(hot);
  if (calm()) { ring(s, p.x, p.y, u * 0.2, u * 0.8, pal, { delay }); return; }
  play(s, { dur: 950, delay, begin() { burst(s, p.x, p.y, u, pal, 50, 1.2); }, draw(c, t) {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, t * 8) * (1 - t);
    const w = u * (0.5 - 0.35 * t), top = p.y - u * 3.4 * ease(Math.min(1, t * 3));
    for (const [q, col] of [[1, pal.deep], [0.6, pal.mid], [0.22, '#fff']]) {
      const g = c.createLinearGradient(0, p.y + u * 0.3, 0, top); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(p.x - w * q, top, w * q * 2, p.y + u * 0.35 - top);
    }
  } });
  ring(s, p.x, p.y, u * 0.2, u * 1.5, pal, { delay });
  for (let k = 0; k < 3; k++) play(s, { dur: 1, delay: delay + k * 160, begin() { drift(s, p.x, p.y, u, true, 10, 0.4); } });
}

/** Castling: a wall of light closes around the king and the rook. */
export function castleFx(board, a, b, { hot = true, unit = 0, delay = SLIDE } = {}) {
  if (calm()) return;
  const s = stageOf(board), p = spot(s, a), q = spot(s, b);
  if (!p || !q) return;
  const u = unit || s.w / 9, pal = tone(hot);
  const x = Math.min(p.x, q.x) - u * 0.52, w = Math.abs(p.x - q.x) + u * 1.04;
  play(s, { dur: 800, delay, draw(c, t) {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, t * 6) * (1 - t);
    c.strokeStyle = pal.mid; c.lineWidth = u * 0.07; c.setLineDash([w * 0.3 * (1 - t) + 1, 0]);
    c.strokeRect(x, p.y - u * 0.52, w, u * 1.04); c.lineWidth = u * 0.02; c.strokeStyle = pal.core; c.strokeRect(x, p.y - u * 0.52, w, u * 1.04);
  } });
  landFx(board, a, { hot, unit, delay }); landFx(board, b, { hot, unit, delay });
}

/** A winning row (gomoku, Connect Four): fire or frost runs from the first mark to the last. */
export function lineFx(board, cells, { hot = true, unit = 0, delay = 150 } = {}) {
  const s = stageOf(board);
  const pts = cells.map((c) => spot(s, c)).filter(Boolean).sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 2) return;
  const u = unit || s.w / 9, pal = tone(hot), a = pts[0], b = pts[pts.length - 1];
  if (calm()) return;
  pts.forEach((p, k) => {
    const d = delay + (k / (pts.length - 1)) * 520;
    flash(s, p.x, p.y, u * 0.95, pal, { delay: d, dur: 420 });
    ring(s, p.x, p.y, u * 0.2, u * 1.1, pal, { delay: d });
    play(s, { dur: 1, delay: d, begin() { burst(s, p.x, p.y, u, pal, 26); drift(s, p.x, p.y, u, hot, 8); } });
  });
  bolt(s, a, b, u * 0.8, pal, { delay: delay + 520, dur: 700 });
  setTimeout(() => shake(board, 'shake-lg'), delay + 520);
}

/** A mark or a disc lands: a short spark. */
export function sparkFx(board, cell, { hot = true, unit = 0, delay = 0 } = {}) {
  if (calm()) return;
  const s = stageOf(board), p = spot(s, cell);
  if (!p) return;
  const u = unit || s.w / 9, pal = tone(hot);
  play(s, { dur: 1, delay, begin() { burst(s, p.x, p.y, u, pal, 14, 0.8); } });
  ring(s, p.x, p.y, u * 0.2, u * 0.8, pal, { delay, dur: 340 });
}
