// 첫 화면의 큰 그림과 시나리오 표지. 소개글에 나온 것만 그린다(스포일러 금지).
import * as art from './art.js';
const { rect, poly, line, path, ell, hatch, grain, rim, lite, fine, studs, web, INK } = art;

const glow = (id, x, y, r, c, a) => art.glow(`cv-${id}`, x, y, r, c, a);
const fill = (c) => ({ fill: c, stroke: 'none' });
const dots = (pts, c, cls = '') => pts.map(([x, y, r = 0.9], i) => `<circle class="${cls}" style="animation-delay:-${(i * 0.7) % 4}s" cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const cloud = (x, y, k, c, a) => `<path d="M${x} ${y}q${8 * k}-${12 * k} ${22 * k}-${6 * k}q${10 * k}-${14 * k} ${26 * k}-${2 * k}q${16 * k}-${4 * k} ${20 * k} ${8 * k}z" fill="${c}" opacity="${a}"/>`;

/** 첫 화면: 네 창에 한 사람씩 떨어져 있는 저택 */
export function hero() {
  let o = `<defs>${art.grad('cv-sky', [[0, '#10161f'], [0.55, '#26343c'], [1, '#3a4543']])}${art.grad('cv-hill', [[0, '#141a1b'], [1, '#0d0b0c']])}</defs><rect width="390" height="400" fill="url(#cv-sky)"/>`;
  o += dots([[30, 40], [64, 92, 1.2], [96, 34], [142, 66], [24, 130], [176, 24, 1.2], [352, 150], [368, 30, 1.2], [222, 48], [118, 112], [340, 196], [48, 172]], '#e9e2c6', 'glint');
  o += glow('moon', 292, 92, 150, '#d7d3ab', 0.6) + ell(292, 92, 38, 38, { fill: '#ddd7b4', w: 2.4 }) + `<g fill="#b9b48f" opacity=".6"><circle cx="280" cy="82" r="7"/><circle cx="304" cy="104" r="9"/><circle cx="300" cy="74" r="4"/><circle cx="276" cy="106" r="4"/></g>`;
  o += `<g class="drift">${cloud(228, 126, 1.5, '#1a242b', 0.85)}${cloud(20, 88, 1.7, '#1d282f', 0.8)}${cloud(300, 58, 1, '#1a242b', 0.7)}</g>`;
  // 먼 숲
  let d = 'M0 270'; for (let i = 0; i <= 26; i++) d += `L${i * 15} ${248 - ((i * 37) % 23)}L${i * 15 + 8} ${268 - ((i * 13) % 9)}`;
  o += path(`${d}V400H0Z`, fill('#1a2325')) + path('M-10 316Q90 262 195 268Q300 262 400 316V410H-10Z', { fill: 'url(#cv-hill)', w: 3 });
  // 저택
  o += rect(106, 176, 178, 106, { fill: '#33282a', w: 3.4 }) + rect(72, 200, 46, 84, { fill: '#2b2124', w: 3 }) + rect(272, 200, 46, 84, { fill: '#2b2124', w: 3 });
  o += path('M92 180L132 128H258L298 180Z', { fill: '#1b1517', w: 3.4 }) + path('M62 204L95 156L128 204Z', { fill: '#1b1517', w: 3 }) + path('M262 204L295 156L328 204Z', { fill: '#1b1517', w: 3 });
  o += rect(172, 78, 46, 76, { fill: '#33282a', w: 3.4 }) + path('M162 82L195 28L228 82Z', { fill: '#1b1517', w: 3.4 }) + line([[195, 30], [195, 12]], { w: 2.6 }) + path('M195 13l12 4l-12 4z', { fill: '#a8322c', w: 1.4 });
  o += rect(142, 112, 12, 24, { fill: '#2b2124', w: 2.4 }) + rect(238, 108, 12, 28, { fill: '#2b2124', w: 2.4 }) + `<g class="bob" opacity=".5">${lite('M148 106q-9-10 0-20q8-9 1-19M244 102q-9-10 0-20q8-9 1-19', '#8d9490', 0.6, 3)}</g>`;
  { let r = ''; for (let y = 0; y < 4; y++) for (let x = 0; x < 14; x++) { const l = 128 - y * 9 + (y % 2) * 6, u = l + x * 13; if (u + 8 < 262 + y * 9) r += `M${u} ${138 + y * 11}q4 6 8 0`; } o += fine(r, 0.9, 1.3) + lite(r, '#fff', 0.07); }
  o += fine('M76 196h38M82 186h26M88 176h14M276 196h38M282 186h26M288 176h14M182 62h26M176 72h38M188 50h14', 0.9, 1.3) + lite('M94 178L133 130H256M64 202L95 158M264 202L295 158M164 80L195 31', '#c9d3d0', 0.35, 1.5);
  o += hatch(110, 184, 170, 94, { op: 0.45 }) + hatch(74, 206, 42, 74, { op: 0.45 }) + hatch(274, 206, 42, 74, { op: 0.45 }) + hatch(174, 84, 42, 68, { op: 0.45 }) + fine('M116 214h14l3 6M262 252h14M120 262h10l3 6M180 142h10M80 268h12M300 214h12', 0.8, 1.4);
  o += ell(195, 104, 14, 14, { fill: '#d9c9a3', w: 2.6 }) + fine('M195 92v3M195 113v3M183 104h3M204 104h3', 0.9, 1.6) + line([[195, 104], [195, 95]], { w: 2.2 }) + line([[195, 104], [201, 107]], { w: 2.2 });
  // 네 개의 창. 저마다 다른 사람이 있다
  const man = ['M-9 21V8Q-8 0 0 0Q8 0 9 8V21ZM-5-7a5 6 0 1 0 10 0a5 6 0 1 0-10 0', 'M-8 21L-5 2Q0-3 5 2L8 21ZM-5-7a5 6 0 1 0 10 0a5 6 0 1 0-10 0M-7-12h14l-2-6h-10z', 'M-9 21V7Q-8 0 0 0Q7 0 9 6L13-6l2 1L11 21ZM-5-7a5 6 0 1 0 10 0a5 6 0 1 0-10 0', 'M-10 21Q-9 1 0 0Q9 1 10 21ZM-6-6a6 6 0 1 0 12 0a6 6 0 1 0-12 0M-3-13a3 3 0 1 0 6 0a3 3 0 1 0-6 0'];
  [[95, 238, '#e0a84f'], [145, 226, '#d98f3f'], [245, 226, '#e0a84f'], [295, 238, '#c9b26a']].forEach(([x, y, c], i) => {
    o += glow(`w${i}`, x, y, 34, c, 0.55) + `<g class="lit l${i}">${path(`M${x - 13} ${y + 21}V${y - 10}Q${x - 12} ${y - 23} ${x} ${y - 24}Q${x + 12} ${y - 23} ${x + 13} ${y - 10}V${y + 21}Z`, { fill: c, w: 2.8 })}<path d="${man[i]}" transform="translate(${x} ${y}) scale(.95)" fill="#1a1112"/></g>` + line([[x, y - 23], [x, y + 20]], { w: 1.5, j: 0 }) + line([[x - 12, y - 6], [x + 12, y - 6]], { w: 1.5, j: 0 }) + rect(x - 16, y + 20, 32, 5, { fill: '#4a3a34', w: 1.8 }) + lite(`M${x - 11} ${y - 12}q2-8 8-10`, '#fff', 0.4);
  });
  o += path('M178 282V240Q179 222 195 221Q211 222 212 240V282Z', { fill: '#120d0d', w: 3 }) + fine('M195 224V282', 1, 1.6) + studs([[190, 256], [200, 256]], 1.6) + rect(168, 280, 54, 6, { fill: '#4a3f3b', w: 2 }) + rect(162, 285, 66, 6, { fill: '#3d3431', w: 2 }) + lite('M180 240Q181 225 195 223', '#d9b25c', 0.4);
  // 길, 울타리, 나무
  o += path('M170 291Q182 326 118 404H284Q218 326 220 291Z', { fill: '#2a2624', w: 2 }) + fine('M176 306h16M196 318h18M160 334h22M190 346h26M150 362h24M200 368h30', 0.8, 1.6) + lite('M172 294Q184 326 124 398', '#d9c9a3', 0.14, 2);
  const fence = (a, b) => { let s = ''; for (let x = a; x <= b; x += 13) s += `M${x} 372V322l3.500-9l3.500 9V372`; return path(`${s}M${a - 6} 332H${b + 13}M${a - 6} 360H${b + 13}`, { stroke: '#0a0909', w: 2.8 }) + lite(`M${a - 5} 330H${b + 12}`, '#8d9490', 0.25); };
  o += fence(-4, 100) + fence(281, 385);
  for (const [x, k] of [[116, 1], [274, -1]]) o += rect(x - 9, 306, 18, 74, { fill: '#3a3330', w: 3 }) + fine(`M${x - 8} 326h16M${x - 8} 346h16M${x - 8} 364h16M${x + 2 * k} 308v18M${x - 3 * k} 327v18`, 0.8) + rect(x - 12, 300, 24, 8, { fill: '#4a423d', w: 2.4 }) + glow(`g${k}`, x, 288, 44, '#ffcf7a', 0.6) + path(`M${x - 7} 299L${x - 8} 283L${x} 276L${x + 8} 283L${x + 7} 299Z`, { fill: '#ffd98a', w: 2.4 }) + fine(`M${x} 277V299`, 0.9, 1.4);
  for (const [x, k] of [[26, 1], [364, -1]]) o += path(`M${x - 5} 380Q${x + 5 * k} 300 ${x - 3 * k} 236M${x + 1} 306Q${x + 22 * k} 286 ${x + 26 * k} 246M${x} 286Q${x - 20 * k} 268 ${x - 23 * k} 232M${x + 19 * k} 272l${13 * k}-14M${x - 13 * k} 268l${-14 * k}-8M${x - 1 * k} 256l${10 * k}-18`, { w: 6.5, stroke: '#0b0b0c' });
  o += path('M352 244q4-8 11-5q6 0 5 6l5 2l-6 2q-7 5-13-1l-7 3z', { fill: '#0b0b0c', w: 1 }) + `<circle cx="364" cy="243" r="1.1" fill="#e6c25a"/>`;
  o += `<g class="drift slow">${`<ellipse cx="90" cy="318" rx="150" ry="13" fill="#9fb0ae" opacity=".12"/><ellipse cx="310" cy="338" rx="160" ry="15" fill="#9fb0ae" opacity=".1"/><ellipse cx="180" cy="296" rx="120" ry="8" fill="#9fb0ae" opacity=".1"/>`}</g>`;
  return `<svg viewBox="0 0 390 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`;
}

