import {
  places,
  cards,
  END,
  FEE,
  GRANT,
  wage,
  free,
  readyToSign,
  votes,
  totals,
  pending,
  dishes,
  availableCards,
  registryOps,
  mealOps,
  orderFor,
  remaining,
  waiting,
  inCity,
  homes,
  meeting,
  pickups,
} from './web/data.js';
class RuleError extends Error {
  name = 'RuleError';
}
function allow(condition, reason = 'invalid') {
  if (!condition) throw new RuleError(reason);
}
export function blank() {
  return {
    minute: 0,
    people: cards.map(() => ({ wallet: 0, work: null, course: false, ticket: false, vote: null })),
    limits: places.slice(0, 5).map((x) => x.seats),
    stubs: [],
    visits: cards.map(() => null),
    orders: [],
    funded: null,
    events: [],
  };
}
// A small scenario so the operator has an unredeemed voucher and an active shift.
export function initial() {
  let s = blank();
  for (const a of [
    ['apply', 5, 4],
    ['start', 5],
    ['apply', 3, 3],
    ['start', 3],
    ['answer', 3, 0],
    ['notice', 3],
    ['answer', 3, 1],
    ['sign', 3],
    ['apply', 4, 0],
    ['start', 4],
  ]) {
    s = transition(s, a);
  }
  return s;
}
const count = {
  apply: 3,
  cancel: 2,
  start: 2,
  answer: 3,
  notice: 2,
  sign: 2,
  cash: 3,
  buy: 2,
  vote: 3,
  fund: 2,
  limit: 3,
  tick: 1,
  register: 6,
  walk: 6,
  enter: 2,
  admit: 2,
  reissue: 2,
  leave: 2,
  order: 3,
  refund: 3,
  serve: 3,
};
function advance(s) {
  allow(s.minute < END, 'closed');
  s.minute += 15;
  for (const p of s.people) {
    if (p.work?.start === null && s.minute > END - 30) p.work = null;
    if (p.work && p.work.start !== null && p.work.notice === null && s.minute === END - 15)
      p.work.notice = s.minute;
  }
}
export function transition(input, action) {
  allow(Array.isArray(action) && typeof action[0] === 'string' && Object.hasOwn(count, action[0]));
  const [op, id, k] = action;
  allow(
    action.length === count[op] && action.slice(1).every((n) => Number.isSafeInteger(n) && n >= 0)
  );
  const s = structuredClone(input);
  allow(s.events.length < 450, 'full');
  const p = s.people[id],
    w = p?.work;
  if (!['tick', 'limit', 'fund'].includes(op)) allow(!!p);
  s.visits ??= s.people.map(() => null);
  s.orders ??= [];
  if (registryOps.includes(op) || mealOps.includes(op)) {
    const visit = s.visits[id];
    switch (op) {
      case 'register':
      case 'walk': {
        const [, , , point, pickup, sample] = action;
        allow(availableCards(s).includes(id), 'claimed');
        allow(k < homes.length && point < meeting.length && pickup < pickups.length);
        allow(sample === 1, 'sample');
        allow(s.minute < pickups[pickup] && s.minute < END, 'pickup');
        s.visits[id] = {
          guardian: k,
          meeting: point,
          pickup,
          created: s.minute,
          method: op === 'walk' ? 'desk' : 'qr',
          joined: op === 'walk' ? s.minute : null,
          left: null,
          proof: op === 'walk' ? 'checked' : 'sample',
          nonce: null,
          digest: null,
          device: null,
          validUntil: null,
        };
        break;
      }
      case 'reissue':
        allow(visit && visit.left === null && s.minute < END, 'visit');
        visit.nonce = visit.digest = visit.validUntil = visit.device = null;
        break;
      case 'enter':
      case 'admit':
        allow(visit && visit.left === null && s.minute < END, 'visit');
        if (op === 'admit') allow(visit.joined === null, 'visit');
        visit.joined ??= s.minute;
        visit.proof = 'checked';
        visit.nonce = visit.digest = visit.validUntil = null;
        break;
      case 'leave':
        allow(visit && visit.joined !== null && visit.left === null, 'visit');
        allow(
          !w &&
            !s.stubs.some((v) => v.person === id && pending(s, v)) &&
            !s.orders.some((o) => o.person === id && waiting(o)),
          'unfinished'
        );
        visit.left = s.minute;
        visit.nonce = visit.digest = visit.device = visit.validUntil = null;
        break;
      case 'order': {
        allow(inCity(s, id), 'outside');
        allow(!w, 'working');
        allow(s.minute < END, 'closed');
        allow(k < dishes.length);
        allow(!orderFor(s, id, k), 'repeat');
        allow(remaining(s, k) > 0, 'soldout');
        allow(p.wallet >= dishes[k].price, 'money');
        allow(s.orders.length < 90, 'full');
        p.wallet -= dishes[k].price;
        s.orders.push({
          number: s.orders.length + 1,
          person: id,
          dish: k,
          ordered: s.minute,
          served: null,
          cancelled: null,
        });
        break;
      }
      case 'refund':
      case 'serve': {
        const o = s.orders[k - 1];
        allow(o && o.person === id && waiting(o), 'receipt');
        if (op === 'refund') {
          p.wallet += dishes[o.dish].price;
          o.cancelled = s.minute;
        } else o.served = s.minute;
        break;
      }
    }
    s.events.push({
      op,
      at: s.minute,
      id,
      arg: mealOps.includes(op) ? (op === 'order' ? s.orders.length : k) : null,
      site: null,
    });
    return s;
  }
  if (!['tick', 'limit', 'fund'].includes(op)) allow(inCity(s, id), 'outside');
  switch (op) {
    case 'apply':
      allow(!w, 'already');
      allow(s.minute <= END - 30, 'closed');
      allow(k < s.limits.length);
      allow(free(s, k) > 0, 'capacity');
      allow(!places[k].course || p.course, 'course');
      p.work = { place: k, start: null, notice: null, done: 0 };
      break;
    case 'cancel':
      allow(w && w.start === null, 'state');
      p.work = null;
      break;
    case 'start':
      allow(w && w.start === null && s.minute <= END - 30, 'state');
      w.start = s.minute;
      break;
    case 'answer': {
      allow(w && w.start !== null && w.done < 2, 'state');
      allow(k < 3);
      allow(places[w.place].tasks[w.done][5] === k, 'wrong');
      w.done++;
      if (s.minute < END) advance(s);
      break;
    }
    case 'notice':
      allow(w && w.start !== null && w.notice === null && s.minute <= END - 15, 'state');
      w.notice = s.minute;
      break;
    case 'tick':
      advance(s);
      break;
    case 'sign': {
      allow(readyToSign(s, w), 'early');
      const mins = s.minute - w.start;
      s.stubs.push({
        number: s.stubs.length + 1,
        person: id,
        place: w.place,
        start: w.start,
        mins,
        paid: null,
      });
      if (w.place === 3) p.course = true;
      p.work = null;
      break;
    }
    case 'cash': {
      const stub = s.stubs[k - 1];
      allow(stub && stub.person === id && pending(s, stub), 'voucher');
      p.wallet += wage(stub.mins).net;
      stub.paid = s.minute;
      break;
    }
    case 'buy':
      allow(!p.ticket && p.wallet >= FEE, 'ticket');
      p.wallet -= FEE;
      p.ticket = true;
      break;
    case 'vote':
      allow(k < 3 && s.funded === null && p.vote === null, 'vote');
      p.vote = k;
      break;
    case 'fund': {
      const v = votes(s);
      allow(
        id < 3 &&
          s.funded === null &&
          v[id] > 0 &&
          v[id] === Math.max(...v) &&
          totals(s).funds >= GRANT,
        'fund'
      );
      s.funded = id;
      break;
    }
    case 'limit':
      allow(id < 5 && k <= 6);
      allow(k >= s.limits[id] - free(s, id), 'capacity');
      allow(k !== s.limits[id]);
      s.limits[id] = k;
      break;
  }
  const e = {
    at: s.minute,
    op,
    id: id ?? null,
    arg: k ?? null,
    site: w?.place ?? p?.work?.place ?? null,
  };
  if (
    op === 'tick' ||
    op === 'limit' ||
    op === 'fund' ||
    op === 'buy' ||
    op === 'cash' ||
    op === 'vote'
  )
    e.site = null;
  s.events.push(e);
  return s;
}
