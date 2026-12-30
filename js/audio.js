// 음원 파일 없이 전부 합성하는 소리.
let ac, master, amb, dest = null, muted = localStorage.getItem('sherlock:mute') === '1';
const T = () => ac.currentTime;

export function unlock() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('sherlock:mute', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, T(), 0.05);
  return muted;
}
let nbuf;
function noise() {
  if (!nbuf) {
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true;
  return s;
}
function env(t, a, peak, d) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  g.connect(dest || master);
  return g;
}
function hiss(t, dur, freq, peak, type = 'bandpass', q = 1, a = 0.01, toF) {
  const s = noise(), f = ac.createBiquadFilter(), g = env(t, a, peak, dur);
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
  if (toF) f.frequency.exponentialRampToValueAtTime(toF, t + dur);
  s.connect(f).connect(g); s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
}
function tone(t, freq, dur, peak, type = 'sine', to, a = 0.005) {
  const o = ac.createOscillator(), g = env(t, a, peak, dur);
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(g); o.start(t); o.stop(t + a + dur + 0.05);
}
const bell = (t, f, p = 0.2, d = 1.8) => { tone(t, f, d, p); tone(t, f * 2.76, d * 0.4, p * 0.3); tone(t, f * 5.4, d * 0.15, p * 0.12); };

