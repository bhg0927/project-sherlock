// 순수 함수만 있는 게임 규칙 엔진. 브라우저와 Node 테스트가 같은 코드를 씁니다.
import { rng } from './rng.js';

export const MAX_PLAYERS = 6;

export function newGame(scn, { scenarioId, seed, uids, now }) {
  const layout = scn.layout(uids.length);
  if (layout.length !== uids.length) throw new Error('layout size mismatch');
  const order = rng(seed ^ 0x5bd1e995).shuffle(uids);
  const seats = {};
  order.forEach((u, i) => { seats[u] = layout[i]; });
  return {
    v: 1, status: 'playing', scenarioId, seed, seats, t0: now, done: 0,
    load: Math.max(...layout.map((l) => l.length)),
    s: scn.init(seed), seq: 0, ev: [], hint: {},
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
  if (action.type === '@hint') {
    // stage를 확인해 동시에 누른 힌트가 다음 단계 힌트를 여는 일을 막는다
    const st = scn.stage(g.s);
    const have = g.hint[st] || 0;
    if (action.data.stage !== st || action.data.have !== have || have >= scn.hints(g.s).length) return null;
    g.hint[st] = have + 1;
    emit({ to: 'all', text: '누군가 힌트를 열었습니다. 힌트 창을 확인하세요.', sfx: 'page' });
  } else {
    scn.act(g.s, action, { now, emit, load: g.load });
    if (g.s.done) g.done = now;
  }
  return JSON.stringify(g) === JSON.stringify(game) ? null : g;
}

/**
 * 자리 옮기기. 끊긴 사람(whole=true)의 방은 전부 가져온다.
 * 접속 중인 사람(whole=false)에게서는 방이 여럿이면 하나를 나눠 받고, 하나뿐이면 같은 방을 함께 쓴다.
 */
export function claim(game, me, from, whole) {
  const theirs = game?.seats?.[from];
  if (!theirs || from === me) return null;
  const share = !whole && theirs.length < 2;
  const g = structuredClone(game);
  const take = whole ? theirs : [theirs[theirs.length - 1]];
  const rest = share ? theirs : theirs.filter((s) => !take.includes(s));
  g.seats[me] = [...new Set([...(g.seats[me] || []), ...take])];
  if (rest.length) g.seats[from] = rest; else delete g.seats[from];
  g.load = Math.max(...Object.values(g.seats).map((x) => x.length));
  return g;
}
