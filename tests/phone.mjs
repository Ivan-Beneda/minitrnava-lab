// Run with npm run test:browser after installing Chromium, or specify CHANNEL=msedge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { makeDesk } from '../server.mjs';

test('scan a real rendered QR across two isolated contexts, settle a meal, replace and revoke the phone', async (t) => {
  const server = await makeDesk();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const browser = await chromium.launch(
    process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}
  );
  t.after(() => browser.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const owner = await browser.newPage({ viewport: { width: 1100, height: 855 } });
  const phone = await browser.newPage({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  const problems = [];
  for (const page of [phone, owner]) {
    page.on('pageerror', (e) => problems.push(e.message));
    page.setDefaultTimeout(15500);
  }
  const request = (page) => async (key) => {
    await page.locator('[data-do="' + key + '"]').click();
    await page.locator('main[aria-busy=true]').waitFor({ state: 'detached' });
  };
  const station = request(owner),
    touch = request(phone);
  async function scan() {
    const pixel = PNG.sync.read(await owner.locator('.qrBox').screenshot());
    const code = jsQR(new Uint8ClampedArray(pixel.data), pixel.width, pixel.height);
    assert.ok(code);
    const target = new URL(code.data);
    assert.equal(target.origin, url);
    assert.match(target.hash, /^#trnky=[a-f0-9]{32}$/);
    return code.data;
  }
  await owner.goto(url + '/?lang=sk&tab=home');
  await station('sample');
  await station('registerNow');
  const first = await scan();
  await phone.goto(first);
  await touch('enter');
  assert.equal(new URL(phone.url()).hash, '');
  await phone.reload();
  await phone.locator('.myTicket').waitFor();
  const second = await browser.newPage();
  await second.goto(first);
  await second.locator('body[data-ready=true]').waitFor();
  assert.equal(await second.locator('.myTicket').count(), 0);
  await second.close();
  for (const step of [
    'apply:0',
    'start',
    'answer:1',
    'notice',
    'answer:0',
    'sign',
    'cash:2',
    'tab:meal',
    'food:1:0',
    'confirmMeal:order:1:0',
  ])
    await touch(step);
  assert.equal(await phone.locator('.myTicket strong').innerText(), '18 T');
  assert.match(await phone.locator('.showTicket').innerText(), /J001/);
  await station('refresh');
  assert.match(await owner.locator('.logList').innerText(), /Rezervácia jedla/);
  for (const step of ['tab:food', 'kitchen', 'serveMeal:1:1', 'confirmMeal:serve:1:1'])
    await station(step);
  await touch('refresh');
  assert.equal(await phone.locator('.showTicket').count(), 0);
  await station('tab:home');
  await station('newCode:1');
  await station('confirmVisit:reissue:1');
  const next = await scan();
  assert.ok(first !== next);
  await phone.locator('.myTicket').waitFor({ state: 'detached' });
  await phone.goto(next);
  await touch('enter');
  assert.equal(await phone.locator('.myTicket strong').innerText(), '18 T');
  for (const step of ['refresh', 'tab:gate', 'leaveOne:1', 'confirmVisit:leave:1'])
    await station(step);
  await phone.locator('.myTicket').waitFor({ state: 'detached' });
  assert.match(await phone.locator('h1').innerText(), /Karta/);
  assert.deepEqual(problems, []);
});
