// 2인용 시나리오 점검: 인원 제한, 재접속, 이어받기, 결말까지 동기화. 준비는 multi.e2e.cjs 와 같다. 내용은 출력하지 않는다.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = 'http://localhost:8080/', NS = 'ns=demo-sherlock-default-rtdb';
(async () => {
  const b = await chromium.launch(), bad = [];
  const open = async (url) => {
    const c = await b.newContext({ viewport: { width: 390, height: 700 }, ignoreHTTPSErrors: true });
    await c.addInitScript(() => { globalThis.__fb = { config: { databaseURL: 'https://demo-sherlock-default-rtdb.firebaseio.com', projectId: 'demo-sherlock', apiKey: 'x', appId: 'x' }, emulator: 9000 }; });
    c.setDefaultTimeout(10000); const p = await c.newPage(); p.on('pageerror', (e) => bad.push(e.message)); await p.goto(url); return p;
  };
  const people = (p, n) => p.waitForFunction((k) => document.querySelectorAll('.people li').length === k, n);
  const skip = async (p) => { while (await p.locator('.story button').count()) await p.click('.story button'); };
  const h = await open(BASE);
  assert.match(await h.locator('[data-s=century]').textContent(), /2인용/);
  assert.match(await h.locator('[data-s=cage]').textContent(), /2~6명/);
  await h.click('[data-s=century]'); assert.ok(await h.locator('#solo').isHidden(), '혼자 체험이 보임');
  await h.fill('#name', '하나'); await h.click('#make'); const code = (await h.locator('.code').textContent()).trim(), url = `${BASE}?r=${code}`;
  await h.click('#begin'); assert.match(await h.locator('.err').textContent(), /두 명/);
  const join = async (n) => { const p = await open(url); await p.fill('#name', n); await p.click('#join'); return p; };
  const [q, x] = [await join('둘'), await join('셋')]; await people(h, 3);
  await h.click('#begin'); assert.match(await h.locator('.err').textContent(), /2인용/); assert.ok(await h.locator('.lobby').count(), '3명으로 시작됨');
  await x.context().close(); await people(h, 2); await people(q, 2);
  await Promise.all([h, q].map((p) => p.evaluate(() => document.querySelector('#begin')?.click()))); await Promise.all([h, q].map((p) => p.waitForSelector('.story button')));
  await skip(h); await skip(q);
  const read = async () => JSON.parse(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/state.json?${NS}`)).json());
  const seat = async (p) => p.locator('.where').textContent(), A = await seat(h), B = await seat(q);
  assert.notEqual(A, B); assert.equal(Object.keys((await read()).seats).length, 2);
  const late = await join('손님'); await late.waitForSelector('text=들어갈 수 없습니다'); assert.equal(await late.locator('[data-i]').count(), 0);
  await q.reload(); await q.click('#join'); await q.waitForSelector(`.where:has-text("${B}")`); await skip(q);
  await q.context().close(); await late.click('[data-i]'); await late.waitForSelector(`.where:has-text("${B}")`); await skip(late); // 폰을 바꿔 이어받기
  assert.equal(Object.keys((await read()).seats).length, 2);
  // 자동 풀이의 행동을 두 화면이 보는 상태에 차례로 넣어, 양쪽이 결말까지 따라오는지 본다
  await h.evaluate(async (c) => {
    const [{ load }, { apply }, fb] = await Promise.all([import('./js/loader.js'), import('./js/engine.js'), import('./vendor/firebase.js')]);
    const scn = await load('century'), ref = fb.ref(fb.getDatabase(), `rooms/${c}/state`); let g = JSON.parse((await fb.get(ref)).val());
    for (const [st, type, data] of scn.walkthrough(g.s)) { g = apply(g, scn, { st, type, data }, Date.now()); await fb.set(ref, JSON.stringify(g)); }
  }, code);
  await Promise.all([h, late].map((p) => p.evaluate(() => { const t = setInterval(() => { if (document.querySelector('.dawn')) clearInterval(t); else document.querySelector('.event.on')?.click(); }, 60); })));
  await Promise.all([h, late].map((p) => p.waitForSelector('.dawn', { timeout: 20000 })));
  assert.deepEqual(bad, []); console.log('통과: 2인 제한, 혼자 체험 차단, 재접속, 이어받기, 결말 동기화'); await b.close();
})().catch((e) => { console.log('실패', e.message.split('\n')[0], e.stack.split('\n').find((l) => l.includes('duo.e2e'))); process.exit(1); });
