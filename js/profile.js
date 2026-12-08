// The player's fun identity on this device: an animal avatar and a generated nickname.
// Children never type a name, so no personal details appear in rooms.
import { t } from './i18n.js';
import { isCountry, guessCountry } from './countries.js';

export const AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐧', '🦁', '🐨', '🐙', '🦄', '🐢', '🐰', '🐻', '🦉', '🐬', '🐝', '🦖'];
const ADJ = [
  ['Dũng cảm', 'Brave'], ['Thông minh', 'Clever'], ['Vui vẻ', 'Happy'], ['Nhanh nhẹn', 'Speedy'], ['Tốt bụng', 'Kind'],
  ['Lấp lánh', 'Sparkly'], ['Bình tĩnh', 'Calm'], ['Tinh nghịch', 'Cheeky'], ['Mạnh mẽ', 'Mighty'], ['Tò mò', 'Curious'],
];
const ANIMAL = {
  '🦊': ['Cáo', 'Fox'], '🐼': ['Gấu trúc', 'Panda'], '🐯': ['Hổ', 'Tiger'], '🐸': ['Ếch', 'Frog'], '🐧': ['Chim cánh cụt', 'Penguin'],
  '🦁': ['Sư tử', 'Lion'], '🐨': ['Gấu koala', 'Koala'], '🐙': ['Bạch tuộc', 'Octopus'], '🦄': ['Kỳ lân', 'Unicorn'], '🐢': ['Rùa', 'Turtle'],
  '🐰': ['Thỏ', 'Bunny'], '🐻': ['Gấu', 'Bear'], '🦉': ['Cú', 'Owl'], '🐬': ['Cá heo', 'Dolphin'], '🐝': ['Ong', 'Bee'], '🦖': ['Khủng long', 'Dino'],
};

const KEY = 'gc.profile';
export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && AVATARS.includes(p.avatar) && Number.isInteger(p.adj)) {
      if (p.country !== null && !isCountry(p.country)) p.country = guessCountry();
      return p;
    }
  } catch { /* ignore */ }
  const p = { avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)], adj: Math.floor(Math.random() * ADJ.length), country: guessCountry() };
  saveProfile(p);
  return p;
}
export function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } }

/** "Cáo Dũng cảm" / "Brave Fox", in the current language. Also works for other players' {avatar, adj}. */
export function nickname(p) {
  const a = ANIMAL[p.avatar] || ['Bạn', 'Friend'];
  const adj = ADJ[((p.adj % ADJ.length) + ADJ.length) % ADJ.length];
  return t(`${a[0]} ${adj[0]}`, `${adj[1]} ${a[1]}`);
}
export const ADJ_COUNT = ADJ.length;

/** Wins, draws and losses per game, on this device only. */
export function addResult(gameId, outcome) {
  try {
    const all = JSON.parse(localStorage.getItem('gc.stats') || '{}');
    const g = all[gameId] || { w: 0, d: 0, l: 0 };
    g[outcome] = (g[outcome] || 0) + 1;
    all[gameId] = g;
    localStorage.setItem('gc.stats', JSON.stringify(all));
  } catch { /* ignore */ }
}
export function stats(gameId) {
  try { return JSON.parse(localStorage.getItem('gc.stats') || '{}')[gameId] || { w: 0, d: 0, l: 0 }; } catch { return { w: 0, d: 0, l: 0 }; }
}
