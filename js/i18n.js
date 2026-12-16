// v1.5: the site is English only. t(vi, en) is kept so the Vietnamese texts stay in the code
// if a second language comes back later, but it always returns the English text.
const lang = 'en';
const listeners = [];

export const t = (vi, en) => (lang === 'vi' ? vi : en);
export const getLang = () => lang;
export function setLang() {
  document.documentElement.lang = lang;
  listeners.forEach((f) => f());
}
export const onLang = (f) => listeners.push(f);

export const REASONS = {
  checkmate: ['Chiếu hết!', 'Checkmate!'],
  stalemate: ['Hết nước đi', 'Stalemate'],
  fifty: ['Hòa: quá lâu không ăn quân', 'Draw: too long without a capture'],
  material: ['Hòa: không đủ quân để thắng', 'Draw: not enough pieces to win'],
  repetition: ['Hòa: lặp lại thế cờ 3 lần', 'Draw: the same position three times'],
  five: ['Năm quân liền nhau!', 'Five in a row!'],
  four: ['Bốn đĩa liền nhau!', 'Four in a row!'],
  full: ['Hòa: bàn cờ đã đầy', 'Draw: the board is full'],
  resign: ['Đã xin thua', 'Resigned'],
  left: ['Người chơi kia đã rời phòng', 'The other player left'],
  blocked: ['Hết đường đi', 'No moves left'],
  wipeout: ['Ăn hết quân!', 'Every piece captured!'],
  quiet: ['Hòa: 40 nước không ăn quân, không đi quân thường', 'Draw: 40 moves with no capture'],
  mandarins: ['Hết quan, dân rải về nhà: đếm điểm!', 'Both mandarins are taken: count the stones!'],
};
