// 으스스한 연출 점검: 시간을 빨리 돌려 횟수와 규칙을 확인한다. 내용은 출력하지 않는다. 먼저 python3 -m http.server 8080
const { chromium } = require('playwright'); const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch(), base = 'http://localhost:8080/', errs = [];
  await Promise.all(['mansion', 'cage', 'century', 'magic', 'train', 'funpark'].map(async (id) => {
    const p = await b.newPage({ viewport: { width: 390, height: 780 } }); p.on('pageerror', (e) => errs.push(`${id} ${e.message}`));
    await p.clock.install({ time: 1.8e12 }); await p.addInitScript(() => { let a = 7; Math.random = () => { a = (a * 48271) % 2147483647; return a / 2147483647; }; }); await p.goto(base);
    await p.evaluate(async (sid) => {
      const { haunt } = await import('/js/haunt.js'), { load } = await import('/js/loader.js'), scn = await load(sid);
      document.body.innerHTML = '<div class="game"><div class="stage" style="width:390px;height:700px"></div></div>';
      const W = window.W = { stage: 1, room: 0, away: false, busy: false, plays: 0, bad: 0, scares: 0, odd: 0, lines: 0, cfg: scn.haunt }, el = document.querySelector('.stage'), kept = {};
      const store = { get: (k) => kept[k], set: (k, v) => { kept[k] = v; } };
      const note = (n) => { W.plays++; if (n === 'hSting') W.scares++; else if (W.busy) W.bad++; };
      W.make = () => haunt(scn.haunt, el, { seed: 77, uids: ['a', 'b'], me: 'a', store, audio: { playAt: note, gloom() {}, hush() {} }, stage: () => W.stage, st: () => (scn.roam?.places || scn.stations)[W.room].id, names: () => ['지수'], busy: () => W.busy || W.away, away: () => W.away });
      W.h = W.make(); W.stages = scn.stages;
      let was = ''; setInterval(() => { W.h.tick(); const o = el.querySelector('.odd').innerHTML; if (o && o !== was) W.odd++; was = o; const m = el.querySelector('.murmur').textContent; if (/\{|undefined/.test(m)) W.bad++; if (el.querySelector('.haunt.say')) W.lines++; }, 250);
    }, id);
    const run = async (sec) => { for (let i = 0; i < sec; i += 20) await p.clock.runFor(20000); };
    const n = await p.evaluate(() => W.stages);
    for (let k = 1; k <= n; k++) {
      await p.evaluate((x) => { W.stage = x; }, k);
      for (let j = 0; j < 4; j++) {
        await run(20); if (j < 3) await p.evaluate(() => W.h.touch()); await run(20); await p.evaluate(() => { W.h.touch(); W.h.calm(); W.away = true; });
        await run(20); await p.evaluate(() => { W.away = false; W.room = W.room ? 0 : 1; });
      }
      if (k === 4) await p.evaluate(() => { W.h.stop(); W.h = W.make(); }); // 새로고침해도 같은 장면이 되풀이되지 않는다
    }
    const r = await p.evaluate(() => ({ plays: W.plays, bad: W.bad, scares: W.scares, odd: W.odd, lines: W.lines, cfg: W.cfg }));
    const mine = r.cfg.scare.length;
    assert.equal(r.bad, 0, `${id}: 쉬어야 할 때 나온 연출`); assert.ok(r.scares <= Math.min(2, mine), `${id}: 놀라는 장면이 너무 많음`);
    if (r.cfg.scare.some((x) => x[1] === 'all')) assert.ok(r.scares >= 1, `${id}: 놀라는 장면이 나오지 않음`);
    assert.ok(r.plays >= 5 && r.lines > 0, `${id}: 연출이 나오지 않음 (${r.plays}, ${r.lines})`); if (Object.keys(r.cfg.odd).length) assert.ok(r.odd >= 1, `${id}: 방이 달라지지 않음`);
    console.log(id, `${n * 4}분: 연출 ${r.plays}, 달라진 방 ${r.odd}, 놀람 ${r.scares}`);
    await p.close();
  }));
  // 실제 화면: 어두운 시나리오에는 안내와 연출 층이 있고, 확대하면 사라진다
  const p = await b.newPage({ viewport: { width: 390, height: 780 } }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base); await p.click('#solo'); await p.waitForSelector('.story button');
  assert.ok(/불을 꺼/.test(await p.locator('.story').textContent()), '시작 전 안내 없음');
  while (await p.locator('.story button').count()) await p.click('.story button');
  for (let i = 0; i < 40 && await p.locator('.haunt.off, .haunt.gone').count(); i++) await p.waitForTimeout(150);
  assert.equal(await p.locator('.haunt').count(), 1); assert.equal(await p.locator('.haunt.off').count(), 0);
  for (const f of ['.haunt', '.haunt .odd', '.haunt .shade']) assert.equal(await p.locator(f).evaluate((x) => getComputedStyle(x).pointerEvents), 'none', '연출이 터치를 가로막음');
  await p.locator('.scene [data-t]').first().dispatchEvent('click'); await p.waitForTimeout(500);
  if (await p.locator('.backbtn:visible').count()) assert.equal(await p.locator('.haunt.gone').count(), 1, '확대 화면에서 연출이 남음');
  assert.deepEqual(errs, []); await b.close(); console.log('연출 점검 통과');
})().catch((e) => { console.error(e); process.exit(1); });
