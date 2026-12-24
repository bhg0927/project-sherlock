// 테스트 시나리오 "멈춘 저택" — 내용이 공개된 연습용입니다. 정답은 방마다 무작위로 바뀝니다.
export default ({ art, rng }) => {
  const { rect, poly, line, path, ell, hatch, hot, text, g, glow, grad, room, vignette, closeup, paper, lines, keypad, symbol, INK } = art;
  const NAME = { A: '서재', B: '식당', C: '온실', D: '침실' };
  const IDS = ['A', 'B', 'C', 'D'];
  const COLOR = { red: ['붉은색', '#a8322c'], amber: ['호박색', '#d5962f'], green: ['초록색', '#4d7f4c'], blue: ['푸른색', '#41698f'] };
  const GLASS = ['green', 'red', 'blue', 'amber'];
  const TONE = { moon: 392, bird: 523, fish: 440, leaf: 659 };
  const windowMs = (load) => (load > 1 ? 15000 * load : 6000);

  // ── 공통 부품 ─────────────────────────────
  const door = (v, x) => {
    const lit = v.s.stage === 3;
    let o = rect(x - 8, 196, 90, 242, { fill: '#2a1c17', w: 3 }) + rect(x, 204, 74, 234, { fill: '#4b3024' });
    o += rect(x + 9, 216, 56, 86, { fill: '#3f281e' }) + rect(x + 9, 316, 56, 104, { fill: '#3f281e' }) + hatch(x + 2, 206, 70, 228, { gap: 9, op: 0.3, slant: 0.1 });
    o += rect(x + 24, 246, 27, 36, { fill: '#26211f' }) + rect(x + 28, 250, 19, 8, { fill: lit ? '#8dffa0' : '#111', w: 1 });
    for (let i = 0; i < 6; i++) o += `<circle cx="${x + 31 + (i % 3) * 6.5}" cy="${265 + Math.floor(i / 3) * 8}" r="2" fill="#98866a"/>`;
    return hot('door', o + `<circle cx="${x + 62}" cy="322" r="5" fill="#b08d4a" stroke="${INK}" stroke-width="2"/>`);
  };
  const lever = (v, x) => {
    if (v.s.stage < 4) return '';
    const down = v.now - (v.s.lev[v.st] || 0) < windowMs(v.load) || v.s.done;
    return hot('lever', rect(x, 236, 34, 74, { fill: '#55504c', w: 2.6 }) + hatch(x, 238, 32, 70, { op: 0.3 }) + rect(x + 13, 246, 8, 54, { fill: '#0d0b0b', w: 1.5 })
      + `<g class="slide" style="transform:translateY(${down ? 36 : 0}px)">${line([[x + 17, 262], [x + 17, 246]], { w: 6, stroke: '#888' })}${ell(x + 17, 246, 12, 9, { fill: '#b3271f' })}</g>`, [x - 10, 222, 54, 104]);
  };
  const mark = (v, x, y, rot = 0) => (v.s.stage === 3 ? `<g transform="rotate(${rot} ${x} ${y})" class="glowmark">${text(x, y + 16, v.s.digits[v.st], { 'font-size': 48, fill: '#9dffc4', 'font-weight': 700 })}${line([[x - 20, y + 25], [x + 21, y + 23]], { stroke: '#9dffc4', w: 2 })}</g>` : '');
  const rain = (x, y, w, h) => { let o = ''; for (let i = 0; i < 9; i++) o += `<path class="rain" style="animation-delay:${-i * 0.17}s" d="M${x + 6 + (i * (w - 10)) / 9} ${y + ((i * 37) % (h - 24))}l-4 22" stroke="#b9cbd6" stroke-width="1.2" opacity=".55"/>`; return o; };

  // ── 서재 ─────────────────────────────────
  const hands = (cx, cy, r, h, m) => {
    const p = (a, l) => [cx + Math.sin(a) * l, cy - Math.cos(a) * l];
    return line([[cx, cy], p((h * Math.PI) / 6, r * 0.52)], { w: r * 0.09, j: 0 }) + line([[cx, cy], p((m * Math.PI) / 6, r * 0.8)], { w: r * 0.05, j: 0 }) + `<circle cx="${cx}" cy="${cy}" r="${r * 0.07}" fill="${INK}"/>`;
  };
  const mothMan = (gone) => {
    let o = rect(128, 76, 104, 134, { fill: '#8a6a34', w: 3 }) + rect(138, 86, 84, 114, { fill: '#2b3230' }) + hatch(140, 88, 80, 110, { op: 0.4, gap: 7 });
    if (!gone) {
      o += path('M146 200Q150 164 180 162Q210 164 214 200Z', { fill: '#1b1a1f' }) + poly([[172, 164], [180, 186], [188, 164]], { fill: '#c9bfa8' }) + poly([[174, 168], [186, 168], [180, 173]], { fill: '#7b2622' });
      o += path('M168 112Q158 96 148 98M192 112Q202 96 212 98', { w: 2 }) + path('M150 99l3 6M156 98l3 6M210 99l-3 6M204 98l-3 6', { w: 1.4 });
      o += ell(180, 136, 21, 27, { fill: '#a5977c' }) + hatch(164, 146, 32, 16, { op: 0.4, gap: 4 }) + ell(170, 131, 8, 10, { fill: '#14100f' }) + ell(190, 131, 8, 10, { fill: '#14100f' });
      o += `<g class="eyes"><circle cx="171" cy="129" r="2.2" fill="#e9d9a6"/><circle cx="191" cy="129" r="2.2" fill="#e9d9a6"/></g>` + path('M176 152Q180 162 184 152', { w: 2 });
    } else o += path('M154 200Q158 176 180 172Q204 176 208 200', { fill: 'none', stroke: '#0006' });
    return hot('portrait', o);
  };
  const study = (v) => {
    const { s } = v, open = s.stage > 1;
    let o = room({ wall: '#4b5140', wall2: '#5e654d', wains: '#33251d', floor: '#4a3426' });
    o += glow('gl1', 262, 200, 150, '#e8b25c', 0.42);
    // 괘종시계
    let c = poly([[20, 128], [62, 84], [104, 128]], { fill: '#4c2d1d', w: 3 }) + rect(24, 126, 76, 88, { fill: '#5a3522', w: 3 }) + rect(32, 212, 60, 180, { fill: '#4c2d1d', w: 3 }) + rect(20, 390, 84, 54, { fill: '#5a3522', w: 3 }) + hatch(24, 392, 76, 48, { op: 0.35 });
    c += ell(62, 168, 31, 31, { fill: '#dccfa9' });
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c += `<circle cx="${62 + Math.sin(a) * 25}" cy="${168 - Math.cos(a) * 25}" r="1.4" fill="${INK}"/>`; }
    c += hands(62, 168, 30, s.h, s.m) + rect(42, 226, 40, 150, { fill: '#15100e' });
    c += `<g class="${open ? 'swing' : ''}" style="transform-origin:62px 228px">${line([[62, 228], [62, 330]], { stroke: '#a88643', w: 2.5 })}${ell(62, 338, 13, 13, { fill: '#c39a4b' })}</g>`;
    if (open && !s.key) c += g(symbol('key', 63, 364, 0.62, '#e5c469'), { class: 'glint' });
    o += hot('clock', c);
    o += mothMan(s.stage >= 3);
    // 책장
    let b = rect(126, 226, 150, 214, { fill: '#38241a', w: 3 });
    const cols = ['#6b2f2a', '#3b4f4a', '#80683a', '#46395a', '#2f3e57', '#7a4a2c'];
    for (let r = 0; r < 3; r++) {
      b += rect(133, 233 + r * 68, 136, 62, { fill: '#1a1210' });
      let x = 136;
      for (let i = 0; x < 256; i++) { const w = 9 + ((i * 7 + r * 5) % 8), h = 40 + ((i * 13 + r * 11) % 16); b += rect(x, 294 + r * 68 - h, w, h, { fill: cols[(i * 5 + r * 2) % 6], w: 1.6 }) + line([[x + 2, 300 + r * 68 - h], [x + w - 2, 300 + r * 68 - h]], { stroke: '#c8a55c', w: 1 }); x += w + 1; }
    }
    b += `<g transform="rotate(9 205 340)">${rect(196, 312, 18, 50, { fill: '#c08a2e' })}${ell(205, 334, 5, 5, { fill: '#5a2320', w: 1 })}</g>`;
    if (!s.caseOpen) { b += `<rect x="130" y="230" width="142" height="206" fill="#a7c0b8" opacity=".17"/>`; for (const x of [133, 202]) b += rect(x, 233, 66, 200, { stroke: '#241610', w: 4 }) + line([[x + 14, 300], [x + 44, 250]], { stroke: '#fff5', w: 2 }); b += ell(201, 338, 5, 6, { fill: '#c39a4b' }); }
    else b += poly([[126, 228], [112, 216], [112, 446], [126, 438]], { fill: '#54705f55', w: 3 }) + poly([[276, 228], [290, 216], [290, 446], [276, 438]], { fill: '#54705f55', w: 3 });
    o += hot('case', b);
    // 벽등
    o += hot('sconce', path('M262 182Q262 168 262 160', { w: 4, stroke: '#a88643' }) + poly([[246, 160], [278, 160], [271, 132], [253, 132]], { fill: v.s.stage === 3 ? '#4c4331' : '#efcf83' }), [240, 124, 44, 66]);
    return o + door(v, 306) + lever(v, 290) + mark(v, 180, 146, -7) + vignette();
  };

  // ── 식당 ─────────────────────────────────
  const goblet = (x, y, k, color, ringing) => `<g transform="translate(${x} ${y}) scale(${k})" class="${ringing ? 'ring' : ''}">${path('M-17-40Q-19-6 0-4Q19-6 17-40Z', { fill: '#d6e4e433' })}${path('M-17-27Q-16-6 0-5Q16-6 17-27Z', { fill: COLOR[color][1], w: 1 })}${path('M0-4V20M-13 22Q0 16 13 22Z', { fill: '#d6e4e455' })}${path('M-11-35Q-12-20-8-13', { stroke: '#fff9', w: 2 })}</g>`;
  const dining = (v) => {
    const { s } = v, open = s.stage > 1;
    let o = room({ wall: '#5d2b2b', wall2: '#74393a', wains: '#2c1a18', floor: '#44291e', motif: 'damask' });
    o += glow('gl2', 150, 170, 120, '#8fa9bb', 0.3);
    // 창
    let w = rect(112, 76, 88, 146, { fill: '#33241d', w: 3 }) + rect(120, 84, 72, 130, { fill: '#26343f' });
    w += path('M120 196Q140 176 156 190Q172 172 192 188V214H120Z', { fill: '#151d22' }) + ell(172, 108, 12, 12, { fill: '#c7cdb7', stroke: 'none' });
    if (v.ui.figure > v.now) w += path('M140 214Q138 170 148 166Q140 150 152 146Q164 150 157 166Q168 170 166 214Z', { fill: '#050607' }) + `<circle cx="149" cy="156" r="1.6" fill="#fff"/><circle cx="155" cy="156" r="1.6" fill="#fff"/>`;
    w += rain(120, 84, 72, 130) + rect(153, 84, 5, 130, { fill: '#33241d' }) + rect(120, 146, 72, 5, { fill: '#33241d' });
    w += path('M100 70Q128 130 104 236H94Q92 150 96 70ZM212 70Q184 130 208 236H218Q220 150 216 70Z', { fill: '#7b2f2c' }) + rect(90, 64, 132, 9, { fill: '#9a783c' });
    o += hot('window', w);
    // 찬장
    let k = rect(238, 78, 134, 204, { fill: '#3c241a', w: 3 }) + rect(230, 68, 150, 14, { fill: '#51321f' }) + rect(247, 92, 116, 88, { fill: '#17100e' }) + rect(247, 188, 116, 84, { fill: '#17100e' });
    GLASS.forEach((c, i) => { k += goblet(275 + (i % 2) * 58, 155 + Math.floor(i / 2) * 94, 0.92, c); });
    if (!open) { k += `<rect x="245" y="90" width="120" height="184" fill="#0f0b0a" opacity=".62"/>`; for (const x of [244, 306]) k += rect(x, 90, 60, 184, { w: 5, stroke: '#51321f' }) + path(`M${x + 8} 100L${x + 50} 262M${x + 50} 100L${x + 8} 262`, { stroke: '#51321f', w: 2.5 }); k += ell(306, 182, 8, 9, { fill: '#a98544' }); }
    else k += poly([[238, 80], [222, 68], [222, 294], [238, 280]], { fill: '#51321f' });
    o += hot('cabinet', k);
    o += door(v, 14) + mark(v, 300, 318, 4);
    // 식탁
    o += poly([[96, 392], [392, 392], [392, 560], [70, 560]], { fill: '#cbbd9c', w: 2.6 }) + path('M112 392Q106 470 88 560M170 392Q172 470 160 560M300 392Q308 470 312 560', { stroke: '#8f8166', w: 1.6 }) + hatch(96, 490, 290, 70, { op: 0.2 });
    o += ell(150, 424, 34, 11, { fill: '#e2d8c0' }) + ell(150, 423, 21, 6, { fill: '#bfb498', w: 1.4 }) + line([[196, 414], [192, 436]], { w: 3, stroke: '#77706a' }) + hot('plate', path('M136 419q8-10 16-2q12-4 14 5q-15 8-30-3', { fill: '#5d3a2b' }), [112, 406, 76, 34]);
    if (!s.cover) o += hot('candles', path('M226 432Q222 356 254 336Q264 322 280 322Q300 320 310 336Q344 356 346 432Q330 440 318 430Q300 444 284 432Q264 444 250 430Q238 440 226 432Z', { fill: '#a89c85', w: 2.8 }) + path('M254 344Q246 390 250 428M284 330Q280 380 284 428M312 342Q322 390 318 428', { stroke: '#5f574a', w: 2 }) + hatch(290, 350, 50, 76, { op: 0.3 }));
    else {
      let c = path('M286 436V372M226 372Q286 400 346 372M240 380V366M332 380V366', { stroke: '#a88643', w: 5 }) + path('M264 438Q286 424 308 438Z', { fill: '#a88643' });
      for (let i = 0; i < 9; i++) { const x = 226 + i * 15, hh = candleH(s, i) * 0.26, y = 374 + Math.sin((i / 8) * Math.PI) * 10; c += rect(x - 4, y - hh, 8, hh, { fill: '#e3d8b8', w: 1.4 }) + line([[x, y - hh], [x, y - hh - 5]], { w: 1.4 }); }
      o += hot('candles', c, [214, 326, 144, 114]);
    }
    return o + lever(v, 100) + vignette();
  };
  function candleH(s, i) { return s.candle[i] ? 200 : 70 + ((i * 53) % 90); }
  const candlesUp = (v) => {
    let o = closeup('#6b3a2f', '#1c0f0e') + path('M195 480V400M40 400Q195 446 350 400', { stroke: '#a88643', w: 10 }) + path('M130 506Q195 450 260 506Z', { fill: '#a88643', w: 3 });
    for (let i = 0; i < 9; i++) {
      const x = 39 + i * 39, h = candleH(v.s, i), y = 402 + Math.sin((i / 8) * Math.PI) * 18, fresh = v.s.candle[i];
      o += rect(x - 15, y - 6, 30, 10, { fill: '#a88643' }) + rect(x - 10, y - h, 20, h - 5, { fill: fresh ? '#ede4c8' : '#cbbd96' }) + hatch(x + 1, y - h + 3, 8, h - 10, { op: 0.25, gap: 4 });
      if (fresh) o += line([[x, y - h], [x, y - h - 13]], { w: 2.6, stroke: '#f6f0dd' });
      else o += path(`M${x - 11} ${y - h}q-2 24 2 34q5-3 4-22q3 40 8 40q4-12 1-40q5 22 8 12v-24z`, { fill: '#ddd1ae', w: 1.6 }) + line([[x, y - h], [x + 3, y - h - 12]], { w: 3.4, stroke: '#0b0807' });
    }
    return hot('candleclose', o);
  };
  const glasses = (v) => {
    let o = closeup('#57382a', '#150d0c') + rect(-6, 372, 402, 26, { fill: '#51321f', w: 3 }) + rect(-6, 398, 402, 170, { fill: '#38231a' }) + hatch(0, 400, 390, 150, { op: 0.35 });
    GLASS.forEach((c, i) => { o += hot(`glass:${c}`, goblet(56 + i * 93, 322, 2.25, c, v.ui.ring === c && v.ui.ringT > v.now), [12 + i * 93, 210, 90, 172], { cls: 'press' }); });
    const e = v.ui.seq || [];
    for (let i = 0; i < 5; i++) o += ell(107 + i * 44, 148, 13, 13, { fill: e[i] ? COLOR[e[i]][1] : '#0e0a09' });
    return o + text(195, 100, '유리잔 다섯 번', { fill: '#d8c8a5', 'font-size': 20 }) + (e.length ? hot('glassreset', text(195, 470, '처음부터 다시', { fill: '#cbb893', 'font-size': 18 }), [110, 440, 170, 50]) : '');
  };

  // ── 온실 ─────────────────────────────────
  const plant = (x, y, k, c = '#466744') => { let o = ''; for (let i = -3; i <= 3; i++) o += path(`M${x} ${y}Q${x + i * 9 * k} ${y - 44 * k} ${x + i * 20 * k} ${y - (58 - Math.abs(i) * 11) * k}Q${x + i * 15 * k + 7} ${y - 30 * k} ${x + 3} ${y}`, { fill: c, w: 1.8 }); return o + poly([[x - 19 * k, y - 4], [x + 19 * k, y - 4], [x + 14 * k, y + 28 * k], [x - 14 * k, y + 28 * k]], { fill: '#8d4f35' }) + hatch(x, y, 14 * k, 24 * k, { op: 0.35, gap: 4 }); };
  const green = (v) => {
    const { s } = v;
    let o = room({ wall: '#2c4644', wall2: '#37534f', wains: '#28352f', floor: '#4a544b', motif: 'stripe' });
    o += rect(-6, 24, 402, 314, { fill: '#243c42' }) + path('M0 250Q40 190 76 240Q120 170 168 236Q214 190 252 240Q310 180 392 246V338H0Z', { fill: '#152a29', stroke: 'none' });
    o += rain(0, 40, 390, 290);
    for (let x = 0; x <= 390; x += 65) o += line([[x, 24], [x, 338]], { stroke: '#53695e', w: 5 });
    for (const y of [120, 226]) o += line([[0, y], [390, y]], { stroke: '#53695e', w: 4 });
    if (s.lamp && s.stage !== 3) o += glow('gl3', 160, 150, 210, '#f3dd96', 0.45);
    // 배관
    o += hot('pipe', path('M-4 52H296V190', { stroke: INK, w: 15 }) + path('M-4 52H296V190', { stroke: '#8a5c3e', w: 10 }) + rect(180, 41, 16, 22, { fill: '#a4714c' }) + rect(284, 120, 24, 14, { fill: '#a4714c' }), [0, 34, 310, 34]);
    if (s.stage > 1) o += `<g pointer-events="none"><path class="drop" d="M188 66q-5 9 0 11q5-2 0-11" fill="#a9d3e2"/><path class="drop" style="animation-delay:.7s" d="M194 66q-5 9 0 11q5-2 0-11" fill="#a9d3e2"/></g>`;
    // 새장
    const empty = s.stage >= 3;
    let c = line([[62, 24], [62, 92]], { stroke: '#a88643', w: 2.5 }) + path('M28 200V130Q30 92 62 92Q94 92 96 130V200Z', { fill: '#0003', stroke: '#b8974f', w: 3 });
    if (!empty) c += `<g class="bob">${path('M46 176Q42 150 62 146Q66 134 78 142L86 148L77 150Q80 170 62 178L48 192Z', { fill: '#cfa03c' })}<circle cx="73" cy="145" r="2" fill="${INK}"/></g>`;
    for (let i = 1; i < 6; i++) c += path(`M${28 + i * 11.3} 200V${i % 5 === 1 || i === 5 ? 108 : 98}`, { stroke: '#b8974f', w: 1.6 });
    if (empty) c += poly([[78, 150], [108, 144], [108, 196], [78, 196]], { stroke: '#b8974f', w: 2 });
    o += hot('cage', c + rect(24, 198, 76, 10, { fill: '#a88643' }), [18, 86, 90, 126]);
    // 등
    o += hot('lamp', line([[160, 24], [160, 92]], { w: 2 }) + poly([[130, 116], [190, 116], [174, 90], [146, 90]], { fill: '#3f5b4a' }) + ell(160, 118, 10, 7, { fill: s.lamp && s.stage !== 3 ? '#fff0b8' : '#5b5a4e' }) + line([[180, 116], [180, 158]], { w: 1.8, stroke: '#cbb893' }) + ell(180, 162, 5, 6, { fill: '#cbb893' }), [128, 86, 70, 92]);
    o += mark(v, 230, 278, 8) + door(v, 306);
    o += plant(42, 398, 1.25) + plant(262, 402, 0.95, '#5b7a3f');
    // 화단
    let f = ell(144, 462, 122, 44, { fill: '#6d6a5e', w: 3 }) + ell(144, 456, 108, 36, { fill: '#2f2119' });
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, x = 144 + Math.sin(a) * 88, y = 452 - Math.cos(a) * 25; f += line([[x, y + 8], [x, y - 6]], { stroke: '#4d7545', w: 2.5 }) + (i === s.min ? ell(x, y - 8, 4, 7, { fill: '#8d6a93' }) : ell(x, y - 8, 9, 6, { fill: '#d6b9c9' })); }
    if (!s.lamp) f += `<ellipse cx="144" cy="458" rx="124" ry="50" fill="#070b0b" opacity=".83"/>`;
    o += hot('flowers', f);
    // 바닥 타일
    o += hot('tile', poly([[284, 470], [360, 470], [376, 524], [282, 524]], { fill: s.mud >= 3 ? '#a9b3a0' : '#4b3b2b', w: 2.6 }) + (s.mud >= 3 ? symbol(s.syms[2], 308, 497, 0.5) + symbol(s.syms[3], 344, 497, 0.5) : path('M290 492q18-12 32 2t40-3M294 512q22-8 60 0', { stroke: '#2f2318' })));
    return o + lever(v, 262) + vignette();
  };
  const flowerUp = (v) => {
    let o = closeup('#4a5a44', '#101712') + ell(195, 270, 180, 180, { fill: '#77736a', w: 4 }) + ell(195, 270, 158, 158, { fill: '#33241a', w: 3 }) + hatch(80, 160, 230, 220, { op: 0.35, gap: 12 });
    o += poly([[172, 74], [218, 74], [212, 112], [178, 112]], { fill: '#a29c8c' }) + text(195, 101, 'XII', { 'font-size': 23, 'font-weight': 700 });
    o += ell(195, 270, 30, 30, { fill: '#77736a' }) + symbol('moon', 195, 270, 0.8, '#4a463e');
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, x = 195 + Math.sin(a) * 118, y = 270 - Math.cos(a) * 118;
      let p = path('M0 6Q-24 26-28 8Q-12 0 0 6Q24 26 28 8Q12 0 0 6', { fill: '#4d7545', w: 1.6 });
      if (i === v.s.min) p += path('M0-25Q-13-6-6 8Q0 13 6 8Q13-6 0-25ZM0-23Q3-8 0 9', { fill: '#7d5a85' });
      else { for (let q = 0; q < 6; q++) p += path('M0 0Q-10-13 0-24Q10-13 0 0', { fill: '#dcbccc', w: 1.6, transform: `rotate(${q * 60 + i * 9})` }); p += ell(0, 0, 6, 6, { fill: '#d5962f', w: 1.6 }); }
      o += `<g transform="translate(${x} ${y})">${p}</g>`;
    }
    return hot('flowerclose', o);
  };
  const legend = (s, a, y0, ink = INK) => [0, 1].map((i) => { const n = s.syms[a + i], y = y0 + i * 118; return symbol(n, 128, y, 1.35, ink) + line([[174, y], [212, y]], { w: 3, stroke: ink }) + path(`M204 ${y - 7}l10 7l-10 7`, { w: 3, stroke: ink }) + ell(258, y, 27, 27, { fill: COLOR[s.map[n]][1], w: 2.6 }) + text(258, y + 48, COLOR[s.map[n]][0], { 'font-size': 16, fill: ink }); }).join('');
  const tileUp = (v) => {
    const left = 3 - v.s.mud;
    let o = closeup('#5a6357', '#141a17') + rect(50, 110, 290, 310, { fill: '#a9b3a0', w: 4 }) + rect(64, 124, 262, 282, { stroke: '#6d7a6a', w: 3 }) + legend(v.s, 2, 188);
    if (left > 0) { o += `<g class="mud" style="opacity:${[0, 0.9, 0.965, 1][left]}">${path('M46 112Q120 92 200 108Q290 96 346 116Q352 220 342 300Q352 390 338 424Q240 434 170 420Q90 436 50 418Q36 300 48 220Z', { fill: '#3d2d20', w: 3 })}${path('M80 170q50-20 90 5t110-6M76 260q70-24 120 4t110-8M84 350q40-20 110 2t100-6', { stroke: '#221710', w: 4 })}</g>`; }
    return hot('wipe', o);
  };

  // ── 침실 ─────────────────────────────────
  const bedroom = (v) => {
    const { s } = v;
    let o = room({ wall: '#3c4360', wall2: '#4c5474', wains: '#262338', floor: '#3b3040', motif: 'stripe' });
    o += glow('gl4', 142, 296, 130, '#e8b25c', 0.4);
    // 거울
    let m = ell(158, 154, 47, 70, { fill: '#97763a', w: 3 }) + ell(158, 154, 38, 60, { fill: '#69808a' });
    m += path('M130 208Q134 182 158 180Q182 182 186 208Q160 220 130 208Z', { fill: '#22222c' }) + ell(158, 156, 15, 21, { fill: s.stage >= 3 ? '#0d0d11' : '#b8a68e' });
    if (s.stage < 3) m += line([[150, 153], [155, 153]], { w: 2 }) + line([[161, 153], [166, 153]], { w: 2 });
    else m += `<circle cx="152" cy="152" r="2.4" fill="#e9d9a6"/><circle cx="164" cy="152" r="2.4" fill="#e9d9a6"/>` + path('M150 134Q144 116 134 116M166 134Q172 116 182 116', { w: 2 });
    o += hot('mirror', m + path('M132 130L150 104M130 146L160 104', { stroke: '#fff4', w: 3 }));
    // 침대
    let b = path('M372 440V214Q330 180 288 214V300', { fill: '#4d2f25', w: 3 }) + rect(228, 330, 168, 74, { fill: '#cabfa9', w: 2.6 }) + path('M222 352Q250 336 392 344V430H226Z', { fill: '#5a3a57', w: 2.8 }) + hatch(230, 390, 160, 40, { op: 0.35 }) + path('M250 350Q246 390 254 428M300 346Q296 390 304 428M348 346Q344 390 350 428', { stroke: '#3b2439', w: 2 });
    b += rect(218, 312, 12, 130, { fill: '#4d2f25' }) + ell(224, 308, 9, 9, { fill: '#6b4433' });
    o += hot('bed', b);
    o += hot('pillow', `<g class="slide" style="transform:${s.pillow ? 'translate(8px,-14px) rotate(4deg)' : 'none'};transform-origin:340px 330px">${path('M296 338Q290 306 304 304Q340 296 378 304Q386 318 380 342Q340 350 296 338Z', { fill: '#e2dac6', w: 2.6 })}</g>` + (s.stage >= 3 ? poly([[300, 336], [342, 332], [346, 350], [302, 354]], { fill: '#d9c9a3' }) : ''), [288, 296, 98, 62]);
    o += hot('doll', ell(254, 322, 13, 13, { fill: '#d8c4a5' }) + path('M240 352Q244 332 254 334Q266 332 268 352Z', { fill: '#7b2f2c' }) + path('M242 316Q252 300 267 316', { fill: '#2b1a14' }) + `<circle cx="250" cy="323" r="2" fill="${INK}"/>` + path('M256 321l5 5M261 321l-5 5', { w: 1.6 }), [236, 302, 36, 54]);
    // 협탁, 등, 오르골
    let n = rect(108, 330, 92, 110, { fill: '#5c3a2b', w: 3 }) + rect(102, 324, 104, 10, { fill: '#6b4433' }) + hatch(112, 390, 84, 46, { op: 0.35 });
    n += `<g class="slide" style="transform:translateY(${s.drawer ? 9 : 0}px)">${s.drawer ? rect(118, 338, 72, 12, { fill: '#130d0b' }) + poly([[126, 350], [130, 336], [180, 338], [182, 350]], { fill: '#d9c9a3', w: 1.6 }) : ''}${rect(116, 348, 76, 30, { fill: '#6b4433' })}${ell(154, 363, 5, 5, { fill: '#c39a4b' })}</g>`;
    o += hot('drawer', n);
    o += hot('sconce', path('M126 324V300', { stroke: '#a88643', w: 4 }) + poly([[110, 302], [142, 302], [134, 272], [118, 272]], { fill: s.stage === 3 ? '#4c4331' : '#efcf83' }), [104, 266, 42, 58]);
    o += hot('music', (s.stage > 1 ? poly([[154, 300], [198, 300], [194, 274], [158, 274]], { fill: '#6d2d3c' }) + `<g class="bob">${ell(176, 288, 4, 9, { fill: '#e9ddc4', w: 1.4 })}</g>` : '') + rect(152, 300, 48, 24, { fill: '#8a3c4c' }) + line([[156, 312], [196, 312]], { stroke: '#d3ad5a', w: 2 }) + path('M200 312h8v-7', { w: 3, stroke: '#a88643' }), [148, 270, 64, 56]);
    return o + door(v, 14) + mark(v, 254, 254, -5) + lever(v, 100) + vignette();
  };
  const letterUp = () => closeup('#4b4055', '#14101b') + paper(48, 96, 294, 340) + lines(195, 158, ['시계는 그 아이가', '사라진 순간에 멈췄다.', '', '짧은 바늘은 식당에서', '한 번도 타지 않은 초의 수,', '긴 바늘은 온실에서', '홀로 잠든 꽃의 자리.', '', '태엽을 감아 시간을 돌려줘.'], { lh: 29 });
  const diaryUp = (v) => closeup('#322b3d', '#0c0911') + paper(44, 90, 302, 370) + lines(195, 142, ['그날 밤, 아이의 발자국은', '이 순서로 이어졌다.'], { lh: 28 })
    + v.s.order.map((id, i) => text(195, 226 + i * 50, NAME[id], { 'font-size': 26, 'font-weight': 700 }) + (i < 3 ? path(`M195 ${236 + i * 50}v13m-5-5l5 6l5-6`, { w: 2 }) : '')).join('') + lines(195, 428, ['어둠 속에서만 보이는 것이 있다.'], { 'font-size': 16 });
  const musicUp = (v) => {
    const i = Math.floor((v.now - (v.ui.playT || 0)) / 1100), on = i >= 0 && i < 5;
    let o = closeup('#5a3644', '#160c12') + poly([[70, 300], [320, 300], [296, 104], [94, 104]], { fill: '#6d2d3c', w: 4 }) + poly([[92, 286], [298, 286], [280, 120], [110, 120]], { fill: '#2e151d', w: 3 });
    o += rect(58, 298, 274, 134, { fill: '#8a3c4c', w: 4 }) + hatch(62, 380, 266, 48, { op: 0.4 }) + rect(74, 314, 242, 100, { stroke: '#d3ad5a', w: 2.5 });
    if (on) o += `<g class="pop p${i}">${symbol(v.s.seq[i], 195, 206, 2.3, '#ecd9a0')}</g>`;
    else o += text(195, 210, '♪', { 'font-size': 44, fill: '#7a5360' });
    for (let q = 0; q < 5; q++) o += `<circle cx="${151 + q * 22}" cy="338" r="6" fill="${on && q <= i ? '#ecd9a0' : '#3f1b25'}" stroke="${INK}" stroke-width="2"/>`;
    return o + hot('crank', rect(138, 358, 114, 42, { fill: '#c39a4b' }) + text(195, 385, '태엽 감기', { 'font-size': 19, 'font-weight': 700 }), null, { cls: 'press' });
  };
  const clockUp = (v) => {
    const h = v.ui.h ?? v.s.h, m = v.ui.m ?? v.s.m, cx = 195, cy = 226, fixed = v.s.stage > 1;
    let o = closeup('#5a452f', '#17100c') + ell(cx, cy, 168, 168, { fill: '#5a3522', w: 5 }) + ell(cx, cy, 148, 148, { fill: '#dccfa9', w: 3 }) + hatch(120, 300, 150, 56, { op: 0.14 });
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = (i * Math.PI) / 6; o += text(cx + Math.sin(a) * 122, cy - Math.cos(a) * 122 + 8, t, { 'font-size': 23, 'font-weight': 700 }); });
    const hand = (name, k, l, w) => { const a = (k * Math.PI) / 6, x = cx + Math.sin(a) * l, y = cy - Math.cos(a) * l; return `<g data-d="${name}" class="hot"><line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#000" stroke-opacity="0" stroke-width="42" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${w * 1.2}" fill="${name === 'hour' ? '#7b2622' : INK}" stroke="${INK}" stroke-width="2"/></g>`; };
    // 겹쳤을 때 짧은 바늘을 잡을 수 있도록 위에 둔다
    o += hand('minute', m, 104, 6) + hand('hour', h, 66, 11) + `<circle cx="${cx}" cy="${cy}" r="11" fill="#97763a" stroke="${INK}" stroke-width="3"/>`;
    if (!fixed) o += hot('wind', rect(118, 424, 154, 54, { fill: '#c39a4b', w: 3 }) + text(195, 458, '태엽 감기', { 'font-size': 22, 'font-weight': 700 }), null, { cls: 'press' });
    return o + text(195, 512, fixed ? '시계가 다시 가고 있다' : '바늘을 끌어서 돌린다', { fill: '#cbb893', 'font-size': 16 });
  };
  const bookUp = (v) => closeup('#4d4632', '#14110b') + paper(46, 84, 298, 384) + text(195, 128, '잔과 노래에 관하여', { 'font-size': 21, 'font-weight': 700 }) + legend(v.s, 0, 196) + lines(195, 420, ['나머지 절반은', '젖은 땅이 기억한다.'], { lh: 25, 'font-size': 16 });

  const ROOM = { A: study, B: dining, C: green, D: bedroom };
  const CLOSE = { clock: clockUp, book: bookUp, candles: candlesUp, glasses, flowers: flowerUp, tile: tileUp, letter: letterUp, diary: diaryUp, music: musicUp, door: (v) => closeup('#4b3a30', '#120c0a') + keypad(v.ui.code || [], 4, { on: v.s.stage === 3 }) };

  return {
    mood: 'dark',
    stations: IDS.map((id) => ({ id, name: NAME[id] })),
    layout: (n) => [null, [['A', 'B', 'C', 'D']], [['A', 'C'], ['B', 'D']], [['A'], ['B'], ['C', 'D']], [['A'], ['B'], ['C'], ['D']], [['A'], ['B'], ['C'], ['D'], ['B']], [['A'], ['B'], ['C'], ['D'], ['B'], ['C']]][n],
    init(seed) {
      const r = rng(seed), hour = r.int(3, 7);
      let min; do min = r.int(1, 11); while (min === hour);
      const syms = r.shuffle(Object.keys(TONE)), cs = r.shuffle(Object.keys(COLOR)), map = {};
      syms.forEach((n, i) => { map[n] = cs[i]; });
      const seq = r.shuffle(syms); seq.push(r.pick(seq.slice(0, 3)));
      const ds = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), digits = {};
      IDS.forEach((id, i) => { digits[id] = ds[i]; });
      return { stage: 1, hour, min, syms, map, seq, digits, order: r.shuffle(IDS), candle: r.shuffle([...Array(9)].map((_, i) => (i < hour ? 1 : 0))),
        h: 0, m: 0, cover: 0, lamp: 0, drawer: 0, key: 0, caseOpen: 0, mud: 0, pillow: 0, lev: { A: 0, B: 0, C: 0, D: 0 }, done: 0 };
    },
    stage: (s) => s.stage,
    stages: 4,
    dark: (s) => s.stage === 3,
    tint: (s) => (s.stage === 4 ? 'red' : null),
    items: (v) => (v.st === 'A' && v.s.key && !v.s.caseOpen ? ['황동 열쇠'] : []),
    intro: ['폭우를 피해 들어온 낡은 저택.\n눈을 떠 보니, 모두 다른 방에 갇혀 있다.', '문은 잠겨 있고, 저택의 시계는 멈춰 있다.\n벽 너머로 서로의 목소리만 들린다.', '화면은 보여주지 말고, 보이는 것을 말로 설명하세요.\n모든 물건은 눌러볼 수 있습니다.'],
    ending: ['네 개의 레버가 동시에 내려가자, 저택이 긴 숨을 내쉰다.', '문이 열리고 새벽빛이 쏟아진다.\n뒤를 돌아보니 그 자리엔 빈 들판뿐이다.'],
    ambient: (v) => ({ A: ['초상화 쪽에서 날개를 비비는 소리가 난다.', '천장 위로 누군가 천천히 걸어간다.'], B: ['바람도 없는데 커튼이 흔들린다.', '빗소리에 노크 소리가 섞여 있는 것 같다.'], C: ['젖은 흙냄새가 짙어진다.', '잎사귀 사이에서 무언가 움직였다.'], D: ['침대 밑에서 작은 숨소리가 들린다.', '뒷덜미에 찬 바람이 닿는다.'] })[v.st],
    hints: (s) => [null,
      ['네 방에 있는 물건을 모두 눌러 보세요. 덮여 있거나 닫혀 있거나 꺼져 있는 것이 하나씩 있습니다.', '침실의 편지가 서재의 시계를 설명합니다. 식당에서는 초를, 온실에서는 꽃을 살펴보세요.', '심지가 하얀 초의 개수가 시(짧은 바늘), 봉오리로 닫힌 꽃의 위치가 분(긴 바늘)입니다. 맞춘 뒤 태엽을 감으세요.'],
      ['시계가 움직이면서 방마다 달라진 것이 있습니다. 다시 살펴보세요.', '오르골이 보여주는 그림의 순서를, 그림과 색을 짝지은 표로 바꿔야 합니다. 표는 두 방에 절반씩 있습니다.', '서재는 시계에서 열쇠를 꺼내 책장을 열고, 온실은 물이 떨어진 바닥 타일을 닦으세요. 오르골 순서를 색으로 바꿔 식당의 잔을 누르면 됩니다.'],
      ['손가락으로 어둠을 비춰 보세요. 방마다 빛나는 숫자가 하나씩 있습니다.', '숫자의 순서는 침실 베개 밑에 있습니다.', '베개 밑 쪽지의 방 순서대로 각 방의 숫자를 이어서, 아무 방의 문에나 입력하세요.'],
      ['문 옆 벽에서 무언가 튀어나왔습니다.', '레버는 금방 되돌아갑니다. 숫자를 세고 모두 동시에 당기세요.'],
    ][s.stage],

    act(s, a, { now, emit, load }) {
      const all = (text, sfx, fx) => emit({ to: 'all', text, sfx, fx });
      const at = (to, text, sfx, fx) => emit({ to, text, sfx, fx });
      const once = (k) => { if (s[k]) return false; s[k] = 1; return true; };
      switch (a.type) {
        case 'cover': if (once('cover')) at('B', '천을 걷어내자 먼지가 피어오른다. 초가 아홉 개 꽂힌 촛대다.', 'cloth'); break;
        case 'lamp': if (once('lamp')) at('C', '줄을 당기자 등이 켜진다. 둥근 화단이 드러난다.', 'click'); break;
        case 'drawer': if (once('drawer')) at('D', '뻑뻑한 서랍이 열린다. 접힌 편지가 있다.', 'drawer'); break;
        case 'wind':
          if (s.stage !== 1) break;
          s.h = a.data.h; s.m = a.data.m;
          if (s.h !== s.hour || s.m !== s.min) { at('A', '태엽이 헛돈다. 이 시각이 아닌 모양이다.', 'wrong', 'shake'); break; }
          s.stage = 2;
          all('어디선가… 드르륵, 하고 무거운 것이 움직이는 소리가 납니다.', 'rumble', 'quake');
          at('A', '멈췄던 추가 흔들리기 시작한다. 추 뒤에서 무언가 반짝인다.', 'clock');
          at('B', '잠겨 있던 찬장 문이 저절로 열렸다.', 'creak');
          at('C', '차가운 물방울이 머리 위로 떨어진다. 배관이 새고 있다!', 'splash', 'drip');
          at('D', '아무도 건드리지 않은 오르골의 뚜껑이 열렸다.', 'unlock');
          break;
        case 'key': if (s.stage > 1 && once('key')) at('A', '추 뒤에서 황동 열쇠를 꺼냈다.', 'click'); break;
        case 'case': if (s.key && once('caseOpen')) at('A', '열쇠가 맞는다. 유리문이 열렸다.', 'unlock'); break;
        case 'wipe': if (s.stage > 1 && s.mud < 3) { s.mud++; if (s.mud === 3) at('C', '진흙이 씻겨 내려가고, 타일의 그림이 드러났다.', 'splash'); } break;
        case 'glass':
          if (s.stage !== 2) break;
          if (a.data.some((c, i) => c !== s.map[s.seq[i]]) || a.data.length !== 5) { at('B', '잔들이 둔탁하게 울리다 잠잠해진다. 순서가 다른 것 같다.', 'wrong', 'shake'); break; }
          s.stage = 3;
          all('유리잔이 일제히 높은 소리로 울립니다. 그리고 —', 'shatter', 'flash');
          all('저택의 모든 불이 꺼졌습니다.', 'powerdown', 'black');
          at('A', '무언가가 날개를 퍼덕이며 머리 위를 지나갔다. 초상화가 비어 있다.', 'wings');
          at('B', '어둠 속, 식탁 맞은편 의자가 끌리는 소리가 났다.', 'drawer');
          at('C', '새장 문이 열려 있다. 새가 없다.', 'wings');
          at('D', '방금, 베개가 들썩였다.', 'whisper');
          break;
        case 'pillow': if (s.stage >= 3 && once('pillow')) at('D', '베개 밑에 쪽지가 있다.', 'cloth'); break;
        case 'code':
          if (s.stage !== 3) break;
          if (a.data !== s.order.map((id) => s.digits[id]).join('')) { all('쿵! 문 저편에서 무언가가 세게 부딪혔습니다.', 'thud', 'shake'); break; }
          s.stage = 4;
          all('숫자판이 초록빛으로 빛나고, 붉은 비상등이 켜집니다.', 'success', 'flash');
          all('벽이 갈라지며 레버가 튀어나왔습니다. 발소리가 가까워집니다!', 'steps', 'quake');
          break;
        case 'lever': {
          if (s.stage !== 4 || !IDS.includes(a.st)) break;
          s.lev[a.st] = now;
          if (IDS.every((id) => now - s.lev[id] < windowMs(load))) { s.done = 1; all('철컥 — 모든 자물쇠가 풀렸습니다.', 'unlock', 'flash'); } else all(`${NAME[a.st]} 쪽에서 철컹, 레버가 내려가는 소리가 들립니다.`, 'lever');
          break;
        }
      }
    },

    render: (v) => (v.focus && CLOSE[v.focus] ? CLOSE[v.focus](v) : ROOM[v.st](v)),
    // 레버가 되돌아가는 모습처럼 시간에 따라 바뀌는 장면이면 true
    live: (v) => v.s.stage === 4 || v.focus === 'music' || (v.ui.figure || 0) > v.now - 500 || (v.ui.ringT || 0) > v.now - 500,

    drag(name, p, v, api, end) {
      if (v.s.stage > 1) return;
      const k = (Math.round((Math.atan2(p.x - 195, 226 - p.y) * 6) / Math.PI) + 12) % 12, key = name === 'hour' ? 'h' : 'm';
      if ((v.ui[key] ?? v.s[key]) !== k) { v.ui[key] = k; api.sfx('tick'); }
      if (end) api.sfx('click');
    },

    tap(t, v, api) {
      const { s, ui } = v, [n, arg] = t.split(':');
      const say = (x, f) => { api.say(x); if (f) api.sfx(f); };
      switch (n) {
        case 'door':
          if (s.stage < 3) return say('굳게 잠겨 있다. 문에 달린 숫자판에는 전기가 들어오지 않는다.', 'knock');
          if (s.stage === 4) return say('문은 네 개의 자물쇠로 묶여 있다. 레버가 풀어 줄 것이다.', 'thud');
          return api.focus('door');
        case 'k': {
          if (s.stage !== 3) return api.sfx('click');
          const c = (ui.code ||= []);
          if (arg === 'del') c.pop(); else if (arg === 'ok') { if (c.length < 4) return say('네 자리를 모두 입력해야 한다.'); ui.code = []; api.focus(null); return api.act('code', c.join('')); } else if (c.length < 4) c.push(arg);
          return api.sfx('click');
        }
        case 'lever': return api.act('lever');
        case 'sconce': return say(s.stage === 3 ? '불이 켜지지 않는다.' : '등불이 미세하게 떨린다.', 'tap');
        case 'clock': if (s.stage > 1 && !s.key) return api.act('key'); return api.focus('clock');
        case 'wind': api.sfx('creak'); return api.act('wind', { h: ui.h ?? s.h, m: ui.m ?? s.m });
        case 'portrait': return s.stage >= 3 ? say('액자 안에는 아무도 없다. 배경만 남아 있다.', 'whisper') : say('나방의 얼굴을 한 신사. 눈이 나를 따라오는 것 같다.', 'whisper');
        case 'case': if (s.caseOpen) { api.sfx('page'); return api.focus('book'); } if (s.key) return api.act('case'); return say('유리문이 잠겨 있다. 기울어진 노란 책 한 권이 눈에 띈다.', 'click');
        case 'window': ui.figure = v.now + 1300; api.later(1350, () => {}); return say('번개가 치는 순간, 창밖에 누군가 서 있었다.', 'thunder');
        case 'cabinet': return s.stage > 1 ? api.focus('glasses') : say('찬장이 잠겨 있다. 창살 너머로 색색의 유리잔이 보인다.', 'click');
        case 'plate': return say('먹다 만 음식이 아직… 따뜻하다.', 'tap');
        case 'candles': return s.cover ? api.focus('candles') : api.act('cover');
        case 'candleclose': return say('촛대에 꽂힌 초 아홉 개. 그을린 심지도 있고, 하얀 심지도 있다.', 'tap');
        case 'glass': {
          const q = (ui.seq ||= []); ui.ring = arg; ui.ringT = v.now + 350; api.later(400, () => {});
          api.note(TONE[Object.keys(s.map).find((k) => s.map[k] === arg)]);
          if (s.stage !== 2) return undefined;
          q.push(arg);
          if (q.length >= 5) { const send = q.slice(0, 5); api.later(500, () => { ui.seq = []; api.act('glass', send); if (send.every((c, i) => c === s.map[s.seq[i]])) api.focus(null); }); }
          return undefined;
        }
        case 'glassreset': ui.seq = []; return api.sfx('tap');
        case 'pipe': return say(s.stage > 1 ? '이음새에서 물이 새어 바닥으로 흐른다.' : '녹슨 배관. 안에서 물 흐르는 소리가 난다.', s.stage > 1 ? 'drip' : 'tap');
        case 'cage': return s.stage >= 3 ? say('텅 빈 새장. 깃털 하나가 흔들린다.', 'creak') : say('새가 나를 빤히 보며 운다.', 'bird');
        case 'lamp': return s.lamp ? say(s.stage === 3 ? '당겨도 불이 들어오지 않는다.' : '등은 켜 두는 편이 좋겠다.', 'click') : api.act('lamp');
        case 'flowers': return s.lamp ? api.focus('flowers') : say('너무 어두워서 화단이 보이지 않는다.', 'tap');
        case 'flowerclose': return say('둥글게 심은 꽃 열두 송이. 맨 위 돌에 XII라고 새겨져 있다.', 'tap');
        case 'tile': return s.stage > 1 ? api.focus('tile') : say('마른 진흙이 두껍게 굳어 있다. 물이라도 있으면 좋겠는데.', 'tap');
        case 'wipe': if (s.mud < 3) { api.sfx('cloth'); return api.act('wipe'); } return undefined;
        case 'mirror': return s.stage >= 3 ? say('거울 속의 얼굴이 내 얼굴이 아니다.', 'whisper') : say('거울 속의 내가 눈을 감고 있다.', 'tap');
        case 'bed': return say('이불 속은 차갑다. 오래 비어 있던 침대다.', 'cloth');
        case 'doll': return say(s.stage >= 3 ? '인형이 이쪽을 보고 있다. 아까는 벽을 보고 있었는데.' : '한쪽 눈이 꿰매진 인형.', 'tap');
        case 'pillow': if (s.stage < 3) return say('푹 꺼진 베개. 누군가 막 일어난 듯하다.', 'cloth'); if (!s.pillow) return api.act('pillow'); api.sfx('page'); return api.focus('diary');
        case 'drawer': if (!s.drawer) return api.act('drawer'); api.sfx('page'); return api.focus('letter');
        case 'music': return s.stage > 1 ? api.focus('music') : say('오르골 뚜껑이 꿈쩍도 하지 않는다.', 'click');
        case 'crank':
          if (v.now - (ui.playT || 0) < 5600) return undefined;
          ui.playT = v.now + 300; api.sfx('creak');
          return s.seq.forEach((q, i) => api.later(300 + i * 1100, () => api.note(TONE[q])));
      }
      return undefined;
    },

    /** 자동 점검용 정답 경로 */
    walkthrough: (s) => [
      ['B', 'cover'], ['C', 'lamp'], ['D', 'drawer'], ['A', 'wind', { h: s.hour, m: s.min }], ['A', 'key'], ['A', 'case'], ['C', 'wipe'], ['C', 'wipe'], ['C', 'wipe'],
      ['B', 'glass', s.seq.map((q) => s.map[q])], ['D', 'pillow'], ['C', 'code', s.order.map((id) => s.digits[id]).join('')], ...IDS.map((id) => [id, 'lever']),
    ],
  };
};
