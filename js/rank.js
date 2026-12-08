// Ranks (by rating), the daily challenge and star rules shown on the site. The server uses the same numbers.
export const TIERS = [
  { min: 1600, icon: '👑', vi: 'Huyền thoại', en: 'Legend', cls: 'legend' },
  { min: 1400, icon: '💎', vi: 'Kim cương', en: 'Diamond', cls: 'diamond' },
  { min: 1250, icon: '🥇', vi: 'Vàng', en: 'Gold', cls: 'gold' },
  { min: 1100, icon: '🥈', vi: 'Bạc', en: 'Silver', cls: 'silver' },
  { min: 0, icon: '🥉', vi: 'Đồng', en: 'Bronze', cls: 'bronze' },
];
export const tierOf = (rating) => TIERS.find((x) => (rating || 1000) >= x.min);
export const LEVEL_STARS = [1, 2, 3, 5];

/** Same formula as the server (supabase/functions/game-club/logic.ts). */
export function challengeFor(date = new Date()) {
  const d = Math.floor(date.getTime() / 86400000);
  return { game: ['chess', 'connect4', 'caro', 'xiangqi'][d % 4], level: 1 + (d % 3) };
}
