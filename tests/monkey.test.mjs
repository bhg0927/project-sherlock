// 아무거나 마구 누르는 점검: 어느 단계에서든 오류, 없는 화면, 깨진 문구가 나오지 않는지 본다. 내용은 출력하지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenarios } from '../scenarios/index.js';
import { newGame, apply } from '../js/engine.js';
import { kit, unpack } from '../js/loader.js';
import { rng } from '../js/rng.js';
import { names as sounds } from './sounds.mjs';
import { playRoam, monkeyRoam } from './roam.mjs';

for (const m of scenarios.filter((x) => x.packed)) test(`${m.id} 무작위 조작`, async () => {
  const src = unpack(readFileSync(new URL(`../scenarios/packed/${m.id}.txt`, import.meta.url), 'utf8'));
  const scn = (await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`)).default(kit);
  if (scn.roam) { for (let n = m.players[0]; n <= m.players[1]; n++) for (const seed of [n, n + 50]) playRoam(scn, { id: m.id, n, seed, each: (g, now) => monkeyRoam(scn, g, now, seed * 31) }); return; }
  for (let seed = 1; seed <= 6; seed++) {
    const base = newGame(scn, { scenarioId: m.id, seed, uids: ['a', 'b', 'c', 'd'].slice(0, m.players[1]), now: 1.8e12 });
    const starts = [base]; let g = base, now = 1.8e12;
    for (const [st, type, data, wait = 0] of scn.walkthrough(base.s, base.load)) { g = apply(g, scn, { type, st, data }, (now += 500 + wait)) || g; starts.push(g); }
    const r = rng(seed * 31);
    for (const s0 of starts) {
      let cur = s0; const st = r.pick(scn.stations).id, ui = {}; let focus = null, t = 1.8e12 + 1e6;
      for (let k = 0; k < 25; k++) {
        const v = { s: cur.s, st, focus, ui, now: (t += 400), mine: [st], load: 1 }, html = scn.render(v);
        assert.ok(!/NaN|undefined|\[object/.test(html), `그림 오류 stage ${scn.stage(cur.s)}`);
        const hots = [...html.matchAll(/data-t="([^"]+)"/g)].map((x) => x[1]);
        if (!hots.length || r() < 0.15) { focus = null; continue; }
        const text = (x) => assert.ok(typeof x === 'string' && x && !/undefined|\(가\)/.test(x), '문구 오류');
        const api = { say: text, sfx: (n) => assert.ok(sounds.includes(n), `소리 ${n}`), note: (f) => assert.ok(f > 0), focus: (n) => { assert.ok(n === null || scn.closeups.includes(n), `없는 화면 stage ${scn.stage(cur.s)}`); focus = n; }, act: (type, data) => { cur = apply(cur, scn, { type, st, data }, t) || cur; }, later: (_, fn) => fn() };
        scn.tap(r.pick(hots), v, api);
        for (const e of cur.ev) { text(e.text); assert.ok(!e.sfx || sounds.includes(e.sfx)); }
      }
    }
  }
});
