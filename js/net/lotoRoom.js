// Online Lô tô rooms: one caller (the host, the oldest member) and any number of players, through the same
// PRIVATE Realtime channel kind as game rooms ("game-room:<CODE>", signed-in accounts only). Nothing is stored.
//
// The host owns the state. The host draws each number by hand (speed 0), or lets the clock draw one every few seconds:
//   { v, round, seed, idx, status: 'lobby' | 'playing' | 'paused' | 'over', speed, max, winners: [key], overIdx, secret, fmt }
// Calls are drawOrder(seed).slice(0, idx); a player's sheet is sheetFor(`${seed}|${key}`), so the host can
// check a "Kinh!" claim. When the host leaves, the next oldest member carries on.
// secret: only the caller's screen shows the numbers; the caller reads them aloud and the players listen.
// fmt 2: players hold a paper sheet of nine rows (before 3.2 it was one ticket of three rows).
//
// Old and new versions can meet in one room for a short while after an update (a phone that still runs the
// page it had open). So every player says in the presence data which kind of ticket their screen can show
// (f: 2 = paper sheet), and the caller judges each "Kinh!" on the ticket that player really holds. A screen
// from before 3.2 that runs a room gets the old way of playing: numbers for all, a clock, tickets of three rows.
import { realtime, tabKey, joinOrder, newer, wake } from './room.js';
import { drawOrder, ticketFor, sheetFor, fullRows, MAXES } from '../games/loto.js';
import { REACTIONS } from './room.js';

/** Seconds between two numbers; 0 means the caller draws each number by hand. */
export const SPEEDS = [0, 7, 5, 3.5];
/** After a wrong "Kinh!" a player waits this long before the next one, so nobody wins by pressing the button again and again. */
export const DENY_WAIT_MS = 15000;

/** What a "Kinh!" is worth: 'win' for a full row of called numbers, 'wait' while a wrong claim is still being paid for, 'deny' otherwise. */
export function judgeClaim(sheet, called, lastDeniedAt, now) {
  if (now - (lastDeniedAt || 0) < DENY_WAIT_MS) return 'wait';
  return fullRows(sheet, called).length > 0 ? 'win' : 'deny';
}

/**
 * `opts.paper`: this screen shows paper sheets and has the caller's "next number" button (3.2 and later).
 * `opts.realtime` and `opts.key` are for the tests only: another realtime client and another tab key.
 */
