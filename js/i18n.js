// Vietnamese and English. t(vi, en) picks the current language; the choice is remembered on this device.
let lang = 'vi';
try {
  const saved = localStorage.getItem('gc.lang');
  lang = saved === 'en' || saved === 'vi' ? saved : (navigator.language || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
} catch { /* storage blocked */ }
const listeners = [];

export const t = (vi, en) => (lang === 'vi' ? vi : en);
export const getLang = () => lang;
export function setLang(l) {
  lang = l === 'en' ? 'en' : 'vi';
  try { localStorage.setItem('gc.lang', lang); } catch { /* ignore */ }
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
  mandarins: ['Hết quan, dân rải về nhà: đếm điểm!', 'Both mandarins are taken: count the points!'],
};
