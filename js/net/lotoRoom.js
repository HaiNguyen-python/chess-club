// Online Lô tô rooms: one caller (the host, the oldest member) and any number of players, through the same
// PRIVATE Realtime channel kind as game rooms ("game-room:<CODE>", signed-in accounts only). Nothing is stored.
//
// The host owns the state and calls a number every few seconds:
//   { v, round, seed, idx, status: 'lobby' | 'playing' | 'over', speed, max, winners: [key], overIdx }
// Calls are drawOrder(seed).slice(0, idx); a player's ticket is ticketFor(`${seed}|${key}`), so the host (and
// everyone else) can check a "Kinh!" claim. When the host leaves, the next oldest member carries on.
import { realtime, tabKey, joinOrder, newer, wake } from './room.js';
import { drawOrder, ticketFor, fullRows, MAXES } from '../games/loto.js';
import { REACTIONS } from './room.js';

export const SPEEDS = [7, 5, 3.5];

export async function joinLoto(code, me, onChange) {
  const key = tabKey();
  let at = Date.now();
  const rt = await realtime();
  const channel = rt.channel(`game-room:${code}`, { config: { private: true, presence: { key }, broadcast: { self: false } } });
  let members = [], hostKey = '', left = false, timer = null, settled = false;
  let st = { v: 0, round: 0, seed: '', idx: 0, status: 'lobby', speed: 5, max: 99, winners: [], overIdx: -1, kind: 'loto' };
  const emit = (kind, detail) => { try { onChange(kind, detail); } catch (e) { console.error(e); } };
  const send = (event, payload) => channel.send({ type: 'broadcast', event, payload }).catch(() => {});
  const isHost = () => settled && hostKey === key;
  const publish = () => { st.v++; send('loto', st); emit('state'); };
  const calls = () => (st.seed ? drawOrder(st.seed, st.max).slice(0, st.idx) : []);

  // Only the host runs the caller's clock.
  function syncTimer() {
    const want = isHost() && st.status === 'playing';
    if (want && !timer) {
      timer = setInterval(() => {
        if (!isHost() || st.status !== 'playing') return syncTimer();
        st.idx++;
        if (st.idx >= st.max) { st.idx = st.max; st.status = 'over'; st.overIdx = st.max; }
        publish();
      }, Math.max(2500, st.speed * 1000));
    } else if (!want && timer) { clearInterval(timer); timer = null; }
  }
  function restartTimer() { if (timer) { clearInterval(timer); timer = null; } syncTimer(); }

  function computeHost() {
    const sorted = members.slice().sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
    const was = hostKey;
    hostKey = sorted.length ? sorted[0].key : key;
    if (settled && hostKey === key && was && was !== key) publish();
    else if (settled && was === key && hostKey !== key) send('loto', st);
    syncTimer();
  }
  const track = () => channel.track({ avatar: me.avatar, adj: me.adj, c: me.country || null, at });
  // Same order of members as in game rooms (see room.js): newcomers and people who come back go last.
  function settle() {
    if (settled || !members.some((m) => m.key === key)) return;
    const next = joinOrder(at, members.filter((m) => m.key !== key));
    settled = true;
    if (next !== at) { at = next; members.find((m) => m.key === key).at = at; track().catch(() => {}); }
  }

  function hostClaim(by) {
    if (!st.seed) return;
    const ok = fullRows(ticketFor(`${st.seed}|${by}`, st.max), calls()).length > 0;
    if (!ok) return;
    if (st.status === 'playing') { st.status = 'over'; st.overIdx = st.idx; st.winners = [by]; syncTimer(); publish(); }
    else if (st.status === 'over' && st.idx === st.overIdx && !st.winners.includes(by)) { st.winners.push(by); publish(); }
  }

  channel
    .on('presence', { event: 'sync' }, () => {
      const ps = channel.presenceState();
      members = Object.keys(ps).map((k) => {
        const m = ps[k][0] || {};
        return { key: k, avatar: m.avatar, adj: m.adj | 0, at: m.at || 0, country: typeof m.c === 'string' ? m.c : null };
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
      st = { ...payload, max: payload.max || 90, winners: (payload.winners || []).slice() };
      emit('state');
      syncTimer();
    })
    .on('broadcast', { event: 'state' }, () => emit('kind', 'room'))
    .on('broadcast', { event: 'hello' }, () => { if (isHost()) send('loto', st); })
    .on('broadcast', { event: 'claim' }, ({ payload }) => { if (payload && isHost() && payload.round === st.round) hostClaim(payload.by); })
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

  const refresher = setInterval(async () => { try { await realtime(); } catch { /* next time */ } }, 4 * 60 * 1000);
  const onShow = () => { if (document.visibilityState === 'visible') { wake(); if (!isHost()) send('hello', {}); } };
  document.addEventListener('visibilitychange', onShow);

  const api = {
    code, key,
    get members() { return members.map((m) => ({ ...m, me: m.key === key, host: m.key === hostKey })); },
    get state() { return st; },
    get isHost() { return isHost(); },
    calls,
    ticket: () => (st.seed ? ticketFor(`${st.seed}|${key}`, st.max) : null),
    ticketOf: (k) => (st.seed ? ticketFor(`${st.seed}|${k}`, st.max) : null),
    start() {
      if (!isHost()) return;
      st.round++; st.seed = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
      st.idx = 0; st.status = 'playing'; st.winners = []; st.overIdx = -1;
      publish(); restartTimer();
    },
    pause(on) { if (!isHost()) return; if (on && st.status === 'playing') st.status = 'paused'; else if (!on && st.status === 'paused') st.status = 'playing'; publish(); restartTimer(); },
    /** Numbers up to 99 or up to 90; only between rounds, because it changes the tickets. */
    setMax(max) { if (!isHost() || !MAXES.includes(max) || st.status === 'playing' || st.status === 'paused') return; st.max = max; if (st.status === 'over') { st.status = 'lobby'; st.seed = ''; st.idx = 0; st.winners = []; st.overIdx = -1; } publish(); },
    setSpeed(sec) { if (!isHost() || !SPEEDS.includes(sec)) return; st.speed = sec; publish(); restartTimer(); },
    claim() {
      if (st.status !== 'playing' && st.status !== 'over') return;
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
