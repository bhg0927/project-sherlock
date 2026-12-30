import { newGame, apply, claim, roamView, MAX_PLAYERS } from './engine.js';
import { newSeed } from './rng.js';
import { LocalNet, FirebaseNet, canMultiplay, cleanCode, saveRecord, readRecords } from './net.js';
import { load, list } from './loader.js';
import { hero, cover } from './cover.js';
import * as audio from './audio.js';
import { haunt } from './haunt.js';

const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const $ = (q, el = app) => el.querySelector(q);
const store = { get: (k) => { try { return localStorage.getItem(`sherlock:${k}`); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(`sherlock:${k}`, v); } catch { /* 저장 불가 환경 */ } } };
const uid = (() => { let u = store.get('uid'); if (!u) { u = [...crypto.getRandomValues(new Uint32Array(3))].map((n) => n.toString(36)).join(''); store.set('uid', u); } return u; })();

addEventListener('pointerdown', audio.unlock, { capture: true });
addEventListener('click', audio.unlock, { capture: true });

let net = null, scn = null, me = null, game = null, players = {}, view = null, watching = false, told = 0;
const online = () => Object.entries(players).filter(([, p]) => p.online && p.name).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));

// ── 시작 화면 ─────────────────────────────
const dev = new URLSearchParams(location.search).has('dev'); // 점검용: 숨긴 시나리오도 보인다
const shown = list.filter((s) => dev || !s.hidden);
const headcount = ([a, b]) => (a === b ? `<b class="only">${a}인용</b>` : `${a}~${b}명`);
const MOOD = { bright: '밝은 분위기', mystic: '신비로운 분위기', train: '쓸쓸한 분위기', park: '쓸쓸하고 서늘한 분위기', caper: '경쾌한 분위기', masque: '화려하고 긴장된 분위기', orbit: '고요하고 서늘한 분위기' };
const room = () => cleanCode(new URLSearchParams(location.search).get('r'));

