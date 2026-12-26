// Рисованный движок: дрожащая тушь, персонаж на параметрах, реквизит
const W = 1080, H = 1920, GY = 1330, X0 = 110, X1 = 880, LIFE = 30, INK = '#1c1633', RED = '#ff3b30', CREAM = '#fff6e4';
const cv = document.getElementById('c'); let ctx = cv.getContext('2d'); let T = 0, BOIL = 0;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, inv = (a, b, t) => clamp((t - a) / (b - a));
const eio = (k) => k * k * (3 - 2 * k), eoc = (k) => 1 - Math.pow(1 - k, 3), eic = (k) => k * k * k, eob = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const pop = (a, b, t = T, d = .32) => t < a ? 0 : t < b ? eob(inv(a, a + d, t)) : 1 - eic(inv(b, b + .22, t));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const J = (s) => hash(s + BOIL * 17.13) * 2 - 1;
const rad = (d) => d * Math.PI / 180;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
function trace(p, closed) {
  const n = p.length, g = (i) => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = 6;
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / k, b[1] + (c[1] - a[1]) / k, c[0] - (d[0] - b[0]) / k, c[1] - (d[1] - b[1]) / k, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}
function poly(p, closed) { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); if (closed) ctx.closePath(); }
const wob = (p, s, a) => p.map((q, i) => [q[0] + J(s + i * 3.1) * a, q[1] + J(s + i * 3.1 + 50) * a]);
// Фигура: заливка чуть съезжает с контура, как в ручной печати
function shape(p, o = {}) {
  const { fill, line = INK, lw = 7, seed = 1, amp = 1.5, closed = true, hard = false, off = 3 } = o, tr = hard ? poly : trace;
  const q = wob(p, seed, amp); ctx.lineJoin = ctx.lineCap = 'round';
  if (fill) { ctx.save(); ctx.translate(off, off); tr(q, closed); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw; tr(q, closed); ctx.stroke(); ctx.lineWidth = lw * .55; tr(wob(p, seed + 9, amp * 1.5), closed); ctx.stroke(); }
}
const ell = (x, y, rx, ry, n = 10, r = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]; });
const oval = (x, y, rx, ry, o) => shape(ell(x, y, rx, ry, 10, (o && o.r) || 0), o);
const rect = (x, y, w, h, o) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { hard: true, ...o });
const line = (p, o) => shape(p, { closed: false, fill: null, ...o });
function limb(p, w, col, seed = 1, lw = 7) {
  const q = wob(p, seed, 1.3); ctx.lineCap = ctx.lineJoin = 'round';
  trace(q, false); ctx.strokeStyle = INK; ctx.lineWidth = w + lw * 2; ctx.stroke(); trace(q, false); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
}
function text(s, x, y, size, o = {}) {
  const { col = INK, w = 800, al = 'center', out = 0, oc = INK, rot = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${w} ${size}px Sh`; ctx.textAlign = al; ctx.textBaseline = 'middle';
  if (out) { ctx.lineJoin = 'round'; ctx.strokeStyle = oc; ctx.lineWidth = out; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore();
}
const at = (x, y, k, r, f) => { if (Math.abs(k) < .01) return; ctx.save(); ctx.translate(x, y); ctx.rotate(r || 0); ctx.scale(k, k); f(); ctx.restore(); };

// ---------- Возраст ----------
const SKIN = '#ffd8b5', HAIR = '#6b3a24', GREY = '#f1eef6';
const AGE = [
  { head: 90, bw: 88, body: 74, leg: 30, arm: 56, lw: 26, sit: 1, stoop: 0, top: '#ffffff', leg_c: '#ffffff', shoe: SKIN, sleeve: '#ffffff' },
  { head: 86, bw: 88, body: 98, leg: 66, arm: 82, lw: 24, sit: 0, stoop: 0, top: '#ffd23f', leg_c: '#3a7bd5', shoe: '#ffffff', sleeve: '#ffd23f' },
  { head: 84, bw: 82, body: 132, leg: 120, arm: 116, lw: 24, sit: 0, stoop: 2, top: '#35b37e', leg_c: '#38406b', shoe: '#ffffff', sleeve: '#35b37e' },
  { head: 86, bw: 100, body: 146, leg: 128, arm: 122, lw: 26, sit: 0, stoop: 0, top: '#7b61ff', leg_c: '#38406b', shoe: '#ffffff', sleeve: '#7b61ff' },
  { head: 88, bw: 128, body: 164, leg: 126, arm: 126, lw: 30, sit: 0, stoop: 1, top: '#f4f7ff', leg_c: '#4a4f63', shoe: '#3b2a24', sleeve: '#f4f7ff' },
  { head: 84, bw: 116, body: 138, leg: 98, arm: 114, lw: 27, sit: 0, stoop: 7, top: '#c98b2b', leg_c: '#5b5468', shoe: '#5b3b2e', sleeve: '#c98b2b' },
  { head: 80, bw: 84, body: 116, leg: 122, arm: 104, lw: 20, sit: 0, stoop: 0, top: '#ff8fb3', leg_c: SKIN, shoe: '#ffffff', sleeve: '#ff8fb3' },
];
const GROW = [5.95, 8.1, 11.92, 21.55, 27.15];
function ageAt(t) {
  let i = 0; while (i < 5 && t >= GROW[i]) i++;
  const A = { ...AGE[i], stage: i, puff: i ? inv(GROW[i - 1], GROW[i - 1] + .45, t) : 1 };
  if (i) { const k = eob(inv(GROW[i - 1], GROW[i - 1] + .34, t)), P = AGE[i - 1]; for (const q of ['head', 'bw', 'body', 'leg', 'arm', 'lw', 'sit', 'stoop']) A[q] = lerp(P[q], AGE[i][q], k); }
  return A;
}

function curl(col) { // тот самый завиток, один на всю жизнь
  const p = []; for (let i = 0; i <= 14; i++) { const a = -1.7 + i * .5, r = .3 * (1 - i / 17); p.push([.06 + Math.cos(a) * r, -1.27 + Math.sin(a) * r]); }
  limb([[.02, -.92], [-.03, -1.08], ...p.slice(0, 13)].map(([x, y]) => [x * 88, y * 88]), 9, col, 300, 5);
}
const HP = (p) => p.map(([x, y]) => [x * 88, y * 88]);
function hairBack(st) {
  if (st === 6) { shape(HP([[-.95, -.3], [-.75, -.95], [0, -1.18], [.75, -.95], [.97, -.3], [1.02, .35], [.72, .62], [-.72, .62], [-1.02, .35]]), { fill: '#3b2350', seed: 310 }); limb(HP([[.85, -.7], [1.35, -.75], [1.5, -.1], [1.3, .55]]), 30, '#3b2350', 312); }
  if (st === 2) shape(HP([[-1.02, .1], [-1.06, -.6], [-.5, -1.12], [.4, -1.14], [1.05, -.6], [1.02, .1]]), { fill: HAIR, seed: 313 });
}
function hairFront(st) {
  if (st === 1) shape(HP([[-.93, -.22], [-.86, -.72], [-.35, -1.06], [.35, -1.06], [.88, -.7], [.93, -.22], [.7, -.42], [.42, -.6], [.2, -.4], [-.1, -.62], [-.34, -.4], [-.62, -.58]]), { fill: HAIR, seed: 320 });
  if (st === 2) shape(HP([[-1.05, .02], [-1.12, -.55], [-.72, -1.1], [-.2, -1.05], [.12, -1.25], [.5, -1.06], [1.02, -.8], [1.06, .02], [.82, -.3], [.62, -.12], [.3, -.42], [.05, -.1], [-.3, -.42], [-.52, -.08], [-.8, -.32]]), { fill: HAIR, seed: 321 });
  if (st === 3) shape(HP([[-.95, -.1], [-1, -.7], [-.4, -1.12], [.35, -1.14], [.96, -.76], [.95, -.1], [.76, -.5], [.3, -.62], [-.2, -.5], [-.62, -.66], [-.78, -.4]]), { fill: HAIR, seed: 322 });
  if (st === 4) { for (const s of [-1, 1]) shape(HP([[s * .98, .05], [s * 1.05, -.4], [s * .82, -.8], [s * .5, -.93], [s * .7, -.62], [s * .84, -.3]]), { fill: HAIR, seed: 323 + s }); }
  if (st === 5) { for (const s of [-1, 1]) shape(HP([[s * .92, .12], [s * 1.22, -.02], [s * 1.18, -.42], [s * .93, -.52], [s * .86, -.2]]), { fill: GREY, seed: 326 + s }); }
  if (st === 6) shape(HP([[-.93, -.2], [-.8, -.8], [0, -1.12], [.8, -.8], [.93, -.2], [.55, -.55], [-.1, -.68], [-.65, -.4]]), { fill: '#3b2350', seed: 328 });
}
function face(F, st) {
  const lx = F.lx * 20, ly = F.ly * 13, old = st === 5;
  ctx.fillStyle = 'rgba(255,110,110,.42)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 54 + lx * .8, 26 + ly, 16, 10, 0, 0, 7); ctx.fill(); }
  const ew = st === 0 ? 17 : 16, ex = st === 0 ? 34 : 32, blink = ((T * .37 + .1) % 1) > .965 ? .1 : 1, op = clamp(F.eye * blink, 0, 1.6);
  for (const s of [-1, 1]) {
    const x = s * ex + lx, y = -4 + ly;
    if (F.happy > .5) line([[x - 15, y + 5], [x, y - 11], [x + 15, y + 5]], { lw: 7, seed: 340 + s });
    else if (op < .25) line([[x - 15, y], [x, y + 7], [x + 15, y]], { lw: 7, seed: 342 + s });
    else {
      oval(x, y, ew * (op > 1.2 ? 1.12 : 1), 20 * op, { fill: '#fff', lw: 5, seed: 344 + s, amp: 1, off: 0 });
      const pr = op > 1.25 ? 6 : 9; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + F.lx * 7, y + F.ly * 8 * op, pr, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + F.lx * 7 + 3, y + F.ly * 8 * op - 3, 2.6, 0, 7); ctx.fill();
    }
    const by = y - 32 - F.brow * 10 - (op > 1.2 ? 7 : 0), wy = F.worry * 9;
    limb([[x - 14, by + (s < 0 ? wy : -wy)], [x, by - 3], [x + 14, by + (s < 0 ? -wy : wy)]], old ? 9 : 3, old ? GREY : INK, 350 + s, old ? 4 : 2.5);
  }
  if (st === 3 || st === 5) { for (const s of [-1, 1]) st === 5 ? oval(s * ex + lx, -3 + ly, 28, 28, { lw: 5, seed: 356 + s, amp: 1 }) : rect(s * ex + lx - 27, -27 + ly, 54, 48, { lw: 6, seed: 358 + s, amp: 1 }); line([[lx - 5, -5 + ly], [lx + 5, -5 + ly]], { lw: 5, seed: 361 }); }
  const nz = [5, 7, 9, 10, 13, 16, 6][st]; line([[lx * 1.25 - 2, 12 + ly], [lx * 1.25 + nz, 20 + ly], [lx * 1.25 - 1, 25 + ly]], { lw: 5, seed: 362, amp: .8 });
  if (st === 4) { ctx.fillStyle = 'rgba(28,22,51,.35)'; for (let i = 0; i < 16; i++) { const a = .35 + i * .16; ctx.beginPath(); ctx.arc(Math.cos(a) * 58 + lx * .5, 18 + Math.sin(a) * 44, 2, 0, 7); ctx.fill(); } }
  const my = 44 + ly, mx = lx * 1.05;
  if (F.talk > .1) {
    const w = 13 + F.talk * 9, h = 5 + F.talk * 19; oval(mx, my + 2, w, h, { fill: '#7a1f2e', lw: 6, seed: 364, amp: 1, off: 0 });
    ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my + 2, w - 3, h - 2, 0, 0, 7); ctx.clip(); ctx.fillStyle = '#ff7a7a'; ctx.beginPath(); ctx.ellipse(mx, my + 5 + h * .6, w * .8, h * .55, 0, 0, 7); ctx.fill(); ctx.restore();
  } else line([[mx - 19, my - F.smile * 9], [mx, my + F.smile * 9], [mx + 19, my - F.smile * 9]], { lw: 7, seed: 366, amp: 1 });
  if (st === 5) for (const s of [-1, 1]) shape([[mx, my - 19], [mx + s * 26, my - 21], [mx + s * 46, my - 4], [mx + s * 22, my - 7], [mx, my - 9]], { fill: GREY, lw: 5, seed: 368 + s });
}
// Персонаж. o: x, y, s, A, P (поза), talk
function person(o) {
  const { A, P } = o, st = A.stage, s = o.s || 1, sq = P.squash || 0;
  ctx.save(); ctx.translate(o.x, o.y - P.jump); ctx.scale(s * (1 + sq), s * (1 - sq)); if (o.flip) ctx.scale(-1, 1);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const hipY = -(A.leg * (1 - .1 * A.sit)) + P.dip, ln = rad(A.stoop + P.lean), R = (x, y) => [x * Math.cos(ln) - y * Math.sin(ln), hipY + x * Math.sin(ln) + y * Math.cos(ln)];
  const br = Math.sin(T * 5.2) * 2, nk = R(0, -A.body - br), sway = Math.sin(T * 6.28) * 1.5;
  // ноги
  for (const k of [-1, 1]) {
    const hx = k * A.bw * .22, fx = lerp(k * (A.bw * .27 + 4), k * (A.bw * .6 + 8), A.sit), fy = lerp(-9, -14, A.sit);
    limb([[hx, hipY - 6], [lerp(hx * 1.05, k * A.bw * .55, A.sit) + sway * .5, lerp(hipY * .5, hipY + 2, A.sit)], [fx, fy - 4]], A.lw + 2, A.leg_c, 200 + k);
    if (st === 1 || st === 6) limb([[lerp(hx, fx, .55), hipY * .45], [fx, fy - 4]], A.lw - 4, st === 1 ? SKIN : SKIN, 204 + k);
    oval(fx + (A.sit > .5 ? k * 6 : 7), fy, A.sit > .5 ? 17 : 25, A.sit > .5 ? 20 : 13, { fill: A.shoe, seed: 208 + k, lw: 6 });
  }
  if (st === 1) shape([R(-A.bw * .62, -A.body * .92), R(-A.bw * .1, -A.body * 1.02), R(A.bw * .62, -A.body * .92), R(A.bw * .66, -A.body * .2), R(-A.bw * .66, -A.body * .2)], { fill: '#ff7a59', seed: 215 }); // ранец
  // туловище
  const b = A.bw * .5, B = A.body;
  shape([R(-b * .72, -B - 4), R(b * .72, -B - 4), R(b * 1.02, -B * .72), R(b * .98, -B * .3), R(b * (st === 6 ? 1.35 : .98), 8), R(0, 14), R(-b * (st === 6 ? 1.35 : .98), 8), R(-b * .98, -B * .3), R(-b * 1.02, -B * .72)], { fill: A.top, seed: 220 });
  if (st === 2 || st === 3) { line([R(-b * .45, -B * .34), R(0, -B * .4), R(b * .45, -B * .34)], { lw: 5, seed: 224 }); for (const k of [-1, 1]) line([R(k * 12, -B * .97), R(k * 13, -B * .72)], { lw: 5, seed: 226 + k }); }
  if (st === 4) shape([R(-9, -B * .98), R(9, -B * .98), R(15, -B * .42), R(0, -B * .28), R(-15, -B * .42)], { fill: '#27408b', seed: 228, lw: 5, hard: true });
  if (st === 5) { shape([R(-b * .3, -B * .98), R(b * .3, -B * .98), R(0, -B * .5)], { fill: '#fff', seed: 230, lw: 5, hard: true }); for (const q of [.36, .2]) { const c = R(0, -B * q); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(c[0], c[1], 5, 0, 7); ctx.fill(); } }
  const pk = R(b * .55, -B * .1); // карман с секундой
  if (o.pocket) { const g = ctx.createRadialGradient(pk[0], pk[1], 2, pk[0], pk[1], 46); g.addColorStop(0, `rgba(255,59,48,${.75 * o.pocket * (.75 + .25 * Math.sin(T * 6.28))})`); g.addColorStop(1, 'rgba(255,59,48,0)'); ctx.fillStyle = g; ctx.fillRect(pk[0] - 50, pk[1] - 50, 100, 100); line([[pk[0] - 17, pk[1] - 8], [pk[0] + 17, pk[1] - 8]], { lw: 5, seed: 232 }); }
  // голова
  const hc = [nk[0] + Math.sin(ln) * A.head * .8, nk[1] - Math.cos(ln) * A.head * .8];
  const head = () => { ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(rad(P.tilt + A.stoop * .4 + P.lean * .55)); const k = A.head / 88; ctx.scale(k, k);
    hairBack(st); for (const q of [-1, 1]) oval(q * 86 + P.lx * -5, 8, 15, 19, { fill: SKIN, seed: 236 + q, lw: 6 });
    shape(HP([[0, -.98], [.62, -.8], [.97, -.2], [.94, .35], [.6, .8], [0, .95], [-.6, .8], [-.94, .35], [-.97, -.2], [-.62, -.8]]), { fill: SKIN, seed: 240 });
    face({ ...P, talk: o.talk || 0 }, st); hairFront(st); if (st < 6) curl(st === 5 ? GREY : HAIR); ctx.restore(); };
  if (P.lean < 24) head();
  // руки
  const hands = [];
  for (const k of [-1, 1]) {
    const a = rad(k < 0 ? P.la : P.ra), r = clamp(k < 0 ? P.lr : P.rr, .1, 1) * A.arm, sh = R(k * b * .86, -B * .9), h = [sh[0] + k * Math.cos(a) * r, sh[1] + Math.sin(a) * r];
    const mx = (sh[0] + h[0]) / 2, my = (sh[1] + h[1]) / 2, d = Math.sqrt(Math.max(0, A.arm * A.arm - r * r)) * .5, nx = -(h[1] - sh[1]) / (r || 1), ny = (h[0] - sh[0]) / (r || 1), sg = k * (Math.sin(a) > 0 ? -1 : 1) * -1;
    const el = [mx + nx * d * sg * -1, my + ny * d * sg * -1];
    limb([sh, el, h], A.lw - 3, A.sleeve, 250 + k); oval(h[0], h[1], 18 * (A.lw / 26), 18 * (A.lw / 26), { fill: SKIN, seed: 254 + k, lw: 6 }); hands.push(h);
  }
  if (P.lean >= 24) head();
  ctx.restore();
  const wp = (p) => [o.x + p[0] * s * (o.flip ? -1 : 1), o.y - P.jump + p[1] * s];
  return { hl: wp(hands[0]), hr: wp(hands[1]), head: wp(hc), pocket: wp(pk), hr0: A.head * s };
}

// ---------- Реквизит ----------
const heart = (x, y, k, col = '#ff4d6d', seed = 400, r = 0) => at(x, y, k, r, () => shape([[0, 34], [-36, 2], [-34, -26], [-14, -32], [0, -14], [14, -32], [34, -26], [36, 2]], { fill: col, seed, lw: 6 }));
function segment(x, y, rot, k, glow = 1) { at(x, y, k, rot, () => { const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 120); g.addColorStop(0, `rgba(255,90,60,${.7 * glow})`); g.addColorStop(1, 'rgba(255,90,60,0)'); ctx.fillStyle = g; ctx.fillRect(-120, -120, 240, 240); limb([[-22, 0], [22, 0]], 20, RED, 410, 6); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-20, -6, 30, 4); }); }
function duck(x, y, k, r) { at(x, y, k, r, () => { shape([[-46, -14], [-60, -34], [-30, -22], [6, -24], [40, -18], [44, 8], [20, 26], [-26, 26], [-48, 8]], { fill: '#ffd23f', seed: 420, lw: 6 }); oval(28, -42, 25, 24, { fill: '#ffd23f', seed: 422, lw: 6 }); shape([[50, -46], [74, -38], [50, -32]], { fill: '#ff8a1f', seed: 424, lw: 5 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(34, -48, 4.5, 0, 7); ctx.fill(); line([[-20, -2], [0, 8], [18, -2]], { lw: 5, seed: 426 }); }); }
function school(x, k) { at(x, GY, k, 0, () => { rect(-190, -250, 380, 250, { fill: '#ffb48a', seed: 430 }); shape([[-210, -250], [0, -370], [210, -250]], { fill: '#e2604a', seed: 432, hard: true }); rect(-38, -110, 76, 110, { fill: '#7a4a35', seed: 434 }); for (const i of [-1, 1]) for (const j of [0, 1]) rect(i * 118 - 36, -215 + j * 105, 72, 64, { fill: '#bfe8ff', seed: 436 + i * 2 + j, lw: 6 }); oval(0, -296, 27, 27, { fill: '#fff', seed: 441, lw: 6 }); line([[0, -296], [0, -312]], { lw: 5, seed: 442 }); line([[0, -296], [11, -290]], { lw: 5, seed: 443 }); rect(-88, -238, 176, 52, { fill: '#fff6e4', seed: 444, lw: 6 }); text('ШКОЛА', 2, -209, 40); }); }
function bell(x, y, k) { at(x, y, k, Math.sin(T * 34) * .35, () => { shape([[-9, -44], [9, -44], [26, -20], [34, 24], [-34, 24], [-26, -20]], { fill: '#ffc93c', seed: 450 }); oval(0, 32, 9, 9, { fill: INK, seed: 452 }); }); for (const s of [-1, 1]) for (const i of [0, 1]) if (k > .5) line([[x + s * (58 + i * 20), y - 26 - i * 6], [x + s * (68 + i * 22), y], [x + s * (58 + i * 20), y + 26 + i * 6]], { lw: 6, seed: 454 + i + s }); }
function office(x, k) { at(x, GY, k, 0, () => { rect(-130, -470, 260, 470, { fill: '#8fa3c7', seed: 460 }); for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) rect(-104 + c * 76, -440 + r * 70, 54, 42, { fill: hash(r * 3 + c + 5) > .45 ? '#ffe9a8' : '#4e5f86', seed: 462 + r * 3 + c, lw: 5 }); }); }
function house(x, y, k, r, lit) { at(x, y, k, r, () => { rect(-88, -112, 176, 112, { fill: '#ffe3b8', seed: 490 }); shape([[-112, -108], [0, -206], [112, -108]], { fill: '#d6453d', seed: 492, hard: true }); rect(38, -200, 28, 52, { fill: '#b5734f', seed: 494, lw: 6 }); rect(-62, -84, 52, 46, { fill: lit ? '#ffd23f' : '#bfe8ff', seed: 496, lw: 6 }); rect(20, -72, 42, 72, { fill: '#7a4a35', seed: 498, lw: 6 }); }); }
function sheet(x, y, k, r) { at(x, y, k, r, () => { rect(-150, -190, 300, 380, { fill: '#fffdf6', seed: 500 }); text('ДОКЛАД', 0, -118, 62); line([[-105, -76], [105, -78]], { lw: 7, seed: 502 }); text('сдать:', 0, -28, 46, { w: 600 }); rect(-122, 10, 244, 84, { seed: 504, line: RED, lw: 8 }); text('СЕЙЧАС', 0, 53, 56, { col: RED }); text('слайдов: 8', 0, 140, 38, { w: 600 }); }); }
function cloud(x, y, k, seed, col = '#fff') { at(x, y, k, 0, () => shape([[-120, 22], [-138, -8], [-98, -38], [-52, -34], [-24, -72], [38, -74], [66, -38], [112, -34], [134, 2], [112, 26], [0, 30]], { fill: col, seed, lw: 6, amp: 2 })); }
function laptop(x, y, w, draw, glow = 0) { // w — ширина экрана
  const h = w * .625; at(x, y, 1, 0, () => {
    if (glow) { const g = ctx.createRadialGradient(0, 0, w * .2, 0, 0, w * .95); g.addColorStop(0, `rgba(255,240,200,${.55 * glow})`); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(-w, -w, w * 2, w * 2); }
    const m = w * .028, lw = Math.max(5, w * .009); shape([[-w / 2 - m, -h / 2 - m], [w / 2 + m, -h / 2 - m], [w / 2 + m, h / 2 + m], [-w / 2 - m, h / 2 + m]], { fill: '#2a2440', seed: 510, hard: true, lw, off: 0 });
    ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * .012); ctx.clip(); draw(-w / 2, -h / 2, w, h); ctx.restore();
    shape([[-w / 2 - m, h / 2 + m], [w / 2 + m, h / 2 + m], [w / 2 + m * 3.4, h / 2 + m * 4], [-w / 2 - m * 3.4, h / 2 + m * 4]], { fill: '#c9c6d6', seed: 512, hard: true, lw, off: 0 });
    line([[-w * .09, h / 2 + m * 3.2], [w * .09, h / 2 + m * 3.2]], { lw: lw * .8, seed: 514 });
  }); }
function finger(x, y, k = 1, r = 0) { at(x, y, k, r, () => { // указательный палец зрителя, кончик в (0,0)
  const S = '#f2b48c', D = '#e39f76';
  shape([[-96, 330], [-88, 262], [60, 250], [330, 262], [372, 330], [380, 560], [330, 760], [330, 2700], [-60, 2700], [-70, 760], [-110, 560]], { fill: S, seed: 520, lw: 11, off: 5 });
  shape([[-72, 420], [-74, 80], [-52, 14], [0, -4], [52, 14], [74, 80], [76, 420]], { fill: S, seed: 522, lw: 11, closed: false, off: 0 });
  for (const q of [0, 1, 2]) shape([[84 + q * 96, 300], [92 + q * 96, 236], [130 + q * 96, 214], [168 + q * 96, 236], [176 + q * 96, 300], [172 + q * 96, 420 - q * 12], [130 + q * 96, 446 - q * 12], [88 + q * 96, 420 - q * 12]], { fill: S, seed: 540 + q, lw: 10, off: 0 });
  shape([[-104, 640], [-150, 520], [-120, 430], [-40, 420], [90, 470], [214, 486], [236, 536], [196, 580], [70, 588], [-10, 640]], { fill: S, seed: 546, lw: 11, off: 0 });
  shape([[176, 506], [214, 510], [222, 538], [196, 556], [170, 546]], { fill: '#ffe1cf', seed: 548, lw: 6, off: 0 });
  shape([[-34, 70], [-30, 26], [0, 12], [30, 26], [34, 70], [0, 84]], { fill: '#ffe1cf', seed: 524, lw: 7, off: 0 });
  for (const q of [170, 186]) line([[-34, q], [0, q + 7], [34, q]], { lw: 6, seed: 526 + q });
}); }
function cursor(x, y, k) { at(x, y, k, 0, () => shape([[0, 0], [0, 46], [11, 36], [20, 56], [30, 51], [21, 32], [36, 31]], { fill: '#fff', hard: true, seed: 530, lw: 5, off: 0, amp: .5 })); }
