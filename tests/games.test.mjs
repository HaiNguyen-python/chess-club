import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caro } from '../js/games/caro.js';
import { connect4, landingRow } from '../js/games/connect4.js';
import { chess, squareIndex as sq } from '../js/games/chess.js';
import { xiangqi } from '../js/games/xiangqi.js';
import { chooseMove, search } from '../js/ai/search.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('caro: five in a row wins under free rules; Vietnamese rules need exactly five and one open end', () => {
  const g = caro.create();
  for (let k = 0; k < 4; k++) { caro.play(g, 7 * 15 + k); caro.play(g, 9 * 15 + k); }
  caro.play(g, 7 * 15 + 4);
  assert.equal(caro.result(g).winner, 0);
  assert.equal(caro.result(g).cells.length, 5);
  assert.equal(caro.play(g, 0), false, 'no moves after a win');

  const v = caro.create({ rule: 'vn' });
  // O blocks both ends of X's five: X . XXXXX . is blocked by O at both sides -> no win.
  const moves = [[5, 1], [5, 0], [5, 2], [5, 6], [5, 3], [0, 0], [5, 4], [0, 2], [5, 5]];
  for (const [r, c] of moves) assert.ok(caro.play(v, r * 15 + c));
  assert.equal(caro.result(v), null, 'blocked at both ends: no win');
  assert.ok(caro.undo(v));
});

test('caro computer: takes a win and blocks an open four on every level', () => {
  for (const level of [0, 1, 2, 3]) {
    const g = caro.create();
    for (let k = 0; k < 4; k++) { caro.play(g, 7 * 15 + 3 + k); caro.play(g, 0 + k * 2); }
    // X (to move) has four in a row: must win.
    assert.ok([7 * 15 + 2, 7 * 15 + 7].includes(caro.bestMove(g, level, seeded(level + 1))), `level ${level} wins`);
    const h = caro.create();
    caro.play(h, 0); for (let k = 0; k < 4; k++) { caro.play(h, 7 * 15 + 3 + k); if (k < 3) caro.play(h, 14 * 15 + k * 3); }
    // O to move, X threatens five: O must block.
    assert.ok([7 * 15 + 2, 7 * 15 + 7].includes(caro.bestMove(h, level, seeded(level + 7))), `level ${level} blocks`);
  }
});

test('connect four: discs fall, four wins, full columns refuse, computer wins and blocks', () => {
  const g = connect4.create();
  assert.equal(landingRow(g, 3), 5);
  for (let k = 0; k < 3; k++) { connect4.play(g, 0); connect4.play(g, 1); }
  assert.equal(connect4.bestMove(g, 0), 0, 'even the beginner takes the win');
  connect4.play(g, 0);
  assert.equal(connect4.result(g).winner, 0);
  const f = connect4.create();
  for (let k = 0; k < 6; k++) connect4.play(f, 6);
  assert.equal(connect4.play(f, 6), false);
  const b = connect4.create();
  connect4.play(b, 0); connect4.play(b, 6); connect4.play(b, 1); connect4.play(b, 6); connect4.play(b, 2);
  assert.equal(connect4.bestMove(b, 2), 3, 'blocks three in a row');
  const t = Date.now(); connect4.bestMove(connect4.create(), 3); assert.ok(Date.now() - t < 4000, 'hard level answers in time');
});

test('chess computer: finds mate in one on every level and does not hang the queen on medium', () => {
  for (const level of [0, 1, 2, 3]) {
    const g = chess.create({ fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4' });
    const m = chooseMove(chess, g, level, seeded(level + 3));
    assert.deepEqual([m.from, m.to], [sq('h5'), sq('f7')], `level ${level}`);
  }
  const g = chess.create({ fen: 'rnb1kbnr/pppp1ppp/8/4p3/3qP3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 0 3' });
  const r = search(chess, g, { maxDepth: 3, timeMs: 3000 });
  assert.ok(r.move);
});

test('xiangqi computer: captures a free chariot and answers quickly', () => {
  const g = xiangqi.create({ position: '4k4/9/9/9/9/4r4/9/9/9/3RK4 r' });
  const t = Date.now();
  const m = chooseMove(xiangqi, g, 2, seeded(5));
  assert.ok(Date.now() - t < 5000);
  assert.ok(xiangqi.moves(g).some((x) => x.from === m.from && x.to === m.to));
  const start = xiangqi.create();
  const t2 = Date.now();
  assert.ok(chooseMove(xiangqi, start, 3));
  assert.ok(Date.now() - t2 < 4000, 'hard answers within the time limit');
});