// ── 시나리오 표지 200×200 ─────────────────────
const COVER = {
  mansion() {
    let o = `<rect width="200" height="200" fill="#4a2a2c"/>`, d = '';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) d += `M${10 + x * 38 + (y % 2) * 19} ${2 + y * 38}q10 10 0 20q-10-10 0-20M${10 + x * 38 + (y % 2) * 19} ${26 + y * 38}v7`;
    o += lite(d, '#e8a98a', 0.16, 1.8) + glow('ma', 100, 74, 100, '#e0a84f', 0.45) + art.shadow(100, 186, 52, 7);
    o += rect(62, 96, 76, 90, { fill: '#5a3522', w: 3.4 }) + rect(72, 108, 56, 66, { fill: '#160e0c', w: 2.4 }) + path('M54 98V62Q58 18 100 14Q142 18 146 62V98Z', { fill: '#6b4028', w: 3.6 }) + rect(50, 94, 100, 10, { fill: '#7a4a2e', w: 3 }) + rect(54, 180, 92, 12, { fill: '#7a4a2e', w: 3 });
    o += ell(100, 60, 33, 33, { fill: '#dccfa9', w: 3 }) + fine([...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `M${(100 + Math.sin(a) * 30).toFixed(1)} ${(60 - Math.cos(a) * 30).toFixed(1)}L${(100 + Math.sin(a) * 25).toFixed(1)} ${(60 - Math.cos(a) * 25).toFixed(1)}`; }).join(''), 0.95, 2) + line([[100, 60], [100, 38]], { w: 3, j: 0 }) + line([[100, 60], [96, 46]], { w: 4.6, j: 0 }) + `<circle cx="100" cy="60" r="3.500" fill="${INK}"/>` + path('M108 32l-5 11l7 6l-6 9', { w: 1.5 });
    o += line([[100, 108], [94, 148]], { w: 2.4, stroke: '#d3ad5a' }) + ell(93, 153, 10, 10, { fill: '#d3ad5a', w: 2.4 }) + lite('M88 149q3-4 7-3M77 112V168', '#fff', 0.45, 1.8) + grain(64, 108, 7, 68, 2, 0.6) + grain(130, 108, 7, 68, 2, 0.6) + lite('M58 92V62Q62 24 98 18', '#ffdca0', 0.55, 2) + studs([[60, 90], [140, 90], [60, 186], [140, 186]], 2.4) + path('M86 16Q100 0 114 16', { fill: '#7a4a2e', w: 2.6 });
    return o + web(0, 0, 0.9) + web(200, 0, 0.7, -1);
  },
  cage() {
    let o = `<rect width="200" height="200" fill="#1c262b"/>`, d = '';
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) d += `M${x * 48 + (y % 2) * 24 - 20} ${y * 24 + 4}h44v20`;
    o += fine(d, 0.8, 1.6) + `<path d="M100 18L30 176H170Z" fill="#ffdf9a" opacity=".13"/>` + glow('ca', 100, 40, 90, '#ffcf7a', 0.55) + path('M0 160H200V200H0Z', { fill: '#12181b', w: 2.6 }) + `<ellipse cx="100" cy="172" rx="66" ry="12" fill="#ffdf9a" opacity=".2"/>`;
    o += line([[100, 0], [100, 22]], { w: 2.6 }) + path('M84 34Q86 22 100 21Q114 22 116 34Z', { fill: '#4d5a60', w: 2.6 }) + ell(100, 38, 7, 8, { fill: '#ffe9a8', w: 2 });
    const cage = (x, y, k) => { let b = ''; for (let i = 0; i < 5; i++) b += line([[x + 5 * k + i * 10 * k, y + 4], [x + 5 * k + i * 10 * k, y + 74 * k]], { w: 5 * k, j: 0 }) + line([[x + 5 * k + i * 10 * k, y + 4], [x + 5 * k + i * 10 * k, y + 74 * k]], { w: 2.4 * k, j: 0, stroke: '#7d8a90' }); return rect(x, y, 50 * k, 76 * k, { fill: '#0b0f11', w: 2 }) + `<path d="M${x + 14 * k} ${y + 74 * k}Q${x + 13 * k} ${y + 48 * k} ${x + 25 * k} ${y + 47 * k}Q${x + 37 * k} ${y + 48 * k} ${x + 36 * k} ${y + 74 * k}ZM${x + 18 * k} ${y + 38 * k}a${7 * k} ${8 * k} 0 1 0 ${14 * k} 0a${7 * k} ${8 * k} 0 1 0 ${-14 * k} 0" fill="#38454b"/>` + b + rect(x - 3, y - 3, 50 * k + 6, 8 * k, { fill: '#5a666c', w: 2.2 }) + rect(x - 3, y + 72 * k, 50 * k + 6, 8 * k, { fill: '#5a666c', w: 2.2 }) + lite(`M${x} ${y - 1}h${50 * k}M${x} ${y + 74 * k}h${50 * k}`, '#dfe8ec', 0.5); };
    o += cage(56, 72, 0.74) + cage(107, 72, 0.74) + cage(-8, 82, 1.14) + cage(151, 82, 1.14);
    return o + path('M66 172q12 8 24 0t24 2t22-2', { stroke: '#0a0c0d', w: 6 }) + path('M66 172q12 8 24 0t24 2t22-2', { stroke: '#7d8a90', w: 2.6 }) + web(200, 0, 0.7, -1);
  },
  century() {
    let o = `<rect width="100" height="200" fill="#5a4128"/><rect x="100" width="100" height="200" fill="#3c5560"/>`, d = '', e = '';
    for (let i = 0; i < 5; i++) { d += `M${12 + i * 20} 0V132`; e += `M100 ${20 + i * 26}H200`; }
    o += fine(d, 0.35, 1.4) + lite(e, '#fff', 0.09, 1.4) + glow('ce', 44, 84, 66, '#ffb347', 0.6) + glow('cf', 156, 70, 66, '#cfe9f5', 0.45);
    o += path('M0 134H100V200H0Z', { fill: '#3f2a1a', w: 2.6 }) + path('M100 134H200V200H100Z', { fill: '#28363c', w: 2.6 }) + fine('M0 156H100M0 178H100M34 134V156M70 156V178M24 178V200M116 134L104 200M150 134V200M184 134L198 200', 0.7, 1.5);
    // 반은 옛 창살문, 반은 유리문
    o += rect(54, 32, 46, 126, { fill: '#e2cfa0', w: 3.2 }) + line([[69, 34], [69, 156]], { w: 2.4 }) + line([[85, 34], [85, 156]], { w: 2.4 }) + [58, 84, 110, 136].map((y) => line([[56, y], [99, y]], { w: 2.4 })).join('') + rect(100, 32, 46, 126, { fill: '#8fb4c4', w: 3.2 }) + lite('M108 138L138 52M118 146L142 82', '#fff', 0.5, 4) + rect(106, 92, 5, 24, { fill: '#dfe8ec', w: 1.6 }) + ell(93, 101, 4, 5, { fill: '#7a4a2e', w: 1.8 }) + lite('M58 36H98M104 36H142', '#fff', 0.5);
    o += path('M20 142H42L38 134H24Z', { fill: '#a88643', w: 2.4 }) + path('M22 134Q16 112 31 98Q46 112 40 134Z', { fill: '#ffe2a0', w: 2.4 }) + `<g class="flick">${path('M31 128Q24 119 31 108Q38 119 31 128Z', { fill: '#ff9a3c', w: 1.4 })}</g>` + rect(26, 90, 10, 9, { fill: '#a88643', w: 2 }) + rect(8, 142, 46, 8, { fill: '#6b4028', w: 2.4 }) + line([[14, 150], [12, 172]], { w: 3 }) + line([[48, 150], [50, 172]], { w: 3 });
    o += line([[170, 0], [170, 40]], { w: 2 }) + path('M156 56Q158 40 170 40Q182 40 184 56Z', { fill: '#e9eef0', w: 2.4 }) + ell(170, 59, 6, 5, { fill: '#fffbe0', w: 1.6 }) + rect(158, 146, 32, 8, { fill: '#c9d3d6', w: 2.2 }) + line([[163, 154], [162, 174]], { w: 2.4 }) + line([[185, 154], [186, 174]], { w: 2.4 }) + rect(166, 130, 16, 16, { fill: '#e8e2d0', w: 2 }) + path('M174 130q-8-8-3-16q6 6 3 16q0-9 8-12q0 9-8 12', { fill: '#5a9a48', w: 1.6 });
    return o + line([[100, 0], [100, 32]], { w: 4 }) + line([[100, 158], [100, 200]], { w: 4 }) + lite('M100 0V200', '#fff3cf', 0.5, 1.6);
  },
  magic() {
    let o = `<rect width="200" height="200" fill="#1c2148"/>` + glow('mg', 146, 46, 90, '#b9c4ff', 0.5) + dots([[20, 24, 1.4], [52, 48], [84, 20], [110, 58, 1.3], [180, 88], [30, 84], [176, 18, 1.4], [70, 78], [186, 60]], '#fff3c4', 'glint') + ell(146, 46, 17, 17, { fill: '#e6e0bd', w: 2.4 });
    o += path('M0 150Q40 116 90 138Q150 112 200 146V200H0Z', { fill: '#141a38', w: 2 }) + path('M20 168V120H34V96H48V120H76V74H100V112H118V88H134V120H164V104H178V168Z', { fill: '#39406e', w: 3 });
    for (const [x, y, w, h] of [[41, 97, 24, 30], [88, 75, 34, 44], [126, 89, 24, 32], [171, 105, 22, 28], [27, 121, 20, 22]]) o += path(`M${x - w / 2} ${y}L${x} ${y - h}L${x + w / 2} ${y}Z`, { fill: '#232850', w: 2.6 }) + lite(`M${x - w / 2 + 2} ${y - 2}L${x} ${y - h + 4}`, '#cdd4ff', 0.5, 1.5);
    o += hatch(22, 122, 154, 44, { op: 0.4 }) + fine('M26 140h12M60 132h14M106 134h12M140 146h14M80 98h10M66 154h10', 0.8, 1.4);
    [[41, 108, 1], [88, 92, 1], [88, 116, 0], [126, 104, 0], [56, 140, 1], [112, 144, 0], [150, 134, 1], [171, 122, 0], [28, 146, 0], [134, 152, 1]].forEach(([x, y, on]) => { o += (on ? `<circle cx="${x}" cy="${y}" r="11" fill="#ffcf5a" opacity=".22"/>` : '') + path(`M${x - 4} ${y + 6}V${y - 3}Q${x} ${y - 9} ${x + 4} ${y - 3}V${y + 6}Z`, { fill: on ? '#ffcf5a' : '#10132a', w: 1.6 }); });
    o += path('M-6 176Q60 150 110 170Q160 154 206 172V206H-6Z', { fill: '#0f1430', w: 2.6 });
    // 지팡이 끝의 빛
    return o + line([[-4, 204], [66, 158]], { w: 8 }) + line([[-2, 203], [64, 160]], { w: 4, stroke: '#8a5a34' }) + glow('mw', 70, 154, 34, '#ffe9a8', 0.85) + `<g class="glint"><path d="M70 136Q71 153 88 154Q71 155 70 172Q69 155 52 154Q69 153 70 136Z" fill="#fff6cf"/><path d="M96 134q.500 5.500 6 6q-5.500 .500-6 6q-.500-5.500-6-6q5.500-.500 6-6zM52 130q.500 4.500 5 5q-4.500 .500-5 5q-.500-4.500-5-5q4.500-.500 5-5z" fill="#ffe9a8"/></g>`;
  },
  bakery() {
    let o = `<rect width="200" height="200" fill="#f2c98a"/>`, d = '';
    for (let x = 0; x < 10; x += 2) d += `<rect x="${x * 20}" width="20" height="200" fill="#f8dca8"/>`;
    o += d + glow('bk', 100, 90, 110, '#fff6dc', 0.8) + path('M-4 150H204V206H-4Z', { fill: '#b9743c', w: 3 }) + lite('M0 155H200', '#ffe9c0', 0.7, 2) + fine('M10 166q50 6 90 0M120 178q40-5 74 1M16 188q40 4 70 0', 0.5, 1.6);
    // 차양
    for (let i = 0; i < 7; i++) o += path(`M${i * 30 - 6} -4H${i * 30 + 24}V24Q${i * 30 + 9} 40 ${i * 30 - 6} 24Z`, { fill: i % 2 ? '#fff4dc' : '#d9583f', w: 2.6 });
    o += art.shadow(100, 160, 62, 7, 0.3) + path('M40 156Q100 170 160 156L166 150H34Z', { fill: '#fff8ea', w: 2.6 }) + rect(52, 112, 96, 40, { fill: '#c98a4e', w: 3 }) + path('M50 116Q54 100 100 100Q146 100 150 116Q148 130 138 122Q132 138 122 124Q114 140 104 125Q94 138 86 124Q76 138 70 123Q58 132 50 116Z', { fill: '#fff2dc', w: 2.8 });
    o += rect(68, 76, 64, 28, { fill: '#e79a9a', w: 2.8 }) + path('M66 80Q70 66 100 66Q130 66 134 80Q130 92 122 85Q114 98 106 87Q98 98 90 86Q82 96 76 86Q68 90 66 80Z', { fill: '#fff2dc', w: 2.6 });
    for (const [x, y] of [[78, 68], [122, 68], [60, 106], [140, 106], [100, 102]]) o += ell(x, y, 6, 6, { fill: '#c0392b', w: 2 }) + lite(`M${x - 3} ${y - 2}q1-2 3-2`, '#fff', 0.9, 1.6);
    o += rect(97, 46, 6, 20, { fill: '#9fd0c4', w: 1.8 }) + `<g class="flick">${path('M100 44Q93 36 100 27Q107 36 100 44Z', { fill: '#ffb347', w: 1.8 })}</g>` + fine('M58 142h12M80 146h14M112 143h12M134 146h8', 0.5, 1.6);
    const cookie = (x, y, r) => ell(x, y, r, r * 0.86, { fill: '#d99a52', w: 2.4 }) + `<g fill="#5a3222"><circle cx="${x - r * 0.4}" cy="${y - r * 0.2}" r="2.200"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.35}" r="2.200"/><circle cx="${x + r * 0.1}" cy="${y + r * 0.35}" r="2.200"/></g>`;
    return o + cookie(24, 168, 15) + cookie(46, 178, 13) + cookie(174, 172, 15);
  },
  train() {
    let o = `<rect width="200" height="200" fill="#26304a"/>` + glow('tr', 40, 40, 90, '#d9d4b4', 0.45) + ell(40, 40, 15, 15, { fill: '#e0dabb', w: 2.2 }) + dots([[84, 22, 1.2], [120, 44], [160, 18, 1.2], [182, 56], [104, 68], [14, 78]], '#fff3cf', 'glint');
    o += path('M0 116Q36 84 74 108Q120 70 160 102Q184 90 204 104V206H0Z', fill('#1b2338')) + path('M0 142Q60 124 110 134Q160 122 204 136V206H0Z', fill('#141a2a'));
    // 굽이져 다가오는 기차
    const car = (x, y, w, h) => { let c = rect(x, y, w, h, { fill: '#6d2d33', w: 2.8 }) + rect(x - 2, y - 6, w + 4, 8, { fill: '#2b2124', w: 2.4 }) + lite(`M${x + 2} ${y + 4}H${x + w - 2}M${x + 2} ${y + h - 5}H${x + w - 2}`, '#e6c67a', 0.7, 1.6); for (let i = 0; i < 2; i++) c += rect(x + 5 + i * (w / 2 - 1), y + 9, w / 2 - 9, h * 0.38, { fill: '#ffcf7a', w: 2 }); return c; };
    o += car(4, 118, 36, 32) + car(42, 114, 40, 38) + path('M82 104H112V156H82Z', { fill: '#33282a', w: 3 });
    o += path('M94 160V92Q96 62 136 60Q176 62 178 92V160Z', { fill: '#3f4a5c', w: 3.6 }) + ell(136, 104, 32, 32, { fill: '#2b3342', w: 3 }) + ell(136, 104, 24, 24, { fill: '#38435a', w: 2 }) + studs([...Array(10)].map((_, i) => [136 + Math.cos(i * 0.6283) * 28, 104 + Math.sin(i * 0.6283) * 28]), 1.8, '#c9b27a') + `<path d="M136 104L40 200H232Z" fill="#ffe2a8" opacity=".16"/>` + glow('th', 136, 104, 56, '#ffe2a8', 0.9) + ell(136, 104, 12, 12, { fill: '#fff3cf', w: 2.6 });
    o += rect(126, 36, 20, 28, { fill: '#2b2124', w: 3 }) + rect(121, 30, 30, 9, { fill: '#6d2d33', w: 2.6 }) + `<g class="bob" opacity=".8">${cloud(76, 30, 1.2, '#8d95a8', 0.55)}${cloud(24, 74, 0.9, '#8d95a8', 0.3)}</g>` + lite('M99 156V94Q102 68 134 64', '#cfd8e8', 0.5, 2);
    o += rect(90, 146, 92, 12, { fill: '#8a2f2c', w: 3 }) + path('M92 158L82 182H190L180 158Z', { fill: '#2b2124', w: 3 }) + fine('M104 160l-5 20M120 160l-3 20M136 160v20M152 160l3 20M168 160l5 20', 1, 2.4) + lite('M94 149H178', '#ffc9b0', 0.6);
    return o + path('M96 184L60 206M176 184L212 206', { w: 5, stroke: '#8d95a8' }) + path('M70 190H200M50 200H220', { w: 5, stroke: '#4a3426' });
  },
  funpark() {
    let o = `<rect width="200" height="200" fill="#182238"/>` + glow('fp', 116, 84, 110, '#c98a5a', 0.38) + dots([[18, 20, 1.2], [44, 52], [30, 92], [184, 22, 1.2], [172, 60], [10, 62]], '#e6e4d0', 'glint');
    o += path('M0 140Q44 112 92 132Q150 108 204 132V206H0Z', fill('#141a2a'));
    // 불이 켜진 관람차
    const X = 122, Y = 74, R = 56, C = ['#a8453c', '#4f7f86', '#c98a3f', '#6d5a86'];
    o += path(`M${X - 34} 164L${X - 4} ${Y}H${X + 4}L${X + 34} 164H${X + 24}L${X} ${Y + 26}L${X - 24} 164Z`, { fill: '#4a526a', w: 2.6 }) + ell(X, Y, R, R, { w: 6 }) + ell(X, Y, R, R, { w: 3, stroke: '#7b86a8' }) + ell(X, Y, R - 12, R - 12, { w: 1.6, stroke: '#59627c' });
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2, x = X + Math.cos(a) * R, y = Y + Math.sin(a) * R; o += line([[X, Y], [x, y]], { w: 1.8, stroke: '#7b86a8' }) + path(`M${x - 9} ${y}H${x + 9}L${x + 7} ${y + 13}H${x - 7}Z`, { fill: C[i % 4], w: 2 }) + path(`M${x - 10} ${y}Q${x} ${y - 10} ${x + 10} ${y}Z`, { fill: '#d8c48e', w: 2 }); }
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + 0.4, x = (X + Math.cos(a) * (R - 6)).toFixed(1), y = (Y + Math.sin(a) * (R - 6)).toFixed(1); o += `<g class="lit l${i % 4}"><circle cx="${x}" cy="${y}" r="6" fill="#ffd98a" opacity=".3"/><circle cx="${x}" cy="${y}" r="2.200" fill="#fff3cf"/></g>`; }
    o += ell(X, Y, 8, 8, { fill: '#6b5733', w: 2.2 });
    // 앞쪽의 천막
    for (let i = 0; i < 6; i++) o += path(`M50 92Q${(50 + 2 + i * 16) / 2 + 2} 118 ${2 + i * 16} 140H${18 + i * 16}Q${(50 + 18 + i * 16) / 2 + 2} 118 50 92Z`, { fill: i % 2 ? '#d5c6a2' : '#9d423a', w: 2 });
    o += rect(8, 150, 84, 40, { fill: '#2a2438', w: 2.4 }) + rect(30, 152, 40, 38, { fill: '#ffcf7a', w: 2, opacity: 0.85 }) + fine('M50 152v38', 0.7, 1.6);
    for (let i = 0; i < 6; i++) o += path(`M${2 + i * 16} 140H${18 + i * 16}V150Q${10 + i * 16} 160 ${2 + i * 16} 150Z`, { fill: i % 2 ? '#39455f' : '#c79a48', w: 1.8 });
    o += line([[50, 92], [50, 78]], { w: 2.4 }) + `<g class="swing" style="transform-origin:50px 78px">${path('M50 76L70 81L50 87Z', { fill: '#a8453c', w: 1.8 })}</g>`;
    o += path('M-6 184Q100 174 206 184V206H-6Z', { fill: '#2c2c3a', w: 2.6 });
    // 늘어진 전구 줄
    o += path('M-4 26Q34 58 74 28', { w: 1.8 });
    [[8, 34], [22, 41], [36, 43], [50, 40], [64, 34]].forEach(([x, y], i) => { o += `<g class="lit l${i % 4}"><circle cx="${x}" cy="${y}" r="7" fill="#ffd98a" opacity=".3"/><circle cx="${x}" cy="${y}" r="3" fill="#fff3cf" stroke="#17110f" stroke-width="1"/></g>`; });
    return o;
  },
};
// 괴도의 금고만 3D 로 그린 그림을 쓴다
COVER.heist = () => '<image href="covers/heist.webp" width="200" height="200"/>';
COVER.club = () => '<image href="covers/club.webp" width="200" height="200"/>';
COVER.orbit = () => '<image href="covers/orbit.webp" width="200" height="200"/>';
COVER['test-mansion'] = COVER.mansion;
let n = 0;
/** 표지 그림. 같은 표지를 여러 번 그려도 빛 번짐의 이름이 겹치지 않게 한다 */
export const cover = (id) => { n++; return `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${art.defsVol()}</defs>${(COVER[id] || COVER.mansion)().replaceAll('cv-', `cv${n}-`)}</svg>`; };