async function home(msg = '') {
  const code = room();
  view = null;
  flushRecords();
  let pick = shown[0].id;
  const solo = new LocalNet().read();
  const name = `<label>닉네임<input id="name" maxlength="12" autocomplete="nickname" value="${esc(store.get('name') || '')}"></label>`;
  const invited = code && canMultiplay();
  app.innerHTML = `<main class="menu home"><div class="hero">${hero()}<div class="title"><h1>프로젝트 셜록</h1><p>각자의 폰, 각자의 방.<br>말로만 단서를 나누는 방탈출</p></div></div>
    <p class="err" role="alert">${esc(msg)}</p>
    ${invited ? `<section class="panel"><h2>방에 초대받았습니다</h2><div class="code">${esc(code)}</div>${name}<button class="btn" id="join">${esc(code)} 방에 들어가기</button></section><button class="btn alt" id="away">다른 게임 하기</button>` : `
    <h2 class="deco">시나리오</h2><div class="posters">${shown.map((s) => `<button class="card poster" data-s="${s.id}" aria-pressed="${s.id === pick}">${cover(s.id)}<span class="cap"><b>${esc(s.title)}</b>${s.level ? `<small class="level" role="img" aria-label="난이도 5점 중 ${s.level}점"><i>${'★'.repeat(s.level)}</i>${'☆'.repeat(5 - s.level)}</small>` : ''}<small>${headcount(s.players)} · ${esc(s.minutes)}</small></span></button>`).join('')}</div>
    <section class="panel"><div class="about" aria-live="polite"></div>
    ${canMultiplay() ? `${name}<button class="btn" id="make">함께 할 방 만들기</button>` : '<p class="note">함께 하기는 Firebase 연결 후 열립니다. 지금은 혼자 체험만 할 수 있습니다.</p>'}
    <button class="btn ${canMultiplay() ? 'alt' : ''}" id="solo">혼자 체험하기</button></section>
    ${canMultiplay() ? `<section class="panel"><h2>받은 코드가 있다면</h2><div class="row"><input id="code" maxlength="5" placeholder="방 코드" aria-label="방 코드" autocapitalize="characters" autocomplete="off"><button class="btn alt" id="go">코드로 입장</button></div></section>` : ''}
    ${solo && !solo.done && list.some((s) => s.id === solo.scenarioId) ? '<button class="btn alt" id="resume">혼자 하던 게임 이어하기</button>' : ''}
    ${canMultiplay() ? '<button class="btn alt" id="records">클리어 기록 보기</button>' : ''}`}</main>`;
  const err = (e) => { const el = $('.err'); if (el) el.textContent = e.message || e; };
  const busy = (b, fn) => b?.addEventListener('click', async () => { b.disabled = true; try { await fn(); } catch (e) { console.error(e); err(e); } b.disabled = false; });
  const nick = () => { const n = $('#name').value.trim(); if (!n) throw new Error('닉네임을 입력해 주세요.'); store.set('name', n); return n; };
  const about = () => {
    const el = $('.about'), s = list.find((x) => x.id === pick);
    if (!el) return;
    el.innerHTML = `<h2>${esc(s.title)}</h2><p>${esc(s.blurb)}</p><p class="muted">${MOOD[s.mood] || '음산한 분위기'}${s.share ? ' · 혼자서도, 여럿이 같은 화면을 보면서도' : s.solo ? ' · 혼자 체험 가능' : ''}</p>`;
    $('#solo').textContent = s.share ? '혼자 하기' : '혼자 체험하기';
    $('#solo').hidden = !s.solo;
  };
  app.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { pick = b.dataset.s; app.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-pressed', x === b)); about(); }));
  about();
  busy($('#solo'), async () => {
    const s = await load(pick), n = new LocalNet();
    await n.create(newGame(s, { scenarioId: pick, seed: newSeed(), uids: ['me'], now: Date.now() }));
    start(n, 'me');
  });
  $('#records')?.addEventListener('click', recordsPage);
  busy($('#resume'), async () => start(new LocalNet(), 'me'));
  busy($('#make'), async () => {
    const name = nick();
    const n = await FirebaseNet.create({ v: 1, status: 'lobby', scenarioId: pick });
    history.replaceState(null, '', `?r=${n.code}`);
    await n.join(uid, name, onStatus); start(n, uid);
  });
  const enter = async (c) => {
    const name = nick(), n = await FirebaseNet.open(c);
    if (!n) throw new Error('그런 방이 없습니다. 코드를 확인해 주세요.');
    history.replaceState(null, '', `?r=${c}`);
    await n.join(uid, name, onStatus); start(n, uid);
  };
  busy($('#join'), () => enter(code));
  busy($('#go'), () => enter(cleanCode($('#code').value)));
  $('#away')?.addEventListener('click', () => { history.replaceState(null, '', location.pathname); home(); });
}

// ── 클리어 기록 ────────────────────────────
// 저장하지 못한 기록은 이 폰에 두었다가 다음에 다시 보낸다
const pending = () => { try { return JSON.parse(store.get('pending')) || []; } catch { return []; } };
const keep = (xs) => store.set('pending', JSON.stringify(xs.slice(-20)));
const same = (a, b) => a.scn === b.scn && a.code === b.code;
async function sendRecord(r) {
  await saveRecord(r);
  keep(pending().filter((x) => !same(x, r)));
}
async function flushRecords() { if (canMultiplay()) for (const r of pending()) await sendRecord(r).catch(() => {}); }
const clock = (t) => `${t >= 3600 ? `${Math.floor(t / 3600)}시간 ` : ''}${Math.floor((t % 3600) / 60)}분 ${t % 60}초`;
async function recordsPage() {
  app.innerHTML = '<main class="menu records"><h1>클리어 기록</h1><div class="list"><p class="muted">불러오는 중…</p></div><button class="btn" id="back">첫 화면으로</button></main>';
  $('#back').onclick = () => home();
  scrollTo(0, 0);
  const box = $('.records .list');
  let all;
  try {
    await flushRecords();
    all = await Promise.race([readRecords(), new Promise((_, no) => { setTimeout(() => no(new Error('시간 초과')), 10000); })]);
  } catch (e) { console.error(e); box.innerHTML = '<p class="err" role="alert">기록을 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.</p>'; return; }
  box.innerHTML = shown.map((s) => {
    const xs = Object.values(all[s.id] || {}).sort((a, b) => a.sec - b.sec);
    return `<section><h2 class="with">${cover(s.id)}${esc(s.title)}</h2>${xs.length ? `<ul class="people">${xs.map((r) => `<li><b>${esc(r.names)}</b><small>${new Date(r.at).toLocaleDateString('ko-KR')} · ${clock(r.sec)}</small></li>`).join('')}</ul>` : '<p class="muted">아직 탈출한 사람이 없습니다.</p>'}</section>`;
  }).join('');
}

function onStatus(ok) { const el = $('.offline'); if (el) el.hidden = ok; }
function start(n, id) {
  net = n; me = id; game = null; view = null; watching = true;
  n.watch(async (st) => {
    if (net !== n) return;
    if (!st.game) { leave('방이 사라졌습니다.'); return; }
    // 시나리오를 불러오는 사이 도착한 최신 상태를 덮어쓰지 않도록 먼저 저장한다
    game = st.game; players = st.players;
    try { scn = await load(game.scenarioId); } catch (e) { leave(e.message); return; }
    if (net === n && watching) sync();
  });
}
function leave(msg) { net?.close(); net = null; watching = false; view = null; audio.stopAmbience(); history.replaceState(null, '', location.pathname); home(msg); }

function sync() {
  if (game.status === 'lobby') return lobby();
  if (!game.seats[me]) { view = null; audio.stopAmbience(); return takeover(); }
  // 방을 넘겨받거나 나눠주면 화면을 새로 연다
  if (!view || view.seat !== seatKey()) openGame(); else if (scn.roam) arrive(); else if (view.mine.join() !== reach().join()) { view.mine = reach(); tabs(); }
  receive();
}

// ── 대기실 ────────────────────────────────
async function lobby() {
  const meta = list.find((s) => s.id === game.scenarioId), [min, most] = meta.players, max = Math.min(MAX_PLAYERS, most);
  const url = `${location.origin}${location.pathname}?r=${net.code}`;
  if (!$('.lobby')) {
    app.innerHTML = `<main class="menu lobby"><div class="banner">${cover(meta.id)}</div><div><p class="muted">${esc(meta.title)}${min === most ? ` · ${most}인용` : ''}</p><h1>모두 모이는 중</h1></div><div class="code">${esc(net.code)}</div><div class="qr"></div>
      <div class="row"><button class="btn alt" id="share">초대 링크 보내기</button></div><h2>참가자 <span id="cnt"></span></h2><ul class="people"></ul>
      ${scn.wish ? `<h2>${esc(scn.wish.title)}</h2><div class="wishes">${scn.stations.map((x) => `<button class="btn alt" data-w="${x.id}">${esc(x.name)}</button>`).join('')}<button class="btn alt wide" data-w="">${esc(scn.wish.none)}</button></div><p class="muted">${esc(scn.wish.note)}</p>` : ''}
      <p class="note">${esc(scn.rule || '서로 목소리가 들리는 곳에 모여 주세요. 화면은 보여주지 말고 말로만 설명하는 것이 규칙입니다. 소리를 켜면 더 재미있습니다.')}</p>${scn.haunt?.level > 1 ? '<p class="note">방의 불을 끄고 소리를 키우면 더 좋습니다.</p>' : ''}
      <p class="err" role="alert"></p><button class="btn" id="begin">모두 모였으면 시작</button><button class="btn alt" id="quit">나가기</button>${scn.notice ? `<p class="muted fan">${esc(scn.notice)}</p>` : ''}</main>`;
    app.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { audio.play('page'); net.transact((cur) => (cur.status === 'lobby' ? { ...cur, wish: { ...cur.wish, [me]: b.dataset.w || null } } : null)).catch((e) => { $('.err').textContent = e.message; }); }; });
    $('#share').onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: '프로젝트 셜록', url }); } catch { /* 공유 취소 */ } return; }
      try { await navigator.clipboard.writeText(url); $('#share').textContent = '링크를 복사했습니다'; } catch { $('.err').textContent = url; }
    };
    $('#quit').onclick = () => leave();
    $('#begin').onclick = async () => {
      const uids = online().map(([u]) => u);
      if (uids.length > max) { $('.err').textContent = min === most ? `${max}인용 시나리오입니다. ${max}명만 남고 나머지는 나가 주세요.` : `최대 ${max}명까지 할 수 있습니다.`; return; }
      if (uids.length < 2) { $('.err').textContent = '두 명 이상 모여야 시작할 수 있습니다.'; return; }
      const seed = newSeed();
      try { await net.transact((cur) => (cur.status === 'lobby' && uids.length <= max ? newGame(scn, { scenarioId: cur.scenarioId, seed, uids, now: net.now(), wish: cur.wish }) : null)); } catch (e) { $('.err').textContent = `시작하지 못했습니다. ${e.message}`; }
    };
    import('../vendor/qr.js').then(({ default: qr }) => { const q = qr(0, 'M'); q.addData(url); q.make(); const el = $('.qr'); if (el) el.innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); });
  }
  app.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === (game.wish?.[me] || '')));
  const on = online();
  $('#cnt').textContent = `${on.length}명`;
  $('.people').innerHTML = on.map(([u, p]) => `<li>${esc(p.name)}${u === me ? ' <span class="muted">나</span>' : ''}</li>`).join('');
}
function takeover() {
  const rooms = (ids) => ids.map((id) => scn.stations.find((x) => x.id === id).name).join(', ');
  // 정원이 찬 시나리오에서는 끊긴 자리만 이어받을 수 있다
  const full = Object.keys(game.seats).length >= limit();
  const seats = Object.entries(game.seats).map(([u, ids]) => ({ u, ids, whole: !players[u]?.online })).filter((x) => x.whole || !full);
  app.innerHTML = `<main class="menu"><h1>이미 시작한 방입니다</h1><p>${!full ? '끊긴 자리를 이어받거나, 진행 중인 사람과 ' + (scn.together ? '함께할 수 있습니다.' : scn.roam ? '능력을 나눠 쓸 수 있습니다.' : '방을 나눠 쓸 수 있습니다.') : seats.length ? '접속이 끊긴 자리를 이어받을 수 있습니다.' : `${limit()}명이 모두 자리에 있어 들어갈 수 없습니다.`}</p><p class="err" role="alert"></p>${seats.map((x, i) => `<button class="card" data-i="${i}" ><b>${esc(players[x.u]?.name || '빈자리')}</b><small>${esc(rooms(x.ids))} · ${x.whole ? '눌러서 이어받기' : scn.together ? '눌러서 함께하기' : x.ids.length > 1 ? scn.roam ? '눌러서 능력 하나 나눠 받기' : '눌러서 방 하나 나눠 받기' : scn.roam ? '눌러서 같은 능력으로 함께하기' : '눌러서 같은 방에 함께 들어가기'}</small></button>`).join('')}<button class="btn alt" id="quit">나가기</button></main>`;
  $('#quit').onclick = () => leave();
  app.querySelectorAll('[data-i]').forEach((b) => { const x = seats[b.dataset.i]; b.onclick = () => move(x.u, x.whole).catch((e) => { $('.err').textContent = e.message; }); });
}
const limit = () => list.find((s) => s.id === game.scenarioId).players[1];
const move = (from, whole) => net.transact((g) => (scn.roam && whole && players[from]?.online ? null : whole || g.seats[me] || Object.keys(g.seats).length < limit() ? claim(g, me, from, whole, scn) : null));

