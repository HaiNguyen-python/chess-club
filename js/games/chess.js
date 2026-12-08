// Chess (Cờ vua): full rules. Board index 0-63, a8 = 0, h8 = 7, a1 = 56, h1 = 63.
// White pieces are upper case (PNBRQK), black lower case. Side 0 = white, side 1 = black.
// Moves: { from, to, promo?, flag? } where flag is 'ep' (en passant), 'k' / 'q' (castling) or '2' (pawn double step).

const N = -8, S = 8, E = 1, W = -1;
const KNIGHT = [-17, -15, -10, -6, 6, 10, 15, 17];
const KING = [-9, -8, -7, -1, 1, 7, 8, 9];
const DIAG = [-9, -7, 7, 9];
const ORTHO = [-8, -1, 1, 8];
const file = (i) => i & 7;
const rank = (i) => 7 - (i >> 3); // 0 = rank 1
const onBoard = (i) => i >= 0 && i < 64;
// A step from i in direction d stays on the board without wrapping to the other edge.
function step(i, d) {
  const j = i + d;
  if (!onBoard(j)) return -1;
  if (Math.abs(file(j) - file(i)) > 2) return -1;
  return j;
}
const isWhite = (p) => p && p === p.toUpperCase();
const sideOf = (p) => (!p ? -1 : isWhite(p) ? 0 : 1);

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function squareName(i) { return 'abcdefgh'[file(i)] + (rank(i) + 1); }
export function squareIndex(name) { return (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]); }

export function fromFen(fen = START_FEN) {
  const [placement, turn, castle, ep, half, full] = fen.trim().split(/\s+/);
  const board = new Array(64).fill('');
  let i = 0;
  for (const ch of placement) {
    if (ch === '/') continue;
    if (/\d/.test(ch)) i += Number(ch);
    else board[i++] = ch;
  }
  return {
    board,
    turn: turn === 'b' ? 1 : 0,
    castle: { K: castle.includes('K'), Q: castle.includes('Q'), k: castle.includes('k'), q: castle.includes('q') },
    ep: ep && ep !== '-' ? squareIndex(ep) : -1,
    half: Number(half) || 0,
    full: Number(full) || 1,
    history: [],
    keys: [],
  };
}

export function toFen(s) {
  let out = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = s.board[r * 8 + f];
      if (!p) empty++;
      else { if (empty) { out += empty; empty = 0; } out += p; }
    }
    if (empty) out += empty;
    if (r < 7) out += '/';
  }
  const c = (s.castle.K ? 'K' : '') + (s.castle.Q ? 'Q' : '') + (s.castle.k ? 'k' : '') + (s.castle.q ? 'q' : '');
  return `${out} ${s.turn ? 'b' : 'w'} ${c || '-'} ${s.ep >= 0 ? squareName(s.ep) : '-'} ${s.half} ${s.full}`;
}

/** Position key for repetition (board, side, castling, en passant). */
export function positionKey(s) { return toFen(s).split(' ').slice(0, 4).join(' '); }

export function attacked(s, sq, by) {
  const b = s.board;
  // Pawns
  const pawn = by === 0 ? 'P' : 'p';
  const pawnFrom = by === 0 ? [7, 9] : [-7, -9]; // a white pawn attacks up (towards index - 7 / - 9)
  for (const d of pawnFrom) { const j = step(sq, d); if (j >= 0 && b[j] === pawn) return true; }
  const knight = by === 0 ? 'N' : 'n';
  for (const d of KNIGHT) { const j = step(sq, d); if (j >= 0 && b[j] === knight) return true; }
  const king = by === 0 ? 'K' : 'k';
  for (const d of KING) { const j = step(sq, d); if (j >= 0 && b[j] === king) return true; }
  const [bishop, rook, queen] = by === 0 ? ['B', 'R', 'Q'] : ['b', 'r', 'q'];
  for (const d of DIAG) {
    let j = step(sq, d);
    while (j >= 0) { const p = b[j]; if (p) { if (p === bishop || p === queen) return true; break; } j = step(j, d); }
  }
  for (const d of ORTHO) {
    let j = step(sq, d);
    while (j >= 0) { const p = b[j]; if (p) { if (p === rook || p === queen) return true; break; } j = step(j, d); }
  }
  return false;
}

export function kingSquare(s, side) { return s.board.indexOf(side === 0 ? 'K' : 'k'); }
export function inCheck(s, side = s.turn) { const k = kingSquare(s, side); return k >= 0 && attacked(s, k, 1 - side); }

