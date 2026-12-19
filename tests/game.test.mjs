import test from 'node:test';
import assert from 'node:assert/strict';
import { blank, initial, transition as act } from '../rules.js';
import {
  places, free, readyToSign, wage, END, totals, time, dayStatement, deskQueue, remainingTasks,
} from '../web/data.js';

function run(s, actions) {
  for (const a of actions) {
    const prior = s,
      before = JSON.stringify(prior);
    s = act(s, a);
    assert.equal(JSON.stringify(prior), before);
    assert.equal(
      totals(s).earned,
      s.people.reduce((sum, p) => sum + p.wallet, 0) + totals(s).funds + totals(s).grant
    );
  }
  return s;
}
const job = (id, k) => [
  ['apply', id, k],
  ['start', id],
  ['answer', id, places[k].tasks[0][5]],
  ['notice', id],
  ['answer', id, places[k].tasks[1][5]],
  ['sign', id],
];
test('A half hour earns 30 after 25 percent city tax', () => {
  const s = run(blank(), job(0, 0));
  assert.equal(time(s.minute), '08:30');
  assert.equal(s.people[0].wallet, 0);
  assert.equal(totals(s).owed, 30);
  assert.equal(s.stubs[0].mins, 30);
  const r = act(s, ['cash', 0, 1]);
  assert.equal(r.people[0].wallet, 30);
  assert.deepEqual(totals(r), {
    paid: 1,
    earned: 40,
    tax: 10,
    grant: 0,
    sales: 0,
    funds: 10,
    owed: 0,
  });
  assert.deepEqual(wage(60), { gross: 80, net: 60, tax: 20 });
});
test('Station capacity counts pending cards, and only pending cards can withdraw', () => {
  let s = act(initial(), ['apply', 0, 2]);
  assert.equal(free(s, 2), 0);
  assert.throws(() => act(s, ['apply', 1, 2]), /capacity/);
  assert.throws(() => act(s, ['limit', 2, 0]), /capacity/);
  assert.throws(() => act(s, ['apply', 0, 0]), /already/);
  s = act(s, ['cancel', 0]);
  assert.equal(free(s, 2), 1);
  s = run(s, [
    ['apply', 1, 2],
    ['start', 1],
  ]);
  assert.throws(() => act(s, ['cancel', 1]));
});
test('A quiz error does not advance the global clock', () => {
  const s = run(blank(), [
    ['apply', 0, 0],
    ['start', 0],
  ]);
  assert.throws(() => act(s, ['answer', 0, 0]), /wrong/);
  assert.equal(s.minute, 0);
  assert.equal(s.people[0].work.done, 0);
});
test('Both minimum shift and 15 minute leaving notice are mandatory', () => {
  let s = run(blank(), [
    ['apply', 0, 0],
    ['start', 0],
    ['answer', 0, 1],
  ]);
  assert.throws(() => act(s, ['sign', 0]), /early/);
  s = act(s, ['answer', 0, 0]);
  assert.throws(() => act(s, ['sign', 0]), /early/);
  s = act(s, ['notice', 0]);
  assert.throws(() => act(s, ['sign', 0]), /early/);
  s = run(s, [['tick'], ['sign', 0]]);
  assert.equal(s.stubs[0].mins, 45);
});
test('A course is rewarded and unlocks editorial work', () => {
  assert.throws(() => act(blank(), ['apply', 0, 1]), /course/);
  const s = run(blank(), [...job(0, 3), ...job(0, 1), ['cash', 0, 2]]);
  assert.ok(s.people[0].course);
  assert.equal(s.people[0].wallet, 30);
  assert.equal(totals(s).owed, 30);
  assert.throws(() => act(s, ['cash', 1, 1]), /voucher/);
  assert.throws(() => act(s, ['cash', 0, 2]), /voucher/);
});
test('City income, one vote per card and funded project conserve all token flows', () => {
  const x = run(initial(), [
    ['cash', 3, 1],
    ['vote', 3, 1],
  ]);
  assert.throws(() => act(x, ['fund', 1]), /fund/);
  assert.throws(() => act(x, ['vote', 3, 2]), /vote/);
  const s = act(x, ['buy', 3]);
  assert.equal(s.people[3].wallet, 18);
  assert.throws(() => act(s, ['buy', 3]), /ticket/);
  assert.throws(() => act(s, ['fund', 0]), /fund/);
  const r = run(s, [['fund', 1]]);
  assert.equal(totals(r).funds, 2);
  assert.throws(() => act(r, ['fund', 1]), /fund/);
  assert.throws(() => act(r, ['vote', 2, 1]), /vote/);
});
test('Close prevents late starts and gives active shifts a notice', () => {
  const s = blank();
  s.minute = END - 30;
  let x = run(s, [['apply', 0, 0], ['start', 0], ['apply', 1, 4], ['tick']]);
  assert.equal(x.people[1].work, null);
  assert.equal(x.people[0].work.notice, END - 15);
  assert.throws(() => act(x, ['apply', 1, 0]), /closed/);
  x = run(x, [['tick'], ['answer', 0, 1], ['answer', 0, 0]]);
  assert.ok(readyToSign(x, x.people[0].work));
  assert.equal(time(x.minute), '14:30');
  assert.throws(() => act(x, ['tick']));
});
test('A generated shift completes for every available activity', () => {
  for (let k = 0; k < 5; k++) {
    const s = blank();
    s.people[0].course = true;
    const x = run(s, [...job(0, k), ['cash', 0, 1]]);
    assert.equal(x.people[0].wallet, 30);
  }
});
test('No direct wallet edits, unknown commands or out of range values', () => {
  for (const a of [
    ['wallet', 0, 500],
    ['tick', 1],
    ['vote', 2, 3],
    ['__proto__', 1],
    ['limit', 4, 7],
    ['apply', 0, 5],
    ['apply', 0, 1.2],
    ['limit', -1, 2],
    ['apply', '0', 0],
    [],
    null,
  ]) {
    assert.throws(() => act(initial(), a));
  }
});

