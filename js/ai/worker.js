// Web Worker for the computer player, so the board stays smooth while it thinks.
// Message in: { id, game, options, moves, level, hint }  ->  out: { id, move }
// The worker rebuilds the position by replaying the moves, so nothing but plain data crosses over.
import { GAMES } from '../games/index.js';
import { chooseMove } from './search.js';

self.onmessage = (e) => {
  const { id, game: gameId, options, moves, level } = e.data;
  const game = GAMES[gameId];
  let move = null;
  try {
    const s = game.create(options || {});
    for (const m of moves || []) game.play(s, m);
    if (game.bestMove) move = game.bestMove(s, level);
    else { const m = chooseMove(game, s, level); move = m ? game.encode(m) : null; }
  } catch (err) {
    move = null;
  }
  self.postMessage({ id, move });
};