function pseudoMoves(s) {
  const moves = [];
  const b = s.board, me = s.turn;
  const push = (from, to, flag) => moves.push(flag ? { from, to, flag } : { from, to });
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p || sideOf(p) !== me) continue;
    const t = p.toLowerCase();
    if (t === 'p') {
      const fwd = me === 0 ? N : S;
      const startRank = me === 0 ? 1 : 6, lastRank = me === 0 ? 7 : 0;
      const one = i + fwd;
      const addPawn = (to, flag) => {
        if (rank(to) === lastRank) for (const promo of ['q', 'r', 'b', 'n']) moves.push({ from: i, to, promo });
        else push(i, to, flag);
      };
      if (onBoard(one) && !b[one]) {
        addPawn(one);
        const two = one + fwd;
        if (rank(i) === startRank && !b[two]) push(i, two, '2');
      }
      for (const d of me === 0 ? [-9, -7] : [7, 9]) {
        const j = step(i, d);
        if (j < 0) continue;
        if (b[j] && sideOf(b[j]) !== me) addPawn(j);
        else if (j === s.ep) push(i, j, 'ep');
      }
    } else if (t === 'n' || t === 'k') {
      for (const d of t === 'n' ? KNIGHT : KING) {
        const j = step(i, d);
        if (j >= 0 && sideOf(b[j]) !== me) push(i, j);
      }
      if (t === 'k') {
        const home = me === 0 ? 60 : 4;
        if (i === home && !attacked(s, i, 1 - me)) {
          const [ks, qs, rook] = me === 0 ? ['K', 'Q', 'R'] : ['k', 'q', 'r'];
          if (s.castle[ks] && !b[i + 1] && !b[i + 2] && b[i + 3] === rook && !attacked(s, i + 1, 1 - me) && !attacked(s, i + 2, 1 - me)) push(i, i + 2, 'k');
          if (s.castle[qs] && !b[i - 1] && !b[i - 2] && !b[i - 3] && b[i - 4] === rook && !attacked(s, i - 1, 1 - me) && !attacked(s, i - 2, 1 - me)) push(i, i - 2, 'q');
        }
      }
    } else {
      const dirs = t === 'b' ? DIAG : t === 'r' ? ORTHO : [...DIAG, ...ORTHO];
      for (const d of dirs) {
        let j = step(i, d);
        while (j >= 0) {
          if (b[j]) { if (sideOf(b[j]) !== me) push(i, j); break; }
          push(i, j);
          j = step(j, d);
        }
      }
    }
  }
  return moves;
}

