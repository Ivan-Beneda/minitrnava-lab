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
  await touch('tab:history');
  const statement = await phone.locator('.dayLedger dd').allInnerTexts();
  assert.deepEqual(statement, ['+40 T', '−10 T', '0 T', '0 T', '−12 T', '18 T']);
  await station('refresh');
  assert.match(await owner.locator('.logList').innerText(), /Rezervácia jedla/);
  assert.deepEqual(await owner.locator('.dayLedger dd').allInnerTexts(), statement);
  assert.ok(await owner.locator('[data-do="leaveOne:1"]').isDisabled());
  await station('tab:city');
  await station('task:1:meal');
  assert.equal(await owner.evaluate(() => document.activeElement.dataset.do), 'serveMeal:1:1');
  for (const step of ['serveMeal:1:1', 'confirmMeal:serve:1:1'])
    await station(step);
  await touch('refresh');
  assert.deepEqual(await phone.locator('.dayLedger dd').allInnerTexts(),
    ['+40 T', '−10 T', '0 T', '−12 T', '0 T', '18 T']);
  await touch('tab:meal');
  assert.equal(await phone.locator('.showTicket').count(), 0);
  await station('backQueue');
  assert.equal(await owner.locator('[data-do="task:1:meal"]').count(), 0);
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

test('Keyboard roundtrip from organiser to bank and player statement in both languages', async (t) => {
  const server = await makeDesk();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
  t.after(() => browser.close());
  for (const lang of ['sk', 'en']) {
    for (const width of [288, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 800 } });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      const key = name => p.locator('[data-do="' + name + '"]').first();
      await p.goto('http://127.0.0.1:' + server.address().port + '/?lang=' + lang);
      await key('statement').press('Enter');
      await p.locator('dialog .dayLedger').waitFor();
      await p.keyboard.press('Escape');
      assert.ok(await key('statement').evaluate(x => x === document.activeElement));
      await key('tab:city').press('Enter');
      const queue = key('task:3:bank');
      assert.match(await queue.innerText(), /09:00/);
      await queue.press('Enter');
      assert.ok(await key('cash:3:1').evaluate(x => x === document.activeElement));
      await key('backQueue').press('Enter');
      assert.ok(await queue.evaluate(x => x === document.activeElement));
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await p.close();
    }
  }
});
