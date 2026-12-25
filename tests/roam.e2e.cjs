// 함께 돌아다니는 시나리오를 실제 화면으로 끝까지 진행한다. 준비는 multi.e2e.cjs 와 같다(에뮬레이터만 쓰므로 실제 기록에는 남지 않는다).
// 사용법: node tests/roam.e2e.cjs [인원 2~6]  (SHOTS=폴더 를 주면 화면을 저장한다). 내용은 출력하지 않는다.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const N = +process.argv[2] || 4, ID = 'funpark', BASE = 'http://localhost:8080/', NS = 'ns=demo-sherlock-default-rtdb', OUT = process.env.SHOTS && `${process.env.SHOTS}/p${N}`;
(async () => {
  const [{ kit, unpack }] = await Promise.all([import('../js/loader.js')]);
  const src = unpack(readFileSync(`${__dirname}/../scenarios/packed/${ID}.txt`, 'utf8')), scn = (await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`)).default(kit);
  if (OUT) mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(), bad = [];
  const open = async (url) => {
    const c = await b.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
    await c.addInitScript(() => { globalThis.__fb = { config: { databaseURL: 'https://demo-sherlock-default-rtdb.firebaseio.com', projectId: 'demo-sherlock', apiKey: 'x', appId: 'x' }, emulator: 9000 }; });
    c.setDefaultTimeout(10000); const p = await c.newPage(); p.on('pageerror', (e) => bad.push(e.message)); await p.goto(url); return p;
  };
  const skip = async (p) => { await p.waitForSelector('.game'); while (await p.locator('.story button').count()) await p.locator('.story button').click(); };
  const idOf = (p) => p.evaluate(() => localStorage.getItem('sherlock:uid'));
  const P = {}, host = await open(BASE);
  await host.click(`[data-s=${ID}]`); assert.ok(await host.locator('#solo').isHidden(), '혼자 체험이 보임');
  await host.fill('#name', '가온'); await host.click('#make'); const code = (await host.locator('.code').textContent()).trim(), url = `${BASE}?r=${code}`;
  P[await idOf(host)] = host;
  const join = async (name) => { const p = await open(url); await p.fill('#name', name); await p.click('#join'); return p; };
  for (const p of await Promise.all(['나래', '다온', '라임', '마루', '바다'].slice(0, N - 1).map(join))) P[await idOf(p)] = p;
  await host.waitForFunction((k) => document.querySelectorAll('.people li').length === k, N);
  await host.click('#begin'); await Promise.all(Object.values(P).map((p) => p.waitForSelector('.story button')));
  if (OUT) await host.screenshot({ path: `${OUT}/intro.png` });
  await Promise.all(Object.values(P).map(skip));

  const read = async () => JSON.parse(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/state.json?${NS}`)).json());
  const until = async (f, why) => { for (let i = 0; i < 100; i++) { const g = await read(); if (f(g)) return g; await new Promise((r) => setTimeout(r, 60)); } throw new Error(`상태가 바뀌지 않음: ${why}`); };
  const calm = (p) => p.evaluate(async () => { for (let i = 0; i < 12 && document.querySelector('.event.on'); i++) { document.querySelector('.event').click(); await new Promise((r) => setTimeout(r, 15)); } });
  const hot = (p, t) => p.locator(`.scene [data-t="${t}"]`);
  /** 손가락처럼 화면의 그 자리를 누른다. 다른 것에 가려 있으면 실패한다 */
  const aim = async (p, t) => {
    for (let i = 0, last = ''; i < 60; i++) {
      const at = await p.evaluate((t) => { const e = document.querySelector(`.scene [data-t="${t}"]`); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return document.elementFromPoint(x, y)?.closest('[data-t]')?.dataset.t === t && !document.querySelector('.event.on') ? [x, y] : null; }, t);
      if (at && String(at) === last) return at;
      last = String(at); if (!at) await calm(p); await p.waitForTimeout(40);
    }
    if (OUT) await p.screenshot({ path: `${OUT}/hidden.png` });
    throw new Error('누를 수 없는 자리');
  };
  const touch = async (p, t) => { await p.touchscreen.tap(...await aim(p, t)); };
  const together = async (us, t) => { const xy = await Promise.all(us.map((u) => aim(P[u], t))); await Promise.all(us.map((u, i) => P[u].touchscreen.tap(...xy[i]))); };
  const goto = async (uid, at) => { const p = P[uid]; if ((await read()).s.who[uid].at === at) return; await calm(p); await p.locator(`.tabs [data-go="${at}"]`).click(); await until((g) => g.s.who[uid].at === at, '이동'); await p.waitForSelector(`.tabs [data-go="${at}"][aria-pressed=true]`); };
  /** 화면에 단추가 보일 때까지 확대 화면을 닫고 연다 */
  const reachFor = async (uid, focus, tap) => {
    const p = P[uid]; await calm(p);
    if (tap && await hot(p, tap).count()) return;
    if (await p.locator('.backbtn:visible').count()) { await p.locator('.backbtn').click(); }
    if (focus) { await touch(p, focus); await p.waitForSelector('.backbtn:visible'); }
  };
  const press = async (uid, focus, tap) => { await reachFor(uid, focus, tap); const p = P[uid]; await hot(p, tap).waitFor({ state: 'attached' }); await touch(p, tap); };
  const shots = async (st) => { // 모든 장소와 확대 화면을 작은 폰 크기로 저장
    if (!OUT) return; const p = Object.values(P)[0], uid = await idOf(p);
    for (const at of scn.roam.open((await read()).s)) {
      await goto(uid, at); await calm(p); await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/s${st}-${at}.png` });
      for (const f of await p.evaluate(() => [...document.querySelectorAll('.scene [data-t]')].map((x) => x.dataset.t))) if (scn.closeups.includes(f)) { await touch(p, f); await p.waitForTimeout(420); if (await p.locator('.backbtn:visible').count()) { await p.screenshot({ path: `${OUT}/s${st}-${at}-${f}.png` }); await p.locator('.backbtn').click(); await p.waitForTimeout(330); } }
    }
    await p.click('#map'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/s${st}-map.png` }); await p.click('#close'); await p.click('#hint'); await p.screenshot({ path: `${OUT}/s${st}-hint.png` }); await p.click('#close');
  };

  const X = scn.probe, did = new Set(), once = (k) => !did.has(k) && did.add(k);
  let g = await read(), steps = 0, stage = 0;
  while (!g.done) {
    assert.ok(steps++ < 900, '끝나지 않음');
    if (scn.stage(g.s) !== stage) {
      stage = scn.stage(g.s); await new Promise((r) => setTimeout(r, 250)); await Promise.all(Object.values(P).map(calm)); await shots(stage); g = await read();
      if (stage === 2 && once('reload')) { // 새로고침해도 같은 자리, 같은 물건으로 돌아온다
        const uid = Object.keys(P)[1], p = P[uid]; await goto(uid, X.still); await p.reload(); await p.click('#join'); await skip(p); await p.waitForSelector(`.tabs [data-go="${X.still}"][aria-pressed=true]`); g = await read();
      }
      if (stage === 3 && once('leave')) { // 물건을 가진 채 폰이 꺼지면 다른 사람이 지도에서 이어받고, 새로 온 사람이 능력을 나눠 받는다
        const owner = Object.keys(g.seats).find((u) => g.seats[u].includes(X.take.ability)), other = Object.keys(P).find((u) => u !== owner);
        await goto(owner, X.take.at); await press(owner, null, X.take.tap); await until((x) => x.s.who[owner].bag.length === 1, '줍기');
        const abs = [...g.seats[owner], ...g.seats[other]].sort(), was = await P[owner].evaluate(() => localStorage.getItem('sherlock:name'));
        await P[owner].context().close(); delete P[owner];
        const p = P[other]; await p.waitForSelector('.tabs i.off'); await calm(p); await p.click('#map'); await p.locator('[data-g]').click();
        g = await until((x) => !x.seats[owner], '이어받기'); assert.deepEqual(g.seats[other].slice().sort(), abs); assert.equal(g.s.who[other].bag.length, 1, '물건이 사라짐'); await p.click('#close');
        const q = await join('새벽'), uid = await idOf(q); await q.locator('[data-i]', { hasText: '나눠 받기' }).first().click(); await skip(q); P[uid] = q;
        g = await until((x) => x.seats[uid], '참가'); assert.equal(Object.keys(g.seats).length, N); assert.ok(was);
      }
      if (stage === 5 && N > 2 && once('absent')) { // 이어받지 않은 채 한 명이 나가도 나머지가 끝까지 갈 수 있다
        const uid = Object.keys(P)[1]; await P[uid].context().close(); delete P[uid]; await Object.values(P)[0].waitForSelector('.tabs i.off');
      }
    }
    const live = { ...g, seats: Object.fromEntries(Object.entries(g.seats).filter(([u]) => P[u])) }, x = scn.solve(live, Date.now());
    let twin = 0;
    for (const [k, note] of [['both', '둘 다 반영된다'], ['single', '한 번만 처리된다']]) { // 두 사람이 같은 순간 같은 단추를 누른다
      const c = X[k]; if ((c.stage && c.stage !== stage) || !c.when(g.s, x) || !once(k)) continue;
      const us = Object.keys(P).slice(0, 2), s0 = g.s; for (const u of us) { await goto(u, c.at); await reachFor(u, c.focus, c.tap); }
      await together(us, c.tap); g = await until((y) => c.ok(s0, y.s), note); twin = 1; break;
    }
    if (twin) continue;
    const has = N === 2 && !did.has('give') && Object.keys(P).find((u) => g.s.who[u].bag.length); // 둘이 할 때도 건네기를 꼭 한 번 해 본다
    if (has) Object.assign(x, { uid: has, to: Object.keys(P).find((u) => u !== has), give: g.s.who[has].bag[0], at: g.s.who[has].at });
    if (x.at) await goto(x.uid, x.at);
    if (x.give) {
      await goto(x.to, x.at); const p = P[x.uid]; await reachFor(x.uid, null, null); const one = p.locator(`.bag [data-it="${x.give}"]`); if (await one.count()) await one.click(); else { await p.locator('.bag [data-all]').last().click(); if (OUT) await p.screenshot({ path: `${OUT}/bag.png` }); await p.locator(`.sheet [data-it="${x.give}"]`).click(); } if (OUT) await p.screenshot({ path: `${OUT}/give.png` }); await p.locator(`[data-u="${x.to}"]`).click();
      g = await until((y) => y.s.who[x.to].bag.includes(x.give), '건네기'); did.add('give'); continue;
    }
    if (!x.tap) { await new Promise((r) => setTimeout(r, x.wait || 20)); g = await read(); continue; }
    const before = JSON.stringify((await read()).s); await press(x.uid, x.focus, x.tap); g = await until((y) => JSON.stringify(y.s) !== before, `stage ${stage}`);
    if (x.tap === X.timed && OUT && once('timed')) await P[x.uid].screenshot({ path: `${OUT}/timed.png` });
  }
  await Promise.all(Object.values(P).map((p) => p.evaluate(() => { const t = setInterval(() => { if (document.querySelector('.dawn')) clearInterval(t); else document.querySelector('.event.on')?.click(); }, 60); })));
  await Promise.all(Object.values(P).map((p) => p.waitForFunction(() => document.querySelector('.saved')?.textContent.includes('저장했습니다'))));
  if (OUT) { const p = Object.values(P)[0]; await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/end.png` }); }
  const recs = await (await fetch(`http://127.0.0.1:9000/records/${ID}.json?${NS}`)).json(); assert.ok(recs[code].sec > 0);
  assert.deepEqual(bad, []); console.log(`통과: ${N}명, 끝까지 진행(${steps}번 조작), ${[...did].join(' ')}`); await b.close();
})().catch((e) => { console.log(`실패 ${N}명`, e.message.split('\n').slice(0, 14).join('\n'), e.stack.split('\n').filter((l) => l.includes('roam.e2e')).slice(0, 4).join('\n')); process.exit(1); });
