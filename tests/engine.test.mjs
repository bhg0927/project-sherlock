// 규칙 자동 점검: 모든 시나리오 × 1~6명 × 여러 무작위 정답이 끝까지 풀리는지 확인. 내용은 출력하지 않습니다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenarios } from '../scenarios/index.js';
import { newGame, apply, claim } from '../js/engine.js';
import { kit, unpack } from '../js/loader.js';
import { names as sounds } from './sounds.mjs';
import { playRoam } from './roam.mjs';
import { oddKinds, planScares } from '../js/haunt.js';

async function get(m) {
  if (!m.packed) return (await import(`../scenarios/${m.id}.js`)).default(kit);
  const src = unpack(readFileSync(new URL(`../scenarios/packed/${m.id}.txt`, import.meta.url), 'utf8'));
  return (await import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`)).default(kit);
}
for (const m of scenarios) test(m.id, async () => {
  const scn = await get(m);
  if (scn.roam) { for (let n = m.players[0]; n <= m.players[1]; n++) for (let seed = 1; seed <= 60; seed++) playRoam(scn, { id: m.id, n, seed: seed * 7919, look: seed <= 2 }); return; }
  const ids = scn.stations.map((s) => s.id);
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

test('함께 돌아다니기: 이동, 건네기, 동시에 집기, 이어받기, 늦게 온 사람', () => {
  const scn = {
    stations: ['p', 'q', 'r'].map((id) => ({ id })), layout: () => [['p'], ['q'], ['r']], init: () => ({ key: 1 }), stage: () => 1, hints: () => [], topics: () => [{ key: 'k', title: 't', hints: ['1', '2'] }],
    act: (s, a, { bag }) => { if (a.type === 'take' && s.key) { s.key = 0; bag.push('key'); } },
    roam: { start: 'A', open: () => ['A', 'B'], items: { key: { name: '열쇠' } } },
  }, go = (g, uid, type, data, st = g.s.who[uid].at) => apply(g, scn, { type, data, st, uid, live: ['a', 'b', 'c'] }, 1);
  let g = newGame(scn, { scenarioId: 'x', seed: 1, uids: ['a', 'b', 'c'], now: 0 });
  assert.equal(go(g, 'a', '@go', 'C'), null); // 아직 열리지 않은 곳
  g = go(g, 'a', 'take'); assert.deepEqual(g.s.who.a.bag, ['key']);
  assert.equal(go(g, 'b', 'take'), null); // 같은 순간 집어도 한 사람만 가진다
  g = go(g, 'b', '@go', 'B'); assert.equal(go(g, 'a', '@give', { item: 'key', to: 'b' }), null); // 다른 곳에 있으면 못 건넨다
  assert.equal(go(g, 'b', 'take', null, 'A'), null); // 이미 떠난 곳의 물건은 만질 수 없다
  g = go(g, 'b', '@go', 'A'); g = go(g, 'a', '@give', { item: 'key', to: 'b' }); assert.deepEqual([g.s.who.a.bag, g.s.who.b.bag], [[], ['key']]);
  assert.equal(go(g, 'a', '@give', { item: 'key', to: 'c' }), null); // 두 번 건넬 수 없다
  const abs = [...g.seats.a, ...g.seats.b].sort();
  const whole = claim(g, 'a', 'b', true, scn); assert.deepEqual(whole.seats.a.sort(), abs); assert.deepEqual(whole.s.who.a.bag, ['key']); assert.equal(whole.s.who.b, undefined);
  const late = claim(go(g, 'c', '@go', 'B'), 'd', 'c', false, scn); assert.deepEqual(late.s.who.d, { at: 'B', bag: [] }); assert.deepEqual(late.seats.d, late.seats.c);
  const h = { type: '@hint', data: { topic: 'k', have: 0 }, uid: 'a', live: [] }, g2 = apply(g, scn, h, 1); assert.equal(g2.hint.k, 1); assert.equal(apply(g2, scn, h, 1), null);
});
test('으스스한 연출 설정: 어두운 시나리오에만 있고, 놀라는 장면은 두 번을 넘지 않는다', async () => {
  for (const m of scenarios) {
    const scn = await get(m), h = scn.haunt;
    if (m.mood === 'bright' || m.hidden) { assert.equal(h, undefined, m.id); continue; }
    assert.ok([1, 2, 3].includes(h.level) && h.peak && h.lines['*'].length && h.still.length, m.id);
    const ids = (scn.roam?.places || scn.stations).map((x) => x.id);
    for (const k of [...Object.keys(h.odd), ...Object.keys(h.lines).filter((x) => x !== '*')]) assert.ok(ids.includes(k), `${m.id}: 없는 방`);
    for (const o of Object.values(h.odd).flat()) assert.ok(oddKinds.includes(o.draw[0]) && o.draw.slice(1).every(Number.isFinite), `${m.id}: 그림 설정 오류`);
    assert.ok(h.scare.length <= 2 && (!h.scare.length || h.face.startsWith('<svg')), m.id);
    for (const p of planScares(h, 5, ['a', 'b'])) assert.ok(p.stage > 1 && p.stage < scn.stages && !h.rest.includes(p.stage), `${m.id}: 놀라는 장면의 단계 오류`);
  }
});
