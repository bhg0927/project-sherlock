// 규칙 자동 점검: 모든 시나리오 × 1~6명 × 여러 무작위 정답이 끝까지 풀리는지 확인. 내용은 출력하지 않습니다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenarios } from '../scenarios/index.js';
import { newGame, apply, claim } from '../js/engine.js';
import { kit, unpack } from '../js/loader.js';
import { names as sounds } from './sounds.mjs';

async function get(m) {
  if (!m.packed) return (await import(`../scenarios/${m.id}.js`)).default(kit);
  const src = unpack(readFileSync(new URL(`../scenarios/packed/${m.id}.txt`, import.meta.url), 'utf8'));
  return (await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`)).default(kit);
}
for (const m of scenarios) test(m.id, async () => {
  const scn = await get(m), ids = scn.stations.map((s) => s.id);
  for (let n = m.players[0]; n <= m.players[1]; n++) for (let seed = 1; seed <= 60; seed++) {
    const uids = [...Array(n)].map((_, i) => `p${i}`);
    let g = newGame(scn, { scenarioId: m.id, seed: seed * 7919, uids, now: 1.8e12 }), now = 1.8e12;
    const held = new Set(Object.values(g.seats).flat());
    // 아무도 맡지 않은 자리가 있으면 이 인원으로는 못 푼다
    const need = scn.walkthrough(g.s).map((x) => x[0]);
    assert.ok([...need].every((s) => held.has(s) && ids.includes(s)), `${n}명: 빈 자리`);
    assert.ok(!scn.verify || scn.verify(g.s), `답이 하나가 아님 seed ${seed}`);
    const stages = new Set();
    for (const [st, type, data, wait = 0] of scn.walkthrough(g.s, g.load)) {
      stages.add(scn.stage(g.s));
      if (seed <= 4) for (const id of held) for (const focus of [null, ...(n === Math.min(4, m.players[1]) ? scn.closeups || [] : [])]) {
        const html = scn.render({ s: g.s, st: id, focus, ui: {}, now, mine: [id], load: g.load });
        assert.ok(!/NaN|undefined/.test(html), `그림 오류 stage ${scn.stage(g.s)}`);
        if (scn.layers) { const L = scn.layers({ s: g.s, st: id, focus, ui: {}, now, mine: [id], load: g.load }); assert.ok(!/NaN|undefined/.test(L.back + L.front), `움직이는 층 오류 stage ${scn.stage(g.s)}`); }
      }
      assert.ok(scn.hints(g.s).length >= 2, '힌트 부족');
      const next = apply(g, scn, { type, st, data }, (now += 500 + wait));
      assert.ok(next, `행동이 무시됨 stage ${scn.stage(g.s)}`);
      g = JSON.parse(JSON.stringify(next));
    }
    assert.ok(g.done, `${n}명 seed ${seed}: 끝나지 않음`);
    assert.equal(stages.size, scn.stages);
    assert.ok(JSON.stringify(g).length < 60000);
    for (const e of g.ev) assert.ok(!e.sfx || sounds.includes(e.sfx), `없는 소리 ${e.sfx}`);
  }
});
test('힌트는 같은 순간 두 번 눌러도 하나만 열린다', async () => {
  const scn = await get(scenarios.find((m) => !m.packed));
  const g = newGame(scn, { scenarioId: 'x', seed: 1, uids: ['a', 'b'], now: 0 });
  const h = { type: '@hint', data: { stage: 1, have: 0 } };
  const g2 = apply(g, scn, h, 1);
  assert.equal(g2.hint[1], 1);
  assert.equal(apply(g2, scn, h, 2), null);
});
test('희망 자리를 들어주고, 겹치면 한 사람만 뽑고, 모든 자리를 채운다', () => {
  const scn = { wish: {}, stations: ['A', 'B', 'C', 'D'].map((id) => ({ id })), layout: () => [['A'], ['B'], ['C'], ['D']], init: () => ({}) }, uids = ['a', 'b', 'c', 'd'], winners = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const g = newGame(scn, { scenarioId: 'x', seed, uids, now: 0, wish: { a: 'C', b: 'C', c: 'A', d: 'zzz', e: 'B' } });
    assert.deepEqual(g.seats.c, ['A']); assert.deepEqual(Object.values(g.seats).flat().sort(), ['A', 'B', 'C', 'D']); assert.equal(g.wish.d, undefined);
    winners.add(uids.find((u) => g.seats[u][0] === 'C'));
  }
  assert.deepEqual([...winners].sort(), ['a', 'b']);
});
test('늦게 온 사람은 같은 방을 함께 쓰고, 끊긴 자리는 통째로 이어받는다', () => {
  const g = { seats: { a: ['A'], b: ['B', 'C'] }, load: 2 };
  assert.deepEqual(claim(g, 'c', 'a', false).seats, { a: ['A'], b: ['B', 'C'], c: ['A'] });
  assert.deepEqual(claim(g, 'c', 'b', false).seats, { a: ['A'], b: ['B'], c: ['C'] });
  assert.deepEqual(claim(g, 'a', 'b', true).seats, { a: ['A', 'B', 'C'] });
  assert.equal(claim(g, 'a', 'x', true), null);
});