/** Plays a move on s (mutating) and returns what is needed to take it back. */
export function make(s, m) {
  const b = s.board;
  const undo = { m, captured: b[m.to], castle: { ...s.castle }, ep: s.ep, half: s.half, full: s.full };
  const p = b[m.from];
  b[m.to] = m.promo ? (s.turn === 0 ? m.promo.toUpperCase() : m.promo.toLowerCase()) : p;
  b[m.from] = '';
  if (m.flag === 'ep') { const cap = m.to + (s.turn === 0 ? S : N); undo.captured = b[cap]; undo.epSquare = cap; b[cap] = ''; }
  if (m.flag === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
  if (m.flag === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
  s.ep = m.flag === '2' ? (m.from + m.to) / 2 : -1;
  if (p === 'K') { s.castle.K = false; s.castle.Q = false; }
  if (p === 'k') { s.castle.k = false; s.castle.q = false; }
  for (const sq of [m.from, m.to]) {
    if (sq === 63) s.castle.K = false;
    if (sq === 56) s.castle.Q = false;
    if (sq === 7) s.castle.k = false;
    if (sq === 0) s.castle.q = false;
  }
  s.half = p.toLowerCase() === 'p' || undo.captured ? 0 : s.half + 1;
  if (s.turn === 1) s.full++;
  s.turn = 1 - s.turn;
  return undo;
}

export function unmake(s, u) {
  const b = s.board, m = u.m;
  s.turn = 1 - s.turn;
  const moved = b[m.to];
  b[m.from] = m.promo ? (s.turn === 0 ? 'P' : 'p') : moved;
  b[m.to] = m.flag === 'ep' ? '' : u.captured;
  if (m.flag === 'ep') b[u.epSquare] = u.captured;
  if (m.flag === 'k') { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = ''; }
  if (m.flag === 'q') { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = ''; }
  s.castle = u.castle; s.ep = u.ep; s.half = u.half; s.full = u.full;
}

export function legalMoves(s) {
  const out = [];
  const me = s.turn;
  for (const m of pseudoMoves(s)) {
    const u = make(s, m);
    if (!inCheck(s, me)) out.push(m);
    unmake(s, u);
  }
  return out;
}

export function perft(s, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(s)) { const u = make(s, m); n += perft(s, depth - 1); unmake(s, u); }
  return n;
}

function insufficient(b) {
  const pieces = b.filter((p) => p && p.toLowerCase() !== 'k');
  if (!pieces.length) return true;
  if (pieces.length === 1 && 'bn'.includes(pieces[0].toLowerCase())) return true;
  // Only bishops, all on squares of one colour.
  if (pieces.every((p) => p.toLowerCase() === 'b')) {
    const colours = new Set();
    b.forEach((p, i) => { if (p && p.toLowerCase() === 'b') colours.add((file(i) + rank(i)) % 2); });
    return colours.size === 1;
  }
  return false;
}

/** null while the game goes on; otherwise { winner: 0 | 1 | null, reason }. */
export function result(s, moves = legalMoves(s)) {
  if (!moves.length) return inCheck(s) ? { winner: 1 - s.turn, reason: 'checkmate' } : { winner: null, reason: 'stalemate' };
  if (s.half >= 100) return { winner: null, reason: 'fifty' };
  if (insufficient(s.board)) return { winner: null, reason: 'material' };
  const key = positionKey(s);
  if (s.keys.filter((k) => k === key).length >= 3) return { winner: null, reason: 'repetition' };
  return null;
}

/** Standard algebraic notation for a legal move in position s. */
export function san(s, m) {
  const p = s.board[m.from];
  if (m.flag === 'k') return 'O-O' + suffix(s, m);
  if (m.flag === 'q') return 'O-O-O' + suffix(s, m);
  const t = p.toUpperCase();
  const capture = !!s.board[m.to] || m.flag === 'ep';
  let out = '';
  if (t === 'P') out = (capture ? 'abcdefgh'[file(m.from)] + 'x' : '') + squareName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
  else {
    const others = legalMoves(s).filter((o) => o.to === m.to && o.from !== m.from && s.board[o.from] === p);
    let dis = '';
    if (others.length) {
      if (others.every((o) => file(o.from) !== file(m.from))) dis = 'abcdefgh'[file(m.from)];
      else if (others.every((o) => rank(o.from) !== rank(m.from))) dis = String(rank(m.from) + 1);
      else dis = squareName(m.from);
    }
    out = t + dis + (capture ? 'x' : '') + squareName(m.to);
  }
  return out + suffix(s, m);
}
function suffix(s, m) {
  const u = make(s, m);
  const check = inCheck(s);
  const mate = check && legalMoves(s).length === 0;
  unmake(s, u);
  return mate ? '#' : check ? '+' : '';
}

export const sameMove = (a, b) => a.from === b.from && a.to === b.to && (a.promo || '') === (b.promo || '');

// ---------- Game wrapper used by the app and the computer player ----------
const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
// Piece-square tables from white's point of view (index 0 = a8), small bonuses that teach good habits.
const PST = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
};

/** Score from the side to move's point of view (centipawns). */
export function evaluate(s) {
  let score = 0;
  const b = s.board;
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p) continue;
    const t = p.toLowerCase();
    const white = p !== t;
    const v = VALUE[t] + PST[t][white ? i : (7 - (i >> 3)) * 8 + (i & 7)];
    score += white ? v : -v;
  }
  return s.turn === 0 ? score : -score;
}

export const chess = {
  id: 'chess',
  players: 2,
  create(options = {}) { const s = fromFen(options.fen || START_FEN); s.keys.push(positionKey(s)); return s; },
  clone(s) { return { ...s, board: s.board.slice(), castle: { ...s.castle }, history: s.history.slice(), keys: s.keys.slice() }; },
  turn: (s) => s.turn,
  moves: legalMoves,
  /** Plays a move for good (keeps history for undo and repetition). */
  play(s, m) {
    const legal = legalMoves(s).find((x) => sameMove(x, m));
    if (!legal) return false;
    const note = san(s, legal);
    const u = make(s, legal);
    s.history.push({ u, note });
    s.keys.push(positionKey(s));
    return true;
  },
  undo(s) { const h = s.history.pop(); if (!h) return false; s.keys.pop(); unmake(s, h.u); return true; },
  result,
  // Search interface (fast, no history)
  make, unmake, evaluate,
  isCapture: (s, m) => !!s.board[m.to] || m.flag === 'ep',
  captureValue: (s, m) => (m.flag === 'ep' ? 100 : VALUE[(s.board[m.to] || 'p').toLowerCase()] || 0) - (VALUE[s.board[m.from].toLowerCase()] || 0) / 10,
  key: positionKey,
  inCheck,
  sameMove,
  encode: (m) => ({ from: m.from, to: m.to, ...(m.promo ? { promo: m.promo } : {}) }),
};
