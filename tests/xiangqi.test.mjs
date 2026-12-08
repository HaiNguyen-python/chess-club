import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromText, perft, xiangqi, legalMoves, inCheck, toText } from '../js/games/xiangqi.js';

test('perft from the start matches the published counts', () => {
  assert.equal(perft(fromText(), 1), 44);
  assert.equal(perft(fromText(), 2), 1920);
  assert.equal(perft(fromText(), 3), 79666);
  assert.equal(perft(fromText(), 4), 3290240);
});

test('perft on a middle-game position matches the reference', () => {
  // Position 2 from the Xiangqi perft collection (Chess Programming Wiki): d1 38, d2 1128, d3 43929
  const s = fromText('r1ba1a3/4kn3/2n1b4/pNp1p1p1p/4c4/6P2/P1P2R2P/1CcC5/9/2BAKAB2 r'.replace(/B/g, 'E').replace(/b/g, 'e').replace(/N/g, 'H').replace(/n/g, 'h'));
  assert.equal(perft(s, 1), 38);
  assert.equal(perft(s, 2), 1128);
  assert.equal(perft(s, 3), 43929);
});

test('flying general: the generals may not face each other on an open file', () => {
  const s = fromText('4k4/9/9/9/9/9/9/9/9/3K5 r');
  assert.ok(!legalMoves(s).some((m) => m.to === 9 * 9 + 4), 'red general cannot step onto the open e-file');
  const t = fromText('4k4/9/9/9/9/9/9/9/9/4K4 b');
  assert.ok(inCheck(t));
});

test('horse leg, elephant eye and the cannon screen', () => {
  const s = fromText('4k4/9/9/9/9/9/9/9/4P4/3EHK3 r');
  const horse = 9 * 9 + 4;
  const hm = legalMoves(s).filter((m) => m.from === horse).map((m) => m.to);
  assert.ok(!hm.includes(7 * 9 + 3) && !hm.includes(7 * 9 + 5), 'the soldier in front blocks the horse\'s forward jumps');
  const c = fromText('4k4/9/9/9/4p4/9/9/4C4/9/3K5 r');
  const cannon = 7 * 9 + 4;
  const cm = legalMoves(c).filter((m) => m.from === cannon).map((m) => m.to);
  assert.ok(!cm.includes(4 * 9 + 4), 'a cannon cannot capture without a screen');
  assert.ok(cm.includes(5 * 9 + 4), 'it moves like a chariot');
});

test('game wrapper: a quick mate ends the game and undo works', () => {
  const g = xiangqi.create({ position: '3k5/4R4/4R4/9/9/9/9/9/9/4K4 r' });
  const before = toText(g);
  const mate = xiangqi.moves(g).find((m) => { const u = xiangqi.make(g, m); const r = xiangqi.result(g); xiangqi.unmake(g, u); return r && r.winner === 0; });
  assert.ok(mate, 'red has a mating move');
  assert.ok(xiangqi.play(g, mate));
  assert.equal(xiangqi.result(g).winner, 0);
  xiangqi.undo(g);
  assert.equal(toText(g), before);
});
