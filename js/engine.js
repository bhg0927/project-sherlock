// 순수 함수만 있는 게임 규칙 엔진. 브라우저와 Node 테스트가 같은 코드를 씁니다.
import { rng } from './rng.js';

export const MAX_PLAYERS = 6;

/** wish: 대기실에서 고른 희망 자리 { uid: 자리 id }. 겹치면 추첨하고, 못 들어간 사람은 남은 자리에 앉는다 */
export function newGame(scn, { scenarioId, seed, uids, now, wish = {} }) {
  const want = Object.fromEntries(uids.filter((u) => scn.wish && scn.stations.some((x) => x.id === wish[u])).map((u) => [u, wish[u]]));
  const layout = scn.layout(uids.length, Object.values(want));
  if (layout.length !== uids.length) throw new Error('layout size mismatch');
  const order = rng(seed ^ 0x5bd1e995).shuffle(uids);
  const seats = {}, free = [...layout];
  for (const u of order) {
    const i = want[u] ? free.findIndex((x) => x.includes(want[u])) : -1;
    if (i < 0) continue;
    // 방을 둘 이상 맡으면 바라던 방을 먼저 보여 준다
    const [x] = free.splice(i, 1); seats[u] = [want[u], ...x.filter((q) => q !== want[u])];
  }
  for (const u of order) if (!seats[u]) seats[u] = free.shift();
  return {
    v: 1, status: 'playing', scenarioId, seed, seats, t0: now, done: 0,
    load: Math.max(...layout.map((l) => l.length)),
    ...(scn.wish ? { wish: want } : {}),
    s: scn.roam ? { ...scn.init(seed, uids.length), who: Object.fromEntries(uids.map((u) => [u, { at: scn.roam.start, bag: [] }])) } : scn.init(seed), seq: 0, ev: [], hint: {},
  };
}

/** 상태를 복사해 행동 하나를 적용한다. 바뀐 것이 없으면 null. */
export function apply(game, scn, action, now) {
  if (!game || game.status !== 'playing' || game.done) return null;
  const g = structuredClone(game);
  const emit = (e) => {
    g.ev.push({ ...e, n: ++g.seq });
    if (g.ev.length > 40) g.ev.splice(0, g.ev.length - 40);
  };
  if (action.type === '@hint' && scn.topics) {
    // 여러 퍼즐이 함께 열려 있는 시나리오는 퍼즐마다 힌트를 따로 연다
    const { topic, have } = action.data, t = scn.topics(g.s, crew(g, action)).find((x) => x.key === topic), k = g.hint[topic] || 0;
    if (!t || k !== have || k >= t.hints.length) return null;
    g.hint[topic] = k + 1;
    emit({ to: 'all', text: `누군가 힌트를 열었습니다. (${t.title})`, sfx: 'page', quiet: 1 });
  } else if (action.type === '@hint') {
    // stage를 확인해 동시에 누른 힌트가 다음 단계 힌트를 여는 일을 막는다
    const st = scn.stage(g.s);
    const have = g.hint[st] || 0;
    if (action.data.stage !== st || action.data.have !== have || have >= scn.hints(g.s).length) return null;
    g.hint[st] = have + 1;
    emit({ to: 'all', text: '누군가 힌트를 열었습니다. 힌트 창을 확인하세요.', sfx: 'page' });
  } else if (scn.roam) {
    roamAct(g, scn, action, { now, emit });
    if (g.s.done) g.done = now;
  } else {
    scn.act(g.s, action, { now, emit, load: g.load });
    if (g.s.done) g.done = now;
  }
  return JSON.stringify(g) === JSON.stringify(game) ? null : g;
}

// ── 함께 돌아다니는 시나리오(scn.roam) ──────────
// 자리(seats)는 방이 아니라 능력이고, 위치와 소지품은 s.who[uid] = { at, bag } 에 있다.
/** 지금 접속해 있는 참가자. 끊긴 사람 때문에 '모두 모이기'가 막히지 않게 이 수를 기준으로 삼는다 */
export function crew(g, { uid, live = [] }) {
  const on = Object.keys(g.seats).filter((u) => u === uid || live.includes(u)).sort();
  return { me: uid, live: on, seats: g.seats };
}
/** 화면을 그릴 때 넘기는 값 */
export const roamView = (g, uid, live) => ({ ...crew(g, { uid, live }), at: g.s.who[uid].at, abs: g.seats[uid], bag: g.s.who[uid].bag });
function roamAct(g, scn, a, { now, emit }) {
  const s = g.s, w = s.who[a.uid];
  if (!w || !g.seats[a.uid]) return;
  const ctx = { ...crew(g, a), now, emit, abs: g.seats[a.uid], bag: w.bag };
  if (a.type === '@go') {
    if (a.data === w.at || !scn.roam.open(s).includes(a.data)) return;
    const from = w.at; w.at = a.data;
    scn.roam.moved?.(s, a.uid, from, ctx);
  } else if (a.type === '@give') {
    const to = s.who[a.data.to], i = w.bag.indexOf(a.data.item);
    if (!to || a.data.to === a.uid || to.at !== w.at || i < 0) return;
    w.bag.splice(i, 1); to.bag.push(a.data.item);
    emit({ to: `@${a.data.to}`, text: `{@${a.uid}} 님이 ‘${scn.roam.items[a.data.item].name}’을(를) 건네주었습니다.`, sfx: 'cloth' });
  } else if (a.st === w.at) scn.act(s, a, ctx); // 누르는 사이 자리를 옮겼으면 무시한다
}

/**
 * 자리 옮기기. 끊긴 사람(whole=true)의 방은 전부 가져온다.
 * 접속 중인 사람(whole=false)에게서는 방이 여럿이면 하나를 나눠 받고, 하나뿐이면 같은 방을 함께 쓴다.
 */
export function claim(game, me, from, whole, scn) {
  const theirs = game?.seats?.[from];
  if (!theirs || from === me) return null;
  // 모두가 같은 자리 전부를 함께 보는 시나리오(scn.together)는 나누지 않고 똑같이 준다
  const share = !whole && (theirs.length < 2 || scn?.together);
  const g = structuredClone(game);
  const take = whole || scn?.together ? theirs : [theirs[theirs.length - 1]];
  const rest = share ? theirs : theirs.filter((s) => !take.includes(s));
  g.seats[me] = [...new Set([...(g.seats[me] || []), ...take])];
  if (rest.length) g.seats[from] = rest; else delete g.seats[from];
  g.load = Math.max(...Object.values(g.seats).map((x) => x.length));
  if (scn?.roam) {
    // 끊긴 사람을 이어받으면 능력뿐 아니라 물건도 넘어온다. 새로 온 사람은 그 사람이 서 있던 곳에서 시작한다
    const who = g.s.who, old = who[from];
    who[me] = { at: who[me]?.at || old.at, bag: [...(who[me]?.bag || []), ...(whole ? old.bag : [])] };
    if (whole) delete who[from];
    scn.roam.claimed?.(g.s, me, from, whole);
  }
  return g;
}
