// 으스스한 연출. 각자의 폰에서만 일어나고 게임 상태는 건드리지 않는다. 시나리오에 haunt 설정이 없으면 아무 일도 하지 않는다.
import { rng } from './rng.js';

const INK = '#0b0809';
const LEVEL = { 1: { gap: [100, 170], drone: 0.25, shade: 0.35, vol: 0.55 }, 2: { gap: [70, 125], drone: 0.6, shade: 0.55, vol: 0.8 }, 3: { gap: [45, 90], drone: 1, shade: 0.75, vol: 1 } };
const KINDS = { near: 2, whisper: 3, hush: 1, flicker: 1, pass: 1, scratch: 1 };

/** 다시 들어온 방에 잠깐 보이는 것들. [모양, x, y, 크기, 기울기] */
const ODD = {
  eyes: () => `<g fill="#e9e2c4"><ellipse cx="-7" cy="0" rx="3.4" ry="2.3"/><ellipse cx="7" cy="0" rx="3.4" ry="2.3"/></g><g fill="${INK}"><circle cx="-6.4" cy="0" r="1.1"/><circle cx="7.6" cy="0" r="1.1"/></g>`,
  fingers: () => [0, 1, 2, 3].map((i) => `<path d="M0 ${i * 8}q${13 + (i === 1 || i === 2 ? 4 : 0)} -3 ${15 + (i === 1 || i === 2 ? 4 : 0)} 2.6q-1 4 -15 4z" fill="#a9a08f" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`).join(''),
  hand: () => `<g fill="#c9d2cc" opacity=".34"><ellipse cx="0" cy="10" rx="9" ry="10"/>${[[-9, -8, -16], [-3, -13, -5], [4, -13, 6], [10, -7, 17]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="2.7" ry="9" transform="rotate(${a} ${x} ${y})"/>`).join('')}<ellipse cx="14" cy="9" rx="2.7" ry="7" transform="rotate(48 14 9)"/><path d="M-3 18q-1 14 0 26M4 18q1 9 0 17" stroke="#c9d2cc" stroke-width="1.6" fill="none"/></g>`,
  prints: () => `<g fill="#060505" opacity=".55">${[0, 1, 2, 3, 4, 5].map((i) => `<g transform="translate(${i * 27} ${i % 2 ? 9 : 0}) rotate(82)"><ellipse rx="4" ry="6.5"/><ellipse cy="9" rx="2.8" ry="3.4"/></g>`).join('')}</g>`,
  head: () => `<path d="M-13 26Q-15 10 -9 4Q-10 -11 0 -12Q10 -11 9 4Q15 10 13 26Z" fill="#0c090b" stroke="${INK}" stroke-width="2"/>`,
  child: () => `<path d="M-9 44L-11 16Q-10 7 -5 5Q-9 -9 0 -10Q9 -9 5 5Q10 7 11 16L9 44Z" fill="#08070a" opacity=".82"/>`,
};
export const oddSvg = ([kind, x, y, k = 1, a = 0]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${ODD[kind]()}</g>`;
export const oddKinds = Object.keys(ODD);

/** 이름을 넣고 받침에 맞는 조사를 고른다 */
export const called = (text, name) => text.replace(/\{name\}(이|은)?(?=(.?))/g, (_, j, after) => { const c = name.charCodeAt(name.length - 1) - 0xac00, has = c >= 0 && c < 11172 && c % 28 > 0; return name + (!j ? '' : has || after !== ' ' ? j : { 이: '가', 은: '는' }[j]); });

/** 크게 놀라는 순간은 시작할 때 정해진다. 한 판에 두 번을 넘지 않는다 */
export function planScares(cfg, seed, uids) {
  const r = rng(seed ^ 0x3c6ef372), us = [...uids].sort();
  return (cfg.scare || []).slice(0, 2).map(([stages, who], i) => ({ i, stage: r.pick(stages), to: who === 'one' ? r.pick(us) : 'all', wait: r.int(35, 110) }));
}

