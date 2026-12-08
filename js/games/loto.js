// Lô tô: the Vietnamese bingo of Tết fairs and family parties. A caller draws numbers 1-90 and sings them out;
// players mark them on their ticket. The first to fill a whole row shouts "Kinh!" and wins.
//
// Tickets: 3 rows x 9 columns; every row has 5 numbers. Column 0 holds 1-9, columns 1-7 hold 10-19 ... 70-79,
// column 8 holds 80-90. Tickets and the calling order come from seeds, so anyone can check a "Kinh!":
// the ticket of a player is ticketFor(roomSeed + playerKey), and the calls are drawOrder(roomSeed).

/** A small fast seeded random generator (mulberry32) from any string. */
export function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) { h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const colRange = (c) => (c === 0 ? [1, 9] : c === 8 ? [80, 90] : [c * 10, c * 10 + 9]);

/** A 3 x 9 ticket: rows of 9 cells, each a number or 0 (blank). */
export function ticketFor(seedText) {
  const r = rng(`ticket|${seedText}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = [0, 1, 2].map(() => {
      const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
      return new Set(cols.slice(0, 5));
    });
    const perCol = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => rows.filter((row) => row.has(c)).length);
    if (perCol.some((n) => n === 0)) continue;
    const grid = [new Array(9).fill(0), new Array(9).fill(0), new Array(9).fill(0)];
    for (let c = 0; c < 9; c++) {
      const [lo, hi] = colRange(c);
      const pool = [];
      for (let n = lo; n <= hi; n++) pool.push(n);
      const picks = [];
      for (let k = 0; k < perCol[c]; k++) picks.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
      picks.sort((a, b) => a - b);
      let k = 0;
      for (let row = 0; row < 3; row++) if (rows[row].has(c)) grid[row][c] = picks[k++];
    }
    return grid;
  }
  throw new Error('ticket');
}

/** The order the caller draws 1..90 for a round. */
export function drawOrder(seedText) {
  const r = rng(`draw|${seedText}`);
  const all = Array.from({ length: 90 }, (_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}

/** Rows (0-2) of a ticket whose five numbers have all been called. */
export function fullRows(ticket, called) {
  const set = called instanceof Set ? called : new Set(called);
  return ticket.map((row, i) => (row.filter(Boolean).every((n) => set.has(n)) ? i : -1)).filter((i) => i >= 0);
}
/** How many numbers a row still needs (for "chờ" = one away). */
export function missing(ticket, called) {
  const set = called instanceof Set ? called : new Set(called);
  return ticket.map((row) => row.filter((n) => n && !set.has(n)).length);
}

// ---------- The caller's words (Vietnamese) ----------
const ONES = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
export function numberWords(n) {
  if (n < 10) return ONES[n];
  if (n === 10) return 'mười';
  const t = Math.floor(n / 10), u = n % 10;
  const tens = t === 1 ? 'mười' : `${ONES[t]} mươi`;
  if (u === 0) return tens;
  if (u === 1) return t === 1 ? 'mười một' : `${tens} mốt`;
  if (u === 4 && t > 1) return `${tens} tư`;
  if (u === 5) return `${tens} lăm`;
  return `${tens} ${ONES[u]}`;
}

// Short, playful calls written for this site (in the spirit of the fair caller, not quoted from songs).
const FUN = {
  1: 'Số một, đứng đầu cả làng', 2: 'Hai bàn tay, vỗ cho thật kêu', 3: 'Ba chú heo, ăn no ngủ kỹ', 5: 'Năm ngón tay, xòe ra chào bạn',
  7: 'Bảy sắc cầu vồng, rực rỡ trên trời', 8: 'Tám chân bạch tuộc, bơi lội tung tăng', 9: 'Chín bậc thang, leo lên thật cao',
  10: 'Mười điểm mười, cả lớp vỗ tay', 12: 'Mười hai con giáp, năm nay con gì?', 15: 'Rằm trăng tròn, rước đèn đi chơi',
  20: 'Hai mươi, đôi mươi phơi phới', 22: 'Hai con vịt, bơi qua bơi lại', 24: 'Hai mươi bốn giờ, một ngày trọn vẹn',
  30: 'Ba mươi Tết, gói bánh chưng xanh', 33: 'Ba ba, bò chậm mà chắc', 36: 'Ba mươi sáu phố phường Hà Nội',
  44: 'Bốn bốn, ghế bốn chân vững vàng', 49: 'Bốn mươi chín, chỉ còn một nữa thôi', 50: 'Năm mươi, đi được nửa đường',
  55: 'Năm lăm, hai bàn tay xinh xinh', 60: 'Sáu mươi giây, một phút trôi qua', 66: 'Sáu sáu, lộc lộc đầy nhà',
  68: 'Sáu tám, lộc phát đến nơi', 77: 'Bảy bảy, hai cây gậy đi dạo', 79: 'Thần tài nhỏ, ai có chưa?',
  80: 'Tám mươi, ông bà mạnh khỏe', 86: 'Tám sáu, phát lộc phát tài', 88: 'Tám tám, hai người tuyết mập mạp', 90: 'Chín mươi, số cuối cùng rồi!',
};
const TAILS = ['Ai có chưa nè?', 'Dò kỹ nha các bạn!', 'Có ai chờ con này không?', 'Nhanh tay đánh dấu nào!', 'Số đẹp quá trời!'];

/** What the caller says for a number, in Vietnamese (always) and an English line. */
export function callLine(n, r = Math.random) {
  const vi = FUN[n] ? `${FUN[n]}. Số ${numberWords(n)}!` : `Số ${numberWords(n)}! ${TAILS[Math.floor(r() * TAILS.length)]}`;
  return { vi, en: `Number ${n}!`, speak: `Số ${numberWords(n)}` };
}
