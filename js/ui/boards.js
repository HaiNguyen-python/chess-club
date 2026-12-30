// Board views for every game, drawn as one SVG. The app calls render(view) with the whole picture
// (position, selection, highlights) and gets taps back as cell indexes through onTap.
//
// view = { s, flip, selected, targets: [{to, capture}], last: {from, to} | cell, check, win: [cells],
//          hint: {from, to} | cell, anim: {from, to}, cute, canPlay, turn }
import { DEFS, chessPiece, xiangqiPiece, caroMark, disc, checkerPiece } from './pieces.js';
import { COLS as C4C, ROWS as C4R } from '../games/connect4.js';

const NS = 'http://www.w3.org/2000/svg';

/** Geometry per game: size of the drawing and where each cell sits. */
const GEO = {
  chess: { w: 840, h: 840, cols: 8, rows: 8, cell: 100, ox: 20, oy: 20, grid: 'squares' },
  checkers: { w: 840, h: 840, cols: 8, rows: 8, cell: 100, ox: 20, oy: 20, grid: 'squares' },
  xiangqi: { w: 940, h: 1040, cols: 9, rows: 10, cell: 100, ox: 70, oy: 70, grid: 'points' },
  caro: null, // depends on board size
  connect4: { w: 760, h: 760, cols: C4C, rows: C4R, cell: 100, ox: 30, oy: 130, grid: 'squares' },
  oanquan: { w: 1000, h: 470, cols: 5, rows: 2, cell: 132, ox: 170, oy: 95, grid: 'custom' },
};
function geo(gameId, s) {
  if (gameId !== 'caro') return GEO[gameId];
  const n = s.size, cell = 60;
  return { w: n * cell + 40, h: n * cell + 40, cols: n, rows: n, cell, ox: 20, oy: 20, grid: 'squares' };
}

