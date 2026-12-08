// Xiangqi (Cờ tướng): full rules. Board 9 files x 10 ranks, index = row * 9 + col.
// Row 0 is black's back rank (top of the screen), row 9 is red's back rank (bottom). Red moves first.
// Red pieces upper case, black lower case: K general (帥/將), A advisor (仕/士), E elephant (相/象),
// H horse (傌/馬), R chariot (俥/車), C cannon (炮/砲), P soldier (兵/卒). Side 0 = red, side 1 = black.
// A side with no legal move loses (checkmate or stalemate). Moves: { from, to }.

export const COLS = 9, ROWS = 10;
const at = (r, c) => r * COLS + c;
const rc = (i) => [Math.floor(i / COLS), i % COLS];
const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
const sideOf = (p) => (!p ? -1 : p === p.toUpperCase() ? 0 : 1);
const inPalace = (r, c, side) => c >= 3 && c <= 5 && (side === 0 ? r >= 7 : r <= 2);
const ownHalf = (r, side) => (side === 0 ? r >= 5 : r <= 4);

export const START = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR r';

export function fromText(text = START) {
  const [rows, turn] = text.trim().split(/\s+/);
  const board = new Array(COLS * ROWS).fill('');
  let i = 0;
  for (const ch of rows) {
    if (ch === '/') continue;
    if (/\d/.test(ch)) i += Number(ch); else board[i++] = ch;
  }
  return { board, turn: turn === 'b' ? 1 : 0, history: [], keys: [], quiet: 0 };
}

export function toText(s) {
  let out = '';
  for (let r = 0; r < ROWS; r++) {
    let e = 0;
    for (let c = 0; c < COLS; c++) {
      const p = s.board[at(r, c)];
      if (!p) e++; else { if (e) { out += e; e = 0; } out += p; }
    }
    if (e) out += e;
    if (r < ROWS - 1) out += '/';
  }
  return `${out} ${s.turn ? 'b' : 'r'}`;
}

function pseudoMoves(s) {
  const b = s.board, me = s.turn, out = [];
  const add = (from, r, c) => {
    if (!inside(r, c)) return;
    const to = at(r, c);
    if (sideOf(b[to]) !== me) out.push({ from, to });
  };
  for (let i = 0; i < b.length; i++) {
    const p = b[i];
    if (!p || sideOf(p) !== me) continue;
    const [r, c] = rc(i);
    switch (p.toLowerCase()) {
      case 'k':
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inPalace(r + dr, c + dc, me)) add(i, r + dr, c + dc);
        break;
      case 'a':
        for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (inPalace(r + dr, c + dc, me)) add(i, r + dr, c + dc);
        break;
      case 'e':
        for (const [dr, dc] of [[2, 2], [2, -2], [-2, 2], [-2, -2]]) {
          const nr = r + dr, nc = c + dc;
          if (inside(nr, nc) && ownHalf(nr, me) && !b[at(r + dr / 2, c + dc / 2)]) add(i, nr, nc);
        }
        break;
      case 'h':
        for (const [dr, dc, lr, lc] of [[-2, -1, -1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [2, 1, 1, 0], [-1, -2, 0, -1], [1, -2, 0, -1], [-1, 2, 0, 1], [1, 2, 0, 1]]) {
          if (inside(r + dr, c + dc) && !b[at(r + lr, c + lc)]) add(i, r + dr, c + dc);
        }
        break;
      case 'r':
      case 'c': {
        const cannon = p.toLowerCase() === 'c';
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let nr = r + dr, nc = c + dc, jumped = false;
          while (inside(nr, nc)) {
            const q = b[at(nr, nc)];
            if (!cannon) {
              if (q) { if (sideOf(q) !== me) out.push({ from: i, to: at(nr, nc) }); break; }
              out.push({ from: i, to: at(nr, nc) });
            } else if (!jumped) {
              if (q) jumped = true; else out.push({ from: i, to: at(nr, nc) });
            } else if (q) {
              if (sideOf(q) !== me) out.push({ from: i, to: at(nr, nc) });
              break;
            }
            nr += dr; nc += dc;
          }
        }
        break;
      }
      case 'p': {
        const fwd = me === 0 ? -1 : 1;
        add(i, r + fwd, c);
        if (!ownHalf(r, me)) { add(i, r, c - 1); add(i, r, c + 1); }
        break;
      }
    }
  }
  return out;
}

/** True when side's general is attacked (including the two generals facing each other on an open file). */
export function inCheck(s, side = s.turn) {
  const b = s.board;
  const k = b.indexOf(side === 0 ? 'K' : 'k');
  if (k < 0) return true;
  const [r, c] = rc(k);
  const enemy = 1 - side;
  const is = (i, t) => b[i] && sideOf(b[i]) === enemy && b[i].toLowerCase() === t;
  // Chariots, cannons and the facing general along files and ranks.
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let nr = r + dr, nc = c + dc, screens = 0;
    while (inside(nr, nc)) {
      const i = at(nr, nc);
      if (b[i]) {
        if (screens === 0 && (is(i, 'r') || (dc === 0 && is(i, 'k')))) return true;
        if (screens === 1 && is(i, 'c')) return true;
        screens++;
        if (screens > 1) break;
      }
      nr += dr; nc += dc;
    }
  }
  // Horses: a horse at (r+dr, c+dc) attacks the general when its leg square (next to the horse, towards the general) is empty.
  for (const [dr, dc, lr, lc] of [[-2, -1, -1, -1], [-2, 1, -1, 1], [2, -1, 1, -1], [2, 1, 1, 1], [-1, -2, -1, -1], [1, -2, 1, -1], [-1, 2, -1, 1], [1, 2, 1, 1]]) {
    const hr = r + dr, hc = c + dc;
    if (inside(hr, hc) && is(at(hr, hc), 'h') && !b[at(r + lr, c + lc)]) return true;
  }
  // Soldiers: an enemy soldier attacks forward (towards us) and, once across the river, sideways.
  const towardsUs = enemy === 0 ? 1 : -1; // red soldiers stand below and move up
  if (inside(r + towardsUs, c) && is(at(r + towardsUs, c), 'p')) return true;
  for (const dc of [-1, 1]) if (inside(r, c + dc) && is(at(r, c + dc), 'p')) return true; // generals are always across the river from enemy soldiers
  return false;
}

