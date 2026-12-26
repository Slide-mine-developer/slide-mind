// «Моя жизнь длится 30 секунд»: сцена как функция времени
const { D, caps, env } = TIMING, RW = 40.62, FPS = 30;
const barX = (t) => X0 + (X1 - X0) * clamp(t, 0, LIFE) / LIFE, EXT = 62, CLICK = 36.55;
const IMG = {}; const load = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = ok; i.onerror = () => no(src); i.src = src; IMG[k] = i; });
const p2 = (n) => String(n).padStart(2, '0');
async function ready() {
  const q = [load('logo', 'app/logo.png')]; for (let i = 0; i <= 17; i++) q.push(load('t' + i, `app/type_${p2(i)}.jpg`)); for (let i = 1; i <= 6; i++) q.push(load('s' + i, `app/scroll_${i}.jpg`)); for (let i = 1; i <= 8; i++) q.push(load('p' + i, `app/slide_${i}.jpg`));
  await Promise.all([...q, document.fonts.load('800 60px Sh', 'Абв0:1'), document.fonts.load('600 60px Sh', 'Абв0:1')]);
}
// ---------- Свет: одна жизнь = один день ----------
const SKY = [[0, '#f59aa6', '#ffe2b5'], [4.5, '#86cfe8', '#fff0cc'], [12, '#4bb3e6', '#e6f6e6'], [17.5, '#ffbf47', '#fff0bd'], [22, '#f47a4a', '#ffd08a'], [25.6, '#7a459a', '#f98d6a'], [28.6, '#1d1f55', '#6a4a92'], [30, '#0e1136', '#2c2a62'], [36.5, '#0b0e2d', '#25255a'], [38, '#232a72', '#ff9f86'], [41, '#2b3180', '#ffb08c']];
const key = (K, t, c) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; return mix(K[i][c], K[i + 1][c], inv(K[i][0], K[i + 1][0], t)); };
const nightAt = (t) => inv(25.5, 29, t);
// ---------- Камера ----------
const CAM = [
  { t: -1, d: .1, z: 2.05, x: 'c', dx: 20, y: GY - 150 }, { t: 3.75, d: .75, z: 1, x: 540, y: 1010 }, { t: 5.85, d: .5, z: 1.5, x: 'c', dx: 60, y: GY - 215 }, { t: 8.0, d: .45, z: 1.45, x: 'c', dx: 120, y: GY - 235 },
  { t: 10.2, d: .4, z: 2.15, x: 'c', y: GY - 300 }, { t: 11.85, d: .18, z: 1.3, x: 'c', dx: 105, y: GY - 265 }, { t: 14.6, d: .6, z: 1.8, x: 'c', y: GY - 335 }, { t: 16.2, d: .3, z: 1.45, x: 'c', y: GY - 270 },
  { t: 18.2, d: .35, z: 1.16, x: 'c', y: GY - 285 }, { t: 19.15, d: .45, z: 1.85, x: 'c', dx: 45, y: GY - 335 }, { t: 20.5, d: .35, z: 1.8, x: 'c', dx: 10, y: GY - 255 }, { t: 21.45, d: .3, z: 1.12, x: 'c', y: GY - 300 },
  { t: 23.6, d: .3, z: 1.35, x: 'c', y: GY - 275 }, { t: 24.95, d: .6, z: 1, x: 540, y: 1010 }, { t: 27.05, d: .6, z: 1.55, x: 'c', y: GY - 235 }, { t: 30.7, d: 1.6, z: 1.8, x: 'c', y: GY - 285 },
  { t: 34.3, d: .5, z: 2.0, x: 'c', dx: 20, y: GY - 215 }, { t: 35.9, d: .45, z: 1.7, x: 'c', dx: 60, y: GY - 170 }, { t: 36.8, d: .6, z: 1.95, x: 'c', y: GY - 275 }, { t: 38.45, d: .7, z: .9, x: 556, y: 985 },
];
function camera(cx) {
  const val = (k) => ({ z: k.z, x: (k.x === 'c' ? cx + (k.dx || 0) : k.x), y: k.y }); let i = 0; while (i < CAM.length - 1 && T >= CAM[i + 1].t) i++;
  const b = val(CAM[i]), a = i ? val(CAM[i - 1]) : b, k = eio(inv(CAM[i].t, CAM[i].t + CAM[i].d, T)), c = { z: lerp(a.z, b.z, k) * (1 + .012 * Math.min(3, Math.max(0, T - CAM[i].t))), x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
  let sh = 0; for (const [t, m] of [[.45, 16], [6, 6], [8.12, 6], [11.95, 26], [17.6, 8], [18.3, 14], [22.86, 26], [23.9, 16], [30, 24], [CLICK, 20]]) if (T >= t && T < t + .4) sh += m * (1 - (T - t) / .4);
  c.sx = Math.sin(T * 71) * sh; c.sy = Math.cos(T * 83) * sh; return c;
}
const toS = (c, x, y) => [540 + c.sx + (x - c.x) * c.z, 1010 + c.sy + (y - c.y) * c.z];
// ---------- Позы ----------
const P0 = { la: 72, lr: .92, ra: 72, rr: .92, lean: 0, tilt: 0, lx: 0, ly: 0, brow: 0, worry: 0, smile: .5, eye: 1, happy: 0, jump: 0, dip: 0, squash: 0 };
const POSE = [
  [-1, { la: -55, ra: -55, eye: 1.35, smile: .7 }], [.45, { la: 35, ra: 35, smile: .9 }], [1.0, { la: 40, ra: -35, rr: .8, tilt: -6, smile: .9, brow: .5 }], [2.05, { la: 20, ra: 20, lr: .8, rr: .8, tilt: 7, worry: .4, smile: .1, eye: 1.05 }], [3.3, { la: -15, ra: -15, lr: .8, rr: .8, tilt: -5, smile: .2 }],
  [3.95, { ra: 8, rr: 1, la: 60, lx: .9, tilt: 5, smile: .8, brow: .6 }], [5.1, { ra: -30, rr: 1, la: -30, lr: 1, smile: 1, brow: 1 }], [5.95, { la: -62, ra: -62, eye: 1.3, smile: 1 }], [6.9, { la: 72, ra: -68, lx: .35, smile: 1, brow: .6 }], [7.75, { la: 60, ra: 60, lx: .3 }],
  [8.15, { la: 70, ra: 22, rr: .85, lx: .85, ly: -.05, tilt: 6, smile: .9, brow: .8, eye: .95 }], [9.1, { la: 60, ra: 2, rr: 1, lx: .9, tilt: 9, smile: 1, happy: 1 }], [9.88, { la: -10, ra: -8, rr: .9, lx: .45, ly: -.95, eye: 1.45, smile: -.3, brow: 1 }], [10.15, { la: 45, ra: 20, lx: .6, ly: -.3, eye: 1.35, smile: -.5, worry: .7 }],
  [10.55, { la: 116, ra: 116, lr: .5, rr: .5, eye: 1.4, worry: 1, smile: -.6, ly: .1 }], [11.95, { la: -52, ra: -52, eye: 1.5, worry: 1, smile: -.6, brow: 1, lx: .3 }], [12.65, { la: -74, ra: -74, lr: .98, rr: .98, eye: 1.4, worry: 1, lx: .75, ly: -.2, smile: -.8 }], [13.4, { la: 50, ra: -22, lx: .6, ly: -.45, eye: 1.05, worry: .5 }],
  [14.55, { la: -20, ra: -20, eye: 1.3, worry: 1, smile: -.6 }], [15.2, { la: -76, ra: -76, lr: .98, rr: .98, eye: 1.5, worry: 1, smile: -1 }], [16.25, { la: 70, ra: -78, rr: .95, eye: 1.3, smile: .7, brow: 1 }], [16.5, { la: 128, ra: 128, lr: .7, rr: .7, ly: .8, smile: .6 }], [18.28, { la: -55, ra: -55, smile: 1, happy: 1, brow: 1 }],
  [19.15, { la: 65, ra: -42, rr: .86, lx: .75, ly: -.35, eye: 1.15, smile: .5, brow: .7, tilt: 5 }], [20.55, { la: 65, ra: 104, rr: .74, lx: .5, ly: .8, smile: .9, tilt: 4 }], [21.15, { la: 72, ra: 76, smile: 1, lx: -.4 }], [21.65, { la: 78, ra: 82, smile: -.1, eye: .8 }], [22.82, { la: -76, ra: -76, lr: .93, rr: .93, eye: 1.35, smile: -.7, worry: 1, dip: 16 }],
  [23.86, { la: 70, ra: 118, rr: .6, lean: 32, tilt: -6, eye: .1, worry: 1, smile: -1, dip: 10 }], [25.0, { la: 66, ra: 72, lean: 4, lx: -.9, tilt: -7, smile: .1, worry: .4 }], [26.3, { la: 40, ra: 70, lx: -.9, tilt: -5, smile: .5, worry: .3 }], [27.15, { la: 74, ra: 52, rr: .95, smile: .3, eye: .85 }], [28.2, { la: 74, ra: 52, rr: .95, smile: .2, eye: .85, lx: .4 }],
  [29.05, { la: 74, ra: 52, rr: .95, smile: -.1, lx: .9, ly: .3, eye: 1, worry: .5, brow: .4 }], [30.02, { la: 40, ra: 50, rr: .95, lean: 5, eye: 1.3, lx: .5, smile: -.3, worry: .6 }], [30.75, { la: 76, ra: 52, rr: .95, ly: .6, worry: .6, smile: 0, eye: .7 }], [31.6, { la: 76, ra: 52, rr: .95, worry: .4, smile: .5, eye: .55 }], [32.5, { la: 78, ra: 52, rr: .95, smile: .4, eye: .1, tilt: 6 }],
  [33.52, { la: 78, ra: 52, rr: .95, eye: 1.35, brow: 1, lx: .3, smile: -.1 }], [34.45, { la: 74, ra: 104, rr: .7, ly: .85, lx: .4, brow: .7, smile: .2, eye: 1.1 }], [35.42, { la: 70, ra: -28, rr: .9, lx: .7, ly: -.2, eye: 1.3, smile: .9, brow: 1 }], [36.12, { la: 40, ra: 66, rr: 1, lean: 24, lx: .6, ly: .7, smile: .5 }], [36.7, { la: -40, ra: -45, smile: 1, happy: 1 }],
  [37.1, { la: 74, ra: 6, rr: .8, smile: .8, brow: .4, tilt: 5 }], [38.75, { la: 74, ra: -62, rr: .95, smile: 1, tilt: 4, brow: .5 }],
];
function pose(t) {
  let i = 0; while (i < POSE.length - 1 && t >= POSE[i + 1][0]) i++;
  const b = { ...P0, ...POSE[i][1] }, a = i ? { ...P0, ...POSE[i - 1][1] } : b, k = eob(inv(POSE[i][0], POSE[i][0] + .26, t)), r = {}; for (const q in P0) r[q] = lerp(a[q], b[q], q === 'happy' || q === 'eye' ? clamp(k) : k);
  r.tilt += Math.sin(t * 2.1) * 1.6; r.la += Math.sin(t * 3.1) * 2.5; r.ra += Math.cos(t * 2.7) * 2.5; r.lr = clamp(r.lr, .1, 1); r.rr = clamp(r.rr, .1, 1);
  if (t < .45) { r.jump = lerp(440, 0, eic(inv(0, .45, t))); r.squash = -.12; } else if (t < 1) r.squash = .3 * Math.exp(-(t - .45) * 9) * Math.cos((t - .45) * 26);
  for (const g of [...GROW, 18.3, 36.75]) if (t >= g && t < g + .5) { const q = inv(g, g + .5, t); r.jump += Math.sin(q * Math.PI) * 46; r.squash += -.1 * Math.sin(q * Math.PI * 2); }
  if (t >= 10.55 && t < 11.9) { r.la += Math.sin(t * 40) * 3; r.ra += Math.sin(t * 40) * 3; r.tilt += Math.sin(t * 17) * 4; }
  if ((t >= 12.65 && t < 13.4) || (t >= 15.2 && t < 16.2)) r.tilt += Math.sin(t * 38) * 4;
  if (t >= 22.86 && t < 23.4) r.squash += .2 * Math.exp(-(t - 22.86) * 9);
  if (t >= 38.75) r.ra += Math.sin(t * 13) * 17;
  if (t >= 6.9 && t < 7.7) r.ra += Math.sin(t * 15) * 14;
  return r;
}
const talkAt = (t) => { const f = Math.floor(t * FPS); return t < RW ? (env[f] || 0) * .75 + (env[f - 1] || 0) * .25 : 0; };
// Прошлые «я» на прожитой полоске
function ghosts(k, wave) {
  const G = [[3, 0], [7, 1], [10.6, 2], [17.4, 3], [23, 4]]; ctx.save(); ctx.globalAlpha = k;
  G.forEach(([t, st], i) => { if (!wave && i > 3) return; const q = clamp(k * 6 - i * .55); if (q <= 0) return; const P = { ...P0, smile: 1, lx: wave ? 0 : .8, la: 70, ra: wave ? -62 + Math.sin(T * 13 + i) * 17 : 60, happy: wave ? 1 : 0, jump: wave ? Math.abs(Math.sin(T * 6.28 + i * .9)) * 16 : 0 }; person({ x: barX(t), y: GY - 12, s: .6 * eob(q), A: { ...AGE[st], stage: st }, P }); });
  ctx.restore();
}
const lines = (n, f) => { for (let i = 0; i < n; i++) f(i); };

function world(c, me) {
  const cx = me.x, N = nightAt(T), zz = 1 + (c.z - 1) * .3, hh = toS(c, 0, GY)[1]; ctx.save(); ctx.setTransform(zz, 0, 0, zz, 540 + c.sx * .4 - (540 + (c.x - 540) * .22) * zz, hh - GY * zz);
  // светило идёт по дуге вместе с жизнью
  const k = T / LIFE, sunK = T < 30 ? 1 - inv(25, 27.2, T) : 0;
  if (sunK > 0) { const a = Math.PI * (1.02 - k * 1.13), x = 540 + Math.cos(a) * 470, y = GY + 30 - Math.sin(a) * 640; at(x, y, 1, 0, () => { const g = ctx.createRadialGradient(0, 0, 50, 0, 0, 330); g.addColorStop(0, 'rgba(255,240,190,.75)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.fillRect(-330, -330, 660, 660); oval(0, 0, 74, 74, { fill: mix('#fff3b0', '#ff7a45', inv(17, 26, T)), seed: 600, lw: 6 }); }); }
  if (N > 0) { // звёзды и луна
    lines(70, (i) => { const x = hash(i + 700) * 1500 - 210, y = hash(i + 800) * 1250 - 90, r = 2 + hash(i + 900) * 4.5, tw = .55 + .45 * Math.sin(T * 3 + i * 2); ctx.globalAlpha = N * tw; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, R = q % 2 ? r * .42 : r * 1.5; ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } ctx.fill(); }); ctx.globalAlpha = 1;
    const mk = eoc(inv(26, 29.5, T)); at(250, lerp(GY + 90, 800, mk), 1, 0, () => { const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 260); g.addColorStop(0, 'rgba(255,250,220,.4)'); g.addColorStop(1, 'rgba(255,250,220,0)'); ctx.fillStyle = g; ctx.fillRect(-260, -260, 520, 520); oval(0, 0, 60, 60, { fill: '#fff4cf', seed: 604, lw: 6 }); oval(-16, -10, 11, 11, { lw: 4, seed: 606 }); oval(20, 16, 8, 8, { lw: 4, seed: 607 }); });
  }
  const cc = mix(mix('#ffffff', '#ffd9b0', inv(16, 23, T)), '#54478f', N); lines(4, (i) => cloud(((hash(i + 40) * 1500 + T * (12 + i * 5)) % 1640) - 280, 800 + hash(i + 50) * 260 - i * 30, .5 + hash(i + 60) * .5, 610 + i, cc)); ctx.restore();
  // школа
  school(cx + 195, pop(6.0, 7.8) * .86); if (T > 6.6 && T < 7.95) bell(cx - 165, GY - 430, pop(6.65, 7.75) * .9);
  // первая любовь
  if (T >= 8.3 && T < 10.6) {
    const kk = pop(8.38, 99), sw = inv(9.86, 10.1, T), gx = cx + 232, gy = GY - 12 - eic(sw) * 1700, P = { ...P0, la: T > 9.1 ? 6 : 60, lr: 1, ra: 66, lx: -.8, smile: 1, tilt: -6 + Math.sin(T * 3) * 2, happy: T > 9.1 && T < 9.8 ? 1 : 0, eye: T > 9.8 ? 1.4 : 1, squash: -.35 * Math.sin(sw * Math.PI) };
    if (sw < 1 && kk > 0) { person({ x: gx, y: gy, s: kk, A: { ...AGE[6], stage: 6 }, P, flip: false }); if (sw > 0) lines(7, (i) => line([[gx - 90 + i * 30, gy + 30], [gx - 90 + i * 30, gy + 260 + hash(i) * 260]], { lw: 8, line: 'rgba(255,255,255,.85)', seed: 620 + i })); }
    if (T < 10.1) lines(5, (i) => { const q = ((T - 8.9) * .9 + i * .21) % 1; if (T > 8.9 + i * .1) heart(cx + 116 + Math.sin(q * 7 + i) * 42, GY - 330 - q * 270, (1 - q * .55) * .62 * Math.min(1, q * 6), i % 2 ? '#ff4d6d' : '#ff86a8', 630 + i, Math.sin(q * 5 + i) * .3); });
    else { const q = inv(10.1, 10.6, T); heart(cx + 130, GY - 330 + eic(q) * 340, .8, '#8d86a5', 640, q * 1.2); }
  }
  if (T > 11.8 && T < 13.6) { const f = eic(inv(11.8, 11.95, T)), o = eic(inv(13.3, 13.55, T)); sheet(cx + 265, lerp(GY - 1250, GY - 215, f) - o * 1300, .98, .06 + Math.sin(T * 3) * .012 + (T > 11.95 ? .16 * Math.exp(-(T - 11.95) * 8) * Math.sin((T - 11.95) * 40) : 0)); }
  if (T >= 13.5 && T < 15.0) { const b = pop(13.55, 14.72); lines(3, (i) => oval(cx + 96 + i * 12, GY - 372 - i * 6, (9 + i * 6) * clamp(b), (8 + i * 5) * clamp(b), { fill: '#fff', seed: 650 + i, lw: 6 })); // «вечер тратят»
    at(cx + 288, GY - 440, b * .9, 0, () => { shape([[-190, 60], [-216, -10], [-168, -84], [-92, -98], [-30, -140], [60, -132], [118, -92], [186, -70], [204, 12], [160, 82], [60, 100], [-80, 102]], { fill: '#fff', seed: 654, amp: 2 }); rect(-130, 34, 236, 14, { fill: '#b5734f', seed: 656, lw: 6 }); oval(-66, -34, 30, 30, { fill: SKIN, seed: 658, lw: 6 }); line([[-80, -34], [-70, -30]], { lw: 5, seed: 659 }); line([[-60, -30], [-50, -34]], { lw: 5, seed: 660 }); line([[-76, -16], [-66, -20], [-56, -16]], { lw: 5, seed: 661 }); limb([[-66, 0], [-64, 28]], 34, '#8fa3c7', 662, 6); lines(5, (i) => rect(4 + J(i) * 1.5, 18 - i * 15, 76, 13, { fill: '#fffdf6', seed: 664 + i, lw: 4 })); shape([[126, -66], [104, -40], [124, -6], [154, -14], [130, -34]], { fill: '#ffd23f', seed: 670, lw: 6 }); }); }
  // слайды веером
  if (T >= 18.25 && T < 19.75) lines(6, (i) => { const S = [[-262, -520, -.1], [262, -520, .09], [-292, -318, .05], [292, -322, -.06], [-262, -118, -.07], [262, -122, .08]][i], a = eob(inv(18.28 + i * .035, 18.62 + i * .035, T)), z = eic(inv(19.15 + i * .03, 19.45 + i * .03, T)); if (a <= 0 || z >= 1) return; at(cx + S[0] * a, GY - 230 + (S[1] + 230) * a - z * 1300, a, S[2] + Math.sin(T * 3 + i) * .015, () => { rect(-171, -98, 342, 196, { fill: '#fff', seed: 680 + i, lw: 8 }); ctx.drawImage(IMG['p' + [1, 2, 3, 4, 5, 6][i]], -164, -92, 328, 184); }); });
  // взрослая жизнь
  office(cx - 250, pop(21.6, 24.85) * .92);
  // прошлое
  if (T > 25.15 && T < 27.2) ghosts(.55 * Math.min(inv(25.15, 25.8, T), 1 - inv(26.9, 27.2, T)), false);
  if (T > 38.75) ghosts(.95 * inv(38.75, 39.3, T), true);
}

function hero(cx) {
  const A = ageAt(T), P = pose(T), y = GY - 30;
  const pocket = T >= 21.0 && T < 35.45 ? 1 : 0, me = { x: cx, y, ...{} };
  if (T >= 22.4 && T < 25.0) { // ипотека падает на голову
    const f = eic(inv(22.55, 22.86, T)), top = GY - 30 - (A.leg * .9 + A.body + A.head * 1.72) + P.dip, ln = inv(23.86, 24.1, T); me.house = () => house(cx + 6 + ln * 150, lerp(GY - 1500, top + 12, f) + ln * 66 + (T > 22.86 ? 14 * Math.exp(-(T - 22.86) * 7) * Math.sin((T - 22.86) * 34) : 0), 1.12, ln * .5);
  }
  const r = person({ x: cx, y, A, P, talk: talkAt(T), pocket });
  if (me.house) me.house();
  if (A.stage && A.puff < 1) lines(9, (i) => { const a = i / 9 * 6.28 + hash(i + A.stage) * .5, q = eoc(A.puff); oval(cx + Math.cos(a) * (60 + q * 160), GY - 180 + Math.sin(a) * (60 + q * 150), 30 * (1 - q) + 1, 28 * (1 - q) + 1, { fill: '#fff', seed: 700 + i, lw: 5 * (1 - q) + 1 }); });
  if (A.stage === 5 && T < 35.35) { const h = r.hr, gx = h[0] + 10; if (T < 34.4) limb([[h[0] - 26, h[1] - 6], [h[0] - 12, h[1] - 26], [h[0] + 6, h[1] - 10], [gx, GY - 26]], 9, '#8a5a3a', 710, 5); }
  if (A.stage === 4 && T > 21.72 && T < 22.62) at(r.hr[0], r.hr[1] + 8, pop(21.72, 22.5), Math.sin(T * 6) * .06, () => { line([[-18, 6], [-14, -10], [14, -10], [18, 6]], { lw: 8, seed: 712 }); rect(-52, 6, 104, 74, { fill: '#8a5a3a', seed: 714 }); line([[-52, 36], [52, 36]], { lw: 5, seed: 716 }); });
  if (T >= 23.86 && T < 24.6) lines(4, (i) => { const k = eob(inv(23.86 + i * .03, 24.02 + i * .03, T)) * (1 - inv(24.35, 24.6, T)); at(cx - 104 - i * 14, GY - 210 - i * 44 + 40, k, -.5 + i * .32, () => shape([[0, -9], [-44, -30], [-32, -6], [-84, -8], [-26, 14], [-30, 30], [2, 8]], { fill: '#ffd23f', seed: 720 + i, hard: true, lw: 6 })); });
  if (T >= 14.9 && T < 16.2) lines(3, (i) => { const q = (T * 1.6 + i / 3) % 1; shape([[r.head[0] - 92 - q * 50, r.head[1] - 60 - q * 30], [r.head[0] - 108 - q * 56, r.head[1] - 44 - q * 20], [r.head[0] - 92 - q * 56, r.head[1] - 36 - q * 24]], { fill: '#8fdcff', seed: 726 + i, lw: 5 }); });
  if (T >= 16.25 && T < 16.6) lines(6, (i) => { const a = -2.7 + i * .45; line([[r.hr[0] + Math.cos(a) * 40, r.hr[1] + Math.sin(a) * 40], [r.hr[0] + Math.cos(a) * 66, r.hr[1] + Math.sin(a) * 66]], { lw: 8, seed: 730 + i, line: '#fff' }); });
  // секунда: падает со счётчика → в руку → в карман → на край жизни
  if (T >= 19.0 && T < 20.95) { const k = eob(inv(19.0, 19.38, T)), h = r.hr, inP = eio(inv(20.6, 20.9, T)); segment(lerp(h[0] + 60, h[0], k), lerp(h[1] - 640, h[1] - 34, k), Math.sin(T * 5) * .18 * (1 - inP) - 1.3 * inP, (.9 + .08 * Math.sin(T * 12)) * (1 - inP * .75), 1); }
  me.seg = () => { if (T >= 35.42 && T < CLICK) { const h = r.hr, k = eio(inv(36.12, CLICK, T)); segment(lerp(h[0] + 4, X1 + 56 + EXT / 2, k), lerp(h[1] - 26, GY, k), (1 - k) * -.5 + Math.sin(T * 4) * .08 * (1 - k), .95, 1.4); } };
  me.r = r; return me;
}
function bar(cx) {
  const px = clamp(T, 0, LIFE); // вода дрожит, полоска — нет
  const R = (a, b, col, seed) => limb([[a, GY], [(a + b) / 2, GY], [b, GY]], 20, col, seed, 6);
  R(X0, X1 + 56, 'rgba(255,255,255,1)', 740); ctx.save(); if (T >= 3.95 && T < 5.9) { const q = inv(4.2, 5.5, T); ctx.globalAlpha = 1; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 18; if (q > 0 && q < 1) { ctx.beginPath(); ctx.moveTo(X0 + (X1 - X0) * Math.max(0, q - .12), GY); ctx.lineTo(X0 + (X1 - X0) * q, GY); ctx.stroke(); } } ctx.restore();
  if (T >= CLICK) { const f = 1 - inv(CLICK, CLICK + .6, T); if (f > 0) { const g = ctx.createRadialGradient(X1 + 80, GY, 10, X1 + 80, GY, 500); g.addColorStop(0, `rgba(255,220,160,${f})`); g.addColorStop(1, 'rgba(255,160,90,0)'); ctx.fillStyle = g; ctx.fillRect(X1 - 420, GY - 500, 1000, 1000); } R(X1 + 56, X1 + 56 + EXT, RED, 744); }
  R(X0, Math.max(X0 + 1, cx), RED, 742);
  if (T > .3 || T < 30) limb([[cx - 46, GY - 4], [cx + 46, GY - 4]], 34, RED, 746, 7); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(cx - 42, GY - 16, 60, 5);
  const e = X1 + 132, fl = eic(inv(CLICK, CLICK + .55, T)); if (fl < 1) at(e + fl * 70, GY + 6 + fl * 160, 1, .03 + fl * 1.7, () => { limb([[0, 30], [0, -100]], 10, '#b5734f', 750, 6); rect(-62, -170, 124, 74, { fill: CREAM, seed: 752 }); text('0:30', 0, -132, 50); });
}
function foreground(c, cx) { // вещи на воде перед полоской
  const dx = lerp(70, 700, inv(0, 32, T)) + Math.sin(T * .7) * 18; duck(dx, GY + 86 + Math.sin(T * 2.4) * 5, .8, Math.sin(T * 1.7) * .08);
  if (T >= 25.0) { const k = inv(25, 25.35, T), s = lerp(1.12, .62, eio(inv(25.3, 27, T))); house(lerp(700, 330, eio(inv(25.0, 27.4, T))), lerp(GY - 220, GY + 62, eic(k)) + Math.sin(T * 1.9) * 4, s, lerp(.5, Math.sin(T * 1.3) * .05, k), T > 26.5); }
}
// ---------- Экран ноутбука: настоящий интерфейс ----------
function screen(x, y, w, h0) { const tb = w * .06, h = h0 - tb; ctx.fillStyle = '#f3ede3'; ctx.fillRect(x, y, w, tb); ctx.drawImage(IMG.logo, x + tb * .3, y + tb * .14, tb * .72, tb * .72); ctx.font = `700 ${tb * .56}px Inter, sans-serif`; ctx.fillStyle = '#3b2413'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Slide-Mind', x + tb * 1.25, y + tb * .53); ctx.strokeStyle = '#3b2413'; ctx.lineWidth = 3; const bx0 = x + w - tb * 2.6; ctx.beginPath(); ctx.moveTo(bx0, y + tb * .5); ctx.lineTo(bx0 + tb * .3, y + tb * .5); ctx.rect(bx0 + tb * .9, y + tb * .34, tb * .32, tb * .32); ctx.moveTo(bx0 + tb * 1.85, y + tb * .34); ctx.lineTo(bx0 + tb * 2.15, y + tb * .66); ctx.moveTo(bx0 + tb * 2.15, y + tb * .34); ctx.lineTo(bx0 + tb * 1.85, y + tb * .66); ctx.stroke(); y += tb; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); screenBody(x, y, w, h); ctx.restore(); }
function screenBody(x, y, w, h) {
  let im, dark = false; if (T < 17.04) im = IMG['t' + clamp(Math.floor((T - 16.5) / .03), 0, 17)]; else if (T < 17.62) im = IMG['s' + clamp(1 + Math.floor((T - 17.06) / .045), 1, 6)]; else { im = IMG['p' + clamp(1 + Math.floor((T - 17.66) / .1), 1, 8)]; dark = true; }
  if (!dark) { const asp = h / w, F0 = [0, 0, 500 / asp > 800 ? 800 : 500 / asp, 500 / asp > 800 ? 800 * asp : 500], F1 = [48, 6, 500, 500 * asp], F2 = [322, 496 - 460 * asp, 460, 460 * asp], k1 = eio(inv(16.62, 16.95, T)), k2 = eio(inv(17.06, 17.3, T)), v = F0.map((q, i) => lerp(lerp(q, F1[i], k1), F2[i], k2)); ctx.drawImage(im, v[0] * 2, v[1] * 2, v[2] * 2, v[3] * 2, x, y, w, h); screenBody.v = v; } else { ctx.fillStyle = '#0a0c22'; ctx.fillRect(x, y, w, h); const hh = w * 9 / 16; ctx.drawImage(im, x, y + (h - hh) / 2, w, hh); if (T < 17.74) { ctx.fillStyle = `rgba(255,255,255,${1 - inv(17.62, 17.74, T)})`; ctx.fillRect(x, y, w, h); } }
  if (T > 17.0 && T < 17.62) { const k = eio(inv(17.0, 17.4, T)), v = screenBody.v, bx = x + w * lerp(.3, (650 - v[0]) / v[2], k), by = y + h * lerp(.45, (439 - v[1]) / v[3], k), dn = inv(17.48, 17.54, T); if (dn > 0) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(bx, by, 20 + inv(17.5, 17.62, T) * 70, 0, 7); ctx.stroke(); } cursor(bx, by, 1.5 - dn * .25); }
}
function laptopLayer(c, me) {
  if (T < 16.45 || T > 18.62) return; const h = me.r, hx = (h.hl[0] + h.hr[0]) / 2, hy = (h.hl[1] + h.hr[1]) / 2 - 30, s = toS(c, hx, hy), k = eio(inv(16.52, 16.92, T)) * (1 - eio(inv(18.2, 18.5, T))), a = eob(inv(16.45, 16.62, T)) * (1 - inv(18.5, 18.62, T)); if (a <= 0) return;
  laptop(lerp(s[0], 540, k), lerp(s[1], 1075, k), Math.max(20, lerp(250, 930, k) * a), screen, k);
}
// ---------- Счётчик, титры, конец ролика ----------
function hud(rw) {
  const n = nightAt(T), sec = T < LIFE ? Math.floor(T) : T < CLICK ? 30 : 31, col = mix(INK, CREAM, inv(23.7, 24.5, T)), fr = T < LIFE ? T % 1 : T < CLICK ? T - 30 : T - CLICK, hot = T >= 26.9 && T < CLICK ? 1 : 0, near = T >= 14.9 && T < 16.2, bump = 1 + (hot || near ? .16 : .05) * Math.exp(-fr * 9) + (T >= CLICK && !rw ? .35 * Math.exp(-(T - CLICK) * 5) : 0);
  at(540, 318, bump, 0, () => { text('0:' + p2(sec), 0, 0, 212, { col: hot || near || (T >= CLICK && !rw) ? RED : col, out: hot || near || T >= CLICK ? 22 : 0, oc: CREAM }); }); text('из 0:30', 540, 442, 46, { col, w: 600 });
  if (rw) { at(540, 640, 1, 0, () => { for (const q of [-46, 34]) shape([[q + 40, -44], [q - 34, 0], [q + 40, 44]], { fill: CREAM, hard: true, seed: 760 + q, lw: 8 }); }); return; }
  const c = caps.find((q, i) => T >= q.s - .06 && T < Math.min(q.e + .28, caps[i + 1] ? caps[i + 1].s - .06 : 99)); if (!c) return;
  const sp = 28; let L, fs; for (fs of [82, 74, 66]) { ctx.font = `800 ${fs}px Sh`; L = [[]]; let w = 0; for (const [s, t] of c.w) { const m = ctx.measureText(s).width; if (w + m > 880 && L[L.length - 1].length) { L.push([]); w = 0; } L[L.length - 1].push([s, t, m]); w += m + sp; } if (L.length < 3) break; }
  L.forEach((ln, i) => { let x = 540 - (ln.reduce((a, q) => a + q[2] + sp, 0) - sp) / 2; for (const [s, t, m] of ln) { const idx = c.w.findIndex((q) => q[1] === t && q[0] === s), nx = c.w[idx + 1] ? c.w[idx + 1][1] : c.e, on = T >= t - .04, now = on && T < nx - .02, k = now ? 1 + .1 * Math.exp(-Math.max(0, T - t) * 10) : 1; ctx.globalAlpha = on ? 1 : .0; at(x + m / 2, 560 + i * 96 + (on ? 0 : 8), k, (hash(idx + c.s) - .5) * .05, () => text(s, 0, 0, fs, { col: now ? '#ffd23f' : '#fff', out: 22 })); x += m + sp; } }); ctx.globalAlpha = 1;
}
function theEnd() { // ролик «закончился»: затемнение и кнопка повтора
  const a = eio(inv(32.55, 33.0, T)) * (1 - eio(inv(33.6, 33.95, T))); if (a <= 0) return; ctx.fillStyle = `rgba(6,6,18,${.74 * a})`; ctx.fillRect(0, 0, W, H);
  const f = eic(inv(33.56, 33.95, T)); at(540, 1010 + f * 1100, eob(inv(32.75, 33.05, T)), f * 2, () => { ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(0, 0, 130, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 66, -Math.PI / 2, Math.PI * .97); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-44, -66); ctx.lineTo(6, -106); ctx.lineTo(6, -26); ctx.closePath(); ctx.fill(); });
}
function fingerLayer(c, me) {
  if (T > 9.45 && T < 10.4) { const s = toS(c, me.x + 232, GY - 190), up = eic(inv(9.86, 10.1, T)), y = T < 9.86 ? lerp(H + 60, s[1], eoc(inv(9.5, 9.8, T))) : lerp(s[1], -150, up); if (T < 10.12) finger(s[0], y, 1, 0); else finger(s[0] + 140 * inv(10.12, 10.4, T), lerp(-150, H + 100, eic(inv(10.12, 10.4, T))), 1, .12); }
  if (T > 10.6 && T < 12) { const k = eoc(inv(10.65, 11.4, T)) * (1 - eic(inv(11.5, 11.8, T))); finger(770 + Math.sin(T * 9) * 8, lerp(H + 60, 1390, k) + Math.sin(T * 13) * 7, 1, -.16); }
}
// ---------- Кадр ----------
const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'); let grain;
function mkGrain() { grain = [0, 1, 2].map((s) => { const g = document.createElement('canvas'); g.width = g.height = 270; const x = g.getContext('2d'), d = x.createImageData(270, 270); let r = 1234 + s * 77; for (let i = 0; i < d.data.length; i += 4) { r = (r * 1103515245 + 12345) & 0x7fffffff; const v = (r >> 8) & 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 15; } x.putImageData(d, 0, 0); return g; }); }
function frame(t) {
  const rw = t >= RW; T = rw ? 30 * (1 - eio(inv(RW, D - .02, t))) : t; BOIL = Math.floor(t * 9); if (!grain) mkGrain();
  const ride = eio(inv(36.75, 37.15, T)), cx = barX(T) + ride * EXT, c = camera(cx);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const hy = clamp(toS(c, 0, GY)[1], 200, H), top = key(SKY, T, 1), bot = key(SKY, T, 2);
  let g = ctx.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy + 2);
  g = ctx.createLinearGradient(0, hy, 0, H); g.addColorStop(0, mix(bot, top, .45)); g.addColorStop(1, mix(top, '#141033', .42)); ctx.fillStyle = g; ctx.fillRect(0, hy, W, H - hy);
  const cam = () => ctx.setTransform(c.z, 0, 0, c.z, 540 + c.sx - c.x * c.z, 1010 + c.sy - c.y * c.z);
  cam(); ctx.save(); ctx.beginPath(); ctx.rect(-2000, -3000, 6000, 3000 + GY); ctx.clip(); world(c, { x: cx }); ctx.restore(); const me = hero(cx);
  // отражение в воде
  ctx.setTransform(1, 0, 0, 1, 0, 0); octx.drawImage(cv, 0, 0); const HH = Math.round(hy); g = 7;
  ctx.save(); ctx.beginPath(); ctx.rect(0, HH, W, H - HH); ctx.clip(); g = ctx.createLinearGradient(0, HH, 0, H); g.addColorStop(0, mix(bot, top, .45)); g.addColorStop(1, mix(top, '#141033', .42)); ctx.fillStyle = g; ctx.fillRect(0, HH, W, H - HH);
  for (let y = 0; y < H - HH; y += 7) { const sy = HH - y * 1.15 - 8; if (sy < 0) break; ctx.globalAlpha = .5 * (1 - y / 760); if (ctx.globalAlpha <= .01 || y > 750) break; ctx.drawImage(off, 0, sy, W, 8, Math.sin(y * .09 + t * 4) * (2 + y * .022), HH + y, W, 7.6); }
  ctx.globalAlpha = 1; for (let i = 0; i < 13; i++) { const y = HH + 34 + i * 44 + Math.sin(t + i) * 5, x = hash(i + 20) * W, w = 50 + hash(i + 21) * 130; ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); const xx = ((x + t * 14 * (i % 2 ? 1 : -1)) % (W + 300) + W + 300) % (W + 300) - 150; ctx.moveTo(xx, y); ctx.quadraticCurveTo(xx + w / 2, y - 7, xx + w, y); ctx.stroke(); } ctx.restore();
  cam(); foreground(c, cx); bar(cx); me.seg(); if (T > .44 && T < 1.1) lines(8, (i) => { const q = inv(.44, 1.05, T), a = -Math.PI * (.12 + i * .108); oval(cx + Math.cos(a) * q * 190, GY - 10 + Math.sin(a) * q * 230 + q * q * 210, 13 * (1 - q) + 1, 13 * (1 - q) + 1, { fill: '#d8f4ff', seed: 770 + i, lw: 5 }); });
  if (T >= CLICK && !rw) lines(18, (i) => { const q = ((T - CLICK) * .33 + hash(i + 30)) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * inv(CLICK, CLICK + .4, T); ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(hash(i + 31) * 1000 + 40 + Math.sin(T * 2 + i) * 26, GY + 40 - q * 640, 4 + hash(i + 32) * 5, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0); laptopLayer(c, me); fingerLayer(c, me); if (T >= CLICK && T < CLICK + .16 && !rw) { ctx.fillStyle = `rgba(255,244,214,${.75 * (1 - inv(CLICK, CLICK + .16, T))})`; ctx.fillRect(0, 0, W, H); }
  theEnd(); if (!(T > 32.6 && T < 33.55)) hud(rw);
  if (rw && t < D - .1) for (let i = 0; i < 9; i++) { const y = (hash(i + Math.floor(t * 24)) * H) | 0; ctx.drawImage(cv, 0, y, W, 26, (hash(i + 7 + Math.floor(t * 24)) - .5) * 90, y, W, 26); }
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(grain[BOIL % 3], 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
}
