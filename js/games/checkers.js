// Checkers (Cờ đam), 8x8 "English draughts" rules, the version most families learn first.
// cells index = row * 8 + col with row 0 at the TOP. Only dark squares ((row + col) odd) are used.
// Side 0 (Red) starts at the bottom and moves first, side 1 (Black) starts at the top.
// Pieces: 'r' red man, 'R' red king, 'b' black man, 'B' black king, '' empty.
// Rules: men step diagonally forward, kings step diagonally both ways. Capturing is compulsory, and a capture
// must continue while the same piece can jump again. Men capture forward only. A man that reaches the far row
// becomes a king and its move ends there. You lose when you have no legal move (no pieces, or all blocked).
// Draw: 80 half-moves (40 each) with no capture and no man moved, or the same position for the third time.

export const SIZE = 8;
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const QUIET_LIMIT = 80;

export const sideOf = (p) => (p === 'r' || p === 'R' ? 0 : 1);
const isKing = (p) => p === 'R' || p === 'B';
const on = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
const forward = (side) => (side === 0 ? -1 : 1);

export function create() {
  const board = new Array(64).fill('');
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if ((r + c) % 2 === 0) continue;
    if (r <= 2) board[r * 8 + c] = 'b';
    else if (r >= 5) board[r * 8 + c] = 'r';
  }
  const s = { board, turn: 0, history: [], quiet: 0, keys: [] };
  s.keys.push(keyOf(s));
  return s;
}

function keyOf(s) { return s.turn + s.board.map((p) => p || '.').join(''); }

function dirsFor(p) {
  if (isKing(p)) return DIAG;
  const f = forward(sideOf(p));
  return DIAG.filter(([dr]) => dr === f);
}

/** All capture sequences for the piece on `from`, following every branch to its end. */
function jumpsFrom(s, from) {
  const p = s.board[from];
  const side = sideOf(p);
  const out = [];
  const taken = new Set();
  const walk = (at, path, caps) => {
    const r = Math.floor(at / 8), c = at % 8;
    let more = false;
    for (const [dr, dc] of dirsFor(p)) {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
      if (!on(lr, lc)) continue;
      const mid = mr * 8 + mc, land = lr * 8 + lc;
      const q = s.board[mid];
      if (!q || sideOf(q) === side || taken.has(mid)) continue;
      if (s.board[land] && land !== from) continue;
      more = true;
      const crowned = !isKing(p) && (lr === 0 || lr === 7);
      taken.add(mid);
      if (crowned) out.push({ from, to: land, path: [...path, land], caps: [...caps, mid] });
      else walk(land, [...path, land], [...caps, mid]);
      taken.delete(mid);
    }
    if (!more && caps.length) out.push({ from, to: at, path, caps });
  };
  walk(from, [], []);
  return out;
}

export function legalMoves(s) {
  if (s.over) return [];
  const jumps = [], steps = [];
  for (let i = 0; i < 64; i++) {
    const p = s.board[i];
    if (!p || sideOf(p) !== s.turn) continue;
    jumps.push(...jumpsFrom(s, i));
    if (jumps.length) continue; // once a capture exists, quiet moves no longer matter
    const r = Math.floor(i / 8), c = i % 8;
    for (const [dr, dc] of dirsFor(p)) {
      const nr = r + dr, nc = c + dc;
      if (on(nr, nc) && !s.board[nr * 8 + nc]) steps.push({ from: i, to: nr * 8 + nc, path: [nr * 8 + nc], caps: [] });
    }
  }
  return jumps.length ? jumps : steps;
}

export const sameMove = (a, b) => a.from === b.from && a.to === b.to
  && (!a.path || !b.path || (a.path.length === b.path.length && a.path.every((x, k) => x === b.path[k])));

const sq = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));

/** Plays a move on the board (no legality check) and returns what is needed to take it back. */
export function make(s, m) {
  const p = s.board[m.from];
  const caps = m.caps.map((i) => ({ i, p: s.board[i] }));
  for (const c of caps) s.board[c.i] = '';
  s.board[m.from] = '';
  const row = Math.floor(m.to / 8);
  const crown = !isKing(p) && (row === 0 || row === 7);
  s.board[m.to] = crown ? p.toUpperCase() : p;
  const u = { m, piece: p, caps, crown, quiet: s.quiet, over: s.over };
  s.quiet = caps.length || !isKing(p) ? 0 : s.quiet + 1;
  s.turn = 1 - s.turn;
  return u;
}
export function unmake(s, u) {
  s.turn = 1 - s.turn;
  s.board[u.m.to] = '';
  s.board[u.m.from] = u.piece;
  for (const c of u.caps) s.board[c.i] = c.p;
  s.quiet = u.quiet;
  s.over = u.over;
}

