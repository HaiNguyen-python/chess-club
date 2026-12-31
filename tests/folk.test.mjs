// Ô ăn quan and Lô tô.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { oanquan as g } from '../js/games/oanquan.js';
import { ticketFor, sheetFor, drawOrder, fullRows, missing, numberWords, callLine } from '../js/games/loto.js';

const total = (s) => s.small.reduce((a, b) => a + b, 0) + s.big.filter(Boolean).length * 10 + s.score[0] + s.score[1];

test('Ô ăn quan keeps all 70 points and always ends', () => {
  for (let k = 0; k < 300; k++) {
    const s = g.create();
    let plies = 0;
    while (!g.result(s)) {
      const ms = g.moves(s);
      assert.ok(ms.length > 0, 'a player always has a move until the end');
      assert.ok(g.play(s, ms[Math.floor(Math.random() * ms.length)]));
      assert.equal(total(s), 70);
      assert.ok(++plies < 1000);
    }
    const r = g.result(s);
    assert.ok(r.score[0] + r.score[1] <= 70);
  }
});

test('Ô ăn quan: sowing and capturing follow the rules', () => {
  const s = g.create();
  // Square 1: drop in 2..6; next square 7 has stones, so pick them up and sow 8..11 and 0;
  // then square 1 is empty and 2 has 6 stones: capture them.
  assert.ok(g.play(s, { c: 1, d: 1 }));
  assert.deepEqual(s.small, [1, 0, 0, 6, 6, 6, 1, 0, 6, 6, 6, 6]);
  assert.deepEqual(s.score, [6, 0]);
  assert.equal(s.turn, 1);
  assert.ok(!g.play(s, { c: 2, d: 1 }), 'cannot play the other side');
  assert.ok(g.undo(s));
  assert.deepEqual(s.small, [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5]);
  // A capture: empty square then a full one.
  const t = g.create();
  t.small = [0, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 2]; t.big = [true, false, false, false, false, false, true, false, false, false, false, false];
  g.play(t, { c: 1, d: 1 }); // drops in 2, next (3) has 3 stones -> picks up and sows 4,5,6; next 7 empty, 8 empty -> ends
  assert.equal(t.score[0], 0);
  const u = g.create();
  u.small = [0, 1, 0, 0, 4, 0, 0, 0, 0, 0, 0, 2]; u.big = [true, false, false, false, false, false, true, false, false, false, false, false];
  // Drops in 2; 3 is empty and 4 has 4 -> capture 4; then 5 is empty and the mandarin square 6 is full ->
  // capture its big stone too (10): 14 in one turn.
  g.play(u, { c: 1, d: 1 });
  assert.equal(u.score[0], 14);
  assert.equal(u.big[6], false);
});

test('Ô ăn quan computer player finds moves on every level', () => {
  const s = g.create();
  for (let lv = 0; lv < 4; lv++) assert.ok(g.bestMove(s, lv));
});

test('Lô tô tickets: 3 rows of 5, every column used, sorted, the same for the same seed', () => {
  for (let k = 0; k < 300; k++) {
    const tk = ticketFor(`seed${k}`);
    assert.deepEqual(tk.map((r) => r.filter(Boolean).length), [5, 5, 5]);
    for (let c = 0; c < 9; c++) {
      const col = tk.map((r) => r[c]).filter(Boolean);
      assert.ok(col.length >= 1);
      for (const n of col) assert.ok(c === 0 ? n >= 1 && n <= 9 : c === 8 ? n >= 80 && n <= 90 : n >= c * 10 && n <= c * 10 + 9);
      assert.deepEqual(col, col.slice().sort((a, b) => a - b));
    }
  }
  assert.deepEqual(ticketFor('x'), ticketFor('x'));
  assert.deepEqual(new Set(drawOrder('y')).size, 90);
});

test('Lô tô wins and words', () => {
  const tk = ticketFor('abc');
  assert.deepEqual(fullRows(tk, tk[2].filter(Boolean)), [2]);
  assert.deepEqual(missing(tk, tk[0].filter(Boolean).slice(0, 4)), [1, 5, 5]);
  assert.equal(numberWords(21), 'hai mươi mốt');
  assert.equal(numberWords(15), 'mười lăm');
  assert.equal(numberWords(54), 'năm mươi tư');
  assert.equal(numberWords(90), 'chín mươi');
  assert.match(callLine(36).vi, /ba mươi sáu/);
});

test('loto up to 99: tickets and the draw use every number', () => {
  const order = drawOrder('x', 99);
  assert.equal(new Set(order).size, 99);
  assert.equal(Math.max(...order), 99);
  let seen = 0;
  for (let k = 0; k < 300; k++) {
    const tk = ticketFor(`t${k}`, 99);
    for (const row of tk) { assert.equal(row.filter(Boolean).length, 5); if (row[8]) { assert.ok(row[8] >= 80 && row[8] <= 99); if (row[8] > 90) seen++; } }
    assert.equal(new Set(tk.flat().filter(Boolean)).size, 15);
  }
  assert.ok(seen > 50);
});

test('loto sheet: three tickets, 45 different numbers, five in every row, each column in its own tens', () => {
  for (const max of [90, 99]) {
    for (let k = 0; k < 400; k++) {
      const sheet = sheetFor(`s${k}`, max);
      assert.equal(sheet.length, 9);
      const all = sheet.flat().filter(Boolean);
      assert.equal(all.length, 45);
      assert.equal(new Set(all).size, 45);
      for (const row of sheet) {
        assert.equal(row.length, 9);
        assert.equal(row.filter(Boolean).length, 5);
        row.forEach((n, c) => { if (n) assert.ok(c === 0 ? n >= 1 && n <= 9 : c === 8 ? n >= 80 && n <= max : n >= c * 10 && n <= c * 10 + 9, `${n} in column ${c}`); });
      }
      // In each of the three tickets every column has a number, as on the paper sheets.
      for (let b = 0; b < 3; b++) for (let c = 0; c < 9; c++) assert.ok(sheet.slice(b * 3, b * 3 + 3).some((row) => row[c]), `ticket ${b} column ${c}`);
    }
  }
  // The same seed gives the same sheet to everyone in the room; another player gets another sheet.
  assert.deepEqual(sheetFor('room|anna', 90), sheetFor('room|anna', 90));
  assert.notDeepEqual(sheetFor('room|anna', 90), sheetFor('room|ben', 90));
});

test('loto sheet: a full row anywhere on the sheet is a win', () => {
  const sheet = sheetFor('win', 90);
  const row7 = sheet[7].filter(Boolean);
  assert.deepEqual(fullRows(sheet, row7), [7]);
  assert.deepEqual(fullRows(sheet, row7.slice(1)), []);
  assert.equal(missing(sheet, row7.slice(1))[7], 1);
});