// ── 게임 ─────────────────────────────────
// 통로가 열리면 배정된 방 말고도 갈 수 있는 방이 생긴다
const reach = () => (scn.roam ? [game.s.who[me].at] : 0) || scn.reach?.(game.s, game.seats[me]) || game.seats[me];
const seatKey = () => (scn.roam ? 'roam' : game.seats[me].join());
function tabs() {
  if (scn.roam) return strip();
  const v = view, el = $('.tabs');
  el.hidden = v.mine.length < 2;
  el.innerHTML = v.mine.map((s) => `<button data-st="${s}">${esc(v.name(s))}</button>`).join('');
  for (const s of v.mine) v.uis[s] ||= {};
  el.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { v.st = b.dataset.st; v.focus = null; v.fresh.delete(v.st); paint('back'); }; });
}
function openGame() {
  const mine = reach();
  view = { seat: seatKey(), mine, st: mine[0], focus: null, uis: Object.fromEntries(mine.map((s) => [s, {}])), seen: game.seq, queue: [], showing: false, fresh: new Set(), heard: new Set(), saw: {}, near: null, idle: Date.now(), animUntil: 0, dead: false, ended: false };
  const v = view;
  const name = (id) => (scn.roam?.places || scn.stations).find((s) => s.id === id).name;
  v.name = name; v.gift = (id) => scn.stations.find((s) => s.id === id);
  app.innerHTML = `<div class="game ${scn.look || ''}"><div class="bar"><span class="where"></span><span class="time"></span>${scn.roam ? '<button id="map">지도</button>' : ''}<button id="hint">힌트</button><button id="mute"></button><button id="menu">메뉴</button></div>
    <div class="tabs"></div>
    <div class="stage">${scn.layers ? '<div class="beyond"></div>' : ''}<svg class="scene" viewBox="0 0 390 560" preserveAspectRatio="xMidYMid meet"></svg>${scn.layers ? '<div class="beyond front"></div>' : ''}<div class="grain"></div><div class="redtint"></div><div class="lantern"></div><div class="flash"></div><div class="drops"></div>
    <button class="backbtn" hidden>← 돌아가기</button><div class="bag"></div><div class="offline" hidden>연결이 끊겼습니다. 다시 연결하는 중…</div><div class="event" role="status"></div><div class="caption" role="status"></div></div></div>`;
  $('.offline').hidden = net.online;
  $('#mute').textContent = audio.isMuted() ? '소리 끔' : '소리 켬';
  $('#mute').onclick = () => { $('#mute').textContent = audio.toggleMute() ? '소리 끔' : '소리 켬'; };
  $('#hint').onclick = scn.topics ? topicSheet : hintSheet;
  if (scn.roam) $('#map').onclick = mapSheet;
  $('#menu').onclick = menuSheet;
  $('.backbtn').onclick = () => { audio.play('tap'); focus(null); };
  $('.event').onclick = () => { clearTimeout(v.evT); nextEvent(); };
  tabs();
  bindScene($('.scene'));
  if (scn.layers) fitLayers(v);
  if (scn.haunt && !game.done) v.spook = haunt(scn.haunt, $('.stage'), {
    audio, stage: () => scn.stage(game.s), st: () => view?.st,
    names: () => Object.keys(game.seats).filter((u) => u !== me).map((u) => players[u]?.name).filter(Boolean),
    away: () => !!v.focus || document.hidden || !!$('.sheet'),
    busy: () => view !== v || v.ended || !!game.done || document.hidden || !!v.focus || v.showing || !!v.queue.length || !!$('.sheet') || v.animUntil > Date.now() || $('.caption').classList.contains('on') || (scn.haunt.pause || scn.live)(cur()),
  });
  navigator.wakeLock?.request('screen').catch(() => {});
  paint();
  if (game.done) finish();
  else if (net.now() - game.t0 < 20000 && told !== game.t0) { told = game.t0; story([...(scn.haunt?.level > 1 ? [LIGHTS_OUT] : []), ...pagesOf(scn.intro)], () => audio.ambience(scn.mood)); } else audio.ambience(scn.mood);
  const loop = setInterval(() => {
    if (view !== v) { clearInterval(loop); v.spook?.stop(); return; }
    const t = Math.max(0, Math.floor(((game.done || net.now()) - game.t0) / 1000));
    $('.time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    if (!v.showing && v.queue.length && !$('.sheet')) nextEvent();
    v.spook?.tick();
    if (!v.ended && (scn.live(cur()) || v.animUntil > Date.now())) paint();
    if (!v.showing && !$('.sheet') && Date.now() - v.idle > 70000) { v.idle = Date.now(); const xs = scn.ambient(cur()); if (xs?.length && !game.done) say(xs[Math.floor(Math.random() * xs.length)]); }
  }, 250);
}
const LIGHTS_OUT = { title: '불을 꺼 주세요', text: '방의 불을 끄고, 소리를 키우세요.', next: '불을 껐다' };
const cur = () => ({ s: game.s, st: view.st, focus: view.focus, ui: (view.uis[view.st] ||= {}), now: net.now(), mine: view.mine, load: game.load, ...(scn.roam ? roamView(game, me, live()) : {}) });
const sameTag = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName;
function morph(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  morphKids(a, b);
}
function morphKids(a, b) {
  const xs = [...a.childNodes], ys = [...b.childNodes];
  ys.forEach((y, i) => { const x = xs[i]; if (!x) a.append(y); else if (sameTag(x, y)) morph(x, y); else x.replaceWith(y); });
  xs.slice(ys.length).forEach((x) => x.remove());
}
// 장면 뒤(창밖)와 앞(흔들리는 등)의 층. 장면 그림과 같은 자리, 같은 크기로 맞추고 내용이 바뀔 때만 새로 그린다
function fitLayers(v) {
  const stage = $('.stage');
  const ro = new ResizeObserver(() => {
    if (view !== v) { ro.disconnect(); return; }
    const w = stage.clientWidth, h = stage.clientHeight, k = Math.min(w / 390, h / 560);
    stage.querySelectorAll('.beyond').forEach((el) => { el.style.transform = `translate(${(w - 390 * k) / 2}px,${(h - 560 * k) / 2}px) scale(${k})`; });
  });
  ro.observe(stage);
}
function paintLayers(v, c) {
  const L = scn.layers(c), [back, front] = app.querySelectorAll('.beyond');
  if (v.back !== L.back) { v.back = L.back; back.innerHTML = L.back; }
  if (v.front !== L.front) { v.front = L.front; front.innerHTML = L.front; }
  for (const el of [back, front]) el.classList.toggle('off', !!v.focus);
}
const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
function paint(anim) {
  const v = view, c = cur(), svg = $('.scene'), html = scn.roam ? scn.render(c).replace(/\{@([^}]+)\}/g, (m) => esc(plain(m))) : scn.render(c);
  const key = `${v.st}/${v.focus}`;
  if (v.key !== key) {
    svg.innerHTML = html; v.html = html; v.key = key;
    if (anim) { svg.classList.remove('zoom', 'back'); void svg.getBoundingClientRect(); svg.classList.add(anim); }
  } else if (v.html !== html) { tmp.innerHTML = html; morphKids(svg, tmp); tmp.innerHTML = ''; v.html = html; }
  if (scn.layers) paintLayers(v, c);
  $('.where').textContent = v.name(v.st);
  $('.backbtn').hidden = !v.focus;
  if (scn.roam) $('.bag').hidden = !!v.focus; // 확대 화면의 위쪽을 가리지 않게 한다
  // 정전 알림이 나올 때까지는 불을 켜 둔다
  const waiting = v.queue.some((e) => e.fx === 'black');
  const cl = $('.game').classList;
  cl.toggle('dark', !!scn.dark?.(game.s) && !v.focus && !waiting);
  for (const c of ['red', 'cold']) cl.toggle(c, scn.tint?.(game.s) === c);
  audio.dread(scn.dread?.(game.s) || 0);
  const bag = (scn.items?.(c) || []).map((x) => `<span>${esc(x)}</span>`).join('');
  if (scn.roam) { roamBag(v, c); strip(); } else if (v.bag !== bag) { v.bag = bag; $('.bag').innerHTML = bag; }
  app.querySelectorAll('[data-st]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.st === v.st); b.classList.toggle('new', v.fresh.has(b.dataset.st)); });
}
function focus(name) { view.focus = name; if (name) view.spook?.calm(); paint(name ? 'zoom' : 'back'); }
function say(text) {
  const el = $('.caption'); if (!el) return;
  el.textContent = text; el.classList.add('on');
  clearTimeout(view.capT); view.capT = setTimeout(() => el.classList.remove('on'), 2200 + text.length * 75);
}
function act(st, type, data) {
  const s = scn;
  net.transact((g) => apply(g, s, { type, st, data, ...(s.roam ? { uid: me, live: live() } : {}) }, net.now())).catch((e) => { console.error(e); if (view) say('전달되지 않았습니다. 다시 시도해 주세요.'); });
}
function api() {
  const v = view, st = v.st;
  const alive = () => view === v;
  return {
    say, focus: (n) => { if (alive() && v.st === st) { if (n) $('.caption').classList.remove('on'); focus(n); } }, act: (t, d) => alive() && act(st, t, d),
    sfx: audio.play, note: audio.note,
    later: (ms, fn) => { v.animUntil = Math.max(v.animUntil, Date.now() + ms + 1500); setTimeout(() => { if (alive()) { fn(); paint(); } }, ms); },
  };
}
function bindScene(svg) {
  let drag = null, pid = null, down = null; // down: 누르는 순간의 물건. 남이 같은 장면을 바꾸는 중이어도 다른 물건이 눌리지 않게 한다
  const stage = $('.stage');
  const pt = (e) => { const m = svg.getScreenCTM().inverse(); return new DOMPoint(e.clientX, e.clientY).matrixTransform(m); };
  const light = (e) => { const r = stage.getBoundingClientRect(); stage.style.setProperty('--x', `${e.clientX - r.left}px`); stage.style.setProperty('--y', `${e.clientY - r.top}px`); };
  svg.addEventListener('pointerdown', (e) => {
    light(e); view.idle = Date.now(); view.spook?.touch(); down = scn.roam ? e.target.closest('[data-t]')?.dataset.t : null;
    const d = e.target.closest('[data-d]');
    if (d && scn.drag) { drag = d.dataset.d; pid = e.pointerId; svg.setPointerCapture(pid); }
  });
  svg.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') light(e); if (drag && e.pointerId === pid) { scn.drag(drag, pt(e), cur(), api(), false); paint(); } });
  const end = (e) => { if (drag && e.pointerId === pid) { scn.drag(drag, pt(e), cur(), api(), e.type === 'pointerup'); drag = null; paint(); } };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', () => { drag = null; });
  svg.addEventListener('click', (e) => {
    if (game.done) return;
    const t = down || e.target.closest('[data-t]')?.dataset.t; down = null;
    if (!t) return;
    scn.tap(t, cur(), api());
    if (view) paint();
  });
}

// ── 상황 변화 알림 ─────────────────────────
function receive() {
  const v = view, stage = scn.stage(game.s);
  // 단계가 넘어가면 확대 화면을 닫아 방의 변화를 보게 한다
  if (v.stage !== undefined && v.stage !== stage) v.focus = null;
  v.stage = stage;
  for (const e of game.ev) if (e.n > v.seen) { v.seen = e.n; if (e.to === 'all' || v.mine.includes(e.to) || e.to === `@${me}`) { v.heard.add(e.n); if (!e.quiet) v.queue.push(e); else { audio.play(e.sfx); if (scn.roam) say(plain(e.text)); } } }
  paint();
  if (!v.showing) nextEvent();
}
function nextEvent() {
  const v = view; if (!v) return;
  // 힌트나 메뉴를 보는 동안에는 알림을 미뤄 둔다
  if (v.queue.length && $('.sheet')) { v.showing = false; $('.event').classList.remove('on'); return; }
  const e = v.queue.shift(), el = $('.event');
  if (!e) { v.showing = false; el.classList.remove('on'); paint(); if (game.done && !v.ended) finish(); return; }
  v.showing = true; v.idle = Date.now();
  if (e.to !== 'all' && e.to !== v.st && !scn.roam) v.fresh.add(e.to);
  el.innerHTML = `${!scn.roam && e.to !== 'all' && v.mine.length > 1 ? `<b>${esc(v.name(e.to))}</b>` : ''}${esc(plain(e.text))}`;
  el.classList.add('on');
  $('.caption').classList.remove('on');
  if (e.sfx) audio.play(e.sfx);
  effect(e.fx); paint();
  v.evT = setTimeout(nextEvent, 1900 + e.text.length * 75);
}
function effect(fx) {
  if (!fx) return;
  const el = $('.stage');
  if (fx === 'drip') { const d = $('.drops'); d.innerHTML = [...Array(9)].map((_, i) => `<i style="left:${4 + Math.random() * 90}%;animation-delay:${i * 0.22}s;scale:${0.7 + Math.random()}"></i>`).join(''); setTimeout(() => { d.innerHTML = ''; }, 5200); navigator.vibrate?.(60); return; }
  navigator.vibrate?.(fx === 'quake' ? [200, 70, 200, 70, 400] : fx === 'black' ? 500 : 90);
  if (fx === 'black') return;
  el.classList.remove(`fx-${fx}`); void el.offsetWidth; el.classList.add(`fx-${fx}`);
  setTimeout(() => el.classList.remove(`fx-${fx}`), 2100);
}

// 도입부와 결말은 자리마다 다를 수 있다
const pagesOf = (x) => (typeof x === 'function' ? x(game.seats[me], { s: game.s, name: players[me]?.name, wish: game.wish?.[me], all: Object.entries(game.seats).map(([u, seats]) => ({ name: players[u]?.name || '참가자', seats })) }) : x);
// 쪽은 글만 적거나 { svg, title, text, small, sfx, next } 로 그림과 소리를 붙일 수 있다
const pageHtml = (p) => (typeof p === 'string' ? `<p>${esc(p)}</p>` : `${p.svg || ''}${p.title ? `<h1>${esc(p.title)}</h1>` : ''}<p>${esc(p.text)}</p>${p.small ? `<p class="muted fan">${esc(p.small)}</p>` : ''}`);

// ── 겹쳐 뜨는 화면 ─────────────────────────
function sheet(html, cls = '') { $('.sheet')?.remove(); const d = document.createElement('div'); d.className = `sheet ${cls}`; d.innerHTML = html; $('.game').append(d); return d; }
function story(pages, done, cls = '') {
  let i = 0;
  const step = () => {
    if (i >= pages.length) { $('.sheet')?.remove(); done(); return; }
    const p = pages[i++], d = sheet(`${pageHtml(p)}<button class="btn alt">${esc(p.next || (i < pages.length ? '계속' : '시작한다'))}</button>`, `story ${cls}`);
    if (p.sfx) audio.play(p.sfx);
    $('button', d).onclick = () => { audio.play('page'); step(); };
  };
  step();
}
function hintSheet() {
  const draw = () => {
    const st = scn.stage(game.s), have = game.hint[st] || 0, all = scn.hints(game.s);
    const d = sheet(`<h2>힌트 <span class="muted">${st} / ${scn.stages}단계</span></h2>${have ? `<ol>${all.slice(0, have).map((h) => `<li>${esc(h)}</li>`).join('')}</ol>` : '<p class="muted">아직 연 힌트가 없습니다. 뒤로 갈수록 답에 가까워집니다.</p>'}${have < all.length ? `<button class="btn" id="more">다음 힌트 열기 (${have + 1}/${all.length}, 모두에게 공개)</button>` : ''}<button class="btn alt" id="close">닫기</button>`);
    $('#close', d).onclick = () => d.remove();
    const m = $('#more', d); if (m) m.onclick = async () => { m.disabled = true; try { await net.transact((g) => apply(g, scn, { type: '@hint', data: { stage: st, have } }, net.now())); } catch (e) { console.error(e); } if (d.isConnected) draw(); };
  };
  draw();
}
function logSheet() {
  const waiting = new Set(view.queue.map((e) => e.n)); // 아직 안 뜬 알림은 미리 보여주지 않는다
  const xs = game.ev.filter((e) => (e.to === 'all' || (scn.roam ? view.heard.has(e.n) || e.to === `@${me}` : view.mine.includes(e.to))) && !waiting.has(e.n)).slice(-25).reverse();
  const d = sheet(`<h2>지난 일</h2>${xs.length ? xs.map((e) => `<p class="note">${e.to !== 'all' && view.mine.length > 1 ? `<b>${esc(view.name(e.to))}</b> ` : ''}${esc(plain(e.text))}</p>`).join('') : '<p class="muted">아직 아무 일도 일어나지 않았습니다.</p>'}<button class="btn" id="close">닫기</button>`);
  $('#close', d).onclick = () => d.remove();
}
function menuSheet() {
  const gone = net.code && !scn.together ? Object.keys(game.seats).filter((u) => u !== me && !players[u]?.online) : [];
  const d = sheet(`<h2>메뉴</h2>${net.code ? `<p>방 코드 <b>${esc(net.code)}</b></p><p class="muted">화면이 꺼지거나 창을 닫아도 같은 링크로 돌아오면 이어집니다.</p>` : '<p class="muted">진행 상황은 이 기기에 저장됩니다.</p>'}<p>${scn.roam ? '물건을 눌러 살펴보고, 위쪽의 장소 이름을 눌러 이동합니다. 주운 물건을 누르면 같은 장소에 있는 사람에게 건넬 수 있습니다.' : '물건을 눌러 살펴보고, 상단에 방 이름이 여러 개면 눌러서 이동합니다. 어두울 때는 손가락을 끌어 비춥니다.'}</p>${gone.map((u, i) => `<button class="btn alt" data-g="${i}">접속이 끊긴 ${esc(players[u]?.name || '참가자')} 님의 ${scn.roam ? '능력과 물건 이어받기' : '방 넘겨받기'}</button>`).join('')}<button class="btn alt" id="log">지난 일 다시 보기</button><button class="btn" id="close">게임으로 돌아가기</button><button class="btn alt" id="quit">첫 화면으로 나가기</button>`);
  $('#close', d).onclick = () => d.remove();
  $('#log', d).onclick = logSheet;
  d.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { b.disabled = true; move(gone[b.dataset.g], true).catch(() => { b.disabled = false; }); }; });
  $('#quit', d).onclick = () => leave();
}
function finish() {
  view.ended = true;
  audio.stopAmbience(); audio.play('success');
  const t = Math.floor((game.done - game.t0) / 1000), h = Object.values(game.hint).reduce((a, b) => a + b, 0);
  const d = sheet(`${pagesOf(scn.ending).map(pageHtml).join('')}<h1>${esc(scn.finale || '탈출 성공')}</h1><p>${clock(t)} · 힌트 ${h}개</p>${net.code ? '<p class="saved" role="status"></p>' : ''}<button class="btn">첫 화면으로</button>`, 'story dawn');
  $('button', d).onclick = () => leave();
  if (!net.code) return;
  const names = [...new Set(Object.keys(game.seats).map((u) => players[u]?.name).filter(Boolean))].join(', ');
  const r = { scn: game.scenarioId, code: net.code, rec: { names: names || '이름 없음', at: game.done, sec: t } };
  keep([...pending().filter((x) => !same(x, r)), r]);
  sendRecord(r).then(() => { $('.saved', d).textContent = '클리어 기록에 저장했습니다.'; }, (e) => { console.error(e); $('.saved', d).textContent = '기록을 저장하지 못했습니다. 이 폰에 보관했다가 다음에 다시 저장합니다.'; });
}