export function createBoard(container, gameId) {
  const wrap = document.createElement('div');
  wrap.className = `board board-${gameId}`;
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'grid');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'board-svg');
  wrap.append(svg);
  container.replaceChildren(wrap);

  let view = null, g = null, cursor = -1, hoverCol = -1;
  const taps = [];

  // Center of cell i in SVG units, after flipping.
  function center(i) {
    if (gameId === 'oanquan') return oqCenter(i);
    const r0 = Math.floor(i / g.cols), c0 = i % g.cols;
    const r = view.flip ? g.rows - 1 - r0 : r0, c = view.flip ? g.cols - 1 - c0 : c0;
    if (g.grid === 'points') return [g.ox + c * g.cell, g.oy + r * g.cell];
    return [g.ox + c * g.cell + g.cell / 2, g.oy + r * g.cell + g.cell / 2];
  }
  // Cell index under an SVG point, or -1.
  function cellAt(x, y) {
    if (g.grid === 'custom') return -1;
    let c, r;
    if (g.grid === 'points') { c = Math.round((x - g.ox) / g.cell); r = Math.round((y - g.oy) / g.cell); }
    else { c = Math.floor((x - g.ox) / g.cell); r = Math.floor((y - g.oy) / g.cell); }
    if (gameId === 'connect4') { if (c < 0 || c >= g.cols) return -1; r = Math.max(0, Math.min(g.rows - 1, r)); }
    if (c < 0 || c >= g.cols || r < 0 || r >= g.rows) return -1;
    if (view.flip) { r = g.rows - 1 - r; c = g.cols - 1 - c; }
    return r * g.cols + c;
  }
  function svgPoint(e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? p.matrixTransform(m.inverse()) : { x: -1, y: -1 };
  }

  svg.addEventListener('click', (e) => {
    if (!view) return;
    // Drawn tap targets (Ô ăn quan squares and arrows) carry their own number.
    const hit = e.target.closest && e.target.closest('[data-tap]');
    if (hit) { cursor = -1; const n = Number(hit.dataset.tap); taps.forEach((f) => f(n)); return; }
    const { x, y } = svgPoint(e);
    const i = cellAt(x, y);
    if (i >= 0) { cursor = -1; taps.forEach((f) => f(i)); }
  });
  svg.addEventListener('pointermove', (e) => {
    if (!view || e.pointerType === 'touch') return;
    const { x, y } = svgPoint(e);
    const i = cellAt(x, y);
    const col = gameId === 'connect4' && i >= 0 ? i % g.cols : gameId === 'caro' ? i : -1;
    if (col !== hoverCol) { hoverCol = col; drawGhost(); }
  });
  svg.addEventListener('pointerleave', () => { hoverCol = -1; drawGhost(); });

  // Keyboard play: arrows move a cursor, Enter or Space taps.
  wrap.addEventListener('keydown', (e) => {
    if (!view) return;
    const dirs = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (dirs[e.key]) {
      e.preventDefault();
      if (cursor < 0) cursor = view.selected >= 0 ? view.selected : Math.floor(g.rows / 2) * g.cols + Math.floor(g.cols / 2);
      let [dr, dc] = dirs[e.key];
      if (view.flip) { dr = -dr; dc = -dc; }
      const r = Math.max(0, Math.min(g.rows - 1, Math.floor(cursor / g.cols) + dr));
      const c = Math.max(0, Math.min(g.cols - 1, (cursor % g.cols) + dc));
      cursor = r * g.cols + c;
      if (gameId === 'connect4') { hoverCol = c; drawGhost(); }
      drawCursor();
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) {
      e.preventDefault();
      taps.forEach((f) => f(cursor));
    } else if (e.key === 'Escape') { cursor = -1; drawCursor(); }
  });

  let ghostLayer = null, cursorLayer = null;
  function drawGhost() {
    if (!ghostLayer) return;
    ghostLayer.innerHTML = '';
    if (!view || !view.canPlay || hoverCol < 0) return;
    if (gameId === 'connect4') {
      const [x] = center(hoverCol);
      ghostLayer.innerHTML = `<g style="transform:translate(${x - 45}px, 20px) scale(.9)" opacity=".75">${disc(view.turn)}</g>`;
    } else if (gameId === 'caro' && view.s.board[hoverCol] < 0) {
      const [x, y] = center(hoverCol);
      const k = g.cell / 100;
      ghostLayer.innerHTML = `<g style="transform:translate(${x - 50 * k}px, ${y - 50 * k}px) scale(${k})" opacity=".3">${caroMark(view.turn)}</g>`;
    }
  }
  function drawCursor() {
    if (!cursorLayer) return;
    if (cursor < 0) { cursorLayer.innerHTML = ''; return; }
    const [x, y] = center(cursor);
    const h = g.grid === 'points' ? 48 : g.cell / 2 - 3;
    cursorLayer.innerHTML = `<rect class="kb-cursor" x="${x - h}" y="${y - h}" width="${h * 2}" height="${h * 2}" rx="12"/>`;
  }

  function render(v) {
    view = v;
    g = geo(gameId, v.s);
    svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
    const parts = [DEFS];
    if (gameId === 'chess') parts.push(chessBoard(v));
    else if (gameId === 'checkers') parts.push(chessBoard(v, (p) => checkerPiece(p), 0.86));
    else if (gameId === 'xiangqi') parts.push(xiangqiBoard(v));
    else if (gameId === 'caro') parts.push(caroBoard(v));
    else if (gameId === 'oanquan') parts.push(oanquanBoard(v));
    else parts.push(connect4Board(v));
    parts.push('<g class="ghost"></g><g class="cursor"></g>');
    svg.innerHTML = parts.join('');
    ghostLayer = svg.querySelector('.ghost');
    cursorLayer = svg.querySelector('.cursor');
    drawGhost();
    drawCursor();
    // Slide the moved piece from its old square.
    const moving = svg.querySelector('[data-anim]');
    if (moving) {
      const to = moving.style.transform;
      moving.style.transition = 'none';
      moving.style.transform = moving.dataset.anim;
      moving.getBoundingClientRect();
      requestAnimationFrame(() => { moving.style.transition = ''; moving.style.transform = to; });
    }
    wrap.setAttribute('aria-label', v.label || '');
  }

  // ---------- Ô ăn quan ----------
  // Bottom row: the player at the bottom (squares 1-5, or 7-11 when flipped), top row the other side.
  function oqSlot(i) {
    const f = view.flip;
    if (i === 0 || i === 6) return { mand: (i === 0) !== f ? 'L' : 'R' };
    let row, col;
    if (i <= 5) { row = 1; col = i - 1; } else { row = 0; col = 11 - i; }
    if (f) { row = 1 - row; col = 4 - col; }
    return { row, col };
  }
  function oqCenter(i) {
    const sl = oqSlot(i);
    if (sl.mand) return [sl.mand === 'L' ? 105 : 895, 235];
    return [g.ox + sl.col * g.cell + g.cell / 2, g.oy + sl.row * 140 + 70];
  }
  // Pebbles placed in a loose spiral, with steady positions so they do not jump between frames.
  function pebbles(i, n, cx, cy, spread) {
    const out = [];
    const shown = Math.min(n, 24);
    for (let k = 0; k < shown; k++) {
      const a = k * 2.4 + i, r = Math.min(spread, 9 + 7.2 * Math.sqrt(k));
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.9;
      out.push(`<ellipse class="peb peb${(k + i) % 5}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="10" ry="8.6"/><ellipse class="peb-hi" cx="${(x - 3).toFixed(1)}" cy="${(y - 3).toFixed(1)}" rx="3.6" ry="2.2"/>`);
    }
    return out.join('');
  }
  function oanquanBoard(v) {
    const st = v.frame || v.s;
    const out = [`<rect class="frame oq-frame" x="0" y="0" width="${g.w}" height="${g.h}" rx="40"/>`,
      `<rect class="frame-grain grain" x="0" y="0" width="${g.w}" height="${g.h}" rx="40" filter="url(#grain)"/>`,
      `<path class="oq-mat" d="M170 95 H830 A140 140 0 0 1 830 375 H170 A140 140 0 0 1 170 95 Z"/>`,
      `<path class="mat-grain grain" d="M170 95 H830 A140 140 0 0 1 830 375 H170 A140 140 0 0 1 170 95 Z" filter="url(#grain)"/>`];
    // Squares
    const mine = v.turn === 0 ? [1, 2, 3, 4, 5] : [7, 8, 9, 10, 11];
    for (let i = 0; i < 12; i++) {
      const [cx, cy] = oqCenter(i);
      const sl = oqSlot(i);
      const n = st.small[i], big = st.big[i];
      const active = v.frame && v.frame.at === i;
      const selected = v.selected === i;
      const hinted = v.hint && v.hint.c === i;
      const lastSq = v.last && v.last.cell === i;
      const canTap = v.canPlay && mine.includes(i) && n > 0;
      let shape;
      if (sl.mand) {
        const left = sl.mand === 'L';
        shape = `<path class="oq-sq oq-mand${active ? ' hot' : ''}" d="${left ? 'M170 99 A136 136 0 0 0 170 371 Z' : 'M830 99 A136 136 0 0 1 830 371 Z'}"/>`;
      } else {
        const x = g.ox + sl.col * g.cell, y = g.oy + sl.row * 140;
        shape = `<rect class="oq-sq${sl.row === 1 ? ' near' : ' far'}${active ? ' hot' : ''}${selected ? ' sel' : ''}${hinted ? ' hint' : ''}${lastSq ? ' last' : ''}${canTap ? ' can' : ''}" x="${x + 5}" y="${y + 5}" width="${g.cell - 10}" height="130" rx="22"/>`;
      }
      out.push(`<g${canTap ? ` data-tap="${i}" class="tap"` : ''}>${shape}`);
      if (big) {
        out.push(`<g class="oq-big"><ellipse cx="${cx}" cy="${cy - 18}" rx="40" ry="32" fill="url(#gBig)" stroke="#123a26" stroke-width="2.5"/><ellipse cx="${cx - 12}" cy="${cy - 31}" rx="13" ry="6" fill="#fff" opacity=".45"/></g>`);
        out.push(pebbles(i, n, cx, cy + 50, 34));
      } else out.push(pebbles(i, n, cx, cy, sl.mand ? 44 : 46));
      const total = n + (big ? 10 : 0);
      out.push(`<text class="oq-count${total ? '' : ' zero'}" x="${sl.mand ? cx : cx + 46}" y="${sl.mand ? cy - 84 : cy + 56}" text-anchor="middle">${total}</text>`);
      out.push('</g>');
      if (active && v.frame.hand > 0) out.push(`<g class="oq-hand"><circle cx="${cx}" cy="${cy - 62}" r="22"/><text x="${cx}" y="${cy - 55}" text-anchor="middle">${v.frame.hand}</text></g>`);
      if (active && v.frame.kind === 'capture') out.push(`<circle class="oq-cap" cx="${cx}" cy="${cy}" r="62"/>`);
    }
    // Direction arrows for the chosen square. Along the bottom row, going right is +1; along the top row it is -1.
    // A tap on an arrow sends 100 + square * 2 + (direction +1 ? 1 : 0).
    const dirOf = (sq, right) => ((oqSlot(sq).row === 1) === right ? 1 : -1);
    if (v.selected >= 0 && v.canPlay) {
      const [cx, cy] = oqCenter(v.selected);
      const ay = oqSlot(v.selected).row === 1 ? cy + 92 : cy - 92;
      const code = (right) => 100 + v.selected * 2 + (dirOf(v.selected, right) === 1 ? 1 : 0);
      // The see-through box makes the arrow easy to hit with a finger on a small phone.
      const arrow = (right) => { const d = right ? 1 : -1, ax = cx + 54 * d; return `<g data-tap="${code(right)}" class="tap"><rect x="${cx + (right ? 0 : -112)}" y="${ay - 50}" width="112" height="100" fill="transparent"/><circle cx="${ax}" cy="${ay}" r="42"/><path d="M${ax - 13 * d} ${ay - 17} L${ax + 17 * d} ${ay} L${ax - 13 * d} ${ay + 17} Z"/></g>`; };
      out.push(`<g class="oq-arrows">${arrow(false)}${arrow(true)}</g>`);
    }
    if (v.hint && v.hint.c >= 0) {
      const [cx, cy] = oqCenter(v.hint.c);
      const right = dirOf(v.hint.c, true) === v.hint.d;
      out.push(`<path class="oq-hint-arrow" d="M${cx + (right ? 20 : -20)} ${cy - 70} l${right ? 30 : -30} 0 m${right ? -12 : 12} -12 l${right ? 12 : -12} 12 l${right ? -12 : 12} 12"/>`);
    }
    return out.join('');
  }

  // ---------- Chess ----------
  function chessBoard(v, drawPiece = (p) => chessPiece(p, v.cute), pieceScale = 0.94) {
    const stone = !!wrap.closest('.theme-arena'); // the stone board is one shared picture
    const out = [`<rect class="frame" x="0" y="0" width="${g.w}" height="${g.h}" rx="18"/>`,
      ...(stone ? ['<rect class="stone-rim" x="8" y="8" width="824" height="824" rx="10"/><use href="#ar-stone"/>'] : [`<rect class="frame-grain grain" x="0" y="0" width="${g.w}" height="${g.h}" rx="18" filter="url(#grain)"/>`])];
    const last = v.last || {};
    for (let i = 0; i < 64; i++) {
      const [x, y] = center(i);
      const light = (Math.floor(i / 8) + (i % 8)) % 2 === 0;
      if (!stone) out.push(`<rect class="sq ${light ? 'sq-l' : 'sq-d'}" x="${x - 50}" y="${y - 50}" width="100" height="100"/>`);
      if (i === last.from || i === last.to) out.push(`<rect class="sq-last" x="${x - 50}" y="${y - 50}" width="100" height="100"/>`);
      if (i === v.selected) out.push(`<rect class="sq-sel" x="${x - 50}" y="${y - 50}" width="100" height="100"/>`);
      if (v.hint && (i === v.hint.from || i === v.hint.to)) out.push(`<rect class="sq-hint" x="${x - 46}" y="${y - 46}" width="92" height="92" rx="14"/>`);
      if (i === v.check) out.push(`<circle class="sq-check" cx="${x}" cy="${y}" r="48"/>`);
    }
    // Wood grain over the squares and a thin inlay line around them.
    if (!stone) out.push(`<rect class="sq-grain grain" x="${g.ox}" y="${g.oy}" width="800" height="800" filter="url(#grain)"/>`,
      `<rect class="inlay" x="${g.ox - 4}" y="${g.oy - 4}" width="808" height="808" rx="2"/>`);
    out.push(coordsChess(v));
    out.push(pieceLayer(v, drawPiece, pieceScale));
    out.push(targetLayer(v, 50));
    return out.join('');
  }
  function coordsChess(v) {
    const out = ['<g class="coords">'];
    for (let k = 0; k < 8; k++) {
      const fileIdx = v.flip ? 7 - k : k, rankNum = v.flip ? k + 1 : 8 - k;
      const light = (k + 7) % 2 === 0;
      out.push(`<text x="${g.ox + k * 100 + 92}" y="${g.oy + 793}" class="${light ? 'on-l' : 'on-d'}" text-anchor="end">${'abcdefgh'[fileIdx]}</text>`);
      out.push(`<text x="${g.ox + 6}" y="${g.oy + k * 100 + 22}" class="${k % 2 === 0 ? 'on-l' : 'on-d'}">${rankNum}</text>`);
    }
    return out.join('') + '</g>';
  }

  // ---------- Xiangqi ----------
  function xiangqiBoard(v) {
    const { ox, oy, cell } = g;
    const X = (c) => ox + c * cell, Y = (r) => oy + r * cell;
    const out = [`<rect class="frame xq-frame" x="0" y="0" width="${g.w}" height="${g.h}" rx="22"/>`,
      `<rect class="frame-grain grain" x="0" y="0" width="${g.w}" height="${g.h}" rx="22" filter="url(#grain)"/>`,
      `<rect class="xq-paper" x="${ox - 34}" y="${oy - 34}" width="${8 * cell + 68}" height="${9 * cell + 68}" rx="14"/>`,
      `<svg class="xq-ink" x="${ox - 34}" y="${oy - 34}" width="${8 * cell + 68}" height="${9 * cell + 68}"><use href="#ar-paper"/></svg>`, '<g class="xq-lines">'];
    out.push(`<rect x="${X(0)}" y="${Y(0)}" width="${8 * cell}" height="${9 * cell}" fill="none" stroke-width="5"/>`);
    for (let r = 1; r < 9; r++) out.push(`<line x1="${X(0)}" y1="${Y(r)}" x2="${X(8)}" y2="${Y(r)}"/>`);
    for (let c = 1; c < 8; c++) {
      out.push(`<line x1="${X(c)}" y1="${Y(0)}" x2="${X(c)}" y2="${Y(4)}"/>`, `<line x1="${X(c)}" y1="${Y(5)}" x2="${X(c)}" y2="${Y(9)}"/>`);
    }
    for (const [r1, r2] of [[0, 2], [7, 9]]) {
      out.push(`<line x1="${X(3)}" y1="${Y(r1)}" x2="${X(5)}" y2="${Y(r2)}"/>`, `<line x1="${X(5)}" y1="${Y(r1)}" x2="${X(3)}" y2="${Y(r2)}"/>`);
    }
    // Small corner marks where cannons and soldiers start.
    const marks = [[2, 1], [2, 7], [7, 1], [7, 7], [3, 0], [3, 2], [3, 4], [3, 6], [3, 8], [6, 0], [6, 2], [6, 4], [6, 6], [6, 8]];
    for (const [r, c] of marks) {
      const x = X(c), y = Y(r), d = 8, l = 16;
      for (const sx of [-1, 1]) {
        if ((c === 0 && sx < 0) || (c === 8 && sx > 0)) continue;
        for (const sy of [-1, 1]) out.push(`<path d="M${x + sx * d} ${y + sy * (d + l)} V${y + sy * d} H${x + sx * (d + l)}" fill="none" stroke-width="3"/>`);
      }
    }
    out.push('</g>');
    out.push(`<text class="xq-river" x="${X(2)}" y="${Y(4.5)}" text-anchor="middle" dominant-baseline="central">楚 河</text>`);
    out.push(`<text class="xq-river" x="${X(6)}" y="${Y(4.5)}" text-anchor="middle" dominant-baseline="central">漢 界</text>`);
    out.push(`<path class="xq-wave" d="M${X(0) + 10} ${Y(4.5) + 30} q 25 -14 50 0 t 50 0 t 50 0 M${X(8) - 160} ${Y(4.5) - 30} q 25 -14 50 0 t 50 0 t 50 0"/>`);
    const last = v.last || {};
    for (const i of [last.from, last.to]) if (i >= 0) { const [x, y] = center(i); out.push(`<circle class="pt-last" cx="${x}" cy="${y}" r="47"/>`); }
    if (v.hint) for (const i of [v.hint.from, v.hint.to]) { const [x, y] = center(i); out.push(`<circle class="pt-hint" cx="${x}" cy="${y}" r="50"/>`); }
    if (v.check >= 0) { const [x, y] = center(v.check); out.push(`<circle class="sq-check" cx="${x}" cy="${y}" r="56"/>`); }
    if (v.selected >= 0) { const [x, y] = center(v.selected); out.push(`<circle class="pt-sel" cx="${x}" cy="${y}" r="52"/>`); }
    out.push(pieceLayer(v, (p) => xiangqiPiece(p), 0.9));
    out.push(targetLayer(v, 0));
    return out.join('');
  }

  // ---------- Caro ----------
  function caroBoard(v) {
    const { ox, oy, cell, cols } = g, n = cols, size = n * cell;
    const out = [`<rect class="frame caro-frame" x="0" y="0" width="${g.w}" height="${g.h}" rx="16"/>`,
      `<rect class="frame-grain grain" x="0" y="0" width="${g.w}" height="${g.h}" rx="16" filter="url(#grain)"/>`,
      `<rect class="caro-paper" x="${ox}" y="${oy}" width="${size}" height="${size}" rx="6"/>`,
      `<svg class="caro-slab" x="${ox}" y="${oy}" width="${size}" height="${size}" viewBox="0 0 900 900" preserveAspectRatio="none"><use href="#ar-slab"/></svg>`, '<g class="caro-lines">'];
    for (let k = 1; k < n; k++) {
      out.push(`<line x1="${ox}" y1="${oy + k * cell}" x2="${ox + size}" y2="${oy + k * cell}"/>`, `<line x1="${ox + k * cell}" y1="${oy}" x2="${ox + k * cell}" y2="${oy + size}"/>`);
    }
    out.push('</g>');
    const k = cell / 100;
    const lastCell = typeof v.last === 'number' ? v.last : -1;
    if (typeof v.hint === 'number') { const [x, y] = center(v.hint); out.push(`<rect class="sq-hint" x="${x - cell / 2 + 3}" y="${y - cell / 2 + 3}" width="${cell - 6}" height="${cell - 6}" rx="10"/>`); }
    for (let i = 0; i < v.s.board.length; i++) {
      const p = v.s.board[i];
      if (p < 0) continue;
      const [x, y] = center(i);
      if (i === lastCell) out.push(`<rect class="caro-last" x="${x - cell / 2 + 2}" y="${y - cell / 2 + 2}" width="${cell - 4}" height="${cell - 4}" rx="8"/>`);
      out.push(`<g class="${i === lastCell ? 'pop-in' : ''}" style="transform:translate(${x - 50 * k}px, ${y - 50 * k}px) scale(${k})">${caroMark(p)}</g>`);
    }
    if (v.win && v.win.length) out.push(winLine(v.win));
    return out.join('');
  }

  // ---------- Connect Four ----------
  function connect4Board(v) {
    const { ox, oy, cell, cols, rows } = g;
    const out = [`<rect class="frame c4-frame-bg" x="0" y="0" width="${g.w}" height="${g.h}" rx="30"/>`];
    // Discs sit behind the frame; the newest one drops in.
    const lastCell = typeof v.last === 'number' ? v.last : -1;
    out.push('<g class="c4-discs">');
    for (let i = 0; i < v.s.board.length; i++) {
      const p = v.s.board[i];
      if (p < 0) continue;
      const [x, y] = center(i);
      const fall = i === lastCell ? ` c4-drop" style="--fall:${-(y - 20)}px;transform:translate(${x - 45}px, ${y - 45}px) scale(.9)` : `" style="transform:translate(${x - 45}px, ${y - 45}px) scale(.9)`;
      out.push(`<g class="c4-wrap${fall}">${disc(p)}</g>`);
    }
    out.push('</g>');
    const holes = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) holes.push(`<circle cx="${ox + c * cell + 50}" cy="${oy + r * cell + 50}" r="40" fill="#000"/>`);
    out.push(`<mask id="c4holes"><rect x="0" y="0" width="${g.w}" height="${g.h}" fill="#fff"/>${holes.join('')}</mask>`);
    out.push(`<rect class="c4-frame" x="${ox - 14}" y="${oy - 14}" width="${cols * cell + 28}" height="${rows * cell + 28}" rx="28" mask="url(#c4holes)"/>`);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(`<circle class="c4-rim" cx="${ox + c * cell + 50}" cy="${oy + r * cell + 50}" r="41"/>`);
    out.push(`<rect class="c4-foot" x="${ox - 30}" y="${oy + rows * cell + 6}" width="${cols * cell + 60}" height="18" rx="9"/>`);
    if (typeof v.hint === 'number') { const [x] = center(v.hint); out.push(`<path class="c4-arrow" d="M${x - 22} 72 L${x} 104 L${x + 22} 72 Z"/>`); }
    if (v.win && v.win.length) out.push(winLine(v.win));
    return out.join('');
  }

  // ---------- Shared layers ----------
  function pieceLayer(v, draw, scale) {
    const out = ['<g class="pieces">'];
    const half = 50 * scale;
    for (let i = 0; i < v.s.board.length; i++) {
      const p = v.s.board[i];
      if (!p) continue;
      const [x, y] = center(i);
      const anim = v.anim && v.anim.to === i ? (() => { const [fx, fy] = center(v.anim.from); return ` data-anim="translate(${fx - half}px, ${fy - half}px) scale(${scale})"`; })() : '';
      const lift = i === v.selected ? ' lifted' : '';
      out.push(`<g class="pc-wrap${lift}" data-i="${i}"${anim} style="transform:translate(${x - half}px, ${y - half}px) scale(${scale})">${draw(p)}</g>`);
    }
    return out.join('') + '</g>';
  }
  function targetLayer(v, pad) {
    if (!v.targets || !v.targets.length) return '';
    const out = ['<g class="targets">'];
    for (const t of v.targets) {
      const [x, y] = center(t.to);
      out.push(t.capture ? `<circle class="tgt-cap" cx="${x}" cy="${y}" r="${pad ? 44 : 50}"/>` : `<circle class="tgt-dot" cx="${x}" cy="${y}" r="15"/>`);
    }
    return out.join('') + '</g>';
  }
  function winLine(cells) {
    const pts = cells.map(center).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [a, b] = [pts[0], pts[pts.length - 1]];
    return `<line class="win-line" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line class="win-line-glow" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  }

  /** Screen position of a cell (for sparkles). */
  function point(i) {
    if (!g || i < 0) return null;
    const [x, y] = center(i);
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = svg.createSVGPoint(); p.x = x; p.y = y;
    const q = p.matrixTransform(m);
    return { x: q.x, y: q.y };
  }

  /** Width of one cell on the screen, in the board's own pixels. */
  const unit = () => (g ? (g.cell / g.w) * (wrap.offsetWidth || 1) : 0);

  return { el: wrap, render, point, unit, onTap: (f) => taps.push(f), focus: () => wrap.focus() };
}
