import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { makeDesk } from '../server.mjs';
const key = '13'.repeat(16);
test('Real HTTP and SQLite serialise racing claims and protect separate sandboxes', async (t) => {
  const server = await makeDesk();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/trnky';
  async function send(data = {}, k = key, headers = {}) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-sandbox-key': k, ...headers },
      body: JSON.stringify(data),
    });
    return { status: res.status, ...(await res.json()) };
  }
  assert.equal((await send()).revision, 0);
  assert.equal((await send({}, 'abc')).status, 403);
  assert.equal((await send({}, key, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await send({ code: 'x'.repeat(1100) })).status, 413);
  assert.equal((await send({ state: { wallet: 200 } })).status, 400);
  const claims = await Promise.all(
    Array.from({ length: 18 }, () => send({ revision: 0, action: ['cash', 3, 1] }))
  );
  assert.equal(claims.filter((x) => x.status === 200).length, 1);
  assert.equal(claims.filter((x) => x.status === 409).length, 17);
  assert.equal((await send()).state.people[3].wallet, 30);
  assert.equal((await send({}, '22'.repeat(16))).state.people[3].wallet, 0);
  assert.equal((await send({ revision: 1, action: ['cash', 3, 1] })).status, 422);
  const rush = await Promise.all(
    [0, 1, 2].map((n) => send({ revision: 1, action: ['apply', n, 2] }))
  );
  assert.equal(rush.filter((x) => x.status === 200).length, 1);
  assert.equal((await send()).state.people.filter((p) => p.work?.place === 2).length, 1);
  assert.equal((await send()).revision, 2);
});

test('Sandbox IDs are hashed at rest and the expired slot can be reused', async (t) => {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFile } = await import('node:fs/promises');
  const { endpoint } = await import('../service.js');
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(await readFile(new URL('../schema.sql', import.meta.url), 'utf8'));
  const binding = {
    prepare(sql) {
      return {
        bind(...params) {
          return { first: () => db.prepare(sql).get(...params) ?? null };
        },
      };
    },
  };
  async function send(when, body = {}) {
    const req = new Request('http://127.0.0.1/api/trnky', {
      method: 'POST',
      headers: { 'x-sandbox-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const res = await endpoint(req, binding, when);
    return [res.status, await res.json()];
  }
  assert.equal((await send(1000, { revision: 0, action: ['tick'] }))[0], 200);
  assert.equal((await send(1001))[1].revision, 1);
  const row = db.prepare('SELECT * FROM trnky_days').get();
  assert.equal(row.seal.length, 64);
  assert.ok(!JSON.stringify(row).includes(key));
  assert.equal((await send(87400))[1].revision, 0);
  assert.equal((await send(87401, { revision: 0, action: ['vote', 0, 1] }))[0], 200);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM trnky_days').get().n, 1);
});
