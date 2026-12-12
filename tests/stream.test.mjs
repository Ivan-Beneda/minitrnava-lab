import test from 'node:test';
import assert from 'node:assert/strict';
import { endpoint } from '../service.js';

const send = async (chunks, headers = {}) => {
  const stream = new ReadableStream({
    start(ctrl) {
      for (const chunk of chunks) ctrl.enqueue(chunk);
      ctrl.close();
    },
  });
  const req = new Request('http://127.0.0.1/api/mock', {
    method: 'POST',
    headers: { 'x-sandbox-key': 'ab'.repeat(16), 'content-type': 'application/json', ...headers },
    body: stream,
    duplex: 'half',
  });
  return (await endpoint(req, null)).status;
};
test('An oversized streamed payload is stopped before parsing, with or without a content length', async () => {
  assert.equal(await send([new Uint8Array(900), new Uint8Array(125)]), 413);
  assert.equal(await send([new Uint8Array(1025)]), 413);
  assert.equal(await send([new Uint8Array(1024)]), 400);
  assert.equal(await send([new Uint8Array([0x22, 0xff, 0x22])]), 400);
  assert.equal(await send([], { 'content-length': '1025' }), 413);
  assert.equal(await send([], { 'content-type': 'text/plain' }), 415);
});
