// Ô ăn quan (Mandarin Square Capturing), a Vietnamese folk game for two players.
//
// 12 squares in a ring. Index 0 = left mandarin square, 1..5 = player 0's squares (bottom row, left to right),
// 6 = right mandarin square, 7..11 = player 1's squares (top row, right to left). Moving +1 goes
// counter-clockwise on screen (to the right along the bottom row).
// Start: 5 small stones in each of the 10 squares, one big mandarin stone (worth 10) in each mandarin square.
//
// A move is { c, d }: pick up every small stone in your square c and sow them one by one in direction d (+1 / -1).
//  - After the last stone: if the next square is a mandarin square holding stones, the turn ends.
//  - If the next square has stones, pick them up and keep sowing.
//  - If the next square is empty and the one after it has stones, capture those (and the big stone), then
//    repeat while the pattern "empty, full" continues. Two empty squares in a row end the turn.
//  - A player whose five squares are all empty at the start of the turn puts one stone back in each from
//    their captured stones, borrowing from the other player if needed; if that is not possible, the game ends.
// The game ends when both mandarin squares are empty; stones left on each side go to that side's owner.
// Scores: small stone 1, big mandarin stone 10. More points wins.

const N = 12;
const isMandarin = (i) => i === 0 || i === 6;
const owner = (i) => (i >= 1 && i <= 5 ? 0 : i >= 7 && i <= 11 ? 1 : -1);
const next = (i, d) => (i + d + N) % N;
export const BIG = 10;

export function create() {
  const small = new Array(N).fill(5);
  small[0] = 0; small[6] = 0;
  return { small, big: [true, false, false, false, false, false, true, false, false, false, false, false], score: [0, 0], turn: 0, history: [], over: null, trace: null };
}

const stonesAt = (s, i) => s.small[i] + (s.big[i] ? BIG : 0);
const empty = (s, i) => s.small[i] === 0 && !s.big[i];
const snapshot = (s) => ({ small: s.small.slice(), big: s.big.slice(), score: s.score.slice(), turn: s.turn, over: s.over });

/** At the start of a turn: refill an empty side, or end the game. */
function prepareTurn(s) {
  if (empty(s, 0) && empty(s, 6)) return finish(s);
  const mine = s.turn === 0 ? [1, 2, 3, 4, 5] : [7, 8, 9, 10, 11];
  if (mine.every((i) => s.small[i] === 0)) {
    // Not enough captured stones: borrow the rest from the other player (paid back by their points).
    const need = 5 - Math.min(5, s.score[s.turn]);
    if (need > 0 && s.score[1 - s.turn] < need) return finish(s);
    s.score[1 - s.turn] -= need;
    s.score[s.turn] -= 5 - need;
    for (const i of mine) s.small[i] = 1;
    s.refilled = s.turn;
  }
  return null;
}
function finish(s) {
  // Stones still in the mandarin squares (only when the game ends early) go to nobody.
  for (let i = 1; i <= 5; i++) { s.score[0] += s.small[i]; s.small[i] = 0; }
  for (let i = 7; i <= 11; i++) { s.score[1] += s.small[i]; s.small[i] = 0; }
  const [a, b] = s.score;
  s.over = { winner: a === b ? null : a > b ? 0 : 1, reason: 'mandarins', score: [a, b] };
  return s.over;
}

export function legalMoves(s) {
  if (s.over) return [];
  const out = [];
  const mine = s.turn === 0 ? [1, 2, 3, 4, 5] : [7, 8, 9, 10, 11];
  for (const c of mine) if (s.small[c] > 0) { out.push({ c, d: 1 }); out.push({ c, d: -1 }); }
  return out;
}

/**
 * Plays a move. `trace` (optional array) receives a frame after every stone dropped or captured,
 * so the board can show the sowing step by step.
 */
function apply(s, m, trace) {
  const me = s.turn;
  let hand = s.small[m.c];
  s.small[m.c] = 0;
  let pos = m.c;
  const frame = (kind, at) => { if (trace) trace.push({ small: s.small.slice(), big: s.big.slice(), score: s.score.slice(), hand, at, kind }); };
  frame('pick', pos);
  for (let guard = 0; guard < 500; guard++) {
    while (hand > 0) { pos = next(pos, m.d); s.small[pos]++; hand--; frame('drop', pos); }
    const n = next(pos, m.d);
    if (isMandarin(n) && !empty(s, n)) break;
    if (!isMandarin(n) && s.small[n] > 0) { hand = s.small[n]; s.small[n] = 0; pos = n; frame('pick', pos); continue; }
    // n is empty: capture while "empty, full" repeats.
    let e = n;
    while (empty(s, e)) {
      const t = next(e, m.d);
      if (empty(s, t)) break;
      s.score[me] += stonesAt(s, t);
      s.small[t] = 0; s.big[t] = false;
      frame('capture', t);
      e = next(t, m.d);
    }
    break;
  }
}