// ── 함께 돌아다니기(scn.roam) ───────────────
const plain = (t) => t.replace(/\{@([^}]+)\}/g, (_, u) => players[u]?.name || '누군가');
const isOn = (u) => u === me || !!players[u]?.online;
const live = () => Object.keys(game.seats).filter(isOn);
const crewAt = (p) => Object.keys(game.seats).sort().filter((u) => game.s.who[u].at === p);
const hue = (u) => Object.keys(game.seats).sort().indexOf(u) % 6;
const face = (u) => `<i class="h${hue(u)}${u === me ? ' me' : ''}${isOn(u) ? '' : ' off'}">${esc([...(players[u]?.name || '?')][0])}</i>`;
const go = (p) => { if (p !== view.st) { audio.play('steps'); act(view.st, '@go', p); } };
/** 내 위치가 바뀌었거나 누가 오갔을 때 */
function arrive() {
  const v = view, at = game.s.who[me].at, near = crewAt(at).filter((u) => u !== me && isOn(u));
  if (v.st !== at) { v.st = at; v.mine = [at]; v.focus = null; v.near = near; paint('back'); if (near.length) say(`${near.map((u) => players[u].name).join(', ')} 님이 여기 있다.`); }
  else { const came = v.near && near.filter((u) => !v.near.includes(u)); v.near = near; if (came?.length && !v.showing) say(`${came.map((u) => players[u].name).join(', ')} 님이 왔다.`); }
  // 잠깐 끊긴 것과 구분하려고 조금 기다렸다가 알린다
  for (const u of Object.keys(game.seats)) {
    v.gone ||= {};
    if (isOn(u)) { clearTimeout(v.gone[u]); delete v.gone[u]; }
    else v.gone[u] ||= setTimeout(() => { if (view === v && game.seats[u] && !isOn(u)) say(`${players[u]?.name || '참가자'} 님의 연결이 끊겼다. 돌아오지 않으면 ‘지도’에서 능력과 물건을 이어받을 수 있다.`); }, 12000);
  }
}
/** 새로 볼 것이 있는 곳: 할 일 목록이 내가 마지막으로 갔을 때와 달라진 장소 */
const news = (p, todo) => !!todo[p] && todo[p] !== view.saw[p] && p !== view.st;
/** 위쪽의 장소 줄. 누가 어디 있는지 늘 보이고, 누르면 바로 이동한다 */
function strip() {
  const v = view, el = $('.tabs'), s = game.s, todo = scn.roam.todo(s);
  v.saw[v.st] = todo[v.st];
  el.hidden = false; el.classList.add('roam');
  const open = scn.roam.open(s), html = scn.roam.places.filter((p) => open.includes(p.id)).map((p) => `<button data-go="${p.id}" aria-pressed="${p.id === v.st}" class="${news(p.id, todo) ? 'new' : ''}${todo[p.id] ? '' : ' over'}"><b>${esc(p.name)}</b><span>${crewAt(p.id).map(face).join('')}</span></button>`).join('');
  if (v.strip !== html) { v.strip = html; el.innerHTML = html; }
  // 누르는 사이 줄이 새로 그려져도 놓치지 않게, 누르는 순간의 장소를 기억한다
  const pick = (e) => e.target.closest('[data-go]')?.dataset.go;
  el.onpointerdown = (e) => { v.aim = pick(e); };
  el.onclick = (e) => { const p = v.aim || pick(e); v.aim = null; if (p) go(p); };
  const m = $('.sheet.map'); if (m) drawMap(m);
}
function roamBag(v, c) {
  // 여러 개면 단추 하나로 접는다. 장면 위쪽의 누를 곳을 가리지 않기 위해서다
  const nm = (x) => esc(scn.roam.items[x].name);
  const html = `${c.abs.length > 1 ? `<button class="gift" data-all>능력 ${c.abs.length}</button>` : c.abs.map((a) => `<button class="gift" data-ab="${a}">${esc(v.gift(a).name)}</button>`).join('')}${c.bag.length > 1 || (c.bag[0] && nm(c.bag[0]).length > 6) ? `<button data-all>물건 ${c.bag.length}</button>` : c.bag.map((x) => `<button data-it="${x}">${nm(x)}</button>`).join('')}`;
  if (v.bag === html) return;
  v.bag = html; const el = $('.bag'); el.classList.add('roam'); el.innerHTML = html;
  el.querySelectorAll('[data-ab]').forEach((b) => { b.onclick = () => { audio.play('page'); say(v.gift(b.dataset.ab).about); }; });
  el.querySelectorAll('[data-it]').forEach((b) => { b.onclick = () => itemSheet(b.dataset.it); });
  el.querySelectorAll('[data-all]').forEach((b) => { b.onclick = bagSheet; });
}
function bagSheet() {
  audio.play('page'); const c = cur();
  const d = sheet(`<h2>내 능력</h2><ul class="people">${c.abs.map((a) => `<li>${esc(view.gift(a).about)}</li>`).join('')}</ul>${c.bag.length ? `<h2>가진 물건</h2>${c.bag.map((x) => `<button class="btn alt" data-it="${x}">${esc(scn.roam.items[x].name)}</button>`).join('')}` : ''}<button class="btn" id="close">닫기</button>`);
  $('#close', d).onclick = () => d.remove();
  d.querySelectorAll('[data-it]').forEach((b) => { b.onclick = () => itemSheet(b.dataset.it); });
}
function itemSheet(id) {
  const it = scn.roam.items[id], near = crewAt(view.st).filter((u) => u !== me && isOn(u));
  audio.play('page');
  const d = sheet(`<h2>${esc(it.name)}</h2><p>${esc(it.about)}</p>${near.length ? near.map((u) => `<button class="btn" data-u="${u}">${esc(players[u].name)} 님에게 건네기</button>`).join('') : '<p class="muted">같은 장소에 있는 사람에게 건넬 수 있습니다. 지금은 여기 혼자입니다.</p>'}<button class="btn alt" id="close">닫기</button>`);
  $('#close', d).onclick = () => d.remove();
  d.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { act(view.st, '@give', { item: id, to: b.dataset.u }); d.remove(); }; });
}
function drawMap(d) {
  const s = game.s, open = scn.roam.open(s), todo = scn.roam.todo(s), v = view;
  const html = `<h2>지도</h2><div class="park">${scn.roam.map(s)}${scn.roam.places.map((p) => (open.includes(p.id) ? `<button data-go="${p.id}" style="left:${p.x}%;top:${p.y}%" aria-pressed="${p.id === v.st}" class="${news(p.id, todo) ? 'new' : ''}${todo[p.id] ? '' : ' over'}"><b>${esc(p.name)}</b><span>${crewAt(p.id).map(face).join('')}</span></button>` : `<em style="left:${p.x}%;top:${p.y}%">불이 꺼져 있다</em>`)).join('')}</div>
    <p class="muted key"><i class="dot"></i> 새로 볼 것이 있는 곳 &nbsp; <b>✓</b> 지금은 할 일이 없는 곳</p>
    <h2>지금 할 일</h2><ul class="goals">${scn.topics(s, cur()).map((t) => `<li class="${t.done ? 'ok' : ''}">${t.done ? '✓ ' : ''}${esc(t.title)}</li>`).join('')}</ul>
    <h2>함께 온 사람</h2><ul class="people">${Object.keys(game.seats).sort().map((u) => `<li>${face(u)} <b>${esc(players[u]?.name || '참가자')}</b> <small>${esc(v.name(s.who[u].at))} · ${game.seats[u].map((a) => esc(v.gift(a).name)).join(', ')}${isOn(u) ? '' : ' · 연결 끊김'}</small>${isOn(u) ? '' : `<button class="btn alt" data-g="${u}">능력과 물건 이어받기</button>`}</li>`).join('')}</ul><button class="btn" id="close">닫기</button>`;
  if (v.map === html && d.firstChild) return;
  v.map = html; d.innerHTML = html;
  $('#close', d).onclick = () => d.remove();
  d.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { go(b.dataset.go); d.remove(); }; });
  d.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { b.disabled = true; move(b.dataset.g, true).catch(() => { b.disabled = false; }); }; });
}
function mapSheet() { view.map = ''; drawMap(sheet('', 'map')); }
function topicSheet() {
  const draw = () => {
    const all = scn.topics(game.s, cur()).filter((t) => !t.done);
    const d = sheet(`<h2>힌트 <span class="muted">${scn.stage(game.s)} / ${scn.stages}단계</span></h2><p class="muted">열려 있는 일마다 힌트가 따로 있습니다. 뒤로 갈수록 답에 가까워지고, 열면 모두에게 공개됩니다.</p>${all.map((t) => { const have = game.hint[t.key] || 0; return `<section class="topic"><b>${esc(t.title)}</b>${have ? `<ol>${t.hints.slice(0, have).map((h) => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}${have < t.hints.length ? `<button class="btn alt" data-h="${t.key}" data-n="${have}">힌트 열기 (${have + 1}/${t.hints.length})</button>` : ''}</section>`; }).join('')}<button class="btn" id="close">닫기</button>`);
    $('#close', d).onclick = () => d.remove();
    d.querySelectorAll('[data-h]').forEach((m) => { m.onclick = async () => { m.disabled = true; try { await net.transact((g) => apply(g, scn, { type: '@hint', data: { topic: m.dataset.h, have: +m.dataset.n }, uid: me, live: live() }, net.now())); } catch (e) { console.error(e); } if (d.isConnected) { const y = d.scrollTop; draw(); $('.sheet').scrollTop = y; } }; });
  };
  draw();
}

addEventListener('visibilitychange', () => { if (!document.hidden && view) navigator.wakeLock?.request('screen').catch(() => {}); });
home();
