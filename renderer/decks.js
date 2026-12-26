/* Новые шаблоны презентаций (v2).
 * compose() описывает слайд списком простых фигур в дюймах (10 x 5.625). Один и тот же список рисуют
 * и предпросмотр (renderer.js), и экспорт в PowerPoint (generators.js), поэтому они не расходятся.
 * Рисунки на фоне (deco) рисует paint.js: фигура { t: 'path', d } в координатах 1000 x 562.5. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DECKS = factory();
})(typeof self !== 'undefined' ? self : this, () => function install(DS) {

  // ---------- Рисунки ----------
  const n1 = (v) => Math.round(v * 10) / 10;
  const P = (d, c, o = {}) => ({ t: 'path', d, c, a: 1, ...o });
  const poly = (pts, close) => 'M' + pts.map((p) => n1(p[0]) + ' ' + n1(p[1])).join('L') + (close ? 'Z' : '');
  const circ = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  const rect = (x, y, w, h) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`;
  const arch = (cx, top, r) => `M${cx - r} 563V${top + r}a${r} ${r} 0 0 1 ${r * 2} 0V563Z`;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  // Пучок плавных линий, которые сходятся и расходятся
  const flow = (n, x0, x1, y0, spread, amp, ph) => range(n, (k) => {
    const u = k / (n - 1) - 0.5;
    return poly(range(61, (i) => {
      const t = i / 60, w = Math.sin(t * Math.PI * 1.5 + ph);
      return [x0 + (x1 - x0) * t, y0 + u * spread * (0.18 + Math.abs(w)) + amp * Math.sin(t * Math.PI * 2 + ph + u * 1.4)];
    }));
  }).join('');
  // Лист с острым концом: (x, y) основание, len длина, w ширина, ang угол в градусах
  const leaf = (x, y, len, w, ang) => {
    const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const q = (u, v) => `${n1(x + u * c - v * s)} ${n1(y + u * s + v * c)}`;
    return `M${q(0, 0)}C${q(len * 0.25, -w)} ${q(len * 0.7, -w * 0.9)} ${q(len, 0)}C${q(len * 0.7, w * 0.9)} ${q(len * 0.25, w)} ${q(0, 0)}Z`;
  };
  const branch = (x, y, len, ang, size, n = 6) => {
    const a = (ang * Math.PI) / 180;
    return range(n, (i) => {
      const t = (i + 1) / n, px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t, k = size * (1.15 - t * 0.55);
      return leaf(px, py, k, k * 0.2, ang - 48) + leaf(px, py, k, k * 0.2, ang + 48);
    }).join('') + leaf(x + Math.cos(a) * len, y + Math.sin(a) * len, size * 0.7, size * 0.14, ang);
  };
  const stem = (x, y, len, ang) => { const a = (ang * Math.PI) / 180; return poly([[x, y], [x + Math.cos(a) * len, y + Math.sin(a) * len]]); };
  const dune = (pts) => { // плавная кромка от левого до правого края, низ залит
    const st = 1000 / (pts.length - 1);
    let d = `M0 ${pts[0]}`;
    for (let i = 1; i < pts.length; i++) d += `C${n1(st * (i - 0.5))} ${pts[i - 1]} ${n1(st * (i - 0.5))} ${pts[i]} ${n1(st * i)} ${pts[i]}`;
    return d + 'V563H0Z';
  };
  const iso = (x, y, s) => poly([[x, y - s * 0.5], [x + s, y], [x, y + s * 0.5], [x - s, y]], true);
  const flutes = (x, w, n, y, h, cs) => range(n, (i) => {
    const bw = w / n, bx = x + i * bw;
    return P(rect(bx, y, bw + 0.6, h), cs[i % cs.length][0], { c2: cs[i % cs.length][1], g: [bx, y, bx + bw, y + h * 0.35] });
  });
  const planet = (x, y, r, c, c2) => P(circ(x, y, r), c, { c2, g: [x - r * 0.4, y - r * 0.45, r * 1.5] });
  const grid = (c, step = 25) => P(range(Math.ceil(1000 / step), (i) => `M${i * step} 0V563`).join('') + range(Math.ceil(563 / step), (i) => `M0 ${i * step}H1000`).join(''), c, { lw: 1 });
  const stars = (n, seed, c) => { let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; return P(range(n, () => circ(n1(r() * 1000), n1(r() * 563), n1(0.6 + r() * 1.2))).join(''), c, { a: 0.7 }); };
  const rainbow = (x, y, r, w, cs) => cs.map((c, i) => P(circ(x, y, r - i * w), c));

  // ---------- Шаблоны ----------
  // k: палитра обычного слайда, f: палитра акцентного слайда (цитата, большая цифра, тезис)
  // bg фон, ink текст, mut второстепенный текст, acc акцент, on текст на акценте, tint плашка, line линейка
  const pal = (bg, ink, mut, acc, on, tint, line) => ({ bg, ink, mut, acc, on, tint, line });
  const U = 'Segoe UI', US = 'Segoe UI Semibold', UB = 'Segoe UI Black', G = 'Georgia', B = 'Bahnschrift';
  const deck = (id, ru, ro, en, dark, k, f, o) => ({
    id, v2: true, dark, cat: dark ? 'dark' : 'light', name: { ru, ro, en }, kickless: true, hbold: true,
    bg: { base: [k.bg, k.bg], angle: 180 },
    card: { fill: k.tint, transp: 0, line: k.line, lineTransp: 0, shadow: false, radius: o.r || 0.02 },
    c: { title: k.ink, kicker: k.acc, footer: k.mut, cardText: k.ink, cardMuted: k.mut, accent: k.acc, accent2: o.acc2 || k.mut },
    font: { head: o.head, body: o.body || U }, bold: o.bold !== false,
    doc: { accent: o.docAcc || k.acc, band: o.band || [f.bg, k.acc], font: o.body || U, paper: 'FFFFFF' },
    k, f, st: o.st || 'rule', r: o.r || 0, tints: o.tints || [k.tint], side: o.side || null, hv: o.hv || {}, dots: !!o.dots, hs: o.hs || 30, cover: o.cover,
    deco: { title: o.art || [], content: o.edge || [[]], thanks: o.artT || o.art || [] },
  });

  const NEW = [
    deck('d-clear', 'Ясность', 'Claritate', 'Clear', false,
      pal('FFFFFF', '10131A', '5C6373', '2150F5', 'FFFFFF', 'EDF1FF', 'C9D0E0'), pal('2150F5', 'FFFFFF', 'E0E7FF', 'FFFFFF', '2150F5', '3E68F8', '8CA6FF'), {
        head: US, bold: false, hs: 31,
        hv: { t: 'band', c: 'FFFFFF', bars: [[0, 0, 10, 1.4, '2150F5'], [8.75, 0, 1.25, 1.4, '4A72FA'], [9.4, 0, 0.6, 1.4, '86A2FF']] },
        cover: { bg: '2150F5', c: 'FFFFFF', sub: 'E0E7FF', x: 0.7, y: 1.1, w: 5.3, h: 2.6, size: 52, va: 'bottom' },
        art: [P(rect(0, 0, 1000, 563), '2150F5'), P(poly([[640, 90], [1010, 20], [1070, 330], [700, 400]], true), '4A72FA'), P(poly([[620, 170], [1000, 130], [1035, 440], [655, 480]], true), '86A2FF'), P(poly([[640, 260], [1020, 260], [1020, 563], [640, 563]], true), 'FFFFFF'),
          P(rect(680, 306, 170, 16), '2150F5'), P(rect(680, 345, 270, 7) + rect(680, 366, 230, 7), 'C9D5FF'), P(rect(690, 490, 40, 73) + rect(750, 450, 40, 113) + rect(870, 470, 40, 93), 'C9D5FF'), P(rect(810, 415, 40, 148), '2150F5')],
        artT: [P(rect(0, 0, 1000, 563), '2150F5'), P(circ(900, 130, 230), '3E68F8'), P(circ(900, 130, 120), '86A2FF')],
      }),
    deck('d-poster', 'Плакат', 'Afiș', 'Poster', false,
      pal('FFF4EB', '1A0D07', '6B5247', 'D4340F', 'FFFFFF', 'FFE0CC', '1A0D07'), pal('FF5227', '1A0D07', '3A1407', '1A0D07', 'FFFFFF', 'FF7A57', '1A0D07'), {
        head: 'Arial Black', body: 'Arial', bold: false, hs: 28,
        hv: { t: 'big', size: 42, bar: '1A0D07' },
        cover: { bg: 'FF5227', c: '1A0D07', sub: '1A0D07', x: 0.6, y: 0.55, w: 8.8, h: 2.7, size: 64, va: 'top' },
        art: [P(rect(0, 0, 1000, 563), 'FF5227'), P(circ(800, 563, 250), 'FFE9D6'), P(circ(800, 563, 125), 'FF5227'), P('M300 563a125 125 0 0 1 250 0Z', '1A0D07')],
        artT: [P(rect(0, 0, 1000, 563), 'FF5227'), P(circ(1000, 563, 250), 'FFE9D6'), P(circ(1000, 563, 125), '1A0D07')],
      }),
    deck('d-ink', 'Тушь', 'Cerneală', 'Ink', true,
      pal('101012', 'FFFFFF', 'A6A6AD', 'FFFFFF', '101012', '222226', '5A5A62'), pal('F4F4F2', '101012', '5C5C62', '101012', 'FFFFFF', 'E2E2DF', '101012'), {
        head: US, bold: false, hs: 32, docAcc: '101012', band: ['101012', '4A4A52'],
        side: { w: 3.35, c: 'FFFFFF', m: 'A6A6AD', size: 30 },
        cover: { c: 'FFFFFF', sub: 'A6A6AD', x: 0.6, y: 1.5, w: 8.8, h: 2.75, size: 72, va: 'bottom' },
        art: [P('M60 62H940', '5A5A62', { lw: 1.4 }), P(circ(925, 108, 15), 'FFFFFF')],
      }),
    deck('d-lines', 'Линии', 'Linii', 'Lines', true,
      pal('0C2422', 'F3EDE0', 'A9BDB5', 'E3C58F', '0C2422', '16362F', '4E6E66'), pal('E3C58F', '0C2422', '3E5049', '0C2422', 'F3EDE0', 'EED9B0', '0C2422'), {
        head: G, bold: false, hs: 31, docAcc: '1F5A50', band: ['0C2422', '1F5A50'],
        hv: { t: 'big', size: 42 },
        cover: { c: 'F3EDE0', sub: 'E3C58F', x: 0.7, y: 1.2, w: 5.6, h: 2.6, size: 58, va: 'bottom' },
        art: [P(flow(38, 560, 1040, 250, 420, 70, 0.4), 'E3C58F', { lw: 1, a: 0.6 })],
        artT: [P(flow(38, 560, 1040, 300, 420, 70, 2.2), 'E3C58F', { lw: 1, a: 0.6 })],
        edge: [[P(flow(16, 760, 1020, 24, 70, 14, 0.4), 'E3C58F', { lw: 0.8, a: 0.4 })], [P(flow(16, 760, 1020, 545, 60, 12, 1.6), 'E3C58F', { lw: 0.8, a: 0.4 })]],
      }),
    deck('d-dunes', 'Дюны', 'Dune', 'Dunes', false,
      pal('FBF1E4', '3B1D14', '7D5B4D', 'BC4B27', 'FFFFFF', 'F3DFC8', 'D9B99B'), pal('BC4B27', 'FFF6EA', 'FFF0E4', 'FFE3B8', '7A2B14', 'CB6440', 'E39A78'), {
        head: G, hs: 30, acc2: 'E5A15A',
        cover: { ft: 'FBE7CF', c: '3B1D14', sub: '6B3A27', x: 0.7, y: 0.5, w: 6.4, h: 1.95, size: 50, va: 'middle' },
        art: [P(rect(0, 0, 1000, 563), 'FBE7CF', { c2: 'F6C391', g: [0, 0, 0, 400] }), P(circ(800, 175, 78), 'E9622F', { c2: 'F4A052', g: [800, 90, 800, 260] }), P(dune([330, 300, 345, 290, 320]), 'E79A62'), P(dune([400, 372, 330, 400, 372]), 'CF6A3C'), P(dune([430, 470, 420, 455, 400]), 'A8421F'), P(dune([520, 480, 520, 490, 520]), '6E2612')],
        edge: [[P(dune([535, 522, 541, 517, 530]), 'F0BE90'), P(dune([548, 540, 552, 536, 541]), 'E79A62'), P(dune([558, 553, 559, 550, 546]), 'BC4B27')]],
      }),
    deck('d-teal', 'Бирюза', 'Turcoaz', 'Teal', false,
      pal('F5FBF9', '0B3B3A', '4D6F6C', '0B7F78', 'FFFFFF', 'DAF0EB', 'B4DAD2'), pal('0B5F5B', 'F5FBF9', 'BFE3DC', 'B8F0DF', '0B3B3A', '17736E', '4E9A93'), {
        head: US, bold: false, st: 'fill', r: 0.16, tints: ['DAF0EB', 'E9F3DC', 'FCE9DC'], acc2: 'F2A07B',
        cover: { c: 'F5FBF9', sub: 'BFE3DC', bg: '0B5F5B', x: 0.7, y: 1.2, w: 5.4, h: 2.4, size: 52, va: 'bottom' },
        art: [P(rect(0, 0, 1000, 563), '0B5F5B'), P('M620 0C560 120 700 190 660 320C630 430 720 480 700 563H1000V0Z', '12877F'), P('M760 0C720 110 850 160 810 290C780 400 880 460 860 563H1000V0Z', '7FD6C2'), P('M900 0C880 90 960 170 930 270C910 380 985 450 970 563H1000V0Z', 'FFD9C2'), P(circ(705, 118, 34), 'F2A07B')],
        edge: [[P('M930 0C925 40 965 60 1000 62V0Z', '7FD6C2')], [P('M1000 500C960 500 935 530 940 563H1000Z', 'FFD9C2')]],
      }),
    deck('d-bento', 'Бенто', 'Bento', 'Bento', false,
      pal('F1F1F4', '15151A', '5B5B66', '4B3BFF', 'FFFFFF', 'FFFFFF', 'D8D8DF'), pal('15151A', 'FFFFFF', 'B9B9C4', 'FFC94A', '15151A', '2A2A33', '4A4A55'), {
        head: UB, bold: false, hs: 28, st: 'fill', r: 0.18, tints: ['FFFFFF', 'DCD8FF', 'FFE2A6', 'CFF0DC'], acc2: 'FFC94A',
        hv: { t: 'strip', bg: '15151A', c: 'FFFFFF' },
        cover: { c: '15151A', sub: '5B5B66', x: 0.75, y: 0.75, w: 5.1, h: 2.75, size: 50, va: 'top' },
        art: [], artT: [],
      }),
    deck('d-duet', 'Дуэт', 'Duet', 'Duet', false,
      pal('F6F1FF', '20123A', '62547F', '6B3FD4', 'FFFFFF', 'E2D6FF', 'C3B0EE'), pal('FF8A3D', '20123A', '5A2C1C', '20123A', 'FFFFFF', 'FFA768', '20123A'), {
        head: B, hs: 32, acc2: 'FF8A3D',
        side: { w: 3.05, bg: 'CDB8FF', c: '20123A', m: '4A3A6B', size: 30 },
        cover: { c: '20123A', sub: '4A3A6B', x: 0.7, y: 1.0, w: 5.6, h: 2.7, size: 60, va: 'bottom' },
        art: [P(rect(0, 0, 1000, 563), 'CDB8FF'), P('M640 0H1000V563H700C520 470 830 330 640 200C560 140 560 60 640 0Z', 'FF8A3D'), P(circ(850, 280, 88), '20123A')],
        artT: [P(rect(0, 0, 1000, 563), 'FF8A3D'), P('M640 563H1000V0H700C520 93 830 233 640 363C560 423 560 503 640 563Z', 'CDB8FF'), P(circ(850, 280, 88), '20123A')],
        edge: [[P('M1000 470C950 470 945 520 905 530C880 537 875 550 875 563H1000Z', 'FF8A3D')]],
      }),
    deck('d-flute', 'Стекло', 'Sticlă', 'Glass', false,
      pal('FFFFFF', '0A1B33', '54657F', '0B6BDE', 'FFFFFF', 'E8F3FD', 'C2D6EA'), pal('07356F', 'FFFFFF', 'BFDCF7', '7FE3F5', '07284F', '134A8C', '5587BE'), {
        head: US, bold: false, hs: 31, acc2: '27C1E0',
        hv: { t: 'band', c: 'FFFFFF', bars: range(10, (i) => [i, 0, 1.01, 1.4, i % 2 ? '0A4FA8' : '07397F']) },
        cover: { c: 'FFFFFF', sub: 'D7EEFF', x: 1.0, y: 1.35, w: 8, h: 2.0, size: 58, va: 'middle', al: 'center' },
        art: [...flutes(0, 1000, 16, 0, 563, [['04245C', '1E8BEA'], ['083C93', '2FC4EE']]), P(rect(0, 0, 1000, 563), '04245C', { c2: '0A6FD6', g: [0, 0, 0, 563], a: 0.42 })],
      }),
    deck('d-school', 'Тетрадь', 'Caiet', 'Notebook', false,
      pal('FEFEFC', '1D2A4D', '56627F', '2C5FD6', 'FFFFFF', 'FFF1A8', 'B9C6E4'), pal('FFE067', '1D2A4D', '4D4A2C', 'D63A2F', 'FFFFFF', 'FFEDA6', '1D2A4D'), {
        head: 'Segoe Print', hs: 27, st: 'fill', r: 0.08, tints: ['FFF1A8', 'D8EBFF', 'FFDCDC', 'DDF5D8'], acc2: 'D63A2F',
        hv: { t: 'strip', bg: 'FFE067', c: '1D2A4D' },
        cover: { c: '1D2A4D', sub: '2C5FD6', x: 1.35, y: 1.15, w: 7.3, h: 2.3, size: 48, va: 'middle' },
        art: [grid('DCE8F7'), P('M100 0V563', 'F0A09A', { lw: 2.5 }), P('M900 430C880 395 850 410 850 440C850 475 900 490 900 520C900 490 950 475 950 440C950 410 920 395 900 430Z', 'D63A2F', { a: 0.92 }), P(poly([[826, 96], [842, 130], [879, 134], [851, 158], [860, 195], [826, 176], [793, 195], [801, 158], [773, 134], [810, 130]], true), 'FFD23F'), P('M135 452C200 440 330 444 520 438M140 466C260 456 350 458 470 453', '2C5FD6', { lw: 4, round: true })],
        edge: [[grid('E9F0FA'), P('M38 0V563', 'F0A09A', { lw: 2 })]],
      }),
    deck('d-campus', 'Кампус', 'Campus', 'Campus', false,
      pal('FFFFFF', '241318', '6B565C', '7A1F36', 'FFFFFF', 'F6ECEE', 'DCC5CB'), pal('7A1F36', 'FFFFFF', 'F0CDD5', 'F2C879', '4A0F1F', '8F3149', 'B8647A'), {
        head: G, hs: 28, side: { w: 3.05, bg: '7A1F36', c: 'FFFFFF', m: 'F0CDD5' }, acc2: 'C99A3F',
        cover: { bg: '7A1F36', c: 'FFFFFF', sub: 'F2C879', x: 0.7, y: 1.0, w: 5.7, h: 2.7, size: 46, va: 'bottom' },
        art: [P(rect(0, 0, 1000, 563), '7A1F36'), P(arch(845, 95, 105), '8F3149'), P(arch(845, 140, 75), 'F2C879'), P(arch(845, 185, 45), '4A0F1F')],
      }),
    deck('d-lattice', 'Грани', 'Fațete', 'Facets', true,
      pal('0D1330', 'FFFFFF', 'A9B2D6', 'FFB59E', '0D1330', '1A2350', '3C4880'), pal('FFB59E', '0D1330', '4A3A4C', '0D1330', 'FFFFFF', 'FFCBBA', '0D1330'), {
        head: 'Segoe UI Light', body: U, bold: false, hs: 33, docAcc: '3A4BB0', band: ['0D1330', '3A4BB0'],
        hv: { t: 'center' },
        cover: { c: 'FFFFFF', sub: 'FFB59E', x: 1.5, y: 1.6, w: 7, h: 1.8, size: 56, va: 'middle', al: 'center' },
        art: [P(range(4, (i) => iso(165, 100 + i * 20, 118)).join('') + range(5, (i) => iso(850, 395 + i * 22, 130)).join('') + iso(905, 60, 70) + iso(905, 74, 70), 'FFB59E', { lw: 1.5 }), P(iso(165, 100, 118) + iso(850, 395, 130), 'FFB59E', { a: 0.14 })],
        edge: [[P(range(3, (i) => iso(945, 38 + i * 9, 40)).join(''), 'FFB59E', { lw: 1.2, a: 0.8 })]],
      }),
    deck('d-gazette', 'Газета', 'Ziar', 'Gazette', false,
      pal('FAF9F6', '121212', '55524D', 'B0121C', 'FFFFFF', 'ECEAE4', '121212'), pal('121212', 'FAF9F6', 'BDB9B1', 'FAF9F6', '121212', '2A2A2A', '6B6B6B'), {
        head: 'Times New Roman', body: G, hs: 34, band: ['121212', 'B0121C'],
        hv: { t: 'center', rules: '121212' },
        cover: { c: '121212', sub: 'B0121C', x: 0.6, y: 1.15, w: 8.8, h: 2.75, size: 76, va: 'middle', al: 'center' },
        art: [P('M60 60H940M60 505H940', '121212', { lw: 6 }), P('M60 69H940M60 496H940', '121212', { lw: 1.4 })],
      }),
    deck('d-orbit', 'Орбита', 'Orbită', 'Orbit', true,
      pal('0B0E24', 'FFFFFF', 'AEB4D8', 'FFC46B', '0B0E24', '181D40', '3A4170'), pal('3B2C8F', 'FFFFFF', 'CFC8FF', 'FFC46B', '1C1450', '4F3FAE', '8073D6'), {
        head: B, hs: 32, docAcc: '3B2C8F', band: ['0B0E24', '3B2C8F'],
        st: 'fill', r: 0.16, tints: ['1C2250'], dots: true,
        cover: { c: 'FFFFFF', sub: 'FFC46B', x: 0.7, y: 1.3, w: 5.2, h: 2.4, size: 54, va: 'bottom' },
        art: [stars(110, 7, 'FFFFFF'), P(circ(1010, 330, 330) + circ(1010, 330, 430) + circ(1010, 330, 530), '5B63A8', { lw: 1.2, a: 0.7 }), planet(1010, 330, 225, 'FFC46B', 'B8385A'), planet(742, 140, 44, '9FE3FF', '2A56B8'), planet(612, 487, 20, 'FFFFFF', '7A83B8')],
        artT: [stars(110, 11, 'FFFFFF'), P(circ(1010, 230, 330) + circ(1010, 230, 430), '5B63A8', { lw: 1.2, a: 0.7 }), planet(1010, 230, 225, '9FE3FF', '2A3F9E'), planet(735, 415, 40, 'FFC46B', 'B8385A')],
        edge: [[stars(40, 5, 'FFFFFF'), planet(985, 5, 48, 'FFC46B', 'B8385A')], [stars(40, 9, 'FFFFFF'), planet(980, 560, 40, '9FE3FF', '2A56B8')]],
      }),
    deck('d-botanic', 'Ботаника', 'Botanică', 'Botanic', false,
      pal('F7F9F1', '17301F', '566B58', '2F6B3E', 'FFFFFF', 'E4EDD8', 'BCD0B2'), pal('1F4A2C', 'F7F9F1', 'C6DBBF', 'E6D58A', '17301F', '2F6B3E', '6E9A74'), {
        head: G, bold: false, hs: 31, acc2: 'C9B458',
        dots: true,
        cover: { c: '17301F', sub: '2F6B3E', x: 0.7, y: 1.1, w: 5.5, h: 2.6, size: 54, va: 'bottom' },
        art: [P(branch(1010, 600, 520, -122, 165, 7), 'A9C79B'), P(branch(1040, 420, 420, -160, 150, 6), '5E9464'), P(branch(880, 610, 470, -78, 150, 7), '2F6B3E'), P(stem(880, 610, 470, -78), '17301F', { lw: 3 }), P(stem(1010, 600, 520, -122), '7FA878', { lw: 3 })],
        artT: [P(branch(1010, -40, 470, 125, 160, 7), 'A9C79B'), P(branch(1030, 190, 380, 158, 140, 6), '5E9464'), P(branch(900, -40, 430, 82, 140, 7), '2F6B3E')],
        edge: [[P(branch(1000, 0, 95, 150, 34, 4), '5E9464')], [P(branch(1005, 563, 95, -150, 34, 4), '2F6B3E')]],
      }),
    deck('d-retro', 'Ретро', 'Retro', 'Retro', false,
      pal('FBF0D9', '33211A', '755C4C', 'C7472A', 'FFFFFF', 'F4DDB2', 'D8BC90'), pal('17696A', 'FBF0D9', 'D2EAE3', 'F2B134', '33211A', '24807F', '6FB0AA'), {
        head: 'Trebuchet MS', body: 'Trebuchet MS', hs: 30, acc2: 'F2B134',
        hv: { t: 'band', c: 'FBF0D9', bars: [[0, 0, 10, 1.25, '17696A'], [0, 1.25, 10, 0.09, 'F2B134'], [0, 1.34, 10, 0.09, 'E27A32'], [0, 1.43, 10, 0.09, 'C7472A']] },
        cover: { c: '33211A', sub: 'AE3A20', x: 0.7, y: 0.6, w: 6.4, h: 2.3, size: 54, va: 'middle' },
        art: [...rainbow(800, 563, 330, 48, ['17696A', 'F2B134', 'E27A32', 'C7472A', '6B2A1E']), P(circ(800, 563, 90), 'FBF0D9')],
        artT: [...rainbow(1000, 0, 330, 48, ['17696A', 'F2B134', 'E27A32', 'C7472A', '6B2A1E']), P(circ(1000, 0, 90), 'FBF0D9')],
        edge: [[...rainbow(1000, 563, 62, 14, ['17696A', 'F2B134', 'E27A32', 'C7472A'])]],
      }),
  ];

  // ---------- Подбор кегля ----------
  // Средняя ширина знака в долях кегля (с запасом) и обычная высота строки шрифта
  const FW = {
    'Segoe UI': 0.56, 'Segoe UI Semibold': 0.59, 'Segoe UI Black': 0.68, 'Segoe UI Light': 0.54, 'Segoe Print': 0.68, Arial: 0.57, 'Arial Black': 0.71, Bahnschrift: 0.57,
    Georgia: 0.58, 'Times New Roman': 0.52, 'Trebuchet MS': 0.57, Impact: 0.53, Unbounded: 0.66, Montserrat: 0.64, Verdana: 0.66, 'Comic Relief': 0.6, 'Courier New': 0.6, Consolas: 0.55,
  };
  const FH = {
    'Segoe UI': 1.33, 'Segoe UI Semibold': 1.33, 'Segoe UI Black': 1.33, 'Segoe UI Light': 1.33, 'Segoe Print': 1.76, Arial: 1.15, 'Arial Black': 1.41, Bahnschrift: 1.2,
    Georgia: 1.14, 'Times New Roman': 1.15, 'Trebuchet MS': 1.16, Impact: 1.22, 'Palatino Linotype': 1.35, Verdana: 1.22,
  };
  const FBOLD = { Georgia: 1.16, 'Times New Roman': 1.1 };
  const NARROW = /[\s.,:;!'’|()\-ilIjtfгr]/, WIDE = /[ШЩМЖЮФЫWMшщжюмыфwm@%—]/;
  const widthOf = (s, pt, font, bold) => {
    const k = ((FW[font] || 0.6) * (bold ? FBOLD[font] || 1.06 : 1) * pt) / 72;
    let w = 0;
    for (const ch of s) w += k * (/\d/.test(ch) ? 1.14 : NARROW.test(ch) ? 0.62 : WIDE.test(ch) ? 1.36 : ch !== ch.toLowerCase() ? 1.18 : 1);
    return w;
  };
  function linesOf(text, w, pt, font, bold) {
    let n = 0;
    for (const para of String(text).split('\n')) {
      let cur = 0; n++;
      for (const word of para.split(/\s+/)) {
        const ww = widthOf(word, pt, font, bold);
        if (ww > w) return Infinity; // слово не влезает целиком: кегль слишком велик
        const add = cur ? widthOf(' ', pt, font, bold) + ww : ww;
        if (cur + add > w) { n++; cur = ww; } else cur += add;
      }
    }
    return n;
  }
  function fit(text, w, h, max, min, font, bold, lh) {
    for (let pt = max; pt > min; pt -= pt > 30 ? 1 : 0.5) if ((linesOf(text, w, pt, font, bold) * pt * lh) / 72 <= h) return pt;
    return min;
  }

  // ---------- Слайд ----------
  /** v: { kind, title, subtitle, cover, footer, section, idx, thanksText, madeWith, custom } */
  function compose(D, v) {
    const ops = [], HF = D.font.head, BF = D.font.body;
    const airy = HF === 'Segoe Print', HL = airy ? 1.4 : 1.08; // рукописному шрифту нужен больший интервал
    const s = v.section || {}, L = v.kind === 'section' ? DS.pickLayout(s, v.idx || 0) : null;
    const items = L ? L.items : [], stats = L ? DS.statsOf(s) : [];
    const loud = L && !v.custom && ['statement', 'quote', 'bignum'].includes(L.type) && D.f;
    const C = loud ? D.f : D.k;

    const box = (x, y, w, h, c, o = {}) => ops.push({ k: 'r', x, y, w, h, c, a: 1, r: 0, ...o });
    const line = (x, y, w, h, c, pt = 1) => ops.push({ k: 'l', x, y, w, h, c, pt });
    const dot = (x, y, d, c) => ops.push({ k: 'o', x, y, w: d, h: d, c });
    const pic = (img, x, y, w, h, o = {}) => ops.push({ k: 'i', img, x, y, w, h, ...o });
    // Текст: кегль подбирается под рамку; size задаёт его точно
    const text = (str, x, y, w, h, max, min, o = {}) => {
      str = String(str == null ? '' : str).trim(); if (!str) return;
      const head = !!o.head, font = head ? HF : BF, bold = o.b != null ? o.b : head ? D.bold : false, lh = head ? (airy ? HL : o.lh || HL) : o.lh || 1.25;
      ops.push({ k: 't', s: str, x, y, w, h, size: o.size || fit(str, w - 0.05, h, max, min, font, bold, lh), c: o.c || C.ink, font, b: bold, al: o.al || 'left', va: o.va || 'top', it: !!o.it, lh, mul: lh / (FH[font] || 1.2), role: o.role || 'body' });
    };
    const tall = (str, w, pt, head, b, lh) => (Math.min(6, linesOf(str, w - 0.05, pt, head ? HF : BF, b != null ? b : head ? D.bold : false)) * pt * (lh || (head ? HL : 1.25))) / 72;
    const same = (list, w, h, max, min, head, b) => Math.min(...list.map((q) => fit(q || '', w - 0.05, h, max, min, head ? HF : BF, b != null ? b : head ? D.bold : false, head ? HL : 1.25)));
    const foot = (x, c, w = 4.4) => { if (v.footer) text(v.footer, x, 5.15, w, 0.28, 11, 8, { c, role: 'foot', va: 'middle' }); };

    // ----- Обложка и последний слайд -----
    if (v.kind !== 'section') {
      const thanks = v.kind === 'thanks', K = D.cover, photo = !thanks && v.cover;
      let { x, y, w, h, al = 'left' } = K;
      if (v.custom) box(0, 0, 10, 5.625, K.bg || D.k.bg, { a: 0.72 });
      if (photo) { box(0, 0, 10, 5.625, K.bg || D.k.bg); pic(v.cover, 5.9, 0, 4.1, 5.625); x = 0.6; w = 4.9; al = 'left'; }
      if (D.id === 'd-bento' && !photo && !v.custom) {
        const t = thanks ? ['DCD8FF', '4B3BFF', 'FFC94A', '15151A'] : ['FFFFFF', '4B3BFF', 'FFC94A', 'CFF0DC'];
        box(0.4, 0.4, 5.8, 4.55, t[0], { r: 0.22 }); box(6.4, 0.4, 3.2, 2.5, t[1], { r: 0.22 }); box(6.4, 3.1, 1.5, 1.85, t[2], { r: 0.22 }); box(8.1, 3.1, 1.5, 1.85, t[3], { r: 0.22 });
        dot(8.0, 0.85, 1.6, 'FFFFFF'); dot(6.7, 1.7, 0.75, 'FFC94A'); dot(6.75, 3.65, 0.8, '15151A'); box(8.45, 4.1, 0.2, 0.5, '15151A'); box(8.75, 3.8, 0.2, 0.8, '15151A'); box(9.05, 3.5, 0.2, 1.1, '15151A');
        if (thanks) { ops.splice(-3, 3); dot(8.45, 3.65, 0.8, 'FFFFFF'); }
      }
      const main = thanks ? v.thanksText : v.title, sub = thanks ? v.title : v.subtitle;
      const lh = airy ? HL : 1.04, pt = fit(String(main || ''), w - 0.05, h, K.size * (thanks ? 0.92 : 1), 20, HF, D.bold, lh);
      text(main, x, y, w, h, 0, 0, { head: true, size: pt, lh, c: K.c, al, va: K.va, role: 'title' });
      // Подзаголовок встаёт сразу под текстом, а не под рамкой
      const used = (Math.min(9, linesOf(String(main || ''), w - 0.05, pt, HF, D.bold)) * pt * lh) / 72;
      const sy = K.va === 'top' ? y + Math.min(h, used) : K.va === 'middle' ? y + h / 2 + Math.min(h, used) / 2 : y + h;
      text(sub, x, sy + 0.18, w, 0.62, 18, 11, { c: K.sub, al, role: 'sub' });
      text([v.footer, v.madeWith].filter(Boolean).join('  ·  '), al === 'center' ? 1.5 : x, 5.15, al === 'center' ? 7 : 4.7, 0.28, 11, 8, { c: K.ft && !photo ? K.ft : K.sub, al, role: 'foot', va: 'middle' });
      return ops;
    }

    // ----- Обычный слайд -----
    if (loud) box(0, 0, 10, 5.625, C.bg);
    if (v.custom) box(0.3, 0.25, 9.4, 4.85, C.bg, { a: 0.92, r: 0.08 });
    const image = s.image && ['split', 'band', 'circle'].includes(L.type) ? s.image : null;
    const heading = s.heading || '';
    const empty = L.type === 'statement' && !items.length;
    const fill = D.st === 'fill' || !!v.custom;
    let hd = { x: 0.6, y: 0.5, w: 8.8, h: 0.95 }, X = 0.6, Y = 1.75, W = 8.8, H = 3.2;
    const side = D.side && !image && !loud && !v.custom;
    const credit = (x, y, w) => { if (image.credit) { box(x, y, w, 0.24, '000000', { a: 0.5 }); text(image.credit, x + 0.08, y, w - 0.16, 0.24, 8, 6, { c: 'FFFFFF', va: 'middle', role: 'foot' }); } };

    if (side) {
      if (D.side.bg) box(0, 0, D.side.w, 5.625, D.side.bg);
      const sx = D.side.bg ? 0.4 : 0.6;
      hd = { x: sx, y: 0.6, w: D.side.w - sx - 0.3, h: 3.2, c: D.side.c, size: D.side.size }; X = D.side.w + 0.5; Y = 0.65; W = 10 - X - 0.6; H = 4.3;
    } else if (image && L.type === 'split' && !items.length && !stats.length) {
      pic(image, 0, 0, 10, 5.625); credit(6, 5.385, 4);
      box(0.5, 3.7, 6.4, 1.35, C.bg); text(heading, 0.8, 3.85, 5.8, 1.05, D.hs, 16, { head: true, role: 'title', va: 'middle' });
      return ops;
    } else if (image && L.type === 'split' && !stats.length) {
      const left = L.variant !== 'wide';
      if (left) { pic(image, 0, 0, 4.1, 5.625); credit(0, 5.385, 4.1); hd = { x: 4.6, y: 0.5, w: 4.8, h: 1.15 }; X = 4.6; Y = 1.95; W = 4.8; H = 3.0; } else { pic(image, 5.4, 0, 4.6, 5.625); credit(5.4, 5.385, 4.6); hd = { x: 0.6, y: 0.5, w: 4.35, h: 1.15 }; Y = 1.95; W = 4.35; H = 3.0; }
    } else if (image && L.type === 'band') {
      pic(image, 0, 0, 10, 2.1); credit(6, 1.86, 4); hd = { x: 0.6, y: 2.3, w: 8.8, h: 0.75 }; Y = 3.25; H = 1.75;
    }
    const V = image || loud || side || v.custom || empty ? {} : D.hv;
    if (V.t === 'band') { for (const [a, b, c, d, e] of V.bars) box(a, b, c, d, e); hd = { x: 0.6, y: 0.2, w: 7.9, h: 0.95, c: V.c, va: 'middle' }; Y = 1.85; H = 3.1; }
    else if (V.t === 'big') { if (V.bar) box(0.6, 0.42, 8.8, 0.09, V.bar); hd = { x: 0.6, y: V.bar ? 0.68 : 0.5, w: 8.2, h: 1.15, size: V.size }; Y = 2.05; H = 2.95; }
    else if (V.t === 'center') { hd = { x: 1.1, y: 0.5, w: 7.8, h: 0.9, al: 'center', va: 'middle' }; if (V.rules) { line(0.6, 0.38, 8.8, 0, V.rules, 3); line(0.6, 1.45, 8.8, 0, V.rules, 1); Y = 1.85; H = 3.1; } }
    else if (V.t === 'strip') { box(0.4, 0.35, 9.2, 1.05, V.bg, { r: D.r }); hd = { x: 0.7, y: 0.43, w: 8.6, h: 0.89, c: V.c, va: 'middle' }; Y = 1.75; H = 3.2; }
    if (empty) { text(heading, 0.6, 1.2, 8.6, 3.2, 58, 24, { head: true, va: 'middle', role: 'title', lh: 1.04 }); foot(0.6, C.mut); return ops; }
    ops.push({ k: 'hit', x: X, y: Y, w: W, h: H }); // щелчок по пустому месту открывает правку пунктов
    if (loud) hd = { x: 0.6, y: 0.45, w: 8.8, h: 0.72 };
    text(heading, hd.x, hd.y, hd.w, hd.h, loud ? Math.min(20, D.hs) : hd.size || D.hs, loud ? 11 : 14, { head: true, role: 'title', al: hd.al, va: hd.va, c: hd.c || (loud ? C.mut : C.ink) });
    foot(side ? (D.side.bg ? 0.4 : 0.6) : image && L.type === 'split' && L.variant !== 'wide' && !stats.length ? 4.6 : 0.6, side ? D.side.m : C.mut, side ? D.side.w - 0.6 : 4.4);

    // Плитка под один пункт: линейка сверху или цветная плашка. Возвращает внутренние поля.
    const tile = (x, y, w, h, i, solid) => {
      if (solid) box(x, y, w, h, C.acc, { r: D.r });
      else if (fill) box(x, y, w, h, D.tints[i % D.tints.length], { r: D.r });
      else line(x, y, w, 0, C.line, 1.25);
      return fill || solid ? { px: 0.24, py: 0.22 } : { px: 0, py: 0.18 };
    };

    if (stats.length && L.type !== 'bignum') {
      const n = stats.length, g = 0.3, cw = (W - g * (n - 1)) / n, vs = same(stats.map((q) => q.v), cw - (fill ? 0.4 : 0), 0.62, 38, 14, true);
      stats.forEach((q, i) => {
        const x = X + i * (cw + g), p = tile(x, Y, cw, 1.15, i);
        text(q.v, x + p.px, Y + 0.1, cw - p.px * 2, 0.62, 0, 0, { head: true, size: vs, c: C.acc, va: 'middle' });
        text(q.l, x + p.px, Y + 0.74, cw - p.px * 2, 0.36, 14, 8, { c: C.mut });
      });
      Y += 1.4; H -= 1.4;
    }

    // Строки: «термин | пояснение» с линейкой или пункты с маркером
    const rows = (list, x, y, w, h, max = 20) => {
      if (!list.length) return;
      if (list.length > 6 && w > 6) {
        const half = Math.ceil(list.length / 2), cw = (w - 0.5) / 2;
        rows(list.slice(0, half), x, y, cw, h, max); rows(list.slice(half), x + cw + 0.5, y, cw, h, max); return;
      }
      const n = list.length, rh = Math.min(h / n, n <= 3 ? 1.08 : 0.95), terms = list.some((i) => i.d), stack = w < 5;
      if (terms) {
        const tw = stack ? w : w * 0.34, dw = stack ? w : w - tw - 0.3, pt = same(list.map((i) => i.t), tw, stack ? rh * 0.42 : rh - 0.2, max - 2, 9, false, true), withD = list.filter((i) => i.d).map((i) => i.d);
        const dt = same(withD, dw, stack ? rh * 0.48 : rh - 0.2, Math.min(20, max - 2), 8, false);
        list.forEach((it, i) => {
          const yy = y + i * rh;
          line(x, yy, w, 0, i ? C.line : C.ink, i ? 0.75 : 1.25);
          const tall = !it.d && !stack;
          text(it.t, x, yy + 0.1, tall ? w : tw, stack && it.d ? rh * 0.42 : rh - 0.14, 0, 0, { size: pt, b: true });
          if (it.d) text(it.d, stack ? x : x + tw + 0.3, stack ? yy + 0.1 + (Math.min(2, linesOf(it.t, tw - 0.05, pt, BF, true)) * pt * 1.25) / 72 + 0.02 : yy + 0.1, dw, stack ? rh * 0.5 : rh - 0.14, 0, 0, { size: dt, c: C.mut });
        });
      } else {
        const pt = same(list.map((i) => i.t), w - 0.4, rh - 0.12, max + (n <= 3 ? 2 : 0), 9, false);
        list.forEach((it, i) => {
          const yy = y + i * rh, m = pt / 72;
          (D.r ? dot : (a, b, d, c) => box(a, b, d, d, c))(x, yy + m * 0.46, 0.11, C.acc);
          text(it.t, x + 0.34, yy, w - 0.34, rh, 0, 0, { size: pt });
        });
      }
    };
    const full = (it) => (it.d ? `${it.t}: ${it.d}` : it.t);
    let type = L.type;
    const n = items.length;
    if (W < 7 && ((type === 'row' && n > 2) || (['timeline', 'steps', 'numbered', 'team'].includes(type) && n > 3))) type = type === 'team' ? 'list' : 'stack';
    // Длинные слова и описания не помещаются в узкие колонки: тогда пункты идут строками
    const tight = items.some((i) => (n > 3 && i.d.length > 110) || i.t.split(/\s+/).some((q) => widthOf(q, 13, HF, D.bold) > W / Math.min(n, type === 'numbered' && n > 3 ? 3 : n) - (type === 'numbered' && n > 3 ? 1.35 : 0.6)));
    if (tight && ['row', 'numbered', 'steps', 'team'].includes(type)) type = 'stack';
    if (stats.length && ['duo', 'cols2', 'numbered', 'split', 'band', 'circle'].includes(type)) type = 'list';

    switch (type) {
      case 'chart': {
        const lw = n ? W * 0.38 : 0, cx = X + (n ? lw + 0.4 : 0), cw = W - (n ? lw + 0.4 : 0);
        rows(items, X, Y, lw, H, 20);
        if (fill) box(cx, Y, cw, H, D.tints[0], { r: D.r });
        text(s.chart.title, cx + 0.15, Y + 0.08, cw - 0.3, 0.38, 14, 7, { b: true });
        const t = s.chart.title ? 0.5 : 0.05;
        ops.push({ k: 'c', chart: s.chart, x: cx + 0.05, y: Y + t, w: cw - 0.1, h: H - t - 0.05 });
        break;
      }
      case 'bignum': {
        text(L.stat.v, X, 1.25, W, 2.25, 150, 40, { head: true, c: C.acc, va: 'middle', lh: 1 });
        text(L.stat.l, X, 3.55, W, 0.6, 26, 13, { head: true });
        if (items[0]) text(full(items[0]), X, 4.2, Math.min(W, 7.6), 0.8, 20, 10, { c: C.mut });
        break;
      }
      case 'statement': text(full(items[0]), X, 1.45, 8.4, 3.4, 40, 16, { head: true, va: 'middle', lh: 1.14 }); break;
      case 'quote': {
        const { q, a } = DS.quoteParts(items);
        text('“', X - 0.05, 1.05, 1.6, 2, 0, 0, { head: true, size: 110, c: C.acc, lh: 1 });
        text(q, X + 1.4, 1.35, 7.1, 2.75, 34, 14, { head: true, va: 'middle', lh: 1.16 });
        if (a) text(a, X + 1.4, 4.3, 7.1, 0.4, 17, 11, { c: C.acc, b: true });
        break;
      }
      case 'timeline': case 'steps': {
        const g = 0.25, cw = (W - g * (n - 1)) / n, ts = type === 'timeline';
        const pt = same(items.map((i) => i.t), cw - 0.1, 0.62, ts ? 30 : 21, 10, true), dt = same(items.filter((i) => i.d).map((i) => i.d), cw - 0.1, H - 1.75, 19, 9, false);
        items.forEach((it, i) => {
          const x = X + i * (cw + g);
          if (ts) {
            text(it.t, x, Y + 0.05, cw, 0.68, 0, 0, { head: true, size: pt, c: C.acc, va: 'bottom' });
            line(x + 0.2, Y + 1.02, cw + (i < n - 1 ? g : -0.2) - 0.02, 0, C.line, 1.5); dot(x, Y + 0.93, 0.18, C.acc);
            text(it.d, x, Y + 1.3, cw, H - 1.35, 0, 0, { size: dt });
          } else {
            box(x, Y, cw, 0.62, C.acc, { r: D.r, a: 0.45 + (0.55 * (i + 1)) / n });
            text(String(i + 1), x + 0.18, Y, cw - 0.3, 0.62, 0, 0, { head: true, size: 22, c: C.on, va: 'middle' });
            const used = (Math.min(4, linesOf(it.t, cw - 0.05, pt, HF, D.bold)) * pt * HL) / 72;
            text(it.t, x, Y + 0.82, cw, it.d ? used + 0.05 : H - 0.9, 0, 0, { head: true, size: pt });
            text(it.d, x, Y + 0.95 + used, cw, H - 1 - used, 0, 0, { size: dt, c: C.mut });
          }
        });
        break;
      }
      case 'compare': {
        const g = 0.25, cw = (W - g) / 2, pt = same(items.map((i) => i.t), cw - 0.64, 0.9, 32, 13, true), dt = same(items.map((i) => i.d), cw - 0.64, H - 1.5, 22, 10, false);
        items.forEach((it, i) => {
          const x = X + i * (cw + g);
          box(x, Y, cw, H, i ? (fill ? D.tints[1 % D.tints.length] : C.tint) : C.acc, { r: D.r });
          text(it.t, x + 0.32, Y + 0.3, cw - 0.64, 0.95, 0, 0, { head: true, size: pt, c: i ? C.ink : C.on });
          text(it.d, x + 0.32, Y + 1.25, cw - 0.64, H - 1.5, 0, 0, { size: dt, c: i ? C.ink : C.on });
        });
        break;
      }
      case 'duo': {
        const lw = W * 0.38, a = items[0];
        box(X, Y, lw, H, C.acc, { r: D.r });
        text(a.t, X + 0.3, Y + 0.3, lw - 0.6, a.d ? H * 0.5 : H - 0.6, 30, 13, { head: true, c: C.on });
        if (a.d) text(a.d, X + 0.3, Y + H * 0.58, lw - 0.6, H * 0.42 - 0.25, 19, 9, { c: C.on, va: 'bottom' });
        rows(items.slice(1), X + lw + 0.45, Y, W - lw - 0.45, H, 21);
        break;
      }
      case 'row': {
        const g = fill ? 0.2 : 0.35, cw = (W - g * (n - 1)) / n, h = fill ? 2.7 : 2.5, pt = same(items.map((i) => i.t), cw - (fill ? 0.48 : 0), 1.1, 27, 12, true);
        items.forEach((it, i) => {
          const x = X + i * (cw + g), p = tile(x, Y, cw, h, i);
          text(String(i + 1), x + p.px, Y + p.py, 0.8, 0.45, 0, 0, { head: true, size: 20, c: C.acc });
          const th = tall(it.t, cw - p.px * 2, pt, true);
          text(it.t, x + p.px, Y + p.py + 0.55, cw - p.px * 2, it.d ? th + 0.05 : 1.45, 0, 0, { head: true, size: pt });
          if (it.d) text(it.d, x + p.px, Y + p.py + 0.65 + th, cw - p.px * 2, h - p.py - 0.75 - th, 17, 7, { c: C.mut });
        });
        break;
      }
      case 'numbered': {
        const cols = n <= 3 ? n : W < 7 || n === 4 ? 2 : 3, rc = Math.ceil(n / cols), g = fill ? 0.18 : 0.35, cw = (W - g * (cols - 1)) / cols, ch = (H - 0.18 * (rc - 1)) / rc, low = rc > 1;
        const iw = cw - (fill ? 0.48 : 0) - (low ? 0.65 : 0), pt = same(items.map((i) => i.t), iw, low ? 0.5 : 0.7, low ? 19 : 25, 10, true);
        const dt = same(items.filter((i) => i.d).map((i) => i.d), iw, low ? ch - 1.0 : ch - 1.95, low ? 15 : 19, 7, false);
        items.forEach((it, i) => {
          const x = X + (i % cols) * (cw + g), y = Y + Math.floor(i / cols) * (ch + 0.18), p = tile(x, y, cw, ch, i), tx = x + p.px + (low ? 0.65 : 0);
          if (D.dots && !v.custom) { const d = low ? 0.46 : 0.62; dot(x + p.px, y + p.py, d, C.acc); text(String(i + 1), x + p.px, y + p.py, d, d, 0, 0, { head: true, size: low ? 16 : 22, c: C.on, al: 'center', va: 'middle' }); }
          else text(String(i + 1), x + p.px, y + p.py - (low ? 0.04 : 0), low ? 0.6 : 1.2, low ? 0.45 : 0.7, 0, 0, { head: true, size: low ? 22 : 40, c: C.acc, lh: 1 });
          const ty = y + p.py + (low ? 0 : 0.8), th = tall(it.t, iw, pt, true);
          text(it.t, tx, ty, iw, Math.min(low ? 0.55 : 0.75, th + 0.05), 0, 0, { head: true, size: pt });
          text(it.d, tx, ty + Math.min(0.75, th) + 0.09, iw, y + ch - ty - th - 0.2, 0, 0, { size: dt, c: C.mut });
        });
        break;
      }
      case 'stack': {
        const rh = Math.min(H / n, 1), nw = 0.75, tw = items.some((i) => i.d) ? (W - nw) * 0.36 : W - nw, dw = W - nw - tw - 0.25;
        const pt = same(items.map((i) => i.t), tw - 0.1, rh - 0.14, 22, 10, true), dt = same(items.filter((i) => i.d).map((i) => i.d), dw, rh - 0.14, 19, 8, false);
        items.forEach((it, i) => {
          const y = Y + i * rh, pad = fill ? 0.15 : 0;
          if (fill) box(X, y + 0.04, W, rh - 0.08, D.tints[i % D.tints.length], { r: Math.min(D.r, 0.12) }); else line(X, y, W, 0, i ? C.line : C.ink, i ? 0.75 : 1.25);
          text(String(i + 1), X + pad, y, nw, rh, 0, 0, { head: true, size: 22, c: C.acc, va: 'middle' });
          text(it.t, X + nw, y, tw - 0.05, rh, 0, 0, { head: true, size: pt, va: 'middle' });
          if (it.d) text(it.d, X + nw + tw + 0.15, y, dw - pad, rh, 0, 0, { size: dt, c: C.mut, va: 'middle' });
        });
        break;
      }
      case 'agenda': {
        const cols = n > 4 && W > 7 ? 2 : 1, per = Math.ceil(n / cols), cw = (W - 0.5 * (cols - 1)) / cols, rh = Math.min(0.9, H / per), pt = same(items.map(full), cw - 0.95, rh - 0.1, 25, 7, true);
        items.forEach((it, i) => {
          const x = X + Math.floor(i / per) * (cw + 0.5), y = Y + (i % per) * rh;
          line(x, y, cw, 0, i % per ? C.line : C.ink, i % per ? 0.75 : 1.25);
          text(String(i + 1), x, y, 0.8, rh, 0, 0, { head: true, size: 24, c: C.acc, va: 'middle' });
          text(full(it), x + 0.9, y, cw - 0.9, rh, 0, 0, { head: true, size: pt, va: 'middle' });
        });
        break;
      }
      case 'team': {
        const g = 0.3, cw = (W - g * (n - 1)) / n, d = Math.min(1.45, cw - 0.3), pt = same(items.map((i) => i.t), cw - 0.1, 0.6, 20, 11, true);
        items.forEach((it, i) => {
          const x = X + i * (cw + g);
          dot(x, Y, d, i % 2 ? C.ink : C.acc);
          text(DS.initials(it.t), x, Y, d, d, 0, 0, { head: true, size: Math.round(d * 25), c: i % 2 ? C.bg : C.on, al: 'center', va: 'middle' });
          text(it.t, x, Y + d + 0.22, cw, 0.62, 0, 0, { head: true, size: pt });
          text(it.d, x, Y + d + 0.27 + tall(it.t, cw, pt, true), cw, H - d - 0.9, 17, 7, { c: C.mut });
        });
        break;
      }
      case 'band': {
        const g = 0.35, cw = (W - g * (n - 1)) / n, pt = same(items.map((i) => i.t), cw, 0.65, 20, 9, false, true), dt = same(items.filter((i) => i.d).map((i) => i.d), cw, H - 0.95, 17, 7, false);
        items.forEach((it, i) => {
          const x = X + i * (cw + g); line(x, Y, cw, 0, C.line, 1.25);
          const th = tall(it.t, cw, pt, false, true);
          text(it.t, x, Y + 0.12, cw, it.d ? th + 0.05 : H - 0.15, 0, 0, { size: pt, b: !!it.d });
          text(it.d, x, Y + 0.18 + th, cw, H - th - 0.2, 0, 0, { size: dt, c: C.mut });
        });
        break;
      }
      case 'circle': {
        pic(image, 6.05, 1.65, 3.35, 3.35, { round: true });
        if (image.credit) text(image.credit, 6.05, 5.02, 3.35, 0.2, 8, 6, { c: C.mut, al: 'center', role: 'foot' });
        rows(items, X, Y, 5.0, H, 22);
        break;
      }
      case 'cols2': {
        const half = Math.ceil(n / 2), cw = (W - 0.6) / 2;
        rows(items.slice(0, half), X, Y, cw, H, 21); rows(items.slice(half), X + cw + 0.6, Y, cw, H, 21);
        break;
      }
      default: rows(items, X, Y, W, H, 24);
    }
    return ops;
  }

  for (const d of DS.LIST) if (!d.ny) d.old = true; // прежние шаблоны остаются только для готовых проектов
  DS.LIST.unshift(...NEW);
  DS.compose = compose;
  // Что предлагать в списках: прежний шаблон виден, только если он уже выбран
  DS.offered = (cur) => DS.LIST.filter((d) => !d.old || d.id === cur);
  DS.fresh = (id) => { const d = DS.LIST.find((x) => x.id === id); return !d || d.old ? NEW[0].id : d.id; };
  return DS;
});