export function play(s, m) {
  if (!m || typeof m !== 'object' || s.over) return false;
  const legal = legalMoves(s);
  // A tap gives only from/to; when two capture routes end on the same square, take the longer one.
  const found = legal.filter((x) => sameMove(x, m)).sort((a, b) => b.caps.length - a.caps.length)[0];
  if (!found) return false;
  const u = make(s, found);
  const note = sq(found.from) + (found.caps.length ? 'x' + found.path.map(sq).join('x') : '-' + sq(found.to)) + (u.crown ? '♛' : '');
  s.history.push({ u, note });
  s.keys.push(keyOf(s));
  const r = result(s);
  if (r) s.over = r;
  return true;
}

export function undo(s) {
  const h = s.history.pop();
  if (!h) return false;
  s.keys.pop();
  unmake(s, h.u);
  s.over = null;
  return true;
}

export function result(s) {
  if (s.over) return s.over;
  if (!legalMoves(s).length) return { winner: 1 - s.turn, reason: s.board.some((p) => p && sideOf(p) === s.turn) ? 'blocked' : 'wipeout' };
  if (s.quiet >= QUIET_LIMIT) return { winner: null, reason: 'quiet' };
  const k = s.keys[s.keys.length - 1];
  if (s.keys.filter((x) => x === k).length >= 3) return { winner: null, reason: 'repetition' };
  return null;
}

// ---------- Computer player: negamax with alpha-beta and a time limit ----------
const CENTER = new Set([27, 28, 35, 36, 26, 29, 34, 37]);
export function evaluate(s) {
  let score = 0;
  let mine = 0, theirs = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.board[i];
    if (!p) continue;
    const side = sideOf(p), r = Math.floor(i / 8);
    let v = isKing(p) ? 175 : 100;
    if (!isKing(p)) {
      const adv = side === 0 ? 7 - r : r; // rows travelled towards the crown row
      v += adv * 4;
      if ((side === 0 && r === 7) || (side === 1 && r === 0)) v += 8; // back row guards stop enemy kings
    }
    if (CENTER.has(i)) v += 6;
    if (side === s.turn) { score += v; mine++; } else { score -= v; theirs++; }
  }
  // When ahead, trade down: fewer pieces left makes the lead count more.
  if (mine > theirs) score += (24 - theirs) * 2; else if (theirs > mine) score -= (24 - mine) * 2;
  return score;
}

const WIN = 1e6;
function order(moves) { return moves.slice().sort((a, b) => b.caps.length - a.caps.length); }

export function bestMove(s, level = 2, rnd = Math.random, now = () => Date.now()) {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (moves.length === 1) return encode(moves[0]);
  if (level <= 0) {
    // Beginner: takes a capture when it sees one, otherwise a random move.
    const caps = moves.filter((m) => m.caps.length);
    const pool = caps.length && rnd() < 0.7 ? caps : moves;
    return encode(pool[Math.floor(rnd() * pool.length)]);
  }
  const maxDepth = [0, 3, 6, 10][Math.min(3, level)];
  const timeMs = [0, 300, 900, 1800][Math.min(3, level)];
  const deadline = now() + timeMs;
  let nodes = 0, stopped = false;
  const timeUp = () => { if ((++nodes & 511) === 0 && now() > deadline) stopped = true; return stopped; };
  function negamax(depth, alpha, beta, ply) {
    const ms = legalMoves(s);
    if (!ms.length) return -WIN + ply;
    if (s.quiet >= QUIET_LIMIT) return 0;
    // Keep searching while captures are pending, so the computer does not stop in the middle of a trade.
    if (depth <= 0 && !ms[0].caps.length) return evaluate(s);
    if (depth <= -6) return evaluate(s);
    let best = -Infinity;
    for (const m of order(ms)) {
      if (timeUp()) break;
      const u = make(s, m);
      const v = -negamax(depth - 1, -beta, -alpha, ply + 1);
      unmake(s, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  let bestM = moves[0];
  let ordered = order(moves);
  for (let d = 1; d <= maxDepth; d++) {
    let alpha = -Infinity, iterBest = null, iterV = -Infinity;
    const scored = [];
    for (const m of ordered) {
      const u = make(s, m);
      const v = -negamax(d - 1, -Infinity, -alpha, 1) + (level === 1 ? rnd() * 40 : 0);
      unmake(s, u);
      if (stopped) break;
      scored.push({ m, v });
      if (v > iterV) { iterV = v; iterBest = m; }
      if (v > alpha) alpha = v;
    }
    if (stopped && !iterBest) break;
    if (iterBest) bestM = iterBest;
    if (stopped || iterV >= WIN - 100) break;
    ordered = [...scored.sort((a, b) => b.v - a.v).map((x) => x.m), ...ordered.filter((m) => !scored.some((x) => x.m === m))];
  }
  return encode(bestM);
}

export function encode(m) { return { from: m.from, to: m.to, path: m.path.slice() }; }

export const checkers = {
  id: 'checkers',
  players: 2,
  create,
  clone: (s) => ({ ...s, board: s.board.slice(), history: s.history.slice(), keys: s.keys.slice() }),
  turn: (s) => s.turn,
  moves: legalMoves,
  play,
  undo,
  result,
  bestMove,
  sameMove,
  encode,
};
