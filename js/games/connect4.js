// Connect Four (Bốn liên tiếp): 7 columns x 6 rows, discs fall to the lowest free row.
// cells index = row * 7 + col with row 0 at the TOP. Players 0 (red) and 1 (yellow). A move is a column 0-6.

export const COLS = 7, ROWS = 6;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

export function create() { return { board: new Int8Array(COLS * ROWS).fill(-1), turn: 0, history: [], win: null }; }

/** The row a disc dropped in column c would land in, or -1 when the column is full. */
export function landingRow(s, c) {
  for (let r = ROWS - 1; r >= 0; r--) if (s.board[r * COLS + c] < 0) return r;
  return -1;
}

export function legalMoves(s) {
  if (s.win) return [];
  const out = [];
  for (const c of [3, 2, 4, 1, 5, 0, 6]) if (landingRow(s, c) >= 0) out.push(c); // centre first helps the search
  return out;
}

function fourAt(s, i) {
  const p = s.board[i], r0 = Math.floor(i / COLS), c0 = i % COLS;
  for (const [dr, dc] of DIRS) {
    const cells = [i];
    for (const sign of [-1, 1]) {
      let r = r0 + dr * sign, c = c0 + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && s.board[r * COLS + c] === p) { cells.push(r * COLS + c); r += dr * sign; c += dc * sign; }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export function play(s, c) {
  if (s.win || !Number.isInteger(c) || c < 0 || c >= COLS) return false;
  const r = landingRow(s, c);
  if (r < 0) return false;
  const i = r * COLS + c;
  s.board[i] = s.turn;
  s.history.push(i);
  const cells = fourAt(s, i);
  if (cells) s.win = { winner: s.turn, cells };
  s.turn = 1 - s.turn;
  return true;
}

export function undo(s) {
  const i = s.history.pop();
  if (i === undefined) return false;
  s.board[i] = -1; s.turn = 1 - s.turn; s.win = null;
  return true;
}

export function result(s) {
  if (s.win) return { winner: s.win.winner, reason: 'four', cells: s.win.cells };
  if (s.history.length === COLS * ROWS) return { winner: null, reason: 'full' };
  return null;
}

// ---------- Computer player: negamax with alpha-beta ----------
function windowScore(a, b, c, d, me) {
  let mine = 0, theirs = 0, empty = 0;
  for (const v of [a, b, c, d]) { if (v === me) mine++; else if (v < 0) empty++; else theirs++; }
  if (mine && theirs) return 0;
  if (mine === 3 && empty === 1) return 50;
  if (mine === 2 && empty === 2) return 10;
  if (theirs === 3 && empty === 1) return -60;
  if (theirs === 2 && empty === 2) return -10;
  return 0;
}
export function evaluate(s) {
  const me = s.turn, b = s.board;
  let score = 0;
  for (let r = 0; r < ROWS; r++) if (b[r * COLS + 3] === me) score += 6; else if (b[r * COLS + 3] >= 0) score -= 6;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of DIRS) {
    const r3 = r + dr * 3, c3 = c + dc * 3;
    if (r3 < 0 || r3 >= ROWS || c3 < 0 || c3 >= COLS) continue;
    score += windowScore(b[r * COLS + c], b[(r + dr) * COLS + c + dc], b[(r + 2 * dr) * COLS + c + 2 * dc], b[r3 * COLS + c3], me);
  }
  return score;
}

function negamax(s, depth, alpha, beta) {
  if (s.win) return -100000 - depth; // the previous player just won
  if (s.history.length === COLS * ROWS) return 0;
  if (depth === 0) return evaluate(s);
  let best = -Infinity;
  for (const c of legalMoves(s)) {
    play(s, c);
    const v = -negamax(s, depth - 1, -beta, -alpha);
    undo(s);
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
  // Win now, or stop the opponent winning now, on every level.
  for (const c of moves) { play(s, c); const w = s.win; undo(s); if (w) return c; }
  const block = moves.find((c) => { s.turn = 1 - s.turn; play(s, c); const w = s.win; undo(s); s.turn = 1 - s.turn; return w; });
  if (block !== undefined) return block;
  if (level <= 0) return moves[Math.floor(rnd() * moves.length)];
  const depth = [0, 2, 5, 8][Math.min(3, level)];
  let best = moves[0], bestV = -Infinity;
  for (const c of moves) {
    play(s, c);
    const v = -negamax(s, depth - 1, -Infinity, Infinity) + (level === 1 ? rnd() * 30 : 0);
    undo(s);
    if (v > bestV) { bestV = v; best = c; }
  }
  return best;
}

export const connect4 = {
  id: 'connect4',
  players: 2,
  create,
  clone: (s) => ({ ...s, board: s.board.slice(), history: s.history.slice(), win: s.win && { ...s.win } }),
  turn: (s) => s.turn,
  moves: legalMoves,
  play,
  undo,
  result,
  bestMove,
  sameMove: (a, b) => a === b,
  encode: (m) => m,
};
