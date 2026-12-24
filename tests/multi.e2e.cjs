// 4명 동시 진행 점검. 준비: 8080에서 정적 서버, 9000에서 Realtime Database 에뮬레이터(규칙 적용) 실행.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch(), out = process.env.SHOTS;
  const open = async (url) => {
    const c = await b.newContext({ viewport: { width: 390, height: 700 }, ignoreHTTPSErrors: true });
    await c.addInitScript(() => { globalThis.__fb = { config: { databaseURL: 'https://demo-sherlock-default-rtdb.firebaseio.com', projectId: 'demo-sherlock', apiKey: 'x', appId: 'x' }, emulator: 9000 }; });
    c.setDefaultTimeout(8000); const p = await c.newPage(); p.on('pageerror', (e) => console.log('페이지 오류', e.message));
    await p.goto(url); return p;
  };
  const base = 'http://localhost:8080/', ps = [await open(`${base}?dev=1`)];
  await ps[0].click('[data-s=test-mansion]'); await ps[0].fill('#name', '하나'); await ps[0].click('#make');
  const code = (await ps[0].locator('.code').textContent()).trim();
  for (const n of ['둘', '셋', '넷', '손님']) { const p = await open(`${base}?r=${code}`); await p.fill('#name', n); await p.click('#join'); ps.push(p); }
  await ps[0].waitForFunction(() => document.querySelectorAll('.people li').length === 5);
  if (out) await ps[0].screenshot({ path: `${out}/lobby.png` });
  await ps.pop().context().close(); // 대기실에서 나간 사람은 빠져야 한다
  await Promise.all(ps.map((p) => p.waitForFunction(() => document.querySelectorAll('.people li').length === 4)));
  await Promise.all([ps[0], ps[1]].map((p) => p.evaluate(() => document.querySelector('#begin')?.click()))); // 동시에 눌러도 한 번만 시작
  const at = {};
  for (const p of ps) { for (let i = 0; i < 3; i++) await p.click('.story button'); at[await p.locator('.where').textContent()] = p; }
  assert.deepEqual(Object.keys(at).sort(), ['서재', '식당', '온실', '침실'].sort());
  const read = async () => JSON.parse(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/state.json?ns=demo-sherlock-default-rtdb`)).json());
  const until = async (f) => { for (let i = 0; i < 60; i++) { const g = await read(); if (f(g)) return g; await new Promise((r) => setTimeout(r, 100)); } throw new Error('상태가 바뀌지 않음'); };
  const calm = async (p) => { for (let i = 0; i < 12 && await p.locator('.event.on').count(); i++) { await p.locator('.event').dispatchEvent('click'); await p.waitForTimeout(40); } };
  const tap = async (p, t) => { await calm(p); await p.locator(`.scene [data-t="${t}"]`).click({ timeout: 6000 }); };
  const { 서재: A, 식당: B, 온실: C, 침실: D } = at;
  let g = await read(); const s = g.s;
  await Promise.all([tap(B, 'candles'), tap(C, 'lamp'), tap(D, 'drawer')]);
  await until((x) => x.s.cover && x.s.lamp && x.s.drawer);
  await tap(A, 'clock'); await A.waitForTimeout(500);
  for (const [n, k] of [['hour', s.hour], ['minute', s.min]]) {
    const q = await A.evaluate((n) => { const c = document.querySelector(`[data-d=${n}] circle`).getBoundingClientRect(), m = document.querySelector('.scene').getScreenCTM(); return [c.x + c.width / 2, c.y + c.height / 2, 195 * m.a + m.e, 226 * m.d + m.f]; }, n), a = (k * Math.PI) / 6;
    await A.mouse.move(q[0], q[1]); await A.mouse.down(); await A.mouse.move(q[2] + Math.sin(a) * 70, q[3] - Math.cos(a) * 70, { steps: 4 }); await A.mouse.up();
  }
  await tap(A, 'wind'); await until((x) => x.s.stage === 2);
  await C.waitForSelector('.event.on'); // 다른 사람 폰에도 알림이 떠야 한다
  // 새로고침해도 자기 방으로 돌아오는가
  await D.reload(); await D.click('#join'); await D.waitForSelector('.where:has-text("침실")');
  while (await D.locator('.story button').count()) await D.click('.story button');
  // 폰이 꺼진 사람 자리를 다른 폰이 이어받는가
  await C.context().close(); await A.waitForTimeout(300); await calm(A);
  await A.click('#menu'); await A.click('[data-g]'); await A.waitForSelector('.tabs button:nth-child(2)');
  const C2 = await open(`${base}?r=${code}`); await C2.fill('#name', '대타'); await C2.click('#join');
  await C2.locator('.card', { hasText: '나눠 받기' }).click(); await A.waitForSelector('.tabs', { state: 'hidden' }); await C2.waitForSelector('.where:has-text("온실")');
  while (await C2.locator('.story button').count()) await C2.click('.story button');
  await tap(B, 'cabinet'); for (const q of s.seq) await tap(B, `glass:${s.map[q]}`);
  await until((x) => x.s.stage === 3); await D.waitForTimeout(300); for (const p of [A, B, C2, D]) await calm(p);
  for (const p of [A, C2, D]) await p.waitForSelector('.game.dark');
  await tap(C2, 'door'); for (const id of s.order) await tap(C2, `k:${s.digits[id]}`); await tap(C2, 'k:ok');
  await until((x) => x.s.stage === 4); await A.waitForTimeout(300); if (await A.locator('.backbtn:visible').count()) { await calm(A); await A.click('.backbtn'); }
  for (const p of [A, B, C2, D]) await calm(p);
  await Promise.all([A, B, C2, D].map((p) => p.locator('.scene [data-t="lever"]').click()));
  g = await until((x) => x.done);
  await Promise.all([A, B, C2, D].map((p) => p.waitForSelector('.dawn', { timeout: 20000 })));
  // 클리어 기록: 네 폰이 동시에 보내도 하나만 남고, 화면에 나온다
  await Promise.all([A, B, C2, D].map((p) => p.waitForFunction(() => document.querySelector('.saved')?.textContent.includes('저장했습니다'))));
  const recs = await (await fetch('http://127.0.0.1:9000/records/test-mansion.json?ns=demo-sherlock-default-rtdb')).json(), rec = recs[code];
  // 자리는 무작위라 누가 온실에 앉았다가 나갔는지는 판마다 다르다
  assert.deepEqual(rec.names.split(', ').sort(), ['하나', '둘', '셋', '넷'].filter((_, i) => ps[i] !== C).concat('대타').sort()); assert.equal(rec.at, g.done); assert.equal(rec.sec, Math.floor((g.done - g.t0) / 1000));
  await A.locator('.dawn button').click(); await A.goto(`${base}?dev=1`); await A.click('#records'); await A.waitForSelector(`.records li:has-text("${rec.names}")`);
  if (out) await A.screenshot({ path: `${out}/records.png` });
  // 보안 규칙
  const st = async (path, o) => (await fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-sherlock-default-rtdb`, o)).status;
  assert.equal(await st('rooms'), 401); assert.equal(await st('other'), 401);
  assert.equal(await st('rooms/bad/state', { method: 'PUT', body: '"x"' }), 401);
  assert.equal(await st(`rooms/${code}/state`, { method: 'DELETE' }), 401);
  assert.equal(await st(`rooms/${code}/state`, { method: 'PUT', body: JSON.stringify('x'.repeat(70000)) }), 401);
  const put = (path, v) => st(path, { method: 'PUT', body: JSON.stringify(v) });
  assert.equal(await put(`records/test-mansion/${code}`, { ...rec, sec: 1 }), 401); // 고칠 수 없다
  assert.equal(await st(`records/test-mansion/${code}`, { method: 'DELETE' }), 401); assert.equal(await st('records', { method: 'DELETE' }), 401);
  assert.equal(await put('records/test-mansion/ZZZZZ', rec), 401); assert.equal(await put(`records/cage/${code}`, rec), 401); // 없는 방, 다른 시나리오
  console.log('통과: 4명 진행, 이탈, 재접속, 이어받기, 기록, 보안 규칙');
  await b.close();
})().catch((e) => { console.log('실패', e.stack); process.exit(1); });
