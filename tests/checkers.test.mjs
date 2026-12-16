// Checkers (Cờ đam): rules and the computer player.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkers as g } from '../js/games/checkers.js';

const at = (sq) => (8 - Number(sq[1])) * 8 + 'abcdefgh'.indexOf(sq[0]);
function empty(turn = 0) {
  const s = g.create();
  s.board.fill('');
  s.turn = turn;
  s.keys = [];
  return s;
}

test('start position: 12 pieces each, red moves first with 7 moves', () => {
  const s = g.create();
  assert.equal(s.board.filter((p) => p === 'r').length, 12);
  assert.equal(s.board.filter((p) => p === 'b').length, 12);
  assert.equal(g.turn(s), 0);
  assert.equal(g.moves(s).length, 7);
  // Only dark squares are used.
  s.board.forEach((p, i) => { if (p) assert.equal((Math.floor(i / 8) + (i % 8)) % 2, 1); });
});

test('captures are compulsory and men only move forward', () => {
  const s = empty();
  s.board[at('c3')] = 'r';
  s.board[at('d4')] = 'b';
  s.board[at('g3')] = 'r';
  const ms = g.moves(s);
  assert.equal(ms.length, 1, 'the only legal move is the capture');
  assert.equal(ms[0].from, at('c3'));
  assert.equal(ms[0].to, at('e5'));
  assert.deepEqual(ms[0].caps, [at('d4')]);
  // A red man cannot step backwards.
  const t = empty();
  t.board[at('d4')] = 'r';
  assert.deepEqual(g.moves(t).map((m) => m.to).sort((a, b) => a - b), [at('c5'), at('e5')].sort((a, b) => a - b));
});

test('a multi-jump must be finished and removes every jumped piece', () => {
  const s = empty();
  s.board[at('a1')] = 'r';
  s.board[at('b2')] = 'b';
  s.board[at('d4')] = 'b';
  s.board[at('h8')] = 'b';
  const ms = g.moves(s);
  assert.equal(ms.length, 1);
  assert.equal(ms[0].to, at('e5'));
  assert.ok(g.play(s, { from: at('a1'), to: at('e5') }));
  assert.equal(s.board[at('b2')], '');
  assert.equal(s.board[at('d4')], '');
  assert.equal(s.board[at('e5')], 'r');
  assert.ok(!g.play(s, { from: at('h8'), to: at('h7') }), 'h7 is a light square');
  assert.ok(g.undo(s));
  assert.equal(s.board[at('b2')], 'b');
  assert.equal(s.board[at('a1')], 'r');
});

test('a man is crowned on the far row and its move ends there', () => {
  const s = empty();
  s.board[at('b6')] = 'r';
  s.board[at('c7')] = 'b';
  s.board[at('e7')] = 'b'; // a king on d8 could jump this, but crowning ends the move
  s.board[at('h2')] = 'b';
  const ms = g.moves(s);
  assert.equal(ms.length, 1);
  assert.equal(ms[0].to, at('d8'));
  assert.ok(g.play(s, ms[0]));
  assert.equal(s.board[at('d8')], 'R');
  assert.equal(s.board[at('e7')], 'b');
  assert.equal(g.turn(s), 1);
});

test('kings move both ways; a side with no moves loses', () => {
  const s = empty();
  s.board[at('d4')] = 'R';
  s.board[at('a7')] = 'b';
  assert.equal(g.moves(s).length, 4);
  const t = empty(1);
  t.board[at('a8')] = 'r';
  assert.deepEqual(g.result(t), { winner: 0, reason: 'wipeout' });
});

test('random games always end and stay consistent', () => {
  for (let k = 0; k < 150; k++) {
    const s = g.create();
    let plies = 0;
    while (!g.result(s)) {
      const ms = g.moves(s);
      assert.ok(ms.length > 0);
      const m = ms[Math.floor(Math.random() * ms.length)];
      assert.ok(g.play(s, g.encode(m)));
      assert.ok(s.board.filter(Boolean).length <= 24);
      assert.ok(++plies < 1500, 'game ends');
    }
    // Undo everything gets back to the start.
    while (g.undo(s)) { /* rewind */ }
    assert.deepEqual(s.board, g.create().board);
  }
});

test('the computer takes a free piece and avoids losing one', () => {
  const s = empty();
  s.board[at('c3')] = 'r';
  s.board[at('f2')] = 'r';
  s.board[at('d4')] = 'b';
  s.board[at('h8')] = 'b';
  for (const level of [1, 2, 3]) {
    const m = g.bestMove(s, level, () => 0.5);
    assert.equal(m.to, at('e5'), `level ${level} captures`);
  }
  // Red to move: stepping e3-f4 or e3-d4 walks into a capture; g1 is safe.
  const t = empty();
  t.board[at('e3')] = 'r';
  t.board[at('h2')] = 'r';
  t.board[at('f6')] = 'b';
  t.board[at('c5')] = 'b';
  t.board[at('a7')] = 'b';
  const m = g.bestMove(t, 3, () => 0.5);
  assert.ok(m && g.play(t, m));
  const reply = g.moves(t);
  assert.ok(!reply.some((x) => x.caps.length), 'no piece left hanging');
});

test('the strong computer beats the beginner', () => {
  let wins = 0;
  for (let k = 0; k < 4; k++) {
    const s = g.create();
    let seed = k + 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    while (!g.result(s) && s.history.length < 300) {
      const level = g.turn(s) === 0 ? 3 : 0;
      const m = g.bestMove(s, level, rnd);
      assert.ok(g.play(s, m));
    }
    const r = g.result(s);
    if (r && r.winner === 0) wins++;
  }
  assert.ok(wins >= 3, `strong side won ${wins}/4`);
});
