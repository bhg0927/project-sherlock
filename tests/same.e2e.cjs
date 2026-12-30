// 모두가 같은 화면을 보는 시나리오(together) 점검: 혼자 끝까지, 여럿이 번갈아 끝까지, 늦게 온 사람, 재접속.
// 준비는 multi.e2e.cjs 와 같다(혼자 점검은 정적 서버만 있으면 된다). 내용은 출력하지 않는다. SHOTS=폴더 를 주면 화면을 저장한다.
// 사용법: node tests/same.e2e.cjs solo | multi [시나리오 id]
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, mkdtempSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const BASE = 'http://localhost:8080/', NS = 'ns=demo-sherlock-default-rtdb', ID = process.argv[3] || 'heist', out = process.env.SHOTS;
(async () => {
  const { kit, unpack } = await import('../js/loader.js');
  const dir = mkdtempSync(join(tmpdir(), 'same-')); writeFileSync(join(dir, 's.mjs'), unpack(readFileSync(join(__dirname, `../scenarios/packed/${ID}.txt`), 'utf8')));
  const scn = (await import(join(dir, 's.mjs'))).default(kit), b = await chromium.launch(), bad = [];
  const open = async (url, size = { width: 390, height: 700 }) => {
    const c = await b.newContext({ viewport: size, ignoreHTTPSErrors: true });
    await c.addInitScript(() => { globalThis.__fb = { config: { databaseURL: 'https://demo-sherlock-default-rtdb.firebaseio.com', projectId: 'demo-sherlock', apiKey: 'x', appId: 'x' }, emulator: 9000 }; });
    c.setDefaultTimeout(10000); const p = await c.newPage(); p.on('pageerror', (e) => bad.push(e.message)); await p.goto(url); return p;
  };
  const skip = async (p) => { while (await p.locator('.story button').count()) await p.click('.story button'); };
  const calm = async (p) => { for (let i = 0; i < 20 && await p.locator('.event.on').count(); i++) { await p.locator('.event').dispatchEvent('click'); await p.waitForTimeout(30); } };
  const tap = async (p, t) => { await calm(p); await p.locator(`.scene [data-t="${t}"]`).first().click({ force: false }); };
  const shot = async (p, n) => { if (out) { await calm(p); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${n}.png` }); } };
  /** 정답 경로를 실제 화면의 누르기로 바꾼다. probe(행동, 상태) → { at, focus: [들어가는 문, 확대 이름], taps } */
  const play = async (pages, read, until) => {
    let g = await read(), k = 0, stage = 0; const plan = scn.walkthrough(g.s);
    for (const [st, type, data] of plan) {
      const p = pages[k++ % pages.length], how = scn.probe(type, data, g.s);
      await calm(p);
      const at = await p.locator('.tabs [aria-pressed=true]').getAttribute('data-st');
      const inside = await p.locator('.backbtn:visible').count();
      if (at !== (how.at || st)) await p.click(`.tabs [data-st="${how.at || st}"]`); else if (inside && !how.door) await p.click('.backbtn');
      if (scn.stage(g.s) !== stage) { stage = scn.stage(g.s); await shot(p, `s${stage}-room`); }
      if (how.door && !(await p.locator(`.scene [data-t="${how.taps[0]}"]`).count())) { if (await p.locator('.backbtn:visible').count()) await p.click('.backbtn'); await tap(p, how.door); await p.waitForTimeout(60); if (how.pre && await p.locator(`.scene [data-t="${how.pre}"]`).count()) { await shot(p, `s${stage}-${k}p`); await tap(p, how.pre); } await shot(p, `s${stage}-${k}`); }
      const seq = g.seq; for (const t of how.taps) await tap(p, t);
      g = await until((x) => x.seq > seq || x.done, `${type} ${k}`);
      if (!['bar', 'go', 'fly', 'step', 'log'].includes(type)) await shot(p, `s${stage}-${k}b`);
    }
    return g;
  };
  const waiter = (read) => async (f, what) => { for (let i = 0; i < 80; i++) { const g = await read(); if (f(g)) return g; await new Promise((r) => setTimeout(r, 60)); } throw new Error(`상태가 바뀌지 않음: ${what}`); };
  if (process.argv[2] !== 'multi') {
    const p = await open(BASE, { width: 360, height: 640 }); await p.click(`[data-s=${ID}]`); await shot(p, 'home'); await p.click('#solo'); await p.waitForSelector('.story button'); await shot(p, 'intro'); await skip(p);
    const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('sherlock:solo')));
    const g = await play([p], read, waiter(read)); assert.ok(g.done); await p.waitForSelector('.dawn', { timeout: 20000 }); await shot(p, 'end'); console.log('통과: 혼자 끝까지');
  } else {
    const h = await open(BASE); await h.click(`[data-s=${ID}]`); await h.fill('#name', '하나'); await h.click('#make'); const code = (await h.locator('.code').textContent()).trim(), url = `${BASE}?r=${code}`;
    const enter = async (n) => { const p = await open(url); await p.fill('#name', n); await p.click('#join'); return p; };
    const q = await enter('둘'); await h.waitForFunction(() => document.querySelectorAll('.people li').length === 2); await h.click('#begin');
    for (const p of [h, q]) { await p.waitForSelector('.story button'); await skip(p); }
    const late = await enter('셋'); await late.locator('.card', { hasText: '함께하기' }).first().click(); await late.waitForSelector('.tabs button'); await skip(late);
    const ps = [h, q, late]; for (const p of ps) assert.equal(await p.locator('.tabs button').count(), scn.stations.length, '모두 같은 자리를 봐야 한다');
    await q.reload(); await q.click('#join'); await q.waitForSelector('.tabs button'); await skip(q);
    const read = async () => JSON.parse(await (await fetch(`http://127.0.0.1:9000/rooms/${code}/state.json?${NS}`)).json());
    assert.equal(Object.values((await read()).seats).flat().length, 3 * scn.stations.length);
    const g = await play(ps, read, waiter(read)); assert.ok(g.done);
    await Promise.all(ps.map((p) => p.waitForSelector('.dawn', { timeout: 20000 }))); await h.waitForFunction(() => document.querySelector('.saved')?.textContent.includes('저장했습니다'));
    const rec = await (await fetch(`http://127.0.0.1:9000/records/${ID}/${code}.json?${NS}`)).json(); assert.deepEqual(rec.names.split(', ').sort(), ['둘', '셋', '하나']);
    console.log('통과: 3명이 번갈아 끝까지, 늦은 참가, 재접속, 기록');
  }
  assert.deepEqual(bad, []); await b.close();
})().catch((e) => { console.log('실패', e.stack.slice(0, 900)); process.exit(1); });