const S = {
  tap: (t) => hiss(t, 0.05, 1800, 0.15),
  tick: (t) => { hiss(t, 0.03, 3500, 0.3, 'bandpass', 6); },
  click: (t) => { hiss(t, 0.04, 2600, 0.4, 'bandpass', 4); tone(t, 210, 0.07, 0.15, 'square'); },
  page: (t) => { hiss(t, 0.25, 3000, 0.12, 'highpass', 0.7, 0.05); hiss(t + 0.15, 0.2, 5000, 0.08, 'highpass', 0.7, 0.03); },
  cloth: (t) => hiss(t, 0.45, 900, 0.2, 'bandpass', 0.8, 0.1, 2400),
  drawer: (t) => { hiss(t, 0.45, 420, 0.45, 'bandpass', 1.5, 0.08); tone(t + 0.45, 90, 0.12, 0.4); },
  creak: (t) => { for (let i = 0; i < 9; i++) tone(t + i * 0.09 + Math.random() * 0.03, 230 + i * 22 + Math.random() * 30, 0.07, 0.07, 'sawtooth'); },
  rumble: (t) => { hiss(t, 2.6, 140, 1.1, 'lowpass', 1, 0.3); for (let i = 0; i < 14; i++) hiss(t + 0.2 + i * 0.14, 0.09, 320 + Math.random() * 160, 0.4, 'bandpass', 3); tone(t + 2.4, 62, 0.5, 0.7); },
  thud: (t) => { tone(t, 85, 0.45, 0.8, 'sine', 38); hiss(t, 0.15, 200, 0.5, 'lowpass'); },
  drip: (t) => { tone(t, 900, 0.09, 0.3, 'sine', 1900); tone(t + 0.13, 700, 0.16, 0.12, 'sine', 1300); },
  splash: (t) => { hiss(t, 0.8, 1400, 0.35, 'bandpass', 0.6, 0.04, 500); S.drip(t + 0.5); },
  match: (t) => hiss(t, 0.6, 5200, 0.25, 'highpass', 0.6, 0.03, 1500),
  wind: (t) => hiss(t, 3.2, 300, 0.45, 'bandpass', 3, 1, 700),
  thunder: (t) => { hiss(t, 0.3, 2000, 0.4, 'lowpass'); hiss(t + 0.1, 3.4, 260, 1.2, 'lowpass', 0.7, 0.15, 60); },
  knock: (t) => [0, 0.32, 0.64].forEach((d) => { tone(t + d, 160, 0.1, 0.7, 'sine', 90); hiss(t + d, 0.05, 700, 0.3); }),
  steps: (t) => [0, 0.6, 1.2, 1.8].forEach((d, i) => { tone(t + d, 75, 0.14, 0.3 + i * 0.12, 'sine', 45); hiss(t + d, 0.08, 350, 0.12 + i * 0.05, 'lowpass'); }),
  whisper: (t) => { for (let i = 0; i < 7; i++) hiss(t + i * 0.19, 0.15, 2200 + Math.random() * 2200, 0.13, 'bandpass', 5, 0.05); },
  powerdown: (t) => { tone(t, 320, 1.5, 0.3, 'sawtooth', 28); tone(t + 1.4, 55, 0.5, 0.7); },
  lever: (t) => { S.creak(t); tone(t + 0.75, 70, 0.4, 0.9, 'sine', 40); hiss(t + 0.75, 0.12, 900, 0.6); },
  wrong: (t) => { tone(t, 130, 0.35, 0.3, 'triangle', 95); tone(t + 0.04, 138, 0.35, 0.25, 'triangle', 99); },
  success: (t) => [523, 659, 784, 1047].forEach((f, i) => bell(t + i * 0.13, f, 0.16)),
  clock: (t) => [0, 1.3].forEach((d) => { bell(t + d, 196, 0.4, 2.8); bell(t + d, 294, 0.15, 2); }),
  bird: (t) => [0, 0.14, 0.34, 0.45].forEach((d, i) => tone(t + d, 2500 + i * 250, 0.09, 0.12, 'sine', 3400 - i * 200)),
  wings: (t) => { for (let i = 0; i < 8; i++) hiss(t + i * 0.09, 0.07, 700, 0.35, 'bandpass', 1, 0.015); },
  shatter: (t) => { hiss(t, 0.5, 5000, 0.5, 'highpass'); for (let i = 0; i < 10; i++) tone(t + Math.random() * 0.5, 2500 + Math.random() * 4000, 0.18, 0.07); },
  heartbeat: (t) => [0, 0.28, 1.1, 1.38, 2.1, 2.38].forEach((d, i) => tone(t + d, 58, 0.2, i % 2 ? 0.45 : 0.75, 'sine', 36)),
  breath: (t) => { hiss(t, 1.1, 700, 0.28, 'bandpass', 1.4, 0.5, 1300); hiss(t + 1.7, 1.5, 1100, 0.3, 'bandpass', 1.4, 0.3, 380); },
  scrape: (t) => { for (let i = 0; i < 16; i++) hiss(t + i * 0.11 + Math.random() * 0.04, 0.12, 900 + Math.random() * 900, 0.2, 'bandpass', 7, 0.02); },
  lullaby: (t) => [659, 587, 523, 587, 494, 466].forEach((f, i) => bell(t + i * (0.42 + i * 0.045), f * (1 - i * 0.006), 0.12, 1.5)),
  roll: (t) => { hiss(t, 1.7, 480, 0.3, 'bandpass', 4, 0.2, 260); for (let i = 0; i < 9; i++) tone(t + i * (0.12 + i * 0.009), 190 - i * 6, 0.05, 0.16, 'triangle'); },
  whistle: (t) => { for (const [d, l] of [[0, 0.5], [0.75, 1.7]]) { for (const [f, p] of [[311, 0.13], [370, 0.1], [466, 0.08]]) tone(t + d, f, l, p, 'triangle', f * 0.97, 0.09); hiss(t + d, l, 1500, 0.07, 'bandpass', 1.2, 0.08); } },
  rattle: (t) => { for (let i = 0; i < 4; i++) for (const d of [0, 0.14]) { hiss(t + i * 0.52 + d, 0.07, 420, 0.4, 'bandpass', 2); tone(t + i * 0.52 + d, 92, 0.09, 0.3, 'sine', 60); } },
  brake: (t) => { hiss(t, 2.3, 2700, 0.13, 'bandpass', 9, 0.4, 1500); hiss(t + 0.2, 2.2, 190, 0.6, 'lowpass', 1, 0.3, 70); hiss(t + 2.3, 1.1, 4200, 0.12, 'highpass', 0.6, 0.05, 1800); },
  punch: (t) => { hiss(t, 0.03, 3100, 0.35, 'bandpass', 5); tone(t + 0.07, 320, 0.05, 0.2, 'square', 180); hiss(t + 0.08, 0.05, 1500, 0.3, 'bandpass', 3); },
  accordion: (t) => [[440, 0], [392, 0.55], [349, 1.1], [330, 1.65]].forEach(([f, d], i) => { for (const k of [1, 1.006, 0.5]) tone(t + d, f * k, i === 3 ? 1.6 : 0.5, 0.045, 'sawtooth', undefined, 0.09); }),
  sparkle: (t) => [1319, 1568, 1976, 2349, 2637, 3136].forEach((f, i) => bell(t + i * 0.07 + Math.random() * 0.02, f, 0.07, 1.1)),
  bubble: (t) => { for (let i = 0; i < 9; i++) tone(t + i * 0.1 + Math.random() * 0.05, 180 + Math.random() * 160, 0.08, 0.2, 'sine', 420 + Math.random() * 260); },
  hoot: (t) => { tone(t, 390, 0.22, 0.25, 'sine', 350, 0.05); tone(t + 0.4, 400, 0.12, 0.2, 'sine', 380, 0.03); tone(t + 0.58, 395, 0.5, 0.28, 'sine', 330, 0.06); },
  flame: (t) => { hiss(t, 1.1, 500, 0.5, 'bandpass', 0.8, 0.15, 1400); for (let i = 0; i < 9; i++) hiss(t + 0.3 + Math.random() * 1.2, 0.03, 2600 + Math.random() * 2000, 0.25, 'bandpass', 5); },
  unlock: (t) => { S.click(t); S.click(t + 0.16); tone(t + 0.3, 110, 0.18, 0.5); },
  toot: (t) => { for (let i = 0; i < 11; i++) tone(t + i * 0.05, 150 - i * 5 + Math.random() * 26, 0.05, 0.2, 'sawtooth', 96); tone(t + 0.6, 300, 0.16, 0.16, 'sine', 620); },
  squish: (t) => { hiss(t, 0.16, 700, 0.3, 'bandpass', 2, 0.02, 260); tone(t, 230, 0.14, 0.2, 'sine', 120); },
  pop: (t) => { tone(t, 380, 0.07, 0.3, 'sine', 1150); hiss(t, 0.03, 2400, 0.15); },
  boing: (t) => { for (let i = 0; i < 5; i++) tone(t + i * 0.085, 210 + (i % 2) * 120, 0.09, 0.2 - i * 0.03, 'triangle', 330 - (i % 2) * 90); },
  ding: (t) => { bell(t, 1568, 0.16, 1); bell(t + 0.11, 2093, 0.1, 0.9); },
  whisk: (t) => { for (let i = 0; i < 6; i++) { hiss(t + i * 0.1, 0.06, 2600 + (i % 2) * 900, 0.16, 'bandpass', 3, 0.02); tone(t + i * 0.1, 1900 + (i % 2) * 300, 0.03, 0.04); } },
  sizzle: (t) => { hiss(t, 1.2, 5200, 0.14, 'highpass', 0.6, 0.12, 3600); for (let i = 0; i < 8; i++) hiss(t + Math.random() * 1.1, 0.03, 3000 + Math.random() * 2500, 0.16, 'bandpass', 5); },
  plop: (t) => { tone(t, 520, 0.12, 0.28, 'sine', 170); tone(t + 0.13, 420, 0.08, 0.12, 'sine', 210); },
  coin: (t) => { bell(t, 1976, 0.13, 0.4); bell(t + 0.09, 2637, 0.14, 0.8); },
  giggle: (t) => [0, 0.1, 0.2, 0.32, 0.42].forEach((d, i) => tone(t + d, 760 - i * 45, 0.07, 0.13, 'triangle', 980 - i * 50)),
  squeak: (t) => { tone(t, 1700, 0.08, 0.14, 'sine', 2500); tone(t + 0.13, 1900, 0.1, 0.14, 'sine', 2700); },
  ringing: (t) => { for (const d of [0, 1.1]) for (let i = 0; i < 12; i++) { tone(t + d + i * 0.055, i % 2 ? 1180 : 940, 0.05, 0.13, 'triangle'); } },
  speaker: (t) => { [659, 523, 587, 392].forEach((f, i) => bell(t + i * 0.36, f * (1 - i * 0.004), 0.12, 1.3)); hiss(t + 1.5, 0.9, 1800, 0.1, 'bandpass', 3, 0.05); },
  cheer: (t) => { hiss(t, 1.8, 1300, 0.28, 'bandpass', 0.7, 0.25, 1700); for (let i = 0; i < 12; i++) tone(t + Math.random() * 1.1, 480 + Math.random() * 420, 0.22, 0.045, 'triangle', 760 + Math.random() * 420, 0.05); [784, 988, 1175, 1568].forEach((f, i) => bell(t + 0.1 + i * 0.1, f, 0.1, 0.9)); },
  // 으스스한 연출 전용 소리(haunt.js). 단서로 쓰는 소리와 헷갈리지 않게 다른 소리를 쓴다. 휴대폰 스피커에서도 들리도록 200Hz 위를 섞는다
  hNear: (t) => [0, 0.95, 1.85, 2.7, 3.5].forEach((d, i) => { const p = 0.1 + i * 0.11; hiss(t + d, 0.1, 260 + i * 25, p * 1.6, 'lowpass', 1); hiss(t + d + 0.05, 0.16, 620, p * 0.3, 'bandpass', 2, 0.03); tone(t + d + 0.02, 118, 0.13, p, 'triangle', 64); }),
  hBreath: (t) => { hiss(t, 1.3, 520, 0.3, 'bandpass', 1.1, 0.7, 980); hiss(t + 1.9, 2, 900, 0.34, 'bandpass', 1.1, 0.25, 260); tone(t + 1.95, 96, 1.6, 0.05, 'sawtooth', 71, 0.4); },
  hWhisper: (t) => { let d = 0; for (let i = 0; i < 11; i++) { const l = 0.07 + Math.random() * 0.14; hiss(t + d, l, 1500 + Math.random() * 3200, 0.1 + Math.random() * 0.12, 'bandpass', 3.5, 0.03, 1300 + Math.random() * 2500); d += l + (Math.random() < 0.25 ? 0.22 : 0.03); } },
  hWood: (t) => { tone(t, 170, 0.5, 0.12, 'sawtooth', 118, 0.12); tone(t + 0.35, 212, 0.34, 0.07, 'sawtooth', 150, 0.08); hiss(t + 0.7, 0.05, 480, 0.4, 'bandpass', 3); },
  hScratch: (t) => { for (const d of [0, 0.7, 1.15]) hiss(t + d, 0.32, 1700, 0.2, 'bandpass', 9, 0.05, 3300 - d * 600); },
  hSwish: (t) => { hiss(t, 1.3, 260, 0.4, 'bandpass', 1.6, 0.5, 900); },
  hLamp: (t) => { for (const d of [0, 0.5, 0.62, 1.5]) { hiss(t + d, 0.05, 3900, 0.18, 'highpass', 0.7); tone(t + d, 118, 0.22, 0.07, 'sawtooth'); } },
};
export const names = Object.keys(S);
export function play(name) { if (ac && ac.state === 'running' && S[name]) S[name](T() + 0.01); }
// 잡음으로 만든 작은 소리는 배경음에 묻히지 않게 키운다
const BOOST = { hBreath: 2.2, hWhisper: 3, hScratch: 3, hWood: 2, hSwish: 1.8 };
/** 왼쪽(-1)이나 오른쪽(1)에서 들리는 소리 */
export function playAt(name, pan = 0, vol = 1) {
  if (!ac || ac.state !== 'running' || !S[name]) return;
  const g = ac.createGain(); g.gain.value = vol * (BOOST[name] || 1);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(master); } else g.connect(master);
  dest = g; try { S[name](T() + 0.01); } finally { dest = null; }
}
export function note(freq, soft) { if (ac && ac.state === 'running') bell(T() + 0.01, freq, soft ? 0.13 : 0.24); }

