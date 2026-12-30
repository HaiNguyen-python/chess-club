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
 * What a waiting player does next, from the list of everybody in the queue (their cards) and their own
 * choice so far. A card may carry m (the player it wants to meet) and l (1 = sure about it). Two players are
 * matched only when both are sure about each other, so people who arrive in the same second, or whose clocks
 * are wrong, never end up alone in a room.
 * n counts how often a player gave up a partner it was sure about, and a is the n of the other player when this
 * one said yes: an answer to an older try no longer counts.
 * Returns { m, l, n, a, match } where match is the other player's card once both sides agree.
 */
export function pairUp(cards, key, mine) {
  const list = cards.slice().sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
  let { m = null, l = 0, n = 0, a = 0 } = mine;
  const yes = (p) => p.l && p.m === key && (p.a || 0) === n;
  if (l) {
    const x = list.find((p) => p.key === m);
    if (x && yes(x)) return { m, l, n, a, match: x };
    if (x && !(x.l && x.m !== key) && (x.n || 0) === a) return { m, l, n, a, match: null }; // wait for the answer
    m = null; l = 0; a = 0; n++;                   // gone, or sure about somebody else
  }
  const wantsMe = list.find(yes);
  if (wantsMe) return { m: wantsMe.key, l: 1, n, a: wantsMe.n || 0, match: wantsMe };
  const free = list.filter((p) => p.key === key || !p.l);
  const k = free.findIndex((p) => p.key === key);
  const x = k < 0 ? null : free[k % 2 === 0 ? k + 1 : k - 1];
  if (!x) return { m: null, l: 0, n, a: 0, match: null };
  return x.m === key ? { m: x.key, l: 1, n, a: x.n || 0, match: null } : { m: x.key, l: 0, n, a: 0, match: null };
}

/**
 * Waits in the queue for one game. onWaiting(players) shows the queue; onMatch({ code, seat }) is called once.
 */
export async function joinQueue(game, me, { onWaiting, onMatch }) {
  const rt = await realtime();
  const key = tabKey();
  const at = Date.now();
  const ch = rt.channel(`game-lobby:${game}`, { config: { private: true, presence: { key } } });
  let done = false, mine = { m: null, l: 0, n: 0, a: 0 }, unsure = null;
  const card = () => ({ avatar: me.avatar, adj: me.adj, c: me.country || null, r: me.rating || 1000, at, n: mine.n, ...(mine.m ? { m: mine.m, l: mine.l, a: mine.a } : {}) });
  const leave = async () => { done = true; clearTimeout(unsure); try { await ch.untrack(); } catch { /* ignore */ } try { await rt.removeChannel(ch); } catch { /* ignore */ } };

  async function look() {
    if (done) return;
    const ps = ch.presenceState();
    const list = Object.keys(ps).map((k) => { const a = ps[k]; return { ...(a[a.length - 1] || {}), key: k }; }).filter((p) => typeof p.at === 'number');
    onWaiting(list);
    if (!list.some((p) => p.key === key)) return;
    const next = pairUp(list, key, mine);
    if (next.m !== mine.m || next.l !== mine.l || next.n !== mine.n || next.a !== mine.a) {
      mine = { m: next.m, l: next.l, n: next.n, a: next.a };
      ch.track(card()).catch(() => {});
      clearTimeout(unsure);
      // No answer in time: look for somebody else.
      if (mine.l && !next.match) unsure = setTimeout(() => { if (!done) { mine = { m: null, l: 0, n: mine.n + 1, a: 0 }; ch.track(card()).catch(() => {}); } }, 5000);
    }
    const partner = next.match;
    if (!partner) return;
    done = true;
    clearTimeout(unsure);
    const pair = [{ key, at }, partner].sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
    const bytes = await hashCode(`${game}|${pair[0].key}|${pair[1].key}|${pair[0].at}`);
    const code = Array.from(bytes.slice(0, 5), (x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
    // Who plays first is a coin flip both sides agree on.
    const firstIsOlder = bytes[5] % 2 === 0;
    const iAmOlder = pair[0].key === key;
    const seat = iAmOlder === firstIsOlder ? 0 : 1;
    // Stay in the queue a moment so the partner's screen sees the answer, then leave.
    setTimeout(leave, 2500);
    onMatch({ code, seat, partner });
  }
  ch.on('presence', { event: 'sync' }, look);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 12000);
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') { clearTimeout(t); ch.track(card()).then(resolve, reject); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(t); reject(new Error(status)); }
    });
  });
  return { leave };
}
