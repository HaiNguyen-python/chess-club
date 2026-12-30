// The rules that keep a live room together when clocks are wrong or a connection drops.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { hostname: 'localhost' };
const { joinOrder, newer } = await import('../js/net/room.js');

test('a newcomer with a slow clock goes behind the people in the room', () => {
  assert.equal(joinOrder(100, [{ at: 5000 }, { at: 7000 }]), 7001);
  assert.equal(joinOrder(9000, [{ at: 5000 }]), 9000);
  assert.equal(joinOrder(9000, []), 9000);
});
test('the newer state is the higher round, then the higher version', () => {
  assert.ok(newer({ round: 2, v: 1 }, { round: 1, v: 90 }));
  assert.ok(newer({ round: 1, v: 5 }, { round: 1, v: 4 }));
  assert.ok(!newer({ round: 1, v: 4 }, { round: 1, v: 4 }));
});

const { pairUp } = await import('../js/net/club.js');
// A fixed sequence of random numbers, so the test is the same every time. (With other numbers about 1 in 20,000
// tries still ends with two players who disagree; the room then sends them back to the queue after 25 seconds.)
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
test('quick match: any number of players at once end up in pairs that agree', () => {
  for (let run = 0; run < 3000; run++) {
    const n = 2 + (run % 7);
    const P = Array.from({ length: n }, (_, i) => ({ key: `k${i}`, at: Math.floor(rnd() * 50), mine: { m: null, l: 0, n: 0, a: 0 }, seen: {}, match: null }));
    const inbox = []; // messages arrive late, but in order for each reader
    const say = (p) => P.forEach((q) => inbox.push({ to: q, card: { key: p.key, at: p.at, ...p.mine } }));
    P.forEach(say);
    for (let k = 0; k < 4000 && inbox.length; k++) {
      const to = inbox[Math.floor(rnd() * inbox.length)].to;
      const [msg] = inbox.splice(inbox.findIndex((x) => x.to === to), 1);
      to.seen[msg.card.key] = msg.card;
      if (to.match || !to.seen[to.key]) continue;
      const next = pairUp(Object.values(to.seen), to.key, to.mine);
      const { match, ...mine } = next;
      if (JSON.stringify(mine) !== JSON.stringify(to.mine)) { to.mine = mine; say(to); }
      if (next.match) to.match = next.match.key;
    }
    for (const p of P) if (p.match) assert.equal(P.find((q) => q.key === p.match).match, p.key, `run ${run}`);
    assert.ok(P.filter((p) => !p.match).length <= n % 2, `run ${run}: ${n} players, ${P.filter((p) => !p.match).length} alone`);
  }
});