export function ambience(mood) {
  if (!ac || amb?.mood === mood) return;
  stopAmbience();
  const out = ac.createGain(); out.gain.value = 0; out.connect(master);
  out.gain.linearRampToValueAtTime(1, T() + 4);
  const nodes = [];
  const osc = (f, g, type) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.value = g; o.connect(v).connect(out); o.start(); nodes.push(o); return v; };
  const lfo = (param, rate, depth) => { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = rate; v.gain.value = depth; o.connect(v).connect(param); o.start(); nodes.push(o); };
  const n = noise(), f = ac.createBiquadFilter(), ng = ac.createGain();
  n.connect(f).connect(ng).connect(out); n.start(); nodes.push(n);
  let timer;
  // 이야기가 깊어질수록 커지는 층. 어두운 편은 불협화음, 밝은 편은 신나는 반주다
  const deep = ac.createGain(); deep.gain.value = 0; deep.connect(out);
  if (mood === 'bright') {
    // 오르골 왈츠. 앞으로 조금씩 미리 예약해 박자가 흔들리지 않게 한다
    f.type = 'bandpass'; f.frequency.value = 900; ng.gain.value = 0.004;
    const hz = (m) => 440 * 2 ** ((m - 69) / 12), beat = 0.42;
    const pluck = (to, t, m, p, d, type = 'sine') => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(to); o.start(t); o.stop(t + d + 0.05); };
    const chords = [[48, 64, 67], [48, 64, 67], [53, 65, 69], [55, 65, 71], [48, 64, 67], [45, 60, 64], [50, 62, 65], [55, 65, 71], [53, 65, 69], [53, 65, 69], [48, 64, 67], [45, 60, 64], [50, 62, 65], [55, 65, 71], [48, 64, 67], [48, 64, 67]];
    const tune = [[76, 0, 79], [84, 83, 79], [81, 0, 77], [79, 0, 0], [76, 79, 76], [72, 0, 74], [77, 76, 74], [74, 0, 0], [81, 0, 84], [81, 79, 77], [79, 0, 76], [72, 74, 76], [77, 0, 81], [79, 77, 74], [72, 0, 0], [0, 0, 0]];
    let next = T() + 0.6, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.1; // 화면이 꺼졌다 돌아오면 밀린 만큼 건너뛴다
      while (next < T() + 1.6) {
        const bar = Math.floor(k / 3) % 16, q = k % 3, c = chords[bar], m = tune[bar][q], turn = Math.floor(k / 48) % 3;
        if (m && turn < 2) { pluck(out, next, m, 0.05, 1); pluck(out, next, m + 12, 0.013, 0.5); }
        if (!q) pluck(out, next, c[0], 0.06, 0.6, 'triangle'); else for (const x of c.slice(1)) pluck(out, next, x, 0.02, 0.26, 'triangle');
        if (m) pluck(deep, next, m + (turn === 2 ? 0 : 7) + (turn === 2 ? 12 : 5), 0.022, 0.4, 'triangle');
        if (q) pluck(deep, next + beat / 2, c[q] + 24, 0.014, 0.2);
        next += beat; k++;
      }
    }, 500);
  } else if (mood === 'caper') {
    // 살금살금 걷는 베이스와 브러시 드럼, 가끔 끼어드는 비브라폰
    f.type = 'bandpass'; f.frequency.value = 700; ng.gain.value = 0.005;
    const hz = (m) => 440 * 2 ** ((m - 69) / 12), beat = 0.46;
    const pluck = (to, t, m, p, d, type) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(to); o.start(t); o.stop(t + d + 0.05); };
    const brush = (t, p, d) => { const s = noise(), b = ac.createBiquadFilter(), v = ac.createGain(); b.type = 'highpass'; b.frequency.value = 5200; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(v).connect(out); s.start(t, Math.random()); s.stop(t + d + 0.05); };
    const bass = [[45, 48, 52, 51], [50, 48, 47, 44], [45, 52, 50, 48], [47, 40, 44, 47]], vibes = [[0, 72, 0, 71], [69, 0, 0, 0], [0, 76, 75, 72], [0, 0, 68, 0]];
    let next = T() + 0.8, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.1;
      while (next < T() + 1.6) {
        const bar = Math.floor(k / 4) % 4, q = k % 4, m = vibes[bar][q], swing = beat * 0.66;
        pluck(out, next, bass[bar][q], 0.07, 0.42, 'triangle'); pluck(out, next, bass[bar][q] + 12, 0.028, 0.3, 'sine');
        if (q % 2) brush(next, 0.016, 0.09);
        brush(next + swing, 0.007, 0.05);
        if (m && Math.floor(k / 16) % 3 !== 2) { pluck(out, next + swing, m, 0.026, 1.1, 'sine'); pluck(deep, next + swing, m + 7, 0.02, 0.9, 'sine'); }
        if (q === 2) pluck(deep, next, bass[bar][0] + 24, 0.02, 0.25, 'triangle');
        next += beat; k++;
      }
    }, 500);
  } else if (mood === 'masque') {
    // 느린 단조 왈츠. 낮은 현과 뜯는 화음 위로 하프시코드가 드문드문 얹힌다. deep 층은 dread 만큼 커진다
    f.type = 'lowpass'; f.frequency.value = 460; ng.gain.value = 0.022; lfo(f.frequency, 0.05, 140);
    const hz = (m) => 440 * 2 ** ((m - 69) / 12), beat = 0.56;
    const pluck = (to, t, m, p, d, type) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(to); o.start(t); o.stop(t + d + 0.05); };
    const bars = [[38, 65, 69], [38, 65, 69], [43, 62, 70], [38, 65, 69], [46, 65, 70], [43, 62, 67], [45, 61, 67], [38, 62, 65]], air = [[74, 0, 77], [81, 0, 0], [79, 77, 74], [0, 0, 0], [77, 0, 74], [70, 0, 74], [73, 76, 73], [74, 0, 0]];
    let next = T() + 0.8, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.1;
      while (next < T() + 1.6) {
        const b = Math.floor(k / 3) % 8, q = k % 3, m = air[b][q];
        if (!q) { pluck(out, next, bars[b][0] + 12, 0.055, 1.3, 'triangle'); pluck(deep, next, bars[b][0], 0.05, 1.5, 'triangle'); }
        else for (const n of bars[b].slice(1)) pluck(out, next, n, 0.014, 0.34, 'triangle');
        if (m && Math.floor(k / 24) % 2) { pluck(out, next, m, 0.02, 0.9, 'triangle'); pluck(out, next, m + 12, 0.007, 0.5, 'sawtooth'); }
        next += beat; k++;
      }
    }, 500);
  } else if (mood === 'orbit') {
    // 정거장의 낮은 울림, 길게 번지는 화음, 멀리서 되풀이되는 신호음. deep 층은 dread 만큼 커진다
    f.type = 'lowpass'; f.frequency.value = 300; ng.gain.value = 0.06; lfo(f.frequency, 0.04, 90);
    lfo(osc(98, 0.022, 'sine').gain, 0.06, 0.01); lfo(osc(147, 0.013, 'sine').gain, 0.043, 0.008);
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const swell = (to, t, m, p, d, type) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(m); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + d * 0.4); v.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(v).connect(to); o.start(t); o.stop(t + d + 0.05); };
    const chords = [[50, 57, 64], [48, 55, 62], [46, 57, 62], [45, 52, 60]];
    let next = T() + 0.6, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.1;
      while (next < T() + 1.6) {
        for (const m of chords[k % 4]) swell(out, next, m, 0.016, 9, 'triangle');
        [0, 0.7, 1.4].forEach((d, i) => bell(next + 2 + d, hz([86, 81, 88][(k + i) % 3]), 0.016 / (i + 1), 1.8));
        swell(deep, next + 3, chords[k % 4][0] - 12 + (k % 2), 0.05, 5, 'triangle');
        next += 7; k++;
      }
    }, 500);
  } else if (mood === 'mystic') {
    // 낮게 깔린 화음 위로 종소리가 두세 음씩 흩어진다
    f.type = 'lowpass'; f.frequency.value = 520; ng.gain.value = 0.03; lfo(f.frequency, 0.06, 220);
    lfo(osc(73.4, 0.05, 'sine').gain, 0.05, 0.025);
    lfo(osc(110, 0.028, 'triangle').gain, 0.071, 0.016);
    lfo(osc(174.6, 0.012, 'triangle').gain, 0.043, 0.01);
    const scale = [587, 659, 698, 880, 932, 1175, 1319];
    timer = setInterval(() => { if (Math.random() < 0.5) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) bell(T() + 0.02 + i * 0.34, scale[Math.floor(Math.random() * 7)], 0.055, 2.2); } }, 4200);
  } else if (mood === 'park') {
    // 멀리서 들려오는, 태엽이 풀려 가는 왈츠. 한 소절씩 끊기고 바람 소리가 사이를 채운다
    f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.8; ng.gain.value = 0.09; lfo(f.frequency, 0.08, 170);
    lfo(osc(65.4, 0.035, 'sine').gain, 0.05, 0.02);
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const reed = (t, m, p, d) => { for (const k of [1, 1.009]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz(m) * k, t); o.frequency.linearRampToValueAtTime(hz(m) * k * 0.985, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.05); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v).connect(out); o.start(t); o.stop(t + d + 0.05); } };
    const airs = [[[69, 72, 76], [74, 72, 71], [69, 0, 0]], [[76, 77, 76], [72, 0, 69], [71, 0, 0]], [[64, 69, 72], [71, 69, 68], [69, 0, 0]], [[72, 71, 69], [68, 0, 71], [64, 0, 0]]];
    let next = T() + 1.5, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.2;
      while (next < T() + 1.6) {
        const air = airs[Math.floor(k / 9) % 4], bar = Math.floor((k % 9) / 3), q = k % 3, m = air[bar][q], beat = 0.52 + bar * 0.07; // 소절 끝으로 갈수록 느려진다
        if (m) reed(next, m, 0.022, beat * 1.7);
        if (!q) reed(next, [45, 40, 45][bar], 0.02, beat * 1.4);
        next += beat; if (++k % 9 === 0) next += 2.5 + Math.random() * 3;
      }
    }, 500);
  } else if (mood === 'train') {
    // 낮은 바퀴 소리와 '덜컹, 덜컹'. deep 층은 dread 만큼 커진다
    f.type = 'lowpass'; f.frequency.value = 420; ng.gain.value = 0.13; lfo(f.frequency, 0.09, 90); // 휴대폰 스피커에서도 들리도록 중간 음역까지 낸다
    lfo(osc(98, 0.012, 'sine').gain, 0.05, 0.008); lfo(osc(146.8, 0.008, 'triangle').gain, 0.037, 0.007);
    const n2 = noise(), f2 = ac.createBiquadFilter(), g2 = ac.createGain(); f2.type = 'bandpass'; f2.frequency.value = 420; f2.Q.value = 0.6; g2.gain.value = 0.2; n2.connect(f2).connect(g2).connect(deep); n2.start(); nodes.push(n2);
    const knock = (to, t, p) => { const s = noise(), b = ac.createBiquadFilter(), v = ac.createGain(); b.type = 'bandpass'; b.frequency.value = 380; b.Q.value = 1.2; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(p, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.11); s.connect(b).connect(v).connect(to); s.start(t, Math.random()); s.stop(t + 0.15); };
    let next = T() + 0.8, k = 0;
    timer = setInterval(() => {
      if (next < T()) next = T() + 0.1;
      while (next < T() + 1.6) { for (const [d, p] of [[0, 0.3], [0.15, 0.22]]) { knock(out, next + d, p); knock(deep, next + d, p); } if (++k % 9 === 0 && Math.random() < 0.6) note([294, 349, 440, 392][Math.floor(Math.random() * 4)], true); next += 1.12; }
    }, 500);
  } else {
    f.type = 'lowpass'; f.frequency.value = 380; ng.gain.value = 0.05; lfo(f.frequency, 0.07, 180);
    lfo(osc(55, 0.07, 'sine').gain, 0.05, 0.03);
    lfo(osc(82.6, 0.035, 'triangle').gain, 0.083, 0.02);
    lfo(osc(116.5, 0.014, 'triangle').gain, 0.031, 0.013);
    const scale = [220, 233, 330, 349, 415];
    timer = setInterval(() => { if (Math.random() < 0.3) note(scale[Math.floor(Math.random() * 5)], true); }, 5200);
  }
  if (mood !== 'bright' && mood !== 'train' && mood !== 'caper') for (const f of [41.2, 58.3, 87.1, 123.9]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; v.gain.value = 0.014; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; o.connect(lp).connect(v).connect(deep); lfo(o.frequency, 0.06 + f / 900, f * 0.012); o.start(); nodes.push(o); }
  amb = { mood, out, nodes, timer, deep };
}
/** 가까운 곳에서 낮게 우는 소리. 두 음이 아주 조금 어긋나 천천히 맥놀이한다 */
export function gloom(level) {
  if (!amb || amb.gl === level) return;
  if (!amb.gloom) {
    const g = ac.createGain(), lp = ac.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 330; lp.connect(g).connect(amb.out);
    for (const [f, p] of [[49, 0.09], [49.4, 0.09], [98.3, 0.03], [207, 0.011], [208.1, 0.011], [220.4, 0.007]]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = f < 60 ? 'triangle' : 'sawtooth'; o.frequency.value = f; v.gain.value = p; o.connect(v).connect(lp); o.start(); amb.nodes.push(o); }
    amb.gloom = g;
  }
  amb.gl = level; amb.gloom.gain.setTargetAtTime(level, T(), 5);
}
/** 배경음이 뚝 끊겼다가 천천히 돌아온다 */
export function hush(ms) {
  if (!amb) return;
  const g = amb.out.gain, t = T(); g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.12); g.setTargetAtTime(1, t + ms / 1000, 1.6);
}
export function dread(level) { if (amb && amb.level !== level) { amb.level = level; amb.deep.gain.setTargetAtTime(level, T(), 3); } }
export function stopAmbience() {
  if (!amb) return;
  const a = amb; amb = null;
  clearInterval(a.timer);
  a.out.gain.cancelScheduledValues(T()); a.out.gain.setTargetAtTime(0, T(), 0.4);
  setTimeout(() => a.nodes.forEach((n) => { try { n.stop(); } catch { /* 이미 멈춤 */ } }), 2000);
}
