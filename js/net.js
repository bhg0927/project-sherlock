// 방 상태를 공유하는 통로. 혼자 체험은 LocalNet, 함께 하기는 FirebaseNet.
import { firebaseConfig } from './config.js';

export class LocalNet {
  constructor() { this.key = 'sherlock:solo'; this.listeners = []; this.online = true; }
  now() { return Date.now(); }
  read() { try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; } }
  async create(state) { localStorage.setItem(this.key, JSON.stringify(state)); }
  async transact(fn) {
    const next = fn(this.read());
    if (next) { localStorage.setItem(this.key, JSON.stringify(next)); this.push(); }
  }
  watch(cb) { this.listeners.push(cb); this.push(); }
  push() { const s = this.read(); this.listeners.forEach((cb) => cb({ game: s, players: { me: { name: '나', online: true } } })); }
  close() { this.listeners = []; }
}

export const canMultiplay = () => !!(firebaseConfig || globalThis.__fb);
let fb, db, offset = 0;
async function connect() {
  if (db) return;
  fb = await import('../vendor/firebase.js');
  const cfg = globalThis.__fb?.config || firebaseConfig;
  db = fb.getDatabase(fb.initializeApp(cfg));
  if (globalThis.__fb?.emulator) fb.connectDatabaseEmulator(db, '127.0.0.1', globalThis.__fb.emulator);
  fb.onValue(fb.ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; });
}

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanCode = (c) => (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const makeCode = () => [...crypto.getRandomValues(new Uint32Array(5))].map((n) => ALPHA[n % ALPHA.length]).join('');

export class FirebaseNet {
  constructor(code) { this.code = code; this.offs = []; this.online = false; }
  now() { return Date.now() + offset; }
  at(p) { return fb.ref(db, `rooms/${this.code}/${p}`); }

  static async create(state) {
    await connect();
    for (let i = 0; i < 5; i++) {
      const net = new FirebaseNet(makeCode());
      const r = await fb.runTransaction(net.at('state'), (cur) => (cur === null ? JSON.stringify(state) : undefined));
      if (r.committed) return net;
    }
    throw new Error('방을 만들지 못했습니다. 다시 시도해 주세요.');
  }
  static async open(code) {
    await connect();
    const net = new FirebaseNet(code);
    const s = await fb.get(net.at('state'));
    return s.exists() ? net : null;
  }
  watch(cb) {
    const cur = { game: null, players: {} };
    let gotS = false, gotP = false;
    const fire = () => gotS && gotP && cb({ ...cur });
    this.offs.push(
      fb.onValue(this.at('state'), (s) => { cur.game = s.exists() ? JSON.parse(s.val()) : null; gotS = true; fire(); }),
      fb.onValue(this.at('players'), (s) => { cur.players = s.val() || {}; gotP = true; fire(); }),
    );
  }
  async transact(fn) {
    await fb.runTransaction(this.at('state'), (cur) => {
      if (cur === null) return null; // 서버 값을 받기 전 첫 시도. 서버와 다르면 자동 재시도된다.
      const next = fn(JSON.parse(cur));
      return next ? JSON.stringify(next) : undefined;
    }, { applyLocally: false }); // 확정 전 상태가 화면에 비치지 않게 한다
  }
  async join(uid, name, onStatus) {
    this.uid = uid;
    const me = this.at(`players/${uid}`);
    await fb.update(me, { name, at: this.now() });
    this.offs.push(fb.onValue(fb.ref(db, '.info/connected'), async (s) => {
      this.online = !!s.val();
      onStatus?.(this.online);
      if (!this.online) return;
      await fb.onDisconnect(this.at(`players/${uid}/online`)).set(false);
      await fb.set(this.at(`players/${uid}/online`), true);
    }));
    // 와이파이↔데이터 전환 뒤 옛 연결이 늦게 끊기며 '오프라인'으로 덮어쓰는 것을 되돌린다
    this.offs.push(fb.onValue(this.at(`players/${uid}/online`), (s) => { if (s.val() === false && this.online) fb.set(this.at(`players/${uid}/online`), true).catch(() => {}); }));
  }
  close() {
    this.offs.forEach((f) => f()); this.offs = [];
    if (this.uid) fb.set(this.at(`players/${this.uid}/online`), false).catch(() => {});
  }
}

// ── 클리어 기록 ─────────────────────────────
// records/{시나리오}/{방 코드} 에 한 번만 저장된다. 여러 폰이 동시에 보내도 처음 것만 남는다.
export async function saveRecord({ scn, code, rec }) {
  await connect();
  await fb.runTransaction(fb.ref(db, `records/${scn}/${code}`), (cur) => (cur === null ? rec : undefined), { applyLocally: false });
}
export async function readRecords() {
  await connect();
  return (await fb.get(fb.ref(db, 'records'))).val() || {};
}
