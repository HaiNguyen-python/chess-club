// Live parts of the club outside a room: the "players online now" counter and the quick-match queues.
// Both are presence-only private channels (only signed-in accounts), so nothing is stored.
//   game-club:online      every signed-in player on the site shares only a country code
//   game-lobby:<game>     players waiting for an opponent share avatar, nickname word, country and rating
import { realtime, tabKey } from './room.js';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// ---------- Online now ----------
let online = null, onlineList = [];
const onlineListeners = [];
export const onlineNow = () => onlineList;
export function onOnline(f) { onlineListeners.push(f); }
export async function joinOnline(country) {
  if (online) return;
  try {
    const rt = await realtime();
    online = rt.channel('game-club:online', { config: { private: true, presence: { key: tabKey() } } });
    online.on('presence', { event: 'sync' }, () => {
      const ps = online.presenceState();
      onlineList = Object.keys(ps).map((k) => (ps[k][0] || {}).c || null);
      onlineListeners.forEach((f) => { try { f(); } catch { /* ignore */ } });
    }).subscribe((status) => { if (status === 'SUBSCRIBED') online.track({ c: country || null }); });
  } catch { online = null; }
}
export function updateOnlineCountry(country) { if (online) online.track({ c: country || null }).catch(() => {}); }

// ---------- Quick match ----------
async function hashCode(text) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return b;
}

/**
 * Waits in the queue for one game. Everyone in the queue sees the same list (oldest first) and pairs
 * 1st with 2nd, 3rd with 4th... so both players of a pair pick the same room without talking.
 * onWaiting(players) shows the queue; onMatch({ code, seat }) is called once.
 */
export async function joinQueue(game, me, { onWaiting, onMatch }) {
  const rt = await realtime();
  const key = tabKey();
  const at = Date.now();
  const ch = rt.channel(`game-lobby:${game}`, { config: { private: true, presence: { key } } });
  let done = false;
  const leave = async () => { done = true; try { await ch.untrack(); } catch { /* ignore */ } try { await rt.removeChannel(ch); } catch { /* ignore */ } };

  ch.on('presence', { event: 'sync' }, async () => {
    if (done) return;
    const ps = ch.presenceState();
    const list = Object.keys(ps).map((k) => ({ key: k, ...(ps[k][0] || {}) }))
      .filter((p) => typeof p.at === 'number')
      .sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
    onWaiting(list);
    const i = list.findIndex((p) => p.key === key);
    if (i < 0) return;
    const partner = list[i % 2 === 0 ? i + 1 : i - 1];
    if (!partner) return;
    done = true;
    const pair = [list[i - (i % 2)], list[i - (i % 2) + 1]];
    const bytes = await hashCode(`${game}|${pair[0].key}|${pair[1].key}|${pair[0].at}`);
    const code = Array.from(bytes.slice(0, 5), (x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
    // Who plays first is a coin flip both sides agree on.
    const firstIsOlder = bytes[5] % 2 === 0;
    const iAmOlder = pair[0].key === key;
    const seat = iAmOlder === firstIsOlder ? 0 : 1;
    // Stay in the queue a moment so the partner's screen sees the same pair, then leave.
    setTimeout(leave, 1500);
    onMatch({ code, seat, partner });
  });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 12000);
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') { clearTimeout(t); ch.track({ avatar: me.avatar, adj: me.adj, c: me.country || null, r: me.rating || 1000, at }).then(resolve, reject); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(t); reject(new Error(status)); }
    });
  });
  return { leave };
}
