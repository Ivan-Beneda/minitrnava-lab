import { initial, transition } from './rules.js';
import { resolveAccess, validAccess, permit, decorate, present, commit, random } from './visits.js';
export { digest } from './visits.js';
const read = 'SELECT snapshot,revision FROM trnky_days WHERE seal=? AND expires>?';
const push =
  'UPDATE trnky_days SET revision=revision+1,snapshot=?,expires=? WHERE seal=? AND revision=? AND expires>? RETURNING revision';
const claim =
  'INSERT INTO trnky_days(slot,seal,revision,snapshot,expires) VALUES(?,?,1,?,?) ON CONFLICT(slot) DO UPDATE SET seal=excluded.seal,revision=1,snapshot=excluded.snapshot,expires=excluded.expires WHERE trnky_days.expires<=? RETURNING revision';
const reply = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
const fail = (error, status = 422) => reply({ error }, status);
export async function boundedBody(req) {
  if (!req.body) throw Error('empty');
  const reader = req.body.getReader(),
    out = new Uint8Array(1024);
  let count = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (count + value.length > out.length) {
        await reader.cancel();
        throw RangeError('large');
      }
      out.set(value, count);
      count += value.length;
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(out.subarray(0, count)));
  } finally {
    reader.releaseLock();
  }
}
export async function endpoint(req, db, now = Math.floor(Date.now() / 1000)) {
  if (req.method !== 'POST') return fail('method', 405);
  if (req.headers.get('sec-fetch-site') === 'cross-site') return fail('forbidden', 403);
  const roleHeaders = ['x-sandbox-key', 'x-trnky-player', 'x-trnky-invite'].filter((x) =>
    req.headers.has(x)
  );
  if (!roleHeaders.length || roleHeaders.some((x) => !/^[a-f0-9]{32}$/.test(req.headers.get(x))))
    return fail('forbidden', 403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return fail('type', 415);
  if (Number(req.headers.get('content-length')) > 1024) return fail('limit', 413);
  let obj;
  try {
    obj = await boundedBody(req);
  } catch (e) {
    return fail('invalid', e instanceof RangeError ? 413 : 400);
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return fail('invalid', 400);
  const writing = Object.keys(obj).length > 0;
  if (
    writing &&
    (!Number.isSafeInteger(obj.revision) ||
      obj.revision < 0 ||
      !Array.isArray(obj.action) ||
      Object.keys(obj).length !== 2)
  )
    return fail('invalid', 400);
  const expires = now + 86400;
  try {
    const access = await resolveAccess(req, db, now);
    if (!access) return fail('link', 403);
    const { seal } = access;
    async function output(doc, status = 200, who = access) {
      if (!validAccess(who, doc.state, now)) return fail('link', 403);
      return reply(
        {
          revision: doc.revision,
          state: await present(who, doc.state, now),
          ...(status === 409 ? { error: 'conflict' } : {}),
        },
        status
      );
    }
    const load = async () => {
      const row = await db.prepare(read).bind(seal, now).first();
      return row
        ? { revision: row.revision, state: JSON.parse(row.snapshot) }
        : { revision: 0, state: initial() };
    };
    const doc = await load();
    if (!validAccess(access, doc.state, now)) return fail('link', 403);
    if (!writing) return output(doc);
    if (!permit(access, obj.action)) return fail('forbidden', 403);
    if (obj.revision !== doc.revision) return output(doc, 409);
    let state;
    try {
      state = transition(doc.state, obj.action);
    } catch (e) {
      return fail(e?.name === 'RuleError' ? e.message : 'invalid');
    }
    state.writeNonce = random();
    await decorate(access, state, obj.action, now);
    const success = (row) =>
      output(
        { state, revision: row.revision },
        200,
        access.role === 'invite' ? { ...access, role: 'player' } : access
      );
    const save = (stmt) => commit(db, stmt, state, obj.action, seal, doc.revision + 1);
    const text = JSON.stringify(state);
    if (text.length > 110000) return fail('full');
    if (doc.revision === 0) {
      // Hash to a fixed-size pool. Only expired slots can be reclaimed. The first
      // candidate is common to concurrent writers using the same anonymous key.
      const start = parseInt(seal.slice(0, 8), 16) % 8192;
      for (let i = 0; i < 8; i++) {
        const slot = (start + i * 83) % 8192;
        let row;
        try {
          row = await save(db.prepare(claim).bind(slot, seal, text, expires, now));
        } catch (e) {
          const current = await load();
          if (current.revision) return output(current, 409);
          throw e;
        }
        if (row) return success(row);
        const current = await load();
        if (current.revision) return output(current, 409);
      }
      return fail('busy', 503);
    }
    const row = await save(db.prepare(push).bind(text, expires, seal, doc.revision, now));
    if (row) return success(row);
    return output(await load(), 409);
  } catch {
    return fail('offline', 503);
  }
}
