// Computer player for Chess and Xiangqi: negamax with alpha-beta, iterative deepening, capture ordering,
// a short capture-only search at the leaves and a time limit. Works on any game object that has
// moves, make, unmake, evaluate, inCheck, isCapture and captureValue (see js/games/chess.js and xiangqi.js).

const MATE = 1e6;

/** Score when the side to move has no legal move: chess stalemate is a draw, xiangqi stalemate is a loss. */
function noMoves(game, s, ply) {
  if (game.id === 'chess' && !game.inCheck(s)) return 0;
  return -MATE + ply;
}

function order(game, s, moves, first) {
  return moves
    .map((m) => ({ m, k: (first && game.sameMove(m, first) ? 1e9 : 0) + (game.isCapture(s, m) ? 1e5 + game.captureValue(s, m) : 0) + (m.promo ? 9e4 : 0) }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.m);
}

export function search(game, s, { maxDepth = 3, timeMs = 1500, now = () => Date.now() } = {}) {
  const deadline = now() + timeMs;
  let nodes = 0, stopped = false;
  const timeUp = () => { if ((++nodes & 1023) === 0 && now() > deadline) stopped = true; return stopped; };

  function quiesce(alpha, beta, depth) {
    const stand = game.evaluate(s);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (depth <= 0) return alpha;
    const caps = order(game, s, game.moves(s).filter((m) => game.isCapture(s, m)));
    for (const m of caps) {
      if (timeUp()) break;
      const u = game.make(s, m);
      const v = -quiesce(-beta, -alpha, depth - 1);
      game.unmake(s, u);
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function negamax(depth, alpha, beta, ply) {
    const moves = game.moves(s);
    if (!moves.length) return noMoves(game, s, ply);
    if (depth <= 0) return quiesce(alpha, beta, 4);
    let best = -Infinity;
    for (const m of order(game, s, moves)) {
      if (timeUp()) break;
      const u = game.make(s, m);
      const v = -negamax(depth - 1, -beta, -alpha, ply + 1);
      game.unmake(s, u);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  const rootMoves = game.moves(s);
  if (!rootMoves.length) return { move: null, score: noMoves(game, s, 0), depth: 0 };
  let bestMove = rootMoves[0], bestScore = -Infinity, reached = 0;
  const scores = new Map();
  for (let depth = 1; depth <= maxDepth; depth++) {
    let alpha = -Infinity, iterBest = null, iterScore = -Infinity;
    const iterScores = new Map();
    for (const m of order(game, s, rootMoves, bestMove)) {
      const u = game.make(s, m);
      const v = -negamax(depth - 1, -Infinity, -alpha, 1);
      game.unmake(s, u);
      if (stopped) break;
      iterScores.set(m, v);
      if (v > iterScore) { iterScore = v; iterBest = m; }
      if (v > alpha) alpha = v;
    }
    if (stopped && !iterBest) break;
    if (iterBest) {
      bestMove = iterBest; bestScore = iterScore; reached = depth;
      for (const [m, v] of iterScores) scores.set(m, v);
    }
    if (stopped || bestScore > MATE / 2) break;
  }
  return { move: bestMove, score: bestScore, depth: reached, nodes, scores };
}

/**
 * The computer's move for a level: 0 beginner, 1 easy, 2 medium, 3 hard.
 * Beginner and easy make human-like mistakes on purpose, but never miss a mate in one.
 */
export function chooseMove(game, s, level = 2, rnd = Math.random) {
  const settings = [
    { maxDepth: 1, timeMs: 300, noise: 400 },
    { maxDepth: 2, timeMs: 600, noise: 120 },
    { maxDepth: 3, timeMs: 1500, noise: 15 },
    { maxDepth: 6, timeMs: 2500, noise: 0 },
  ][Math.max(0, Math.min(3, level))];
  const r = search(game, s, settings);
  if (!r.move || settings.noise === 0 || r.score > MATE / 2) return r.move;
  // Pick among the moves scored at the deepest finished depth, with random "human" noise.
  let best = r.move, bestV = -Infinity;
  for (const [m, v] of r.scores) {
    const noisy = v + (rnd() * 2 - 1) * settings.noise;
    if (noisy > bestV) { bestV = noisy; best = m; }
  }
  return best;
}