export function make(s, m) {
  const u = { m, captured: s.board[m.to], quiet: s.quiet };
  s.board[m.to] = s.board[m.from];
  s.board[m.from] = '';
  s.quiet = u.captured ? 0 : s.quiet + 1;
  s.turn = 1 - s.turn;
  return u;
}
export function unmake(s, u) {
  s.turn = 1 - s.turn;
  s.board[u.m.from] = s.board[u.m.to];
  s.board[u.m.to] = u.captured;
  s.quiet = u.quiet;
}

export function legalMoves(s) {
  const me = s.turn, out = [];
  for (const m of pseudoMoves(s)) { const u = make(s, m); if (!inCheck(s, me)) out.push(m); unmake(s, u); }
  return out;
}

export function perft(s, d) {
  if (!d) return 1;
  let n = 0;
  for (const m of legalMoves(s)) { const u = make(s, m); n += perft(s, d - 1); unmake(s, u); }
  return n;
}

export function result(s, moves = legalMoves(s)) {
  if (!moves.length) return { winner: 1 - s.turn, reason: inCheck(s) ? 'checkmate' : 'stalemate' };
  // Neither side can attack any more: only generals, advisors and elephants left.
  if (!s.board.some((p) => p && 'rhcp'.includes(p.toLowerCase()))) return { winner: null, reason: 'material' };
  if (s.quiet >= 120) return { winner: null, reason: 'fifty' };
  const key = toText(s);
  if (s.keys.filter((k) => k === key).length >= 3) return { winner: null, reason: 'repetition' };
  return null;
}

// Simple notation for the move list: piece letter + from + to, e.g. "C h2-e2" style using files a-i and ranks 0-9 from red's side.
export const squareName = (i) => { const [r, c] = rc(i); return 'abcdefghi'[c] + (9 - r); };
export function note(s, m) {
  const p = s.board[m.from];
  return GLYPH[p] + ' ' + squareName(m.from) + (s.board[m.to] ? 'x' : '-') + squareName(m.to);
}
export const GLYPH = { K: '帥', A: '仕', E: '相', H: '傌', R: '俥', C: '炮', P: '兵', k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' };

const VALUE = { k: 0, a: 20, e: 20, h: 40, r: 90, c: 45, p: 10 };
/** Score from the side to move's point of view (in tenths of a pawn x10). */
export function evaluate(s) {
  let score = 0;
  for (let i = 0; i < s.board.length; i++) {
    const p = s.board[i];
    if (!p) continue;
    const t = p.toLowerCase(), side = sideOf(p);
    const [r, c] = rc(i);
    let v = VALUE[t] * 10;
    const adv = side === 0 ? 9 - r : r; // how far forward
    if (t === 'p') v += adv >= 5 ? 60 + (4 - Math.abs(c - 4)) * 8 + (adv >= 7 && adv <= 8 ? 20 : 0) : 0;
    if (t === 'h' || t === 'c') v += (4 - Math.abs(c - 4)) * 3 + Math.min(adv, 6) * 4;
    if (t === 'r') v += Math.min(adv, 6) * 5;
    score += side === 0 ? v : -v;
  }
  return s.turn === 0 ? score : -score;
}

const same = (a, b) => a.from === b.from && a.to === b.to;
export const xiangqi = {
  id: 'xiangqi',
  players: 2,
  create(options = {}) { const s = fromText(options.position || START); s.keys.push(toText(s)); return s; },
  clone: (s) => ({ ...s, board: s.board.slice(), history: s.history.slice(), keys: s.keys.slice() }),
  turn: (s) => s.turn,
  moves: legalMoves,
  play(s, m) {
    const legal = legalMoves(s).find((x) => same(x, m));
    if (!legal) return false;
    const n = note(s, legal);
    const u = make(s, legal);
    s.history.push({ u, note: n });
    s.keys.push(toText(s));
    return true;
  },
  undo(s) { const h = s.history.pop(); if (!h) return false; s.keys.pop(); unmake(s, h.u); return true; },
  result,
  make, unmake, evaluate,
  isCapture: (s, m) => !!s.board[m.to],
  captureValue: (s, m) => (VALUE[(s.board[m.to] || 'p').toLowerCase()] || 0) * 10 - (VALUE[s.board[m.from].toLowerCase()] || 0),
  key: toText,
  inCheck,
  sameMove: same,
  encode: (m) => ({ from: m.from, to: m.to }),
};