/**
 * v: { stage(): 지금 단계, st(): 지금 보는 방, busy(): 방해하면 안 되는 때, away(): 방이 안 보이는 때, names(): 다른 사람 이름, seed, uids, me, store, audio }
 */
export function haunt(cfg, el, v) {
  const L = LEVEL[cfg.level], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const between = (a, b) => a + Math.random() * (b - a), pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  el.insertAdjacentHTML('beforeend', `<div class="haunt${still ? ' still' : ''}"><svg class="odd" viewBox="0 0 390 560" preserveAspectRatio="xMidYMid meet"></svg><div class="shade"></div><div class="dim"></div><div class="pass"></div><p class="murmur" aria-hidden="true"></p></div><div class="scare" aria-hidden="true"></div>`);
  const $ = (q) => el.querySelector(q), layer = $('.haunt'), odd = $('.odd'), shade = $('.shade'), murmur = $('.murmur'), scare = $('.scare');
  const timers = new Set(), later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const plan = planScares(cfg, v.seed, v.uids), [was, marks] = (v.store.get('scare') || '').split(':'), done = new Set(was === String(v.seed) ? [...marks].map(Number) : []);
  let next = between(35, 60), last = '', bag = [], touched = Date.now(), idleStep = 0, idleFree = 0, stage = v.stage(), calmInStage = 0, at = null, away = 0, wasBusy = false, prev = Date.now(), dead = false, scaring = false, lastOdd = 0, lastBoo = 0, gone = false;
  const play = (name, pan = 0, vol = 1) => v.audio.playAt(name, pan, vol * L.vol);

  const say = (text) => {
    murmur.textContent = text;
    murmur.style.top = `${between(16, 62)}%`; murmur.style.left = `${between(6, 34)}%`; murmur.style.rotate = `${between(-3, 3)}deg`;
    layer.classList.add('say'); later(4200, () => layer.classList.remove('say'));
  };
  const line = () => { const here = [...(cfg.lines['*'] || []), ...(cfg.lines[v.st()] || [])], names = v.names(); return called(pick(here.filter((x) => names.length || !x.includes('{name}'))), pick(names) || ''); };
  const fire = {
    near() { const p = pick([-0.8, 0.8]); play('hNear', p); later(4300, () => { v.audio.hush(3500); later(1500, () => play('hBreath', p, 0.7)); }); },
    whisper() { play('hWhisper', pick([-1, 1])); later(350, () => say(line())); },
    hush() { v.audio.hush(6500); layer.classList.add('low'); later(6500, () => layer.classList.remove('low')); later(5000, () => play(pick(['hBreath', 'hWood']), pick([-0.7, 0.7]), 0.8)); },
    flicker() { play('hLamp', 0, 0.7); layer.classList.add('flick'); later(3200, () => layer.classList.remove('flick')); },
    pass() { layer.style.setProperty('--dir', pick([1, -1])); layer.classList.add('go'); play('hSwish', 0, 0.7); later(2600, () => layer.classList.remove('go')); },
    scratch() { play('hScratch', pick([-0.9, 0.9])); },
  };
  /** 눈에 보이는 것을 모두 거둔다. 확대 화면이나 알림을 읽는 데 방해하지 않기 위해서다 */
  const calm = () => { for (const t of timers) clearTimeout(t); timers.clear(); layer.classList.remove('say', 'low', 'flick', 'go'); shade.style.opacity = 0; idleStep = 0; };
  const boo = (s) => {
    scaring = true; done.add(s.i); v.store.set('scare', `${v.seed}:${[...done].join('')}`); lastBoo = Date.now();
    calm(); v.audio.hush(4200); layer.classList.add('low');
    later(2300, () => {
      scare.innerHTML = cfg.face; scare.classList.add('on', ...(still ? ['still'] : []));
      play('hSting', 0, 1.1); navigator.vibrate?.([30, 40, 260]);
      later(still ? 1300 : 850, () => { scare.classList.remove('on', 'still'); scare.innerHTML = ''; layer.classList.remove('low'); scaring = false; next = between(...L.gap) + 40; touched = Date.now(); });
    });
  };
  const changeRoom = () => {
    // 자리를 비웠다가 돌아온 방에만, 가끔, 무언가 달라져 있다. 다시 나갔다 오면 사라진다
    odd.innerHTML = '';
    const xs = (cfg.odd?.[v.st()] || []).filter((o) => v.stage() >= (o.from || 1) && v.stage() <= (o.until || 99));
    if (!xs.length || away < 8 || Date.now() - lastOdd < 80000 || Math.random() > 0.55) return;
    lastOdd = Date.now(); odd.innerHTML = oddSvg(pick(xs).draw);
  };
  function tick() {
    if (dead) return;
    const now = Date.now(), dt = Math.min(1, (now - prev) / 1000); prev = now;
    const st = v.st(), busy = v.busy(), k = v.stage();
    if (k !== stage) { stage = k; calmInStage = 0; odd.innerHTML = ''; }
    v.audio.gloom(L.drone * (cfg.rest?.includes(k) ? 0.15 : 0.5 + 0.5 * Math.min(1, k / cfg.peak)));
    // 방을 안 보고 있던 사이에만 방이 달라진다
    if (v.away()) { away += dt; gone = true; layer.classList.add('gone'); }
    else if (gone || at !== st) { if (at !== null && at !== st) away = 99; changeRoom(); away = 0; at = st; gone = false; layer.classList.remove('gone'); }
    if (busy) { touched = now; if (!wasBusy && !scaring) calm(); wasBusy = true; layer.classList.add('off'); return; }
    if (wasBusy) { wasBusy = false; layer.classList.remove('off'); }
    if (scaring || cfg.rest?.includes(k)) return;
    calmInStage += dt; next -= dt;
    const idle = (now - touched) / 1000;
    // 오래 멈춰 있으면 가장자리부터 어두워지고, 무언가 가까워진다
    const lull = (now - Math.max(touched, idleFree)) / 1000;
    if (idleStep < 3) shade.style.opacity = Math.max(0, Math.min(1, (lull - 18) / 40)) * L.shade;
    if (idleStep === 0 && lull > 32) { idleStep = 1; play('hNear', 0.6, 0.6); }
    else if (idleStep === 1 && lull > 46) { idleStep = 2; play('hBreath', -0.5, 0.9); }
    else if (idleStep === 2 && lull > 58) { idleStep = 3; say(pick(cfg.still)); later(5000, () => { shade.style.opacity = 0; idleStep = 0; idleFree = Date.now() + 120000; next = Math.max(next, 30); }); }
    const s = plan.find((x) => !done.has(x.i) && (x.to === 'all' || x.to === v.me) && k >= x.stage && k <= x.stage + 1 && calmInStage > x.wait && now - lastBoo > 180000);
    if (s && idle > 2.5) { boo(s); return; }
    if (next > 0 || idle < 1.5 || idleStep) return;
    // 카드 뭉치처럼 섞어 두고 하나씩 꺼낸다. 한 종류만 되풀이되지 않는다
    if (!bag.length) bag = Object.entries(KINDS).flatMap(([n, w]) => (cfg.skip?.includes(n) ? [] : Array(w).fill(n))).sort(() => Math.random() - 0.5);
    const n = bag.findIndex((x) => x !== last); last = bag.splice(Math.max(0, n), 1)[0];
    next = between(...L.gap); fire[last]();
  }
  return {
    tick, calm: () => { if (!scaring) calm(); layer.classList.add('off', 'gone'); },
    touch() { touched = Date.now(); if (idleStep) { idleFree = touched + 60000; idleStep = 0; shade.style.opacity = 0; } },
    stop() { dead = true; for (const t of timers) clearTimeout(t); timers.clear(); layer.remove(); scare.remove(); },
    test: { fire, boo: () => boo({ i: 9 }), plan, odd: (o) => { odd.innerHTML = oddSvg(o); } },
  };
}