test('The half-hour claim deadline is inclusive and expired cheques produce no income', () => {
  const last = run(initial(), [['tick'], ['tick']]);
  assert.equal(act(last, ['cash', 3, 1]).people[3].wallet, 30);
  const expired = act(last, ['tick']);
  assert.equal(totals(expired).owed, 0);
  assert.equal(totals(expired).tax, 0);
  assert.throws(() => act(expired, ['cash', 3, 1]), /voucher/);
});

test('The phone and desk show the same statement for paid wages and held or settled tickets', () => {
  const active = run(blank(), job(0, 0));
  const pending = dayStatement(active, 0);
  assert.deepEqual([pending.balance, pending.due, pending.validUntil], [0, 30, 60]);
  assert.deepEqual(remainingTasks(active, 0), ['bank']);
  let s = run(active, [['cash', 0, 1], ['buy', 0]]);
  s = act(s, ['order', 0, 0]);
  const phone = { id: 0, me: s.people[0], stubs: s.stubs, orders: s.orders, minute: s.minute };
  assert.deepEqual(dayStatement(phone, 0), dayStatement(s, 0));
  assert.equal(dayStatement(phone, 1), null);
  assert.deepEqual(dayStatement(phone, 0), {
    gross: 40, tax: 10, cinema: 12, reserved: 12, served: 0, balance: 6, due: 0,
    validUntil: null, meals: [1],
  });
  assert.equal(dayStatement(s, 1).balance, 0);
  assert.deepEqual(remainingTasks(s, 0), ['meal']);
  const refund = act(s, ['refund', 0, 1]);
  assert.equal(dayStatement(refund, 0).reserved, 0);
  assert.equal(dayStatement(refund, 0).balance, 18);
  const served = act(s, ['serve', 0, 1]);
  assert.equal(dayStatement(served, 0).served, 12);
  assert.equal(dayStatement(served, 0).balance, served.people[0].wallet);
  assert.deepEqual(remainingTasks(served, 0), []);
});

test('Organiser queue routes urgent vouchers before arrivals and tracks exact claim expiry', () => {
  let s = act(initial(), ['register', 0, 0, 0, 0, 1]);
  assert.deepEqual(deskQueue(s).map(x => x.kind), ['bank', 'entry']);
  s = run(s, [['tick'], ['tick']]);
  assert.equal(deskQueue(s)[0].by, s.minute);
  s = act(s, ['tick']);
  assert.deepEqual(deskQueue(s).map(x => x.kind), ['entry']);
  assert.deepEqual(remainingTasks(s, 3), []);
  s = act(s, ['admit', 0]);
  while (s.minute < 210) s = act(s, ['tick']);
  assert.deepEqual(deskQueue(s)[0], { kind: 'pickup', id: 0, by: 240 });
  s = act(s, ['leave', 0]);
  assert.equal(deskQueue(s).some(x => x.id === 0), false);
});

test('A shift or meal blocks checkout until it is settled', () => {
  let s = act(blank(), ['walk', 0, 0, 0, 0, 1]);
  const steps = job(0, 0);
  s = act(s, steps[0]);
  assert.equal(deskQueue(s)[0].kind, 'start');
  assert.deepEqual(remainingTasks(s, 0), ['work']);
  s = run(s, steps.slice(1, -1));
  assert.equal(deskQueue(s)[0].kind, 'sign');
  s = run(s, [steps.at(-1), ['cash', 0, 1]]);
  s = act(s, ['order', 0, 0]);
  assert.deepEqual(deskQueue(s)[0], { kind: 'meal', id: 0, by: 240, tickets: [1] });
  assert.throws(() => act(s, ['leave', 0]), /unfinished/);
  s = act(s, ['serve', 0, 1]);
  assert.deepEqual(deskQueue(s), []);
  assert.equal(act(s, ['leave', 0]).visits[0].left, s.minute);
});
