import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromFen, perft, chess, toFen, legalMoves, san, squareIndex as sq } from '../js/games/chess.js';

const PERFT = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
];

test('perft matches the published counts (castling, en passant, promotion, checks)', () => {
  for (const [fen, counts] of PERFT) {
    counts.forEach((n, i) => assert.equal(perft(fromFen(fen), i + 1), n, `${fen} depth ${i + 1}`));
  }
});

test('make and unmake restore the position exactly', () => {
  const s = fromFen(PERFT[1][0]);
  const before = toFen(s);
  for (const m of legalMoves(s)) { const u = chess.make(s, m); chess.unmake(s, u); assert.equal(toFen(s), before); }
});

test('game wrapper: scholar\'s mate, notation, undo, result', () => {
  const g = chess.create();
  for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6']]) assert.ok(chess.play(g, { from: sq(f), to: sq(t) }));
  assert.equal(san(g, { from: sq('h5'), to: sq('f7') }), 'Qxf7#');
  assert.ok(chess.play(g, { from: sq('h5'), to: sq('f7') }));
  assert.deepEqual(chess.result(g), { winner: 0, reason: 'checkmate' });
  assert.equal(g.history.map((h) => h.note).join(' '), 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#');
  assert.ok(chess.undo(g));
  assert.equal(chess.result(g), null);
  assert.equal(chess.play(g, { from: sq('a2'), to: sq('a5') }), false, 'illegal moves are refused');
});

test('stalemate, insufficient material and repetition are draws', () => {
  assert.deepEqual(chess.result(chess.create({ fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' })), { winner: null, reason: 'stalemate' });
  assert.deepEqual(chess.result(chess.create({ fen: '8/8/4k3/8/8/3NK3/8/8 w - - 0 1' })), { winner: null, reason: 'material' });
  const g = chess.create();
  for (let i = 0; i < 2; i++) for (const [f, t] of [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']]) chess.play(g, { from: sq(f), to: sq(t) });
  assert.equal(chess.result(g)?.reason, 'repetition');
});

test('promotion to a chosen piece and castling notation', () => {
  const g = chess.create({ fen: '8/P6k/8/8/8/8/8/4K2R w K - 0 1' });
  assert.equal(san(g, { from: sq('e1'), to: sq('g1'), flag: 'k' }), 'O-O');
  assert.ok(chess.play(g, { from: sq('a7'), to: sq('a8'), promo: 'n' }));
  assert.equal(g.board[sq('a8')], 'N');
});
