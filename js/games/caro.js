// Caro / Gomoku (Cờ caro). Board size x size (15 by default), index = row * size + col.
// Cells: 0 = X (first player), 1 = O, -1 empty. Rules:
//  - 'free': five or more in a row wins.
//  - 'vn' (Caro Việt Nam): exactly five in a row, and the five must not be blocked at BOTH ends by the opponent.
// Moves are cell indexes. The board filling up is a draw.

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

export function create(options = {}) {
  const size = options.size === 19 ? 19 : options.size === 10 ? 10 : 15;
  return { size, board: new Int8Array(size * size).fill(-1), turn: 0, rule: options.rule === 'vn' ? 'vn' : 'free', history: [], win: null };
}

/** The line through cell i in direction (dr, dc) for player p: { count, cells, ends: [blocked?, blocked?] }. */
function line(s, i, dr, dc, p) {
  const { size, board } = s;
  const r0 = Math.floor(i / size), c0 = i % size;
  const cells = [i];
  const ends = [];
  for (const sign of [-1, 1]) {
    let r = r0 + dr * sign, c = c0 + dc * sign;
    while (r >= 0 && r < size && c >= 0 && c < size && board[r * size + c] === p) { cells.push(r * size + c); r += dr * sign; c += dc * sign; }
    const inside = r >= 0 && r < size && c >= 0 && c < size;
    ends.push(inside ? (board[r * size + c] === 1 - p ? 'opp' : board[r * size + c] === -1 ? 'open' : 'own') : 'edge');
  }
  return { count: cells.length, cells, ends };
}

/** The winning line made by the last stone at i, or null. */
export function winningLine(s, i) {
  const p = s.board[i];
  if (p < 0) return null;
  for (const [dr, dc] of DIRS) {
    const l = line(s, i, dr, dc, p);
    if (s.rule === 'free' && l.count >= 5) return l.cells;
    if (s.rule === 'vn' && l.count === 5 && !(l.ends[0] === 'opp' && l.ends[1] === 'opp')) return l.cells;
  }
  return null;
}

export function legalMoves(s) {
  if (s.win || s.history.length === s.board.length) return [];
  const out = [];
  for (let i = 0; i < s.board.length; i++) if (s.board[i] < 0) out.push(i);
  return out;
}

export function play(s, i) {
  if (s.win || !Number.isInteger(i) || i < 0 || i >= s.board.length || s.board[i] >= 0) return false;
  s.board[i] = s.turn;
  s.history.push(i);
  const cells = winningLine(s, i);
  if (cells) s.win = { winner: s.turn, cells };
  s.turn = 1 - s.turn;
  return true;
}

export function undo(s) {
  const i = s.history.pop();
  if (i === undefined) return false;
  s.board[i] = -1;
  s.turn = 1 - s.turn;
  s.win = null;
  return true;
}

export function result(s) {
  if (s.win) return { winner: s.win.winner, reason: 'five', cells: s.win.cells };
  if (s.history.length === s.board.length) return { winner: null, reason: 'full' };
  return null;
}

// ---------- Computer player (pattern scores, no deep search: caro trees are too wide) ----------
const SCORE = { five: 1e7, open4: 2e5, four: 2.2e4, open3: 1.5e4, three: 1200, open2: 600, two: 80, one: 6 };

/** How good it would be for player p to place a stone at the empty cell i. */
function cellValue(s, i, p) {
  s.board[i] = p;
  let total = 0, fours = 0, threes = 0;
  for (const [dr, dc] of DIRS) {
    const l = line(s, i, dr, dc, p);
    const open = l.ends.filter((e) => e === 'open').length;
    if (l.count >= 5) {
      if (s.rule === 'free' || (l.count === 5 && !(l.ends[0] === 'opp' && l.ends[1] === 'opp'))) total += SCORE.five;
    } else if (l.count === 4) { if (open === 2) { total += SCORE.open4; fours++; } else if (open === 1) { total += SCORE.four; fours++; } }
    else if (l.count === 3) { if (open === 2) { total += SCORE.open3; threes++; } else if (open === 1) total += SCORE.three; }
    else if (l.count === 2) total += open === 2 ? SCORE.open2 : open === 1 ? SCORE.two : 0;
    else total += open * SCORE.one;
  }
  if (fours >= 2 || (fours && threes)) total += SCORE.open4; // double threats win
  else if (threes >= 2) total += SCORE.open3 * 2;
  s.board[i] = -1;
  return total;
}

function candidates(s) {
  const { size, board } = s;
  if (!s.history.length) return [Math.floor(size / 2) * size + Math.floor(size / 2)];
  const seen = new Set();
  for (const i of s.history) {
    const r = Math.floor(i / size), c = i % size;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr * size + nc] < 0) seen.add(nr * size + nc);
    }
  }
  return [...seen];
}

/** Moves sorted best first for the side to move, with attack and defence combined. */
export function rankMoves(s) {
  const me = s.turn;
  return candidates(s).map((i) => {
    const attack = cellValue(s, i, me), defend = cellValue(s, i, 1 - me);
    // Winning now beats everything; blocking the opponent's five comes next.
    const score = attack >= SCORE.five ? 1e9 : defend >= SCORE.five ? 5e8 : attack * 1.1 + defend;
    return { i, score };
  }).sort((a, b) => b.score - a.score);
}

/** level 0 beginner, 1 easy, 2 medium, 3 hard. rnd() returns 0..1. */
export function bestMove(s, level = 2, rnd = Math.random) {
  const ranked = rankMoves(s);
  if (!ranked.length) return null;
  if (ranked[0].score >= 5e8) return ranked[0].i; // always win or block a five, even on the easiest level
  if (level <= 0) return ranked[Math.floor(rnd() * Math.min(10, ranked.length))].i;
  if (level === 1) return ranked[Math.floor(rnd() * Math.min(3, ranked.length))].i;
  if (level === 2) return ranked[0].i;
  // Hard: look one reply ahead among the best candidates.
  let best = ranked[0].i, bestScore = -Infinity;
  for (const { i, score } of ranked.slice(0, 8)) {
    play(s, i);
    const reply = s.win ? null : rankMoves(s)[0];
    undo(s);
    const v = score - (reply ? reply.score * 0.9 : 0);
    if (v > bestScore) { bestScore = v; best = i; }
  }
  return best;
}

export const caro = {
  id: 'caro',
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
