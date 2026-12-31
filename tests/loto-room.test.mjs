// A Lô tô room from start to "Kinh!": one caller and two players on a pretend network.
// The caller draws by hand, only the caller's state says who sees the numbers, a wrong "Kinh!" is refused
// and costs a wait, a right one ends the round.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { hostname: 'localhost' };
globalThis.document = { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' };
const { joinLoto, judgeClaim, DENY_WAIT_MS, SPEEDS } = await import('../js/net/lotoRoom.js');
const { sheetFor, drawOrder, fullRows } = await import('../js/games/loto.js');

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A pretend Realtime service: channels of the same name hear each other, as on the real one. */
function network() {
  const rooms = new Map();
  const client = () => ({
    channel(name, opts) {
      const key = opts.config.presence.key;
      const room = rooms.get(name) || rooms.set(name, { members: new Map(), chans: new Set() }).get(name);
      const handlers = [];
      const fire = (type, event, arg) => handlers.filter((h) => h.type === type && h.event === event).forEach((h) => setTimeout(() => h.cb(arg), 0));
      const ch = {
        key, fire,
        on(type, filter, cb) { handlers.push({ type, event: filter.event, cb }); return ch; },
        subscribe(cb) { room.chans.add(ch); setTimeout(() => cb('SUBSCRIBED'), 0); return ch; },
        presenceState() { return Object.fromEntries([...room.members].map(([k, m]) => [k, [m]])); },
        async track(meta) {
          const isNew = !room.members.has(key);
          room.members.set(key, { ...meta });
          for (const c of room.chans) { c.fire('presence', 'sync'); if (isNew) c.fire('presence', 'join', { key }); }
        },
        async untrack() { room.members.delete(key); for (const c of room.chans) c.fire('presence', 'sync'); },
        async send({ event, payload }) { for (const c of room.chans) if (c !== ch) c.fire('broadcast', event, { payload: JSON.parse(JSON.stringify(payload)) }); },
      };
      return ch;
    },
    async removeChannel(ch) { for (const room of rooms.values()) room.chans.delete(ch); },
  });
  return client;
}

/** `paper: false` is a screen from before 3.2: it cannot show a paper sheet and has no "next number" button. */
async function seat(net, code, key, log, paper = true) {
  const room = await joinLoto(code, { avatar: '🐯', adj: 1, country: 'vn' }, (kind, detail) => log.push({ kind, detail }), { realtime: async () => net(), key, paper });
  await wait(30);
  return room;
}

test('judgeClaim: a full row wins, anything else is refused, and a refused player waits', () => {
  const sheet = sheetFor('judge', 90);
  const row = sheet[4].filter(Boolean);
  assert.equal(judgeClaim(sheet, row, 0, 1000000), 'win');
  assert.equal(judgeClaim(sheet, row.slice(1), 0, 1000000), 'deny');
  assert.equal(judgeClaim(sheet, row, 1000000 - DENY_WAIT_MS + 1, 1000000), 'wait');
  assert.equal(judgeClaim(sheet, row, 1000000 - DENY_WAIT_MS, 1000000), 'win');
  assert.deepEqual(SPEEDS, [0, 7, 5, 3.5]);
});

test('a room: the caller draws by hand, a wrong Kinh is refused, a right one ends the round', async () => {
  const net = network();
  const hostLog = [], annaLog = [], benLog = [];
  const host = await seat(net, 'ROOM1', 'host', hostLog);
  const anna = await seat(net, 'ROOM1', 'anna', annaLog);
  const ben = await seat(net, 'ROOM1', 'ben', benLog);
  await wait(400); // the caller greets newcomers with the state
  assert.equal(host.isHost, true);
  assert.equal(anna.isHost, false);
  assert.equal(ben.members.length, 3);

  // New rooms: only the caller sees the numbers, and the caller draws by hand.
  assert.equal(host.state.secret, true);
  assert.equal(host.state.speed, 0);
  assert.equal(anna.state.secret, true);

  // A player cannot run the game.
  anna.start(); anna.next(); anna.setSecret(false);
  await wait(30);
  assert.equal(host.state.status, 'lobby');
  assert.equal(host.state.secret, true);

  host.start();
  await wait(30);
  assert.equal(anna.state.status, 'playing');
  assert.equal(anna.state.fmt, 2);
  assert.equal(anna.state.idx, 0);
  // Everybody holds a sheet of nine rows, and the caller can work out each one.
  assert.equal(anna.ticket().length, 9);
  assert.deepEqual(host.ticketOf('anna'), anna.ticket());
  assert.notDeepEqual(anna.ticket(), ben.ticket());

  // Nothing is drawn until the caller draws.
  await wait(200);
  assert.equal(host.state.idx, 0);
  host.next(); host.next(); host.next();
  await wait(30);
  assert.equal(ben.state.idx, 3);
  assert.deepEqual(ben.calls(), drawOrder(host.state.seed, host.state.max).slice(0, 3));

  // Anna shouts too early: refused, everyone hears about it, and the round goes on.
  anna.claim();
  await wait(30);
  assert.equal(host.state.status, 'playing');
  assert.ok(annaLog.some((e) => e.kind === 'deny' && e.detail.by === 'anna'));
  assert.ok(benLog.some((e) => e.kind === 'deny' && e.detail.by === 'anna'));
  assert.ok(hostLog.some((e) => e.kind === 'deny' && e.detail.by === 'anna'));

  // The caller draws until Ben has a full row. Ben shouts: the round is over and Ben is the winner.
  let guard = 0;
  while (!fullRows(ben.ticket(), ben.calls()).length && guard++ < 99) { host.next(); await wait(5); }
  assert.ok(fullRows(ben.ticket(), ben.calls()).length > 0);
  const drawn = host.state.idx;
  ben.claim();
  await wait(30);
  assert.equal(host.state.status, 'over');
  assert.deepEqual(anna.state.winners, ['ben']);
  host.next();
  await wait(30);
  assert.equal(host.state.idx, drawn, 'no number is drawn after the round');

  // Anna may have had a row at the same number, but she is still paying for her wrong shout: no second winner from her.
  anna.claim();
  await wait(30);
  assert.deepEqual(host.state.winners, ['ben']);

  // Between rounds the caller may let everyone see the numbers, or pick a speed for the clock.
  host.setSecret(false);
  host.setSpeed(3.5);
  await wait(30);
  assert.equal(ben.state.secret, false);
  assert.equal(ben.state.speed, 3.5);
  host.setSpeed(4); // not one of the speeds
  await wait(30);
  assert.equal(ben.state.speed, 3.5);

  await host.leave(); await anna.leave(); await ben.leave();
});

test('a caller on the version before 3.2: everyone sees the numbers and plays tickets of three rows', async () => {
  const net = network();
  const log = [];
  // The old caller is a bare channel that sends the old kind of state.
  const old = net().channel('game-room:ROOM2', { config: { presence: { key: 'old' } } });
  old.on('broadcast', { event: 'hello' }, () => {}).subscribe(() => {});
  await old.track({ avatar: '🐶', adj: 0, at: 1 });
  const me = await seat(net, 'ROOM2', 'me', log);
  await old.send({ event: 'loto', payload: { v: 5, round: 1, seed: 'abc', idx: 2, status: 'playing', speed: 5, max: 90, winners: [], overIdx: -1, kind: 'loto' } });
  await wait(30);
  assert.equal(me.isHost, false);
  assert.equal(me.state.secret, false);
  assert.equal(me.state.fmt, 1);
  assert.equal(me.ticket().length, 3);
  await me.leave();
});

test('a player on the version before 3.2 in a paper room keeps a ticket of three rows, and is judged on it', async () => {
  const net = network();
  const host = await seat(net, 'ROOM3', 'host', []);
  const old = await seat(net, 'ROOM3', 'old', [], false);
  const neu = await seat(net, 'ROOM3', 'neu', []);
  await wait(400);
  assert.equal(host.isHost, true);
  host.start();
  await wait(30);
  assert.equal(host.state.fmt, 2);
  assert.equal(neu.ticket().length, 9);
  assert.equal(old.ticket().length, 3);
  // The caller knows which ticket each player holds.
  assert.deepEqual(host.ticketOf('old'), old.ticket());
  assert.deepEqual(host.ticketOf('neu'), neu.ticket());
  assert.equal(host.ticket().length, 9);
  let guard = 0;
  while (!fullRows(old.ticket(), old.calls()).length && guard++ < 99) { host.next(); await wait(5); }
  // The player with the newer sheet may have a row too by now; the older player shouts first here.
  old.claim();
  await wait(30);
  assert.equal(host.state.status, 'over');
  assert.deepEqual(neu.state.winners, ['old']);
  await host.leave(); await old.leave(); await neu.leave();
});

test('a screen from before 3.2 that runs a room plays the old way: numbers for all, a clock, three rows', async () => {
  const net = network();
  const host = await seat(net, 'ROOM4', 'host', [], false);
  const neu = await seat(net, 'ROOM4', 'neu', []);
  await wait(400);
  assert.equal(host.isHost, true);
  assert.equal(neu.state.secret, false);
  assert.equal(neu.state.speed, 5);
  host.start();
  await wait(30);
  assert.equal(neu.state.fmt, 1);
  assert.equal(neu.ticket().length, 3);
  assert.deepEqual(host.ticketOf('neu'), neu.ticket());
  await host.leave(); await neu.leave();
});

test('when the caller leaves a secret round, an older screen that takes over shows the numbers and starts a clock', async () => {
  const net = network();
  const host = await seat(net, 'ROOM5', 'host', []);
  const old = await seat(net, 'ROOM5', 'old', [], false);
  await wait(400);
  host.start(); host.next(); host.next();
  await wait(30);
  assert.equal(old.state.secret, true);
  assert.equal(old.state.speed, 0);
  const before = old.ticket();
  await host.leave();
  await wait(60);
  assert.equal(old.isHost, true);
  assert.equal(old.state.secret, false);
  assert.equal(old.state.speed, 5);
  assert.equal(old.state.idx, 2, 'the round goes on where it was');
  assert.deepEqual(old.ticket(), before, 'and nobody gets another ticket in the middle of a round');
  await old.leave();
});

test('when the caller leaves, a 3.2 player carries on by hand and keeps the numbers secret', async () => {
  const net = network();
  const host = await seat(net, 'ROOM6', 'host', []);
  const next = await seat(net, 'ROOM6', 'next', []);
  await wait(400);
  host.start(); host.next();
  await wait(30);
  await host.leave();
  await wait(60);
  assert.equal(next.isHost, true);
  assert.equal(next.state.secret, true);
  assert.equal(next.state.speed, 0);
  next.next();
  assert.equal(next.state.idx, 2);
  await next.leave();
});
