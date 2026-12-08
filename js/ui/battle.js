// Battle effects drawn over a board: a capture burst, a "Check!" strike and a "Checkmate" finish.
// Everything is HTML/CSS on top of the board and removes itself; the "calm effects" setting makes it short.
import { calm } from './fx.js';

/** Position of a screen point inside the board, in percent. */
function local(board, pt) {
  const r = board.el.getBoundingClientRect();
  return { x: ((pt.x - r.left) / r.width) * 100, y: ((pt.y - r.top) / r.height) * 100, w: r.width };
}
function layer(board, cls, life) {
  const d = document.createElement('div');
  d.className = `bfx ${cls}`;
  d.setAttribute('aria-hidden', 'true');
  board.el.append(d);
  setTimeout(() => d.remove(), calm() ? Math.min(life, 700) : life);
  return d;
}
function shake(board, cls = 'shake-sm') {
  if (calm()) return;
  board.el.classList.remove('shake-sm', 'shake-lg');
  void board.el.offsetWidth;
  board.el.classList.add(cls);
  setTimeout(() => board.el.classList.remove(cls), 500);
}

/**
 * A piece was taken on `cell`: a flash, a shock ring, flying shards and the old piece breaking apart.
 * `pieceSvg` is the captured piece's drawing (100 x 100), `tint` the color of its side.
 */
export function captureFx(board, cell, pieceSvg, tint = '#e8cf96') {
  const pt = board.point(cell);
  if (!pt) return;
  const p = local(board, pt);
  const d = layer(board, 'bfx-cap', 1100);
  d.style.left = `${p.x}%`; d.style.top = `${p.y}%`;
  d.style.setProperty('--tint', tint);
  d.style.setProperty('--sz', `${Math.max(36, p.w / 9)}px`);
  const shards = Array.from({ length: 14 }, (_, k) => {
    const a = (k / 14) * 360 + (k % 3) * 9, dist = 46 + (k % 4) * 16;
    return `<i style="--a:${a}deg;--d:${dist}px;--r:${(k * 47) % 360}deg"></i>`;
  }).join('');
  d.innerHTML = `<b class="flash"></b><b class="ring"></b><b class="ring r2"></b>${shards}
    <svg class="ghost" viewBox="0 0 100 100"><g class="half h1"><clipPath id="cl${cell}a"><rect x="0" y="0" width="51" height="100"/></clipPath><g clip-path="url(#cl${cell}a)">${pieceSvg}</g></g>
      <g class="half h2"><clipPath id="cl${cell}b"><rect x="49" y="0" width="51" height="100"/></clipPath><g clip-path="url(#cl${cell}b)">${pieceSvg}</g></g></svg>`;
  shake(board);
}

/** The king on `kingCell` is attacked from `fromCell`: a strike line, a red pulse and a "CHECK!" banner. */
export function checkFx(board, fromCell, kingCell, mate = false) {
  const k = board.point(kingCell);
  if (!k) return;
  const pk = local(board, k);
  const f = fromCell >= 0 ? board.point(fromCell) : null;
  if (f) {
    const pf = local(board, f);
    const beam = layer(board, 'bfx-beam', 1300);
    beam.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${pf.x}" y1="${pf.y}" x2="${pk.x}" y2="${pk.y}"/><line class="core" x1="${pf.x}" y1="${pf.y}" x2="${pk.x}" y2="${pk.y}"/></svg>`;
  }
  const pulse = layer(board, 'bfx-king', mate ? 2600 : 1600);
  pulse.style.left = `${pk.x}%`; pulse.style.top = `${pk.y}%`;
  pulse.style.setProperty('--sz', `${Math.max(40, pk.w / 8)}px`);
  pulse.innerHTML = '<b></b><b class="b2"></b><b class="b3"></b>';
  const banner = layer(board, `bfx-banner${mate ? ' mate' : ''}`, mate ? 2600 : 1500);
  banner.innerHTML = mate
    ? '<span class="cracks"></span><strong>CHECKMATE</strong><small>The king has fallen</small>'
    : '<strong>CHECK!</strong>';
  shake(board, mate ? 'shake-lg' : 'shake-sm');
}
