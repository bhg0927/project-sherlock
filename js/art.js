// 손으로 그린 듯한 SVG 그림 도구. 같은 인자는 항상 같은 모양을 냅니다.
import { rng } from './rng.js';
export const INK = '#17110f';
const f = (n) => Math.round(n * 10) / 10;
const hash = (xs) => { let h = 2166136261; for (const x of xs) h = Math.imul(h ^ Math.round(x * 10), 16777619); return h >>> 0; };
export const attrs = (o = {}) => Object.entries(o).map(([k, v]) => (v === undefined || v === false || v === null ? '' : ` ${k}="${v}"`)).join('');
const styl = ({ fill = 'none', stroke = INK, w = 2.2, j, ...rest }) => attrs({ fill, stroke, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...rest });

function wob(pts, closed, j) {
  const r = rng(hash(pts.flat()));
  const q = [];
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const len = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.round(len / 46));
    q.push([ax + (r() - 0.5) * j, ay + (r() - 0.5) * j]);
    for (let s = 1; s < k; s++) q.push([ax + ((bx - ax) * s) / k + (r() - 0.5) * j * 1.5, ay + ((by - ay) * s) / k + (r() - 0.5) * j * 1.5]);
  }
  if (!closed) q.push(pts[pts.length - 1]);
  return `M${q.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}${closed ? 'Z' : ''}`;
}
export const poly = (pts, o = {}) => `<path d="${wob(pts, true, o.j ?? 1.6)}"${styl(o)}/>`;
export const line = (pts, o = {}) => `<path d="${wob(pts, false, o.j ?? 1.4)}"${styl(o)}/>`;
export const rect = (x, y, w, h, o = {}) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o);
export const path = (d, o = {}) => `<path d="${d}"${styl(o)}/>`;
export const ell = (cx, cy, rx, ry, o = {}) => {
  const r = rng(hash([cx, cy, rx, ry])), n = 10, p = [];
  const j = o.j ?? Math.min(1.2, rx * 0.05);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([cx + Math.cos(a) * (rx + (r() - 0.5) * j * 2), cy + Math.sin(a) * (ry + (r() - 0.5) * j * 2)]); }
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // 이차곡선은 조절점 안쪽을 지나므로 반지름을 살짝 보정
  const e = p.map(([x, y]) => [cx + (x - cx) * 1.05, cy + (y - cy) * 1.05]);
  let d = `M${m(e[n - 1], e[0]).map(f).join(' ')}`;
  for (let i = 0; i < n; i++) d += `Q${e[i].map(f).join(' ')} ${m(e[i], e[(i + 1) % n]).map(f).join(' ')}`;
  return `<path d="${d}Z"${styl(o)}/>`;
};
/** 빗금 음영 */
export const hatch = (x, y, w, h, { gap = 6, color = INK, op = 0.28, slant = 0.6, sw = 1 } = {}) => {
  const r = rng(hash([x, y, w, h])); let d = '';
  for (let u = -h * slant; u < w; u += gap) {
    const a = Math.max(0, -u / (slant || 1e-6)), b = Math.min(h, (w - u) / (slant || 1e-6));
    if (slant === 0 ? u < 0 : b <= a) continue;
    const y0 = slant ? a : 0, y1 = slant ? b : h;
    d += `M${f(x + u + y0 * slant + r())} ${f(y + y0 + r() * 3)}L${f(x + u + y1 * slant + r())} ${f(y + y1 - r() * 5)}`;
  }
  return `<path d="${d}" stroke="${color}" stroke-width="${sw}" opacity="${op}" fill="none" stroke-linecap="round"/>`;
};
export const g = (inner, o = {}) => `<g${attrs(o)}>${inner}</g>`;
/** 누를 수 있는 물건. 손가락에 맞게 투명 영역(box)을 더한다 */
export const hot = (name, inner, box, o = {}) => `<g data-t="${name}" class="hot ${o.cls || ''}"${attrs({ transform: o.transform })}>${box ? `<rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="#000" fill-opacity="0"/>` : ''}${inner}</g>`;
export const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}"${attrs({ 'text-anchor': 'middle', 'font-size': 16, fill: INK, ...o })}>${s}</text>`;
export const grad = (id, stops, o = {}) => `<linearGradient id="${id}"${attrs({ x1: 0, y1: 0, x2: 0, y2: 1, ...o })}>${stops.map(([p, c, a = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
export const radial = (id, stops, o = {}) => `<radialGradient id="${id}"${attrs(o)}>${stops.map(([p, c, a = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
export const W = 390, H = 560;
export const glow = (id, x, y, r, color, a = 0.55) => `<defs>${radial(id, [[0, color, a], [0.5, color, a * 0.35], [1, color, 0]])}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" pointer-events="none"/>`;

/** 방의 기본 골격: 벽지, 징두리판, 마룻바닥, 구석 그늘 */
export const defsVol = () => grad('vol', [[0, '#fff', 0.13], [0.3, '#fff', 0], [0.62, '#000', 0.08], [1, '#000', 0.5]], { x2: 1, y2: 0.15 });
/** 가구에 입체감을 주는 빛과 그늘 */
export const sheen = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#vol)" pointer-events="none"/>`;
/** 물건 아래 바닥 그림자 */
export const shadow = (x, y, rx, ry = 8, a = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity="${a}" pointer-events="none"/><ellipse cx="${x + 5}" cy="${y + 2}" rx="${rx * 1.22}" ry="${ry * 1.7}" fill="#000" opacity="${a * 0.4}" pointer-events="none"/>`;
export const crack = (x, y, len, seed = 1) => {
  const r = rng(hash([x, y, len, seed])); let d = `M${x} ${y}`, cx = x, cy = y, b = '';
  for (let i = 0; i < len; i++) { cx += (r() - 0.5) * 20; cy += 6 + r() * 11; d += `L${f(cx)} ${f(cy)}`; if (r() > 0.55) b += `M${f(cx)} ${f(cy)}l${f((r() - 0.5) * 30)} ${f(4 + r() * 12)}l${f((r() - 0.5) * 14)} ${f(5 + r() * 6)}`; }
  return `<g pointer-events="none" fill="none" stroke-linejoin="round"><path d="${d}${b}" stroke="#fff" stroke-width="1" opacity=".12" transform="translate(1.5 1)"/><path d="${d}" stroke="${INK}" stroke-width="2"/><path d="${b}" stroke="${INK}" stroke-width="1.1"/></g>`;
};
/** 구석의 거미줄. flip=-1이면 오른쪽 구석 */
export const web = (x, y, s = 1, flip = 1) => {
  const n = 5, L = 62; let d = '';
  const at = (i, k) => { const a = (i / n) * Math.PI / 2; return `${f(Math.cos(a) * L * k)} ${f(Math.sin(a) * L * k)}`; };
  for (let i = 0; i <= n; i++) d += `M0 0L${at(i, i % 2 ? 0.86 : 1)}`;
  for (const k of [0.25, 0.45, 0.65, 0.84]) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI / 2; d += `M${at(i, k)}Q${f(Math.cos(a) * L * k * 0.84)} ${f(Math.sin(a) * L * k * 0.84)} ${at(i + 1, k)}`; }
  return `<path d="${d}" transform="translate(${x} ${y}) scale(${s * flip} ${s})" fill="none" stroke="#d9d4c4" stroke-width=".8" opacity=".3" pointer-events="none"/>`;
};
export const stain = (x, y, rx, ry, a = 0.3) => ell(x, y, rx, ry, { fill: '#0b0706', stroke: 'none', j: rx * 0.22, opacity: a, 'pointer-events': 'none' }) + ell(x + rx * 0.1, y + ry * 0.15, rx * 0.66, ry * 0.66, { fill: '#0b0706', stroke: 'none', j: rx * 0.2, opacity: a * 0.7, 'pointer-events': 'none' });
/** 떠다니는 먼지 */
export const dust = (n = 12, color = '#ffe9b8') => { const r = rng(n * 97); let o = ''; for (let i = 0; i < n; i++) o += `<circle class="mote" style="animation-delay:${f(-r() * 14)}s;animation-duration:${f(9 + r() * 9)}s" cx="${f(20 + r() * 350)}" cy="${f(120 + r() * 330)}" r="${f(0.7 + r() * 1.3)}" fill="${color}"/>`; return `<g pointer-events="none">${o}</g>`; };
/** 비스듬한 빛줄기 */
export const shaft = (pts, color = '#cfdbe0', a = 0.13) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${color}" opacity="${a}" pointer-events="none"/>`;

/** decay 0~3: 이야기가 진행될수록 방이 낡고 어두워진다 */
export function room({ wall, wall2, wains, floor, motif = 'damask', decay = 0 }) {
  const pats = {
    damask: `<path d="M20 4q11 11 0 22q-11-11 0-22M20 26v13M9 27q10 1 11 12q1-11 11-12q2 7-5 9M9 27q-2 7 5 9M0 40q11 11 0 22M40 40q-11 11 0 22" fill="none" stroke="${wall2}" stroke-width="1.7"/><path d="M20 9q5 6 0 12q-5-6 0-12M0 46q4 5 0 10M40 46q-4 5 0 10" fill="${wall2}"/>`,
    stripe: `<rect x="0" width="13" height="68" fill="${wall2}" opacity=".5"/><path d="M20 0V68M33 0V68" stroke="${wall2}" stroke-width="1"/><path d="M26 28q5 6 0 12q-5-6 0-12" fill="${wall2}"/>`,
    dots: `<circle cx="10" cy="12" r="3" fill="${wall2}"/><circle cx="30" cy="46" r="3" fill="${wall2}"/><path d="M30 8l3 5h-6zM10 42l3 5h-6z" fill="${wall2}"/>`,
  };
  let o = `<defs><pattern id="wp" width="40" height="68" patternUnits="userSpaceOnUse">${pats[motif] || pats.damask}</pattern>${radial('vig', [[0.45, '#000', 0], [1, '#000', 0.72]], { cx: 0.5, cy: 0.46, r: 0.75 })}${grad('fshade', [[0, '#000', 0.62], [0.4, '#000', 0.05], [1, '#000', 0.35]])}${grad('wshade', [[0, '#000', 0.62], [0.3, '#000', 0.05], [0.75, '#000', 0], [1, '#000', 0.4]])}${defsVol()}</defs>`;
  o += `<rect width="${W}" height="${H}" fill="${wall}"/><rect width="${W}" height="340" fill="url(#wp)" opacity=".7"/>`;
  o += stain(60, 70, 58, 34, 0.16 + decay * 0.05) + stain(330, 300, 48, 40, 0.14 + decay * 0.06) + (decay > 1 ? stain(200, 60, 80, 46, 0.26) + stain(110, 312, 60, 30, 0.24) : '');
  o += `<rect y="24" width="${W}" height="316" fill="url(#wshade)"/>`;
  if (decay > 0) o += crack(286, 26, 5 + decay * 3) + (decay > 1 ? crack(112, 26, 7 + decay * 3, 2) + crack(238, 210, 7, 3) : '');
  if (decay > 2) o += path('M0 150Q14 160 8 190Q22 214 12 250L0 262ZM390 60Q372 74 380 100Q366 122 380 146L390 150Z', { fill: '#0a0807', w: 1.6 });
  o += rect(-6, -6, W + 12, 30, { fill: wains }) + hatch(0, 0, W, 22, { op: 0.3 });
  { let d = '', e = ''; for (let x = 5; x < W; x += 14) { d += `M${x} 8v7q4 5 8 0v-7`; e += `M${x + 2} 8v6`; } o += fine(d, 0.6, 1.2) + lite(e, '#fff', 0.16) + lite(`M0 3H${W}M0 21H${W}`, '#fff', 0.14); }
  o += rect(-6, 338, W + 12, 12, { fill: wains }) + lite(`M0 341H${W}`, '#fff', 0.2) + fine(`M0 346H${W}`, 0.4);
  o += rect(-6, 350, W + 12, 88, { fill: wains, w: 1 });
  for (let i = 0; i < 6; i++) o += rect(6 + i * 65, 360, 54, 62, { w: 1.4, stroke: '#0008' }) + sheen(6 + i * 65, 360, 54, 62) + hatch(8 + i * 65, 362, 50, 14, { op: 0.25 }) + fine(`M${13 + i * 65} 367H${53 + i * 65}V415H${13 + i * 65}ZM${6 + i * 65} 360l7 7M${60 + i * 65} 360l-7 7M${6 + i * 65} 422l7-7M${60 + i * 65} 422l-7-7`, 0.5) + lite(`M${14 + i * 65} 416H${54 + i * 65}V368`, '#fff', 0.13) + grain(15 + i * 65, 369, 36, 44, 4, 0.25);
  o += rect(-6, 428, W + 12, 10, { fill: wains }) + lite(`M0 430.500H${W}`, '#fff', 0.16);
  o += `<rect y="438" width="${W}" height="124" fill="${floor}"/>`;
  for (let i = -7; i <= 7; i++) o += line([[195 + i * 34, 438], [195 + i * 78, 562]], { w: 1.3, stroke: '#0009' });
  for (const [x, y, l] of [[20, 470, 60], [130, 492, 50], [250, 462, 45], [300, 520, 70], [60, 535, 70], [190, 548, 60]]) o += line([[x, y], [x + l, y]], { w: 1, stroke: '#0007' });
  { const r = rng(hash([decay, floor.length, 71])); let d = '', n = '', e = '';
    for (let i = -7; i < 7; i++) { const at = (u, k) => 195 + (i + u) * (34 + 44 * k);
      e += `M${f(at(0.06, 0))} 439L${f(at(0.03, 1))} 562`;
      for (let q = 0; q < 3; q++) { const u = 0.2 + r() * 0.6, k = r() * 0.75, l = 0.1 + r() * 0.14; d += `M${f(at(u, k))} ${f(438 + 124 * k)}L${f(at(u, k + l))} ${f(438 + 124 * (k + l))}`; }
      const k = 0.15 + r() * 0.7; n += `<circle cx="${f(at(0.14, k))}" cy="${f(438 + 124 * k)}" r="1.1"/><circle cx="${f(at(0.84, k))}" cy="${f(438 + 124 * k)}" r="1.1"/>`; }
    o += fine(d, 0.32) + lite(e, '#fff', 0.09) + `<g fill="${INK}" opacity=".7">${n}</g>`; }
  if (decay > 1) o += line([[150, 470], [172, 486], [166, 505], [196, 530]], { w: 1.6 }) + line([[172, 486], [204, 492]], { w: 1.2 });
  return o + `<rect y="438" width="${W}" height="124" fill="url(#fshade)"/>` + web(0, 24, 1 + decay * 0.12) + web(W, 24, 0.8 + decay * 0.15, -1);
}
export const vignette = () => `<rect width="${W}" height="${H}" fill="url(#vig)" pointer-events="none"/>`;
/** 물건을 가까이 볼 때의 배경 */
export const closeup = (c1, c2) => `<defs>${radial('cu', [[0, c1], [1, c2]], { cx: 0.5, cy: 0.42, r: 0.75 })}${defsVol()}</defs><rect width="${W}" height="${H}" fill="url(#cu)"/>${hatch(0, 0, W, H, { gap: 15, op: 0.1, slant: 0.35 })}`;
export const paper = (x, y, w, h, o = {}) => rect(x + 5, y + 6, w, h, { fill: '#0007', stroke: 'none' }) + rect(x, y, w, h, { fill: '#d9c9a3', ...o }) + hatch(x + 4, y + h - 26, w - 10, 22, { op: 0.12, gap: 5 });
export const lines = (x, y, arr, o = {}) => arr.map((s, i) => text(x, y + i * (o.lh || 30), s, { 'font-size': 18, ...o, lh: undefined })).join('');

/** 숫자판. 누르면 k:숫자 / k:del / k:ok 가 전달된다 */
export function keypad(entry, len, { x = 95, y = 120, on = true } = {}) {
  let o = rect(x - 18, y - 74, 236, 400, { fill: '#3a3330', w: 3 }) + hatch(x - 14, y + 270, 228, 52, { op: 0.4 }) + rim(x - 14, y - 70, 228, 392, '#fff', 0.22) + studs([[x - 9, y - 65], [x + 209, y - 65], [x - 9, y + 317], [x + 209, y + 317]], 3, '#8d867e') + fine(`M${x - 11} ${y - 65}h4M${x + 207} ${y - 65}h4M${x - 11} ${y + 317}h4M${x + 207} ${y + 317}h4M${x + 20} ${y + 318}h40M${x + 80} ${y + 318}h40M${x + 140} ${y + 318}h40`, 0.8, 1.3);
  o += rect(x, y - 54, 200, 52, { fill: on ? '#16241d' : '#0c0d0c' });
  for (let i = 0; i < len; i++) o += text(x + 100 + (i - (len - 1) / 2) * 40, y - 17, on ? entry[i] ?? '_' : '·', { 'font-size': 32, fill: on ? '#a5e0ac' : '#333', 'font-weight': 700 });
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach((k, i) => {
    const bx = x + (i % 3) * 69, by = y + 16 + Math.floor(i / 3) * 75;
    const c = k === 'ok' ? '#5d7550' : k === 'del' ? '#7a4438' : '#b9a988';
    o += hot(`k:${k}`, rect(bx + 2, by + 4, 62, 64, { fill: '#0008', stroke: 'none' }) + rect(bx, by, 62, 64, { fill: c }) + rim(bx + 3, by + 3, 56, 58, '#fff', 0.35) + fine(`M${bx + 6} ${by + 59}h50`, 0.35) + text(bx + 31, by + 42, { ok: '확인', del: '지움' }[k] || k, { 'font-size': k.length > 1 ? 18 : 28, 'font-weight': 700 }), null, { cls: 'press' });
  });
  return o;
}

/** 여러 그림에 재사용하는 상징 */
export function symbol(name, x, y, s, fill = INK, stroke = INK) {
  const o = { fill, stroke, w: 2 / s };
  const d = {
    moon: path('M6-22A23 23 0 1 0 20 12A18 18 0 0 1 6-22Z', o),
    bird: path('M-24 4Q-10-2-6-12Q0-22 11-18L22-13L12-8Q14 8-2 14L-18 20L-12 10Z', o) + `<circle cx="7" cy="-12" r="2" fill="#eee"/>` + path('M-8 2Q0 8 6-2', { ...o, fill: 'none', stroke: '#0008' }),
    fish: path('M-24-11L-13 0L-24 12Q-20 0-24-11M-14 0Q2-17 23 0Q2 17-14 0Z', o) + `<circle cx="13" cy="-3" r="2" fill="#eee"/>`,
    leaf: path('M0 24V12Q-22 4 0-24Q22 4 0 12', o) + path('M0 14V-12M0 4L-7-3M0-2L6-8', { ...o, fill: 'none', stroke: '#0008' }),
    star: path('M0-23L6-7L23-6L10 5L14 22L0 12L-14 22L-10 5L-23-6L-6-7Z', o),
    eye: path('M-24 0Q0-22 24 0Q0 22-24 0Z', o) + `<circle r="7" fill="#eee"/><circle r="3.4" fill="#111"/>`,
    key: path('M-8-14A8 8 0 1 0-8 2A8 8 0 0 0-1-3H22V4H16V-1H10V3H5V-3', { ...o, transform: 'translate(0 6)' }),
    hand: path('M-12 22V0L-16-10L-11-12L-7-3V-20H-2V-5L1-22H6L5-4L10-18L14-16L10 2L16-3L18 1L8 22Z', o),
  };
  return `<g transform="translate(${x} ${y}) scale(${s})">${d[name] || ''}</g>`;
}

// ── 덧그리는 세부. 형태와 색은 그대로 두고 가는 선만 얹는다 ──
const thin = (d, c, w, a) => `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${a}" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
/** 나뭇결: 길게 흐르는 가는 선 */
export const grain = (x, y, w, h, n = 5, a = 0.34) => { const r = rng(hash([x, y, w, h, n])); let d = ''; for (let i = 0; i < n; i++) { const u = x + ((i + 0.25 + r() * 0.5) * w) / n, y0 = y + r() * h * 0.3, l = h * (0.35 + r() * 0.35); d += `M${f(u)} ${f(y0)}q${f(r() * 5 - 2.5)} ${f(l / 2)} 0 ${f(l)}`; } return thin(d, INK, 1, a); };
/** 위와 왼쪽 모서리에 맺힌 빛 */
export const rim = (x, y, w, h, c = '#ffdca0', a = 0.3) => thin(`M${x} ${y + h}V${y}H${x + w}`, c, 1.2, a);
/** 가는 밝은 선 */
export const lite = (d, c = '#ffdca0', a = 0.35, w = 1.2) => thin(d, c, w, a);
/** 가는 먹선 */
export const fine = (d, a = 0.55, w = 1.1) => thin(d, INK, w, a);
/** 점 장식(못, 구슬) */
export const studs = (pts, r = 1.6, c = '#d3ad5a') => pts.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}" stroke="${INK}" stroke-width=".8" pointer-events="none"/>`).join('');
