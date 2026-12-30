// Live rooms: friends play on their own devices through one PRIVATE Supabase Realtime channel,
// "game-room:<CODE>". Only signed-in HaiEduTech accounts may join (policies on realtime.messages).
// Nothing is stored: the game lives in the channel while people are in it.
//
// Presence (who is here): { avatar, adj, at } per tab. The member with the lowest `at` is the HOST and keeps
// the official room state; when the host leaves, the next one takes over with the same copy.
// `at` starts as the clock of the device, but clocks can be wrong, so a newcomer that finds people in the
// room moves its own `at` behind theirs (see joinOrder). Someone whose connection dropped comes back last.
// Every state carries a round and a version: a newer one always wins, also over the copy of a host that
// was away for a while (a phone that slept).
// Broadcast events:
//   state   host -> all   { v, game, options, round, moves, seats, status, result, rematch }
//   hello   new -> host   ask for the state
//   sit     any -> host   { seat }  (seat null = stand up)
//   move    player -> all { round, ply, move, by }
//   resign  player -> all { round, by }
//   rematch player -> host { round, by }
//   react   any -> all    { emoji, by }
//   config  host only (inside state)
// Players never type anything: names are generated, reactions are a fixed set of emoji.
import { DB, account } from '../account.js';
import { GAMES } from '../games/index.js';

export const REACTIONS = ['👍', '😮', '😂', '🎉', '🤔', '❤️', '👏', '😅'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(b, (x) => CODE_CHARS[x % CODE_CHARS.length]).join('');
}
export const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[IO01L]/g, '').slice(0, 5);
export const validCode = (c) => /^[A-HJ-KM-NP-Z2-9]{5}$/.test(c);

// One presence key per tab, kept across reloads so a refresh gets the same seat back.
export function tabKey() {
  try {
    let k = sessionStorage.getItem('gc.tab');
    if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('gc.tab', k); }
    return k;
  } catch { return Math.random().toString(36).slice(2); }
}

/** The `at` a newcomer should use: behind everybody who is already in the room. */
export const joinOrder = (at, others) => Math.max(at, ...others.map((m) => (m.at || 0) + 1));
/** True when state `a` is newer than state `b`. */
export const newer = (a, b) => a.round > b.round || (a.round === b.round && a.v > b.v);

let client = null;
/** After a phone wakes up its connection may be dead without knowing it: open it again at once. */
export function wake() {
  try {
    if (!client) return;
    if (!client.isConnected()) client.connect(); else client.sendHeartbeat();
  } catch { /* the client also retries by itself */ }
}
export async function realtime() {
  if (!client) {
    const { RealtimeClient } = await import('../vendor/realtime-client.mjs');
    client = new RealtimeClient(`${DB.url.replace(/^http/, 'ws')}/realtime/v1`, { params: { apikey: DB.key } });
  }
  const tk = await account.accessToken();
  if (!tk) throw new Error('signed-out');
  client.setAuth(tk);
  return client;
}

/** Rebuilds the game position from the list of moves. */
export function replay(gameId, options, moves) {
  const game = GAMES[gameId];
  const s = game.create(options || {});
  for (const m of moves) if (!game.play(s, m)) break;
  return s;
}

/**
 * Join (or create) a room. me = { avatar, adj }. onChange(kind, detail) is called with
 * 'members', 'state', 'move', 'react', 'status' or 'error'.
 */
