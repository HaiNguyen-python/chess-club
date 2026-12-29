// All games of the club, with the facts the app needs to show them.
import { chess } from './chess.js';
import { xiangqi } from './xiangqi.js';
import { caro } from './caro.js';
import { connect4 } from './connect4.js';
import { oanquan } from './oanquan.js';
import { checkers } from './checkers.js';

export const GAMES = { chess, xiangqi, caro, connect4, oanquan, checkers };

/** Lobby cards, in display order. `soon` games are shown as coming next. */
export const CATALOG = [
  { id: 'chess', icon: '♞', color: 'violet', vi: 'Cờ vua', en: 'Chess', tagVi: 'Vua, hậu, mã, xe… chiếu hết để thắng!', tagEn: 'Trap the king.', age: '6+' },
  { id: 'xiangqi', icon: '帥', color: 'red', vi: 'Cờ tướng', en: 'Xiangqi', tagVi: 'Sông, cung, pháo, mã: bắt tướng để thắng!', tagEn: 'Cannons across the river.', age: '7+' },
  { id: 'caro', icon: '✕', color: 'teal', vi: 'Cờ caro', en: 'Gomoku', tagVi: 'Năm quân liền nhau là thắng!', tagEn: 'Five in a row wins.', age: '5+' },
  { id: 'connect4', icon: '●', color: 'sun', vi: 'Bốn liên tiếp', en: 'Connect Four', tagVi: 'Thả đĩa, nối bốn đĩa là thắng!', tagEn: 'Drop discs, line up four.', age: '4+' },
  { id: 'oanquan', icon: '◐', color: 'leaf', vi: 'Ô ăn quan', en: 'Mandarin Squares', tagVi: 'Rải sỏi, ăn quan: trò dân gian Việt Nam!', tagEn: 'Sow the stones, take the mandarins.', age: '5+', isNew: true },
  { id: 'loto', icon: '🎱', color: 'rose', vi: 'Lô tô', en: 'Bingo', tagVi: 'Nghe gọi số, dò vé, hô "Kinh!" là thắng!', tagEn: 'Hear the number, mark it, shout first.', age: '4+', isNew: true, party: true },
  { id: 'checkers', icon: '◎', color: 'violet', vi: 'Cờ đam', en: 'Checkers', tagVi: 'Nhảy chéo qua quân bạn để ăn, lên hàng cuối thành vua!', tagEn: 'Jump, capture, get crowned.', age: '6+', isNew: true },
  { id: 'ludo', icon: '🎲', color: 'sky', vi: 'Cờ cá ngựa', en: 'Ludo', tagVi: '2-4 người, gieo xúc xắc', tagEn: 'Horses, dice and luck.', soon: true },
];

/** Names of the two sides in each game. */
export const SIDES = {
  chess: [{ vi: 'Trắng', en: 'White' }, { vi: 'Đen', en: 'Black' }],
  xiangqi: [{ vi: 'Đỏ', en: 'Red' }, { vi: 'Đen', en: 'Black' }],
  caro: [{ vi: 'X', en: 'X' }, { vi: 'O', en: 'O' }],
  connect4: [{ vi: 'Đỏ', en: 'Red' }, { vi: 'Xanh', en: 'Blue' }],
  oanquan: [{ vi: 'Phe Xanh', en: 'Green' }, { vi: 'Phe Cam', en: 'Orange' }],
  checkers: [{ vi: 'Đỏ', en: 'Red' }, { vi: 'Đen', en: 'Black' }],
};