export async function joinLoto(code, me, onChange, opts = {}) {
  const paper = opts.paper === true;
  const key = opts.key || tabKey();
  let at = Date.now();
  const connect = opts.realtime || realtime;
  const rt = await connect();
  const channel = rt.channel(`game-room:${code}`, { config: { private: true, presence: { key }, broadcast: { self: false } } });
  let members = [], hostKey = '', left = false, timer = null, settled = false;
  let st = { v: 0, round: 0, seed: '', idx: 0, status: 'lobby', speed: paper ? 0 : 5, max: 99, winners: [], overIdx: -1, kind: 'loto', secret: paper, fmt: paper ? 2 : 1 };
  const denied = new Map(); // player key -> time of that player's last wrong "Kinh!"
  const emit = (kind, detail) => { try { onChange(kind, detail); } catch (e) { console.error(e); } };
  const send = (event, payload) => channel.send({ type: 'broadcast', event, payload }).catch(() => {});
  // Not after leaving: the last presence message of a room arrives when the player is already gone.
  const isHost = () => !left && settled && hostKey === key;
  const publish = () => { st.v++; send('loto', st); emit('state'); };
  const calls = () => (st.seed ? drawOrder(st.seed, st.max).slice(0, st.idx) : []);
  // A paper sheet for a player whose screen can show one, in a round that is played on paper; otherwise the
  // ticket of three rows (a caller or a player on the older version).
  const paperOf = (k) => st.fmt === 2 && (k === key ? paper : members.some((m) => m.key === k && m.fmt === 2));
  const sheetOf = (k) => (paperOf(k) ? sheetFor : ticketFor)(`${st.seed}|${k}`, st.max);
  function drawNext() {
    st.idx++;
    if (st.idx >= st.max) { st.idx = st.max; st.status = 'over'; st.overIdx = st.max; }
    publish();
  }

  // Only the host runs the caller's clock, and only when the caller chose a speed.
  function syncTimer() {
    const want = isHost() && st.status === 'playing' && st.speed > 0;
    if (want && !timer) {
      timer = setInterval(() => {
        if (!isHost() || st.status !== 'playing' || !(st.speed > 0)) return syncTimer();
        drawNext();
      }, Math.max(2500, st.speed * 1000));
    } else if (!want && timer) { clearInterval(timer); timer = null; }
  }
  function restartTimer() { if (timer) { clearInterval(timer); timer = null; } syncTimer(); }

  function computeHost() {
    const sorted = members.slice().sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
    const was = hostKey;
    hostKey = sorted.length ? sorted[0].key : key;
    if (settled && hostKey === key && was && was !== key) {
      // A screen from before 3.2 that takes over cannot draw by hand or keep the numbers to itself.
      if (!paper) { st.secret = false; if (!(st.speed > 0)) st.speed = 5; }
      publish();
    }
    else if (settled && was === key && hostKey !== key) send('loto', st);
    syncTimer();
  }
  const track = () => channel.track({ avatar: me.avatar, adj: me.adj, c: me.country || null, at, f: paper ? 2 : 1 });
  // Same order of members as in game rooms (see room.js): newcomers and people who come back go last.
  function settle() {
    if (settled || !members.some((m) => m.key === key)) return;
    const next = joinOrder(at, members.filter((m) => m.key !== key));
    settled = true;
    if (next !== at) { at = next; members.find((m) => m.key === key).at = at; track().catch(() => {}); }
  }

  function hostClaim(by) {
    if (!st.seed) return;
    const now = Date.now();
    const verdict = judgeClaim(sheetOf(by), calls(), denied.get(by), now);
    if (verdict === 'wait') return;
    if (verdict === 'deny') {
      // A wrong "Kinh!": everyone hears about it, and that player waits a moment before the next try.
      denied.set(by, now);
      const p = { by, round: st.round };
      send('deny', p); emit('deny', p);
      return;
    }
    if (st.status === 'playing' || st.status === 'paused') { st.status = 'over'; st.overIdx = st.idx; st.winners = [by]; syncTimer(); publish(); }
    else if (st.status === 'over' && st.idx === st.overIdx && !st.winners.includes(by)) { st.winners.push(by); publish(); }
  }

  channel
    .on('presence', { event: 'sync' }, () => {
      const ps = channel.presenceState();
      members = Object.keys(ps).map((k) => {
        const m = ps[k][0] || {};
        return { key: k, avatar: m.avatar, adj: m.adj | 0, at: m.at || 0, country: typeof m.c === 'string' ? m.c : null, fmt: m.f === 2 ? 2 : 1 };
      });
      settle();
      computeHost();
      emit('members');
    })
    .on('presence', { event: 'join' }, ({ key: k }) => { if (isHost() && k !== key) setTimeout(() => send('loto', st), 300); })
    .on('broadcast', { event: 'loto' }, ({ payload }) => {
      if (!payload || payload.kind !== 'loto') return;
      if (newer(st, payload)) { if (!isHost()) send('loto', st); return; }
      if (isHost() && !newer(payload, st)) return;
      // A caller on the older version sends no "secret" and no "fmt": everyone sees the numbers, tickets of three rows.
      st = { ...payload, max: payload.max || 90, winners: (payload.winners || []).slice(), secret: payload.secret === true, fmt: payload.fmt === 2 ? 2 : 1, speed: Number(payload.speed) || 0 };
      emit('state');
      syncTimer();
    })
    .on('broadcast', { event: 'state' }, () => emit('kind', 'room'))
    .on('broadcast', { event: 'hello' }, () => { if (isHost()) send('loto', st); })
    .on('broadcast', { event: 'claim' }, ({ payload }) => { if (payload && isHost() && payload.round === st.round) hostClaim(payload.by); })
    .on('broadcast', { event: 'deny' }, ({ payload }) => { if (payload && payload.round === st.round && typeof payload.by === 'string') emit('deny', payload); })
    .on('broadcast', { event: 'react' }, ({ payload }) => { if (payload && REACTIONS.includes(payload.emoji)) emit('react', payload); });

  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 12000);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(t);
        settled = false; at = Date.now();
        track().then(() => { send('hello', {}); resolve(); }, reject);
      } else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !left) { clearTimeout(t); reject(new Error(status)); }
    });
  });

  const refresher = setInterval(async () => { try { await connect(); } catch { /* next time */ } }, 4 * 60 * 1000);
  const onShow = () => { if (document.visibilityState === 'visible') { wake(); if (!isHost()) send('hello', {}); } };
  document.addEventListener('visibilitychange', onShow);

  const api = {
    code, key,
    get members() { return members.map((m) => ({ ...m, me: m.key === key, host: m.key === hostKey })); },
    get state() { return st; },
    get isHost() { return isHost(); },
    calls,
    ticket: () => (st.seed ? sheetOf(key) : null),
    ticketOf: (k) => (st.seed ? sheetOf(k) : null),
    start() {
      if (!isHost()) return;
      st.round++; st.seed = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
      st.idx = 0; st.status = 'playing'; st.winners = []; st.overIdx = -1; st.fmt = paper ? 2 : 1;
      denied.clear();
      publish(); restartTimer();
    },
    /** The caller draws the next number by hand. */
    next() { if (!isHost() || st.status !== 'playing' || st.idx >= st.max) return; drawNext(); restartTimer(); },
    /** Who sees the numbers: only the caller (who reads them aloud) or everyone. Only between rounds. */
    setSecret(on) { if (!isHost() || st.status === 'playing' || st.status === 'paused') return; st.secret = !!on; publish(); },
    pause(on) { if (!isHost()) return; if (on && st.status === 'playing') st.status = 'paused'; else if (!on && st.status === 'paused') st.status = 'playing'; publish(); restartTimer(); },
    /** Numbers up to 99 or up to 90; only between rounds, because it changes the tickets. */
    setMax(max) { if (!isHost() || !MAXES.includes(max) || st.status === 'playing' || st.status === 'paused') return; st.max = max; if (st.status === 'over') { st.status = 'lobby'; st.seed = ''; st.idx = 0; st.winners = []; st.overIdx = -1; } publish(); },
    setSpeed(sec) { if (!isHost() || !SPEEDS.includes(sec)) return; st.speed = sec; publish(); restartTimer(); },
    claim() {
      if (st.status !== 'playing' && st.status !== 'paused' && st.status !== 'over') return;
      if (isHost()) hostClaim(key); else send('claim', { round: st.round, by: key });
    },
    react(emoji) { if (!REACTIONS.includes(emoji)) return; const p = { emoji, by: key }; send('react', p); emit('react', p); },
    async leave() {
      left = true;
      if (timer) clearInterval(timer);
      clearInterval(refresher);
      document.removeEventListener('visibilitychange', onShow);
      try { await channel.untrack(); } catch { /* ignore */ }
      try { await rt.removeChannel(channel); } catch { /* ignore */ }
    },
  };
  return api;
}
