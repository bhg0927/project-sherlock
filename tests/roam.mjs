// 함께 돌아다니는 시나리오(scn.roam)의 자동 점검. scn.solve 가 알려 주는 다음 할 일을 실제 화면과 같은 길(이동 → 확대 → 누르기)로 따라간다. 내용은 출력하지 않는다.
import assert from 'node:assert/strict';
import { newGame, apply, roamView } from '../js/engine.js';
import { rng } from '../js/rng.js';
import { names as sounds } from './sounds.mjs';

const clean = (x) => assert.ok(typeof x === 'string' && x && !/undefined|NaN|\[object|\(가\)/.test(x), '문구 오류');
const checkSound = (n) => assert.ok(!n || sounds.includes(n), `없는 소리 ${n}`);
const at = (g, uid, live, focus, now) => ({ ...roamView(g, uid, live), s: g.s, st: g.s.who[uid].at, focus, ui: {}, now, mine: [g.s.who[uid].at], load: g.load });
function draw(scn, v) {
  const html = scn.render(v), L = scn.layers?.(v);
  assert.ok(!/NaN|undefined|\[object/.test(html), `그림 오류 stage ${scn.stage(v.s)} ${v.focus}`);
  if (L) assert.ok(!/NaN|undefined/.test(L.back + L.front), '움직이는 층 오류');
  return html;
}
/** 모든 사람이 모든 장소와 확대 화면을 연다 */
function lookAround(scn, g, live, now) {
  for (const uid of live) for (const p of scn.roam.open(g.s)) {
    const h = structuredClone(g); h.s.who[uid].at = p;
    const v = at(h, uid, live, null, now), rooms = [...draw(scn, v).matchAll(/data-t="([^":]+)"/g)].map((x) => x[1]);
    for (const f of scn.closeups) if (rooms.includes(f)) draw(scn, { ...v, focus: f });
  }
  for (const t of scn.topics(g.s, { live })) { clean(t.title); assert.equal(t.hints.length, 3); t.hints.forEach(clean); }
  clean(scn.roam.map(g.s));
}
export function playRoam(scn, { id, n, seed, look, each }) {
  const uids = [...Array(n)].map((_, i) => `p${i}`), stages = new Set();
  let now = 1.8e12, g = newGame(scn, { scenarioId: id, seed, uids, now });
  assert.deepEqual([...new Set(Object.values(g.seats).flat())].sort(), scn.stations.map((x) => x.id).sort(), '맡은 사람이 없는 능력');
  assert.ok(scn.verify(g.s), `답이 하나가 아님 seed ${seed}`);
  const focus = {}, send = (uid, type, data) => { const next = apply(g, scn, { type, data, st: g.s.who[uid].at, uid, live: uids }, now); if (next) { for (const e of next.ev) { clean(e.text); checkSound(e.sfx); } g = JSON.parse(JSON.stringify(next)); } return !!next; };
  const go = (uid, p) => { if (g.s.who[uid].at !== p) { assert.ok(send(uid, '@go', p), `갈 수 없는 곳 stage ${scn.stage(g.s)}`); focus[uid] = null; } };
  for (let k = 0; !g.done; k++) {
    assert.ok(k < 1500, `${n}명 seed ${seed}: 끝나지 않음 stage ${scn.stage(g.s)}`);
    now += 500;
    const st = scn.stage(g.s);
    if (!stages.has(st)) { stages.add(st); for (const u of uids) focus[u] = null; if (look) lookAround(scn, g, uids, now); each?.(g, now, uids); }
    const x = scn.solve(g, now); now += x.wait || 0;
    go(x.uid, x.at);
    if (x.give) { go(x.to, x.at); assert.ok(send(x.uid, '@give', { item: x.give, to: x.to })); continue; }
    if (!x.tap) continue;
    const press = (name) => {
      let changed = false; const v = at(g, x.uid, uids, focus[x.uid], now);
      assert.ok(draw(scn, v).includes(`data-t="${name}"`), `화면에 없는 단추 stage ${st}`);
      scn.tap(name, v, { say: clean, sfx: checkSound, note() {}, focus: (f) => { focus[x.uid] = f; changed = true; }, act: (type, data) => { changed = send(x.uid, type, data); }, later: (_, f) => f() });
      assert.ok(changed, `행동이 무시됨 stage ${st}`);
    };
    if ((focus[x.uid] || null) !== x.focus) { focus[x.uid] = null; if (x.focus) press(x.focus); }
    press(x.tap);
  }
  assert.equal(stages.size, scn.stages); assert.ok(JSON.stringify(g).length < 60000);
  return g;
}
/** 여러 사람이 아무거나 마구 누르고 돌아다닌다. 중간에 끊기는 사람도 있다 */
export function monkeyRoam(scn, g0, now, seed) {
  const r = rng(seed + scn.stage(g0.s)), uids = Object.keys(g0.seats); let g = g0; const focus = {};
  for (let k = 0; k < 250 && !g.done; k++) {
    now += 200 + r.int(0, 900);
    const live = uids.filter((_, i) => !i || r() < 0.85), uid = r.pick(live), run = (type, data) => { g = apply(g, scn, { type, data, st: g.s.who[uid].at, uid, live }, now) || g; };
    if (r() < 0.12) { run('@go', r.pick(scn.roam.places).id); focus[uid] = null; continue; }
    if (r() < 0.05 && g.s.who[uid].bag[0]) { run('@give', { item: g.s.who[uid].bag[0], to: r.pick(uids) }); continue; }
    if (r() < 0.12) focus[uid] = null;
    const v = at(g, uid, live, focus[uid], now), hots = [...draw(scn, v).matchAll(/data-t="([^"]+)"/g)].map((x) => x[1]);
    if (!hots.length) { focus[uid] = null; continue; }
    scn.tap(r.pick(hots), v, { say: clean, sfx: checkSound, note() {}, act: run, later: (_, f) => f(), focus: (f) => { assert.ok(!f || scn.closeups.includes(f), '없는 화면'); focus[uid] = f; } });
    for (const e of g.ev) { clean(e.text); checkSound(e.sfx); }
    // 물건은 늘 한 사람만 갖고 있어야 한다
    const all = Object.values(g.s.who).flatMap((w) => w.bag); assert.equal(new Set(all).size, all.length, '물건이 둘로 늘어남');
  }
}
