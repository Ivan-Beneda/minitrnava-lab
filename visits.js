import {
  dishes,
  mealOps,
  registryOps,
  insight,
  remaining,
  free,
  places,
  votes,
} from './web/data.js';

const encoder = new TextEncoder();
export async function digest(key) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode('trnky_days:' + key));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}
export const token = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const joinCode = async (key, nonce) => (await digest('join:' + key + ':' + nonce)).slice(0, 32);
export const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
const allowed = new Set([
  'apply',
  'cancel',
  'start',
  'answer',
  'notice',
  'sign',
  'cash',
  'buy',
  'vote',
  'order',
  'refund',
]);

export async function resolveAccess(req, db, now) {
  const owner = req.headers.get('x-sandbox-key');
  const pass = req.headers.get('x-trnky-invite');
  const player = req.headers.get('x-trnky-player');
  if (owner !== null) {
    if (!token(owner) || player !== null || pass !== null) return null;
    return { role: 'owner', key: owner, seal: await digest(owner) };
  }
  if (!token(player) || (pass !== null && !token(pass))) return null;
  const device = await digest('player:' + player);
  const invitation = pass !== null ? await digest('code:' + pass) : null;
  const lookup = invitation ? 'p.invitation=? AND p.valid_until>?' : 'p.player=?';
  const args = invitation ? [invitation, now, now] : [device, now];
  const row = await db
    .prepare(
      'SELECT p.seal,p.card FROM trnky_passes AS p JOIN trnky_days AS d ON d.slot=p.slot AND d.seal=p.seal WHERE ' +
        lookup +
        ' AND d.expires>?'
    )
    .bind(...args)
    .first();
  if (!row) return null;
  return {
    role: invitation ? 'invite' : 'player',
    seal: row.seal,
    id: row.card,
    device,
    invitation,
  };
}
// Recheck the canonical snapshot on *every* read, after conflicts as well as
// before writes. An index lookup alone cannot authorise an expired device.
export function validAccess(access, state, now) {
  if (access.role === 'owner') return true;
  const v = state.visits?.[access.id];
  if (!v || v.left !== null) return false;
  if (access.role === 'invite') return v.digest === access.invitation && v.validUntil > now;
  return v.device === access.device && v.joined !== null;
}
export function permit(access, action) {
  const [op, id] = action;
  if (access.role === 'owner') return op !== 'enter';
  if (access.role === 'invite') return op === 'enter' && id === access.id;
  return id === access.id && allowed.has(op);
}
export async function decorate(access, s, [op, id], now) {
  if (op === 'register' || op === 'reissue') {
    const v = s.visits[id];
    v.nonce = random();
    v.digest = await digest('code:' + (await joinCode(access.key, v.nonce)));
    v.validUntil = now + 900;
  }
  if (op === 'enter') s.visits[id].device = access.device;
}
// A phone gets a purpose-built view. In particular it never gets other
// people's cards, receipts, votes, balances, QR digests or control actions.
export async function present(access, state, now) {
  const { id, role } = access;
  if (role === 'invite') return { id, expires: state.visits[id].validUntil };
  if (role === 'player') {
    const v = state.visits[id];
    return {
      id,
      minute: state.minute,
      meeting: v.meeting,
      pickup: v.pickup,
      me: state.people[id],
      stubs: state.stubs.filter((x) => x.person === id),
      orders: (state.orders || []).filter((o) => o.person === id),
      stock: dishes.map((_, k) => remaining(state, k)),
      events: insight(state, id),
      spaces: places.slice(0, 5).map((_, k) => free(state, k)),
      ballots: votes(state),
      funded: state.funded,
    };
  }
  const { writeNonce, visits, orders, ...safe } = state;
  const publicVisits = await Promise.all(
    (visits || state.people.map(() => null)).map(async (v) => {
      if (!v) return null;
      const { digest, device, nonce, ...details } = v;
      const code = digest && nonce && v.validUntil > now ? await joinCode(access.key, nonce) : null;
      return { ...details, code, paired: !!device };
    })
  );
  return { ...safe, visits: publicVisits, orders: orders || [] };
}

// D1 batch is transactional. The SQL guard ensures only the unique winner
// of a compare-and-swap writes projections, even if a concurrent click
// selected the same revision. Rows are bounded by day slot and card/ticket.
function projection(db, table, index, value, fields, seal, revision, witness) {
  const cols = Object.keys(fields);
  const set = ['seal', ...cols].map((col) => col + '=excluded.' + col).join(',');
  const sql =
    'INSERT INTO ' +
    table +
    '(slot,' +
    index +
    ',seal,' +
    cols.join(',') +
    ') ' +
    'SELECT slot,?,seal,' +
    cols.map(() => '?').join(',') +
    " FROM trnky_days WHERE seal=? AND revision=? AND json_extract(snapshot,'$.writeNonce')=? " +
    'ON CONFLICT(slot,' +
    index +
    ') DO UPDATE SET ' +
    set;
  return db.prepare(sql).bind(value, ...Object.values(fields), seal, revision, witness);
}
export async function commit(db, stmt, state, action, seal, revision) {
  const [op, id, num] = action;
  if (!registryOps.includes(op) && !mealOps.includes(op)) return stmt.first();
  const extras = [];
  const store = (table, index, value, fields) =>
    extras.push(projection(db, table, index, value, fields, seal, revision, state.writeNonce));
  if (registryOps.includes(op)) {
    const v = state.visits[id];
    store('trnky_registrations', 'card', id, {
      guardian: v.guardian,
      meeting: v.meeting,
      pickup: v.pickup,
      method: v.method,
      proof: v.proof,
      registered_min: v.created,
      joined_min: v.joined,
      left_min: v.left,
    });
    store('trnky_passes', 'card', id, {
      invitation: v.digest,
      valid_until: v.validUntil,
      player: v.device,
    });
  } else {
    const o = op === 'order' ? state.orders.at(-1) : state.orders[num - 1];
    store('trnky_meals', 'ticket', o.number, {
      card: id,
      dish: o.dish,
      price: dishes[o.dish].price,
      ordered_min: o.ordered,
      served_min: o.served,
      cancelled_min: o.cancelled,
    });
  }
  const [result] = await db.batch([stmt, ...extras]);
  return result.results[0] ?? null;
}