export function play(s, m) {
  if (s.over || !m || ![1, -1].includes(m.d)) return false;
  if (owner(m.c) !== s.turn || s.small[m.c] === 0) return false;
  const before = snapshot(s);
  const trace = [];
  apply(s, m, trace);
  s.turn = 1 - s.turn;
  s.refilled = -1;
  const after = prepareTurn(s);
  if (after) trace.push({ small: s.small.slice(), big: s.big.slice(), score: s.score.slice(), hand: 0, at: -1, kind: 'end' });
  s.history.push({ m: { c: m.c, d: m.d }, before, note: note(m, before.turn) });
  s.trace = trace;
  return true;
}

export function undo(s) {
  const h = s.history.pop();
  if (!h) return false;
  Object.assign(s, { small: h.before.small, big: h.before.big, score: h.before.score, turn: h.before.turn, over: h.before.over, trace: null });
  return true;
}

export function result(s) { return s.over ? { winner: s.over.winner, reason: 'mandarins', score: s.over.score } : null; }

/** Square names for the move list: A1-A5 (bottom, left to right) and B1-B5 (top, left to right). */
export function squareName(c) { return c <= 5 ? `A${c}` : `B${12 - c}`; }
function note(m, side) {
  // Arrows as seen on screen: +1 goes right along the bottom row and left along the top row.
  const right = side === 0 ? m.d === 1 : m.d === -1;
  return `${squareName(m.c)} ${right ? '→' : '←'}`;
}

// ---------- Computer player ----------
function cloneLite(s) { return { small: s.small.slice(), big: s.big.slice(), score: s.score.slice(), turn: s.turn, over: s.over, history: [], trace: null }; }
function quickPlay(s, m) {
  apply(s, m, null);
  s.turn = 1 - s.turn;
  prepareTurn(s);
}
function value(s, me) {
  if (s.over) { const d = s.over.score[me] - s.over.score[1 - me]; return d > 0 ? 1000 + d : d < 0 ? -1000 + d : 0; }
  // Points plus a little for stones still on my side.
  let side = 0;
  for (let i = 1; i <= 5; i++) side += me === 0 ? s.small[i] : -s.small[i];
  for (let i = 7; i <= 11; i++) side += me === 1 ? s.small[i] : -s.small[i];
  return s.score[me] - s.score[1 - me] + side * 0.3;
}
function negamax(s, depth, alpha, beta) {
  const me = s.turn;
  const moves = legalMoves(s);
  if (depth === 0 || s.over || !moves.length) return value(s, me);
  let best = -Infinity;
  for (const m of moves) {
    const t = cloneLite(s);
    quickPlay(t, m);
    const v = t.turn === me ? negamax(t, depth - 1, alpha, beta) : -negamax(t, depth - 1, -beta, -alpha);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** level 0 beginner, 1 easy, 2 medium, 3 hard. */
export function bestMove(s, level = 2, rnd = Math.random) {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (level <= 0 && rnd() < 0.7) return moves[Math.floor(rnd() * moves.length)];
  const depth = [1, 1, 3, 7][Math.min(3, level)];
  let best = moves[0], bestV = -Infinity;
  for (const m of moves) {
    const t = cloneLite(s);
    quickPlay(t, m);
    let v = t.turn === s.turn ? negamax(t, depth - 1, -Infinity, Infinity) : -negamax(t, depth - 1, -Infinity, Infinity);
    if (level === 1) v += rnd() * 4;
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}

export const oanquan = {
  id: 'oanquan',
  players: 2,
  create,
  clone: (s) => ({ ...cloneLite(s), history: s.history.slice(), trace: null }),
  turn: (s) => s.turn,
  moves: legalMoves,
  play,
  undo,
  result,
  bestMove,
  sameMove: (a, b) => a.c === b.c && a.d === b.d,
  encode: (m) => ({ c: m.c, d: m.d }),
};
export { isMandarin, owner };
