// 음원 파일 없이 전부 합성하는 소리.
let ac, master, amb, muted = localStorage.getItem('sherlock:mute') === '1';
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
  g.connect(master);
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
  sparkle: (t) => [1319, 1568, 1976, 2349, 2637, 3136].forEach((f, i) => bell(t + i * 0.07 + Math.random() * 0.02, f, 0.07, 1.1)),
  bubble: (t) => { for (let i = 0; i < 9; i++) tone(t + i * 0.1 + Math.random() * 0.05, 180 + Math.random() * 160, 0.08, 0.2, 'sine', 420 + Math.random() * 260); },
  hoot: (t) => { tone(t, 390, 0.22, 0.25, 'sine', 350, 0.05); tone(t + 0.4, 400, 0.12, 0.2, 'sine', 380, 0.03); tone(t + 0.58, 395, 0.5, 0.28, 'sine', 330, 0.06); },
  flame: (t) => { hiss(t, 1.1, 500, 0.5, 'bandpass', 0.8, 0.15, 1400); for (let i = 0; i < 9; i++) hiss(t + 0.3 + Math.random() * 1.2, 0.03, 2600 + Math.random() * 2000, 0.25, 'bandpass', 5); },
  unlock: (t) => { S.click(t); S.click(t + 0.16); tone(t + 0.3, 110, 0.18, 0.5); },
};
export const names = Object.keys(S);
export function play(name) { if (ac && ac.state === 'running' && S[name]) S[name](T() + 0.01); }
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
  if (mood === 'bright') {
    f.type = 'bandpass'; f.frequency.value = 900; ng.gain.value = 0.012; lfo(ng.gain, 0.12, 0.008);
    const scale = [392, 440, 494, 587, 659, 784];
    timer = setInterval(() => { if (Math.random() < 0.55) note(scale[Math.floor(Math.random() * 6)] / 2, true); else if (Math.random() < 0.3) play('bird'); }, 2600);
  } else if (mood === 'mystic') {
    // 낮게 깔린 화음 위로 종소리가 두세 음씩 흩어진다
    f.type = 'lowpass'; f.frequency.value = 520; ng.gain.value = 0.03; lfo(f.frequency, 0.06, 220);
    lfo(osc(73.4, 0.05, 'sine').gain, 0.05, 0.025);
    lfo(osc(110, 0.028, 'triangle').gain, 0.071, 0.016);
    lfo(osc(174.6, 0.012, 'triangle').gain, 0.043, 0.01);
    const scale = [587, 659, 698, 880, 932, 1175, 1319];
    timer = setInterval(() => { if (Math.random() < 0.5) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) bell(T() + 0.02 + i * 0.34, scale[Math.floor(Math.random() * 7)], 0.055, 2.2); } }, 4200);
  } else {
    f.type = 'lowpass'; f.frequency.value = 380; ng.gain.value = 0.05; lfo(f.frequency, 0.07, 180);
    lfo(osc(55, 0.07, 'sine').gain, 0.05, 0.03);
    lfo(osc(82.6, 0.035, 'triangle').gain, 0.083, 0.02);
    lfo(osc(116.5, 0.014, 'triangle').gain, 0.031, 0.013);
    const scale = [220, 233, 330, 349, 415];
    timer = setInterval(() => { if (Math.random() < 0.3) note(scale[Math.floor(Math.random() * 5)], true); }, 5200);
  }
  // 이야기가 깊어질수록 커지는 불협화음
  const deep = ac.createGain(); deep.gain.value = 0; deep.connect(out);
  for (const f of [41.2, 58.3, 87.1, 123.9]) { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; v.gain.value = 0.014; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; o.connect(lp).connect(v).connect(deep); lfo(o.frequency, 0.06 + f / 900, f * 0.012); o.start(); nodes.push(o); }
  amb = { mood, out, nodes, timer, deep };
}
export function dread(level) { if (amb && amb.level !== level) { amb.level = level; amb.deep.gain.setTargetAtTime(level, T(), 3); } }
export function stopAmbience() {
  if (!amb) return;
  const a = amb; amb = null;
  clearInterval(a.timer);
  a.out.gain.cancelScheduledValues(T()); a.out.gain.setTargetAtTime(0, T(), 0.4);
  setTimeout(() => a.nodes.forEach((n) => { try { n.stop(); } catch { /* 이미 멈춤 */ } }), 2000);
}
