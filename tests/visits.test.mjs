import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { makeDesk } from '../server.mjs';
import { endpoint } from '../service.js';
import { blank, initial, transition } from '../rules.js';
import { dishes, places, mealTotals, remaining, totals, inCity } from '../web/data.js';

const hh = { 'x-sandbox-key': 'ab'.repeat(16) };
const phone = (n = 1) => ({ 'x-trnky-player': n.toString(16).padStart(32, '0') });
const claim = (code, n = 1) => ({ ...phone(n), 'x-trnky-invite': code });
const headers = (h) => ({ ...h, 'Content-Type': 'application/json' });
const body = (revision, action) => JSON.stringify(action ? { revision, action } : {});
const register = ['register', 1, 0, 1, 3, 1];
const startGame = async (t) => {
  const server = await makeDesk();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return async (h = hh, revision = 0, action) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/trnky', {
      method: 'POST',
      headers: headers(h),
      body: body(revision, action),
    });
    return { status: response.status, ...(await response.json()) };
  };
};
const eq = (r, status) => assert.equal(r.status, status, r.error || 'unexpected response');
const checked = (s, a) => transition(s, a);
test('the registration catalogue accepts only a complete fictional record for a free card', () => {
  const s = initial();
  for (const a of [
    ['register', 1, 0, 1, 3, 0],
    ['register', 1, 0, 1, 4, 1],
    ['register', 5, 0, 0, 1, 1],
    ['register', 1, 'name', 0, 1, 1],
    ['register', 1, 0, 1, 3, 1, 'extra'],
  ])
    assert.throws(() => checked(s, a));
  const r = checked(s, register);
  assert.equal(inCity(r, 1), false);
  assert.throws(() => checked(r, ['apply', 1, 0]), /outside/);
  assert.throws(() => checked(r, register), /claimed/);
  const entered = checked(r, ['admit', 1]);
  assert.equal(entered.visits[1].proof, 'checked');
  assert.ok(inCity(entered, 1));
  assert.throws(() => checked(entered, ['admit', 1]), /visit/);
  const busy = checked(entered, ['apply', 1, 0]);
  assert.throws(() => checked(busy, ['leave', 1]), /unfinished/);
  const left = checked(checked(busy, ['cancel', 1]), ['leave', 1]);
  assert.equal(inCity(left, 1), false);
  assert.throws(() => checked(left, ['vote', 1, 1]), /outside/);
});
test('on-site registration also works without a phone', () => {
  const s = checked(initial(), ['walk', 0, 1, 1, 3, 1]);
  assert.equal(s.visits[0].method, 'desk');
  assert.equal(s.visits[0].joined, s.minute);
  assert.equal(inCity(s, 0), true);
  assert.equal(s.visits[0].digest, null);
});
test('orders reserve stock and funds until delivery, cancellation releases both once', () => {
  let s = checked(initial(), ['cash', 3, 1]);
  assert.throws(() => checked(s, ['order', 0, 0]), /money/);
  s = checked(s, ['order', 3, 0]);
  assert.equal(s.people[3].wallet, 18);
  assert.equal(remaining(s, 0), 2);
  assert.deepEqual(mealTotals(s), { open: 1, held: 12, served: 0, sales: 0 });
  assert.equal(totals(s).funds, 10);
  assert.throws(() => checked(s, ['order', 3, 0]), /repeat/);
  const cancelled = checked(s, ['refund', 3, 1]);
  assert.equal(cancelled.people[3].wallet, 30);
  assert.equal(remaining(cancelled, 0), 3);
  assert.throws(() => checked(cancelled, ['serve', 3, 1]), /receipt/);
  assert.throws(() => checked(cancelled, ['refund', 3, 1]), /receipt/);
  const done = checked(s, ['serve', 3, 1]);
  assert.equal(totals(done).funds, 22);
  assert.deepEqual(mealTotals(done), { open: 0, held: 0, served: 1, sales: 12 });
  assert.throws(() => checked(done, ['refund', 3, 1]), /receipt/);
  assert.throws(() => checked(done, ['serve', 3, 1]), /receipt/);
  for (const day of [s, cancelled, done])
    assert.equal(
      totals(day).earned,
      day.people.reduce((sum, p) => sum + p.wallet, 0) + mealTotals(day).held + totals(day).funds
    );
});
test('limited servings and a closed kitchen reject new orders', () => {
  let s = blank();
  for (const p of s.people) p.wallet = 100;
  for (let i = 0; i < dishes[1].stock; i++) s = checked(s, ['order', i, 1]);
  assert.equal(remaining(s, 1), 0);
  assert.throws(() => checked(s, ['order', 4, 1]), /soldout/);
  const t = checked(s, ['refund', 0, 1]);
  assert.equal(checked(t, ['order', 4, 1]).people[4].wallet, 91);
  t.minute = 390;
  assert.throws(() => checked(t, ['order', 4, 1]), /closed/);
});
test('a single scan wins a race and only its phone sees the player view', async (t) => {
  const send = await startGame(t);
  const created = await send(hh, 0, register);
  eq(created, 200);
  const code = created.state.visits[1].code;
  assert.match(code, /^[a-f0-9]{32}$/);
  assert.ok(!JSON.stringify(created.state).includes('nonce'));
  const pre = await send(claim(code));
  eq(pre, 200);
  assert.deepEqual(Object.keys(pre.state).sort(), ['expires', 'id']);
  assert.equal(pre.state.id, 1);
  const race = await Promise.all(
    Array.from({ length: 20 }, (_, i) => send(claim(code, i + 1), 1, ['enter', 1]))
  );
  assert.equal(race.filter((r) => r.status === 200).length, 1);
  assert.equal(race.filter((r) => r.status === 403).length, 19);
  const accepted = race.findIndex((r) => r.status === 200) + 1;
  const who = phone(accepted),
    result = await send(who);
  eq(result, 200);
  assert.equal(result.revision, 2);
  assert.equal(result.state.id, 1);
  assert.equal(result.state.me.wallet, 0);
  for (const field of ['people', 'visits', 'writeNonce', 'seal', 'device', 'digest', 'code'])
    assert.ok(!(field in result.state));
  assert.equal(result.state.stubs.length, 0);
  eq(await send(claim(code)), 403);
  const parent = await send();
  assert.equal(parent.state.visits[1].paired, true);
  assert.equal(parent.state.visits[1].code, null);
  for (const op of [
    ['cash', 3, 1],
    ['serve', 1, 1],
    ['tick'],
    ['limit', 0, 2],
    ['leave', 1],
    ['register', 2, 0, 1, 2, 1],
    ['vote', 2, 0],
  ])
    eq(await send(who, 2, op), 403);
  eq(await send(who, 2, ['apply', 1, 0]), 200);
  const stale = await send(who, 2, ['start', 1]);
  eq(stale, 409);
  assert.equal(stale.state.me.work.place, 0);
  assert.ok(!stale.state.people);
  eq(await send(who, 3, ['cancel', 1]), 200);
  const fresh = await send(hh, 4, ['reissue', 1]);
  eq(fresh, 200);
  eq(await send(who), 403);
  const newcode = fresh.state.visits[1].code;
  assert.notEqual(newcode, code);
  eq(await send(claim(newcode, 77), 5, ['enter', 1]), 200);
  eq(await send(hh, 6, ['leave', 1]), 200);
  eq(await send(phone(77)), 403);
});
test('a phone completes a shift and places an order which can only be served once', async (t) => {
  const send = await startGame(t);
  let r = await send(hh, 0, register);
  eq(r, 200);
  r = await send(claim(r.state.visits[1].code), 1, ['enter', 1]);
  eq(r, 200);
  for (const action of [
    ['apply', 1, 0],
    ['start', 1],
    ['answer', 1, places[0].tasks[0][5]],
    ['notice', 1],
    ['answer', 1, places[0].tasks[1][5]],
    ['sign', 1],
    ['cash', 1, 2],
    ['order', 1, 0],
  ]) {
    r = await send(phone(), r.revision, action);
    eq(r, 200);
  }
  assert.equal(r.state.me.wallet, 18);
  assert.equal(r.state.orders[0].number, 1);
  assert.equal((await send()).state.orders.length, 1);
  eq(await send(hh, r.revision, ['leave', 1]), 422);
  const served = await Promise.all(
    Array.from({ length: 14 }, () => send(hh, r.revision, ['serve', 1, 1]))
  );
  assert.equal(served.filter((r) => r.status === 200).length, 1);
  assert.equal(served.filter((r) => r.status === 409).length, 13);
  r = await send(phone());
  eq(r, 200);
  assert.equal(r.state.orders[0].served, r.state.minute);
  eq(await send(phone(), r.revision, ['refund', 1, 1]), 422);
  eq(await send(hh, r.revision, ['leave', 1]), 200);
  eq(await send(phone()), 403);
});
test('expiry is enforced on the server and projections are not plain-text access keys', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const path of ['schema.sql', 'visits.sql'])
    db.exec(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
  const driver = {
    prepare(sql) {
      return {
        bind(...args) {
          const stmt = db.prepare(sql);
          return { first: () => stmt.get(...args) ?? null, all: () => stmt.all(...args) };
        },
      };
    },
    batch(seq) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const results = seq.map((x) => ({ results: x.all() }));
        db.exec('COMMIT');
        return results;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  const send = async (now, h = hh, revision = 0, action) => {
    const response = await endpoint(
      new Request('https://localhost/api/trnky', {
        method: 'POST',
        headers: headers(h),
        body: body(revision, action),
      }),
      driver,
      now
    );
    return { status: response.status, ...(await response.json()) };
  };
  const result = await send(1000, hh, 0, register);
  eq(result, 200);
  const code = result.state.visits[1].code;
  const visit = db.prepare('SELECT * FROM trnky_registrations').get();
  assert.equal(visit.guardian, 0);
  assert.equal(visit.proof, 'sample');
  const pass = db.prepare('SELECT * FROM trnky_passes').get();
  assert.equal(pass.invitation.length, 64);
  assert.equal(pass.valid_until, 1900);
  assert.equal(JSON.stringify(db.prepare('SELECT * FROM trnky_days').get()).includes(code), false);
  eq(await send(1899, claim(code)), 200);
  eq(await send(1900, claim(code)), 403);
  const after = await send(1901);
  assert.equal(after.state.visits[1].code, null);
  eq(await send(1901, hh, 1, ['admit', 1]), 200);
  assert.equal(db.prepare('SELECT proof FROM trnky_registrations').get().proof, 'checked');
  eq(await send(1902, hh, 2, ['cash', 3, 1]), 200);
  eq(await send(1903, hh, 3, ['order', 3, 1]), 200);
  eq(await send(1904, hh, 4, ['serve', 3, 1]), 200);
  const order = db.prepare('SELECT * FROM trnky_meals').get();
  assert.equal(order.price, 9);
  assert.equal(order.served_min, 30);
  // Failure of the secondary table must roll back the debit and the day.
  db.exec(
    "CREATE TRIGGER forbid BEFORE INSERT ON trnky_meals BEGIN SELECT RAISE(ABORT,'test failure'); END;"
  );
  eq(await send(1905, hh, 5, ['order', 3, 0]), 503);
  const fresh = await send(1906);
  assert.equal(fresh.revision, 5);
  assert.equal(fresh.state.people[3].wallet, 21);
  assert.equal(fresh.state.orders.length, 1);
});