export async function joinRoom(code, me, onChange) {
  const key = tabKey();
  let at = Date.now();
  const rt = await realtime();
  const channel = rt.channel(`game-room:${code}`, { config: { private: true, presence: { key }, broadcast: { self: false } } });

  let members = [];      // [{ key, avatar, adj, at }]
  let hostKey = '';
  let left = false;
  let settled = false;   // true once this member has its place in the order; until then it is never the host
  // The room state. Every member keeps a copy; the host's copy is the official one.
  let st = { v: 0, game: 'chess', options: {}, round: 0, moves: [], seats: [null, null], status: 'lobby', result: null, rematch: [] };
  let pos = replay(st.game, st.options, st.moves);
  const emit = (kind, detail) => { try { onChange(kind, detail); } catch (e) { console.error(e); } };
  const send = (event, payload) => channel.send({ type: 'broadcast', event, payload }).catch(() => {});
  const isHost = () => settled && hostKey === key;

  function setState(next, from) {
    const gameChanged = next.game !== st.game || JSON.stringify(next.options) !== JSON.stringify(st.options) || next.round !== st.round;
    const movesChanged = next.moves.length !== st.moves.length || gameChanged;
    st = { ...next, seats: next.seats.slice(), moves: next.moves.slice(), rematch: (next.rematch || []).slice() };
    if (movesChanged) pos = replay(st.game, st.options, st.moves);
    emit('state', { from });
  }
  function publish() { st.v++; send('state', st); emit('state', { from: key }); }

  // The host checks for the end of the game after every change.
  function hostCheck() {
    if (!isHost() || st.status !== 'playing') return;
    const r = GAMES[st.game].result(pos);
    if (r) { st.status = 'over'; st.result = { winner: r.winner, reason: r.reason, cells: r.cells, score: r.score }; }
  }

  function applyMove({ round, ply, move, by }) {
    if (st.status !== 'playing' || round !== st.round || ply !== st.moves.length) return false;
    const game = GAMES[st.game];
    if (st.seats[game.turn(pos)] !== by) return false;
    if (!game.play(pos, move)) return false;
    st.moves.push(move);
    return true;
  }

  function computeHost() {
    const sorted = members.slice().sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
    const was = hostKey;
    hostKey = sorted.length ? sorted[0].key : key;
    if (!settled) return;
    if (hostKey === key && was !== key && was !== '') publish(); // just became host: tell everyone
    else if (was === key && hostKey !== key) send('state', st);  // handed over: the new host gets the latest copy
  }
  const track = () => channel.track({ avatar: me.avatar, adj: me.adj, c: me.country || null, r: me.ratings || {}, at });
  // The first list after joining shows who was here before: take the place behind them.
  function settle() {
    if (settled || !members.some((m) => m.key === key)) return;
    const next = joinOrder(at, members.filter((m) => m.key !== key));
    settled = true;
    if (next !== at) {
      at = next;
      members.find((m) => m.key === key).at = at;
      track().catch(() => {});
    }
  }

  channel
    .on('presence', { event: 'sync' }, () => {
      const ps = channel.presenceState();
      members = Object.keys(ps).map((k) => {
        const m = ps[k][0] || {};
        return { key: k, avatar: m.avatar, adj: m.adj | 0, at: m.at || 0, country: typeof m.c === 'string' ? m.c : null, ratings: m.r && typeof m.r === 'object' ? m.r : {} };
      });
      settle();
      computeHost();
      emit('members');
    })
    .on('presence', { event: 'join' }, ({ key: k }) => { if (isHost() && k !== key) setTimeout(() => send('state', st), 300); })
    .on('broadcast', { event: 'state' }, ({ payload }) => {
      if (!payload || !GAMES[payload.game]) return;
      if (newer(st, payload)) { if (!isHost()) send('state', st); return; } // the sender missed something
      if (isHost() && !newer(payload, st)) return;
      // My last move may still be on its way (or was lost with the connection): send it again, do not take it back.
      const n = payload.moves.length;
      const mine = payload.round === st.round && payload.status === 'playing' && st.moves.length === n + 1
        && st.seats[GAMES[st.game].turn(replay(st.game, st.options, st.moves.slice(0, n)))] === key && JSON.stringify(st.moves.slice(0, n)) === JSON.stringify(payload.moves) ? st.moves[n] : undefined;
      if (mine !== undefined) {
        st.v = payload.v; st.seats = payload.seats.slice();
        send('move', { round: st.round, ply: n, move: mine, by: key });
        emit('state', { from: 'host' });
        return;
      }
      setState(payload, 'host');
    })
    // Somebody opened a Bingo room with a game link (or typed a Bingo code on the front page).
    .on('broadcast', { event: 'loto' }, () => emit('kind', 'loto'))
    .on('broadcast', { event: 'hello' }, () => { if (isHost()) send('state', st); })
    .on('broadcast', { event: 'sit' }, ({ payload }) => {
      if (!isHost() || !payload) return;
      hostSit(payload.by, payload.seat);
    })
    .on('broadcast', { event: 'move' }, ({ payload }) => {
      if (!payload) return;
      if (applyMove(payload)) { emit('move', payload); if (isHost()) { hostCheck(); publish(); } }
      else if (!isHost()) send('hello', {});
    })
    .on('broadcast', { event: 'resign' }, ({ payload }) => {
      if (!payload || !isHost() || payload.round !== st.round || st.status !== 'playing') return;
      const seat = st.seats.indexOf(payload.by);
      if (seat < 0) return;
      st.status = 'over'; st.result = { winner: 1 - seat, reason: 'resign' };
      publish();
    })
    .on('broadcast', { event: 'rematch' }, ({ payload }) => { if (payload && isHost()) hostRematch(payload.by, payload.round); })
    .on('broadcast', { event: 'react' }, ({ payload }) => {
      if (payload && REACTIONS.includes(payload.emoji)) emit('react', payload);
    });

  function hostSit(by, seat) {
    if (st.status === 'playing' && st.seats.includes(by)) return; // no swapping seats mid-game
    if (seat === null || seat === undefined) {
      st.seats = st.seats.map((k) => (k === by ? null : k));
    } else if (seat === 0 || seat === 1) {
      if (st.seats[seat] && st.seats[seat] !== by && members.some((m) => m.key === st.seats[seat])) return;
      st.seats = st.seats.map((k) => (k === by ? null : k));
      st.seats[seat] = by;
    }
    publish();
  }
  function hostRematch(by, round) {
    if (round !== st.round || st.status !== 'over' || !st.seats.includes(by)) return;
    if (!st.rematch.includes(by)) st.rematch.push(by);
    if (st.seats.every((k) => k && st.rematch.includes(k))) startRound(true);
    else publish();
  }
  function startRound(swap) {
    if (swap) st.seats = [st.seats[1], st.seats[0]];
    st.round++; st.moves = []; st.status = 'playing'; st.result = null; st.rematch = [];
    pos = replay(st.game, st.options, st.moves);
    publish();
  }

  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), 12000);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(t);
        // Also runs after a lost connection: the member comes back last and asks for what it missed.
        settled = false; at = Date.now();
        track().then(() => { send('hello', {}); resolve(); }, reject);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(t);
        if (!left) reject(new Error(status));
      } else if (status === 'CLOSED' && !left) emit('error', status);
    });
  });

  // Hand the channel a fresh token before the old one runs out.
  const refresher = setInterval(async () => { try { const tk = await account.accessToken(); if (tk) client.setAuth(tk); } catch { /* next time */ } }, 4 * 60 * 1000);

  // Back from another app or a locked screen: check the connection and ask for the latest state.
  const onShow = () => { if (document.visibilityState === 'visible') { wake(); if (!isHost()) send('hello', {}); } };
  document.addEventListener('visibilitychange', onShow);

  const api = {
    code,
    key,
    get members() { return members.map((m) => ({ ...m, me: m.key === key, host: m.key === hostKey, seat: st.seats.indexOf(m.key) })); },
    get state() { return st; },
    get position() { return pos; },
    get isHost() { return isHost(); },
    /** My seat (0 or 1) or -1 when watching. */
    get seat() { return st.seats.indexOf(key); },
    sit(seat) { if (isHost()) hostSit(key, seat); else send('sit', { by: key, seat }); },
    setGame(game, options) {
      if (!isHost() || st.status === 'playing' || !GAMES[game]) return;
      st.game = game; st.options = options || {}; st.moves = []; st.status = 'lobby'; st.result = null; st.rematch = [];
      pos = replay(st.game, st.options, st.moves);
      publish();
    },
    canStart: () => isHost() && st.status !== 'playing' && st.seats.every((k) => k && members.some((m) => m.key === k)),
    start() { if (api.canStart()) startRound(false); },
    move(move) {
      const p = { round: st.round, ply: st.moves.length, move, by: key };
      if (!applyMove(p)) return false;
      send('move', p);
      emit('move', p);
      if (isHost()) { hostCheck(); publish(); }
      return true;
    },
    resign() {
      if (st.status !== 'playing' || api.seat < 0) return;
      if (isHost()) { st.status = 'over'; st.result = { winner: 1 - api.seat, reason: 'resign' }; publish(); }
      else send('resign', { round: st.round, by: key });
    },
    rematch() { if (isHost()) hostRematch(key, st.round); else send('rematch', { round: st.round, by: key }); },
    backToLobby() { if (isHost() && st.status === 'over') { st.status = 'lobby'; st.moves = []; st.result = null; st.rematch = []; pos = replay(st.game, st.options, []); publish(); } },
    /** The host ends a game whose player has been gone for a while. */
    playerGone(seat) {
      if (!isHost() || st.status !== 'playing') return;
      st.status = 'over'; st.result = { winner: 1 - seat, reason: 'left' }; publish();
    },
    react(emoji) {
      if (!REACTIONS.includes(emoji)) return;
      const p = { emoji, by: key };
      send('react', p);
      emit('react', p);
    },
    async leave() {
      left = true;
      clearInterval(refresher);
      document.removeEventListener('visibilitychange', onShow);
      try { await channel.untrack(); } catch { /* ignore */ }
      try { await client.removeChannel(channel); } catch { /* ignore */ }
    },
  };
  return api;
}
