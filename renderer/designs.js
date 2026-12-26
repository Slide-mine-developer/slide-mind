/* Шаблоны оформления и выбор раскладки слайда.
 * Файл используется и в окне (window.DESIGNS), и в main-процессе (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DESIGNS = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  // Цвета без «#», как нужно pptxgenjs. Для CSS есть helper css().
  const GLASS = { fill: 'FFFFFF', transp: 88, line: 'FFFFFF', lineTransp: 70, shadow: false };
  const SOLID = { fill: 'FFFFFF', transp: 0, line: 'E1E4F0', lineTransp: 0, shadow: true };

  const FONT = { head: 'Onest', body: 'Onest' };
  const CORP = { head: 'Montserrat', body: 'Open Sans' };
  const CARD_OUT = (fill, line, tr = 100, rad = 0.12) => ({ fill, transp: tr, line, lineTransp: 0, shadow: false, radius: rad });
  const PANEL = (c, inset = 0.03, rad = 0.025, extra = {}) => ({ t: 'panel', c, inset, rad, ...extra });

  // Семейства: «Аврора» (градиент + светлая панель), «Питч» (светлый/тёмный, рамки),
  // «Сцена» (тёмный фон и мятные карточки), «Хром» (чёрный, глянцевые формы).
  // Заготовки декора. Плоский прямоугольник: x, y, w — доли ширины слайда и высоты, h — доля высоты.
  const box = (x, y, w, h, c, a = 1) => ({ t: 'area', k: 'solid', x, y, w, h, c, a });
  // Уголки по четырём сторонам листа (как на чертеже)
  const corners = (x, y, c) => [
    box(x, y, 0.055, 0.004, c), box(x, y, 0.0025, 0.098, c),
    box(1 - x - 0.055, y, 0.055, 0.004, c), box(1 - x - 0.0025, y, 0.0025, 0.098, c),
    box(x, 1 - y - 0.004, 0.055, 0.004, c), box(x, 1 - y - 0.098, 0.0025, 0.098, c),
    box(1 - x - 0.055, 1 - y - 0.004, 0.055, 0.004, c), box(1 - x - 0.0025, 1 - y - 0.098, 0.0025, 0.098, c),
  ];
  // Размерная линия с засечками
  const ruler = (x, y, w, c) => [box(x, y, w, 0.003, c), box(x, y - 0.015, 0.002, 0.033, c), box(x + w, y - 0.015, 0.002, 0.033, c)];
  // Арка: полукруг сверху и прямоугольник до низа слайда (cx, cy — центр полукруга, r — радиус в долях ширины)
  const arch = (cx, cy, r, c, end = 1) => [{ t: 'half', x: cx, y: cy, s: r, c }, box(cx - r, cy - 0.001, r * 2, end - cy + 0.001, c)];

  const LIST = [
    {
      id: 'aurora', dark: false, kickless: true, hbold: false, cat: 'light',
      name: { ru: 'Аврора', ro: 'Aurora', en: 'Aurora' },
      bg: { base: ['F7A24B', 'EE5A4F'], angle: 150, grain: true, blobs: [[0.1, 0.1, 0.5, 'FFD27A', 0.8], [0.95, 0.9, 0.5, 'E8456A', 0.7], [0.55, 0.5, 0.35, 'D987D8', 0.5]] },
      card: { fill: 'FFFFFF', transp: 35, line: 'F1D5C2', lineTransp: 0, shadow: false, radius: 0.14 },
      c: { title: '2B2330', kicker: 'E8573F', footer: '8A7A78', cardText: '2B2330', cardMuted: '6A5D61', accent: 'F08A4B', accent2: 'E8456A' },
      tl: { x: 1, y: 1.25, w: 8, h: 2.1, size: 50, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'FFFFFF' },
      font: FONT, doc: { accent: 'E8573F', band: ['F08A4B', 'E8456A'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [
          { t: 'blob', x: 0.5, y: 0.5, s: 0.42, c: 'D987D8', a: 0.95 }, { t: 'blob', x: 0.5, y: 0.52, s: 0.28, c: 'F5A0CF', a: 0.7 },
        ],
        content: [
          [{ t: 'blob', x: 0.0, y: 0.0, s: 0.4, c: 'FFD27A', a: 0.9 }, { t: 'blob', x: 1.0, y: 1.0, s: 0.4, c: 'E8456A', a: 0.9 }, PANEL('FBF6F0')],
          [{ t: 'blob', x: 1.0, y: 0.0, s: 0.4, c: 'D987D8', a: 0.9 }, { t: 'blob', x: 0.0, y: 1.0, s: 0.4, c: 'FFB347', a: 0.9 }, PANEL('FBF6F0')],
        ],
        thanks: [{ t: 'blob', x: 0.5, y: 0.5, s: 0.42, c: 'D987D8', a: 0.95 }, { t: 'blob', x: 0.5, y: 0.5, s: 0.26, c: 'F5A0CF', a: 0.7 }],
      },
    },
    {
      id: 'aurora-violet', dark: false, kickless: true, hbold: false, cat: 'light',
      name: { ru: 'Аврора: фиолетовый', ro: 'Aurora: violet', en: 'Aurora: violet' },
      bg: { base: ['7B61FF', 'FF7EB6'], angle: 140, grain: true, blobs: [[0.1, 0.9, 0.5, '5CC8FF', 0.7], [0.9, 0.1, 0.5, 'FFB86B', 0.6]] },
      card: { fill: 'FFFFFF', transp: 30, line: 'E4D9F5', lineTransp: 0, shadow: false, radius: 0.14 },
      c: { title: '2A2145', kicker: '7B61FF', footer: '86799F', cardText: '2A2145', cardMuted: '65598A', accent: '7B61FF', accent2: 'F0509A' },
      tl: { x: 1, y: 1.25, w: 8, h: 2.1, size: 50, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'FFFFFF' },
      font: FONT, doc: { accent: '7B61FF', band: ['7B61FF', 'FF7EB6'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'blob', x: 0.5, y: 0.5, s: 0.4, c: 'FFFFFF', a: 0.35 }, { t: 'blob', x: 0.15, y: 0.2, s: 0.3, c: '5CC8FF', a: 0.6 }],
        content: [
          [{ t: 'blob', x: 0.0, y: 0.0, s: 0.4, c: '5CC8FF', a: 0.8 }, { t: 'blob', x: 1.0, y: 1.0, s: 0.4, c: 'FF7EB6', a: 0.9 }, PANEL('FAF7FF')],
          [{ t: 'blob', x: 1.0, y: 0.0, s: 0.4, c: 'FFB86B', a: 0.8 }, { t: 'blob', x: 0.0, y: 1.0, s: 0.4, c: '7B61FF', a: 0.9 }, PANEL('FAF7FF')],
        ],
        thanks: [{ t: 'blob', x: 0.5, y: 0.5, s: 0.4, c: 'FFFFFF', a: 0.35 }, { t: 'blob', x: 0.85, y: 0.8, s: 0.3, c: '5CC8FF', a: 0.6 }],
      },
    },
    {
      id: 'pitch-light', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Питч: светлый', ro: 'Pitch: luminos', en: 'Pitch: light' },
      bg: { base: ['D5DBE5', 'E4E8EF'], angle: 160, grain: false, blobs: [[0.85, 0.15, 0.4, '9DB9F0', 0.6], [0.1, 0.9, 0.4, 'F0C7D6', 0.5], [0.6, 0.6, 0.3, 'A8D8F0', 0.4]] },
      card: CARD_OUT('F4F6FA', '9AA3B5', 55, 0.14),
      c: { title: '3A3A40', kicker: '5B8DEF', footer: '7C8497', cardText: '3A3A40', cardMuted: '5E6573', accent: '5B8DEF', accent2: '9DB9F0' },
      tl: { x: 0.6, y: 1.6, w: 8.6, h: 2.6, size: 64, align: 'left', valign: 'bottom', color: '3A3A40', sub: '5E6573' },
      font: FONT, doc: { accent: '3F6FD8', band: ['3A3A40', '5B8DEF'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'blob', x: 0.7, y: 0.3, s: 0.35, c: '8FB4F5', a: 0.7 }, { t: 'blob', x: 0.9, y: 0.7, s: 0.25, c: 'F0B8CF', a: 0.5 }],
        content: [
          [{ t: 'blob', x: 0.05, y: 0.8, s: 0.3, c: '8FB4F5', a: 0.7 }, { t: 'blob', x: 0.95, y: 0.1, s: 0.3, c: 'F0C7D6', a: 0.6 }],
          [{ t: 'blob', x: 0.95, y: 0.9, s: 0.32, c: 'A8D8F0', a: 0.7 }, { t: 'blob', x: 0.05, y: 0.1, s: 0.25, c: '8FB4F5', a: 0.5 }],
        ],
        thanks: [{ t: 'blob', x: 0.3, y: 0.4, s: 0.35, c: '8FB4F5', a: 0.7 }, { t: 'blob', x: 0.85, y: 0.8, s: 0.3, c: 'F0B8CF', a: 0.5 }],
      },
    },
    {
      id: 'pitch-dark', dark: true, kickless: true, hbold: true, cat: 'dark',
      name: { ru: 'Питч: графит', ro: 'Pitch: grafit', en: 'Pitch: graphite' },
      bg: { base: ['3E3E43', '48484E'], angle: 160, blobs: [[0.1, 0.9, 0.4, '5B7FB5', 0.5], [0.95, 0.1, 0.35, 'B07A5A', 0.3], [0.6, 0.5, 0.3, '4F8F9A', 0.25]] },
      card: CARD_OUT('4A4A50', '9A9EAB', 55, 0.14),
      c: { title: 'FFFFFF', kicker: 'A8C8F5', footer: 'B5B8C2', cardText: 'FFFFFF', cardMuted: 'C9CCD6', accent: 'A8C8F5', accent2: '6E9BE0' },
      tl: { x: 0.6, y: 1.6, w: 8.6, h: 2.6, size: 64, align: 'left', valign: 'bottom', color: 'FFFFFF', sub: 'C9CCD6' },
      font: FONT, doc: { accent: '3F6FD8', band: ['2E2E33', '5B7FB5'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'blob', x: 0.75, y: 0.35, s: 0.35, c: '6E9BE0', a: 0.45 }, { t: 'blob', x: 0.15, y: 0.85, s: 0.25, c: 'C98A62', a: 0.3 }],
        content: [
          [{ t: 'blob', x: 0.05, y: 0.9, s: 0.35, c: '5B7FB5', a: 0.55 }, { t: 'blob', x: 0.95, y: 0.1, s: 0.3, c: 'B07A5A', a: 0.35 }],
          [{ t: 'blob', x: 0.95, y: 0.85, s: 0.35, c: '4F8F9A', a: 0.5 }, { t: 'blob', x: 0.05, y: 0.1, s: 0.3, c: '5B7FB5', a: 0.4 }],
        ],
        thanks: [{ t: 'blob', x: 0.3, y: 0.4, s: 0.35, c: '6E9BE0', a: 0.45 }, { t: 'blob', x: 0.85, y: 0.8, s: 0.3, c: 'C98A62', a: 0.3 }],
      },
    },
    {
      id: 'stage-green', dark: true, kickless: true, hbold: false, cat: 'dark',
      name: { ru: 'Сцена: зелёный', ro: 'Scenă: verde', en: 'Stage: green' },
      bg: { base: ['0B3D22', '1C8A4A'], angle: 150, grain: true, blobs: [[0.5, 0.0, 0.5, '37C46E', 0.5]] },
      card: { fill: '6CF59B', transp: 0, line: '6CF59B', lineTransp: 0, shadow: false, radius: 0.14 },
      c: { title: '6CF59B', kicker: '6CF59B', footer: 'A9D9BC', cardText: '0E2A1B', cardMuted: '24543A', accent: '6CF59B', accent2: '2FCB74' },
      tl: { x: 1, y: 1.3, w: 8, h: 2.0, size: 46, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'D4F5E0' },
      font: FONT, doc: { accent: '1C8A4A', band: ['0B3D22', '1C8A4A'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'swirl', x: 0.0, y: 0.35, w: 0.3, n: 3, amp: 0.025, lw: 0.003, c: '6CF59B', a: 0.8, r: -30 }, { t: 'swirl', x: 0.78, y: 0.12, w: 0.28, n: 3, amp: 0.025, lw: 0.003, c: '6CF59B', a: 0.8, r: 40 }],
        content: [
          [{ t: 'fill', c: '2B2B2D', a: 1 }, { t: 'swirl', x: 0.62, y: 0.03, w: 0.34, n: 3, amp: 0.028, lw: 0.0035, c: '6CF59B', a: 0.85, r: 12 }],
          [{ t: 'fill', c: '0F5A31', c2: '1C8A4A', a: 1 }, { t: 'swirl', x: 0.0, y: 0.92, w: 0.3, n: 3, amp: 0.025, lw: 0.0035, c: '6CF59B', a: 0.8, r: -8 }],
        ],
        thanks: [{ t: 'fill', c: '2B2B2D', a: 1 }, { t: 'swirl', x: 0.02, y: 0.9, w: 0.3, n: 3, amp: 0.025, lw: 0.0035, c: '6CF59B', a: 0.85, r: -10 }],
      },
    },
    {
      id: 'stage-lime', dark: true, kickless: true, hbold: false, cat: 'dark',
      name: { ru: 'Сцена: лайм', ro: 'Scenă: lime', en: 'Stage: lime' },
      bg: { base: ['222226', '2B2B30'], angle: 160, blobs: [[0.95, 0.05, 0.4, 'C6F432', 0.12]] },
      card: { fill: 'C6F432', transp: 0, line: 'C6F432', lineTransp: 0, shadow: false, radius: 0.14 },
      c: { title: 'C6F432', kicker: 'C6F432', footer: 'A3A8A0', cardText: '1B2208', cardMuted: '45501A', accent: 'C6F432', accent2: 'FF6A55' },
      tl: { x: 1, y: 1.3, w: 8, h: 2.0, size: 46, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'D8DAD2' },
      font: FONT, doc: { accent: '6E8A12', band: ['222226', '6E8A12'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'swirl', x: 0.0, y: 0.35, w: 0.3, n: 3, amp: 0.025, lw: 0.003, c: 'C6F432', a: 0.8, r: -30 }, { t: 'swirl', x: 0.78, y: 0.9, w: 0.28, n: 3, amp: 0.025, lw: 0.003, c: 'C6F432', a: 0.8, r: 140 }],
        content: [
          [{ t: 'swirl', x: 0.62, y: 0.03, w: 0.34, n: 3, amp: 0.028, lw: 0.0035, c: 'C6F432', a: 0.85, r: 12 }],
          [{ t: 'swirl', x: 0.0, y: 0.92, w: 0.3, n: 3, amp: 0.025, lw: 0.0035, c: 'C6F432', a: 0.8, r: -8 }],
        ],
        thanks: [{ t: 'swirl', x: 0.02, y: 0.9, w: 0.3, n: 3, amp: 0.025, lw: 0.0035, c: 'C6F432', a: 0.85, r: -10 }],
      },
    },
    {
      id: 'chrome', dark: true, upper: true, hbold: true, kickless: true, cat: 'dark',
      name: { ru: 'Хром', ro: 'Crom', en: 'Chrome' },
      bg: { base: ['050506', '0B0B0E'], angle: 160, blobs: [[0.1, 0.1, 0.35, '8A8F9C', 0.2], [0.95, 0.95, 0.35, '8A8F9C', 0.18]] },
      card: { fill: '3A3A3F', transp: 25, line: '5A5A62', lineTransp: 40, shadow: false, radius: 0.1 },
      c: { title: 'FFFFFF', kicker: 'C9D4E6', footer: '8A8F9C', cardText: 'FFFFFF', cardMuted: 'B5BAC6', accent: 'C9D4E6', accent2: '8FA6C9' },
      tl: { x: 0.8, y: 1.7, w: 8.4, h: 1.5, size: 46, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'B5BAC6' },
      font: FONT, doc: { accent: '3A4A66', band: ['050506', '3A4A66'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'chrome', x: 0.9, y: 0.88, s: 0.11, r: 20 }, { t: 'chrome', x: 0.07, y: 0.12, s: 0.09, r: -35 }],
        content: [
          [{ t: 'chrome', x: 1.0, y: 0.98, s: 0.08, r: 25, a: 0.9 }],
          [{ t: 'chrome', x: 0.0, y: 0.96, s: 0.08, r: -20, a: 0.9 }],
        ],
        thanks: [{ t: 'chrome', x: 0.9, y: 0.14, s: 0.11, r: 15 }, { t: 'chrome', x: 0.1, y: 0.88, s: 0.11, r: -25 }],
      },
    },
    {
      id: 'chrome-blue', dark: true, upper: true, hbold: true, kickless: true, cat: 'dark',
      name: { ru: 'Хром: синий', ro: 'Crom: albastru', en: 'Chrome: blue' },
      bg: { base: ['04060C', '0A1020'], angle: 160, blobs: [[0.15, 0.15, 0.4, '2F5FD0', 0.25], [0.9, 0.9, 0.4, '2F5FD0', 0.2]] },
      card: { fill: '1B2540', transp: 25, line: '3A4C80', lineTransp: 30, shadow: false, radius: 0.1 },
      c: { title: 'FFFFFF', kicker: '8FB4FF', footer: '8A97B5', cardText: 'FFFFFF', cardMuted: 'B8C4E0', accent: '8FB4FF', accent2: '5B8DEF' },
      tl: { x: 0.8, y: 1.7, w: 8.4, h: 1.5, size: 46, align: 'center', valign: 'middle', color: 'FFFFFF', sub: 'B8C4E0' },
      font: FONT, doc: { accent: '2F5FD0', band: ['04060C', '2F5FD0'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'chrome', x: 0.9, y: 0.88, s: 0.11, r: 20, tint: '5B8DEF' }, { t: 'chrome', x: 0.07, y: 0.12, s: 0.09, r: -35, tint: '5B8DEF' }],
        content: [
          [{ t: 'chrome', x: 1.0, y: 0.98, s: 0.08, r: 25, a: 0.9, tint: '5B8DEF' }],
          [{ t: 'chrome', x: 0.0, y: 0.96, s: 0.08, r: -20, a: 0.9, tint: '5B8DEF' }],
        ],
        thanks: [{ t: 'chrome', x: 0.9, y: 0.14, s: 0.11, r: 15, tint: '5B8DEF' }, { t: 'chrome', x: 0.1, y: 0.88, s: 0.11, r: -25, tint: '5B8DEF' }],
      },
    },
    // ---- ещё шаблоны ----
    {
      id: 'corp-network', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Корпоратив: сеть', ro: 'Corporate: rețea', en: 'Corporate: network' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'F2F6FB', transp: 0, line: 'D3DEEC', lineTransp: 0, shadow: false, radius: 0.04 },
      c: { title: '1B2540', kicker: '2F6FD0', footer: '7C8AA5', cardText: '1B2540', cardMuted: '55627D', accent: '2F6FD0', accent2: '6FB4E8' },
      tl: { x: 0.6, y: 3.3, w: 8.8, h: 1.1, size: 42, align: 'left', valign: 'middle', color: '1B2540', sub: '55627D' },
      font: CORP, doc: { accent: '2F6FD0', band: ['1B2540', '2F78C4'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 0.55, c: '2A6FBF', c2: 'CFE6F7', n: 46, seed: 4 }],
        content: [
          [{ t: 'area', k: 'mesh', x: 0, y: 0.9, w: 1, h: 0.1, c: '2A6FBF', c2: 'CFE6F7', n: 30, seed: 4 }],
          [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 0.04, h: 1, c: '2A6FBF', c2: 'CFE6F7', n: 18, seed: 6 }],
          [{ t: 'area', k: 'mesh', x: 0.955, y: 0, w: 0.045, h: 1, c: '2A6FBF', c2: 'CFE6F7', n: 18, seed: 8 }],
        ],
        thanks: [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 0.55, c: '2A6FBF', c2: 'CFE6F7', n: 46, seed: 12 }],
      },
      tlT: { y: 3.3, h: 1.1, size: 42, align: 'left' },
    },
    {
      id: 'corp-sky', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Корпоратив: небо', ro: 'Corporate: cer', en: 'Corporate: sky' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'EEF3F9', transp: 0, line: 'CFDBEA', lineTransp: 0, shadow: false, radius: 0.04 },
      c: { title: '111827', kicker: '2E63A6', footer: '6B7A90', cardText: '111827', cardMuted: '4B5563', accent: '2E63A6', accent2: '9DBBE0' },
      tl: { x: 0.85, y: 1.05, w: 4.9, h: 1.9, size: 40, align: 'left', valign: 'middle', color: '111827', sub: '4B5563' },
      font: CORP, doc: { accent: '2E63A6', band: ['111827', '2E63A6'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [
          { t: 'area', k: 'sky', x: 0, y: 0, w: 1, h: 1, c: '2C609F', c2: 'EEF3F9', seed: 5 },
          { t: 'area', k: 'facets', x: 0.5, y: 0.4, w: 0.5, h: 0.6, dens: 'br', cell: 0.05, seed: 3, cols: ['FFFFFF', 'DCE6F2', '4A7FC1'] },
          { t: 'rect', x: 0.335, y: 0.415, w: 0.57, h: 0.355, c: 'FFFFFF', a: 1, sh: 0.03 },
        ],
        content: [
          [{ t: 'area', k: 'sky', x: 0, y: 0.9, w: 1, h: 0.1, c: '2C609F', c2: 'EEF3F9', seed: 5, sc: 3.5 }, { t: 'area', k: 'facets', x: 0.6, y: 0.9, w: 0.4, h: 0.1, dens: 'r', cell: 0.05, seed: 2, cols: ['FFFFFF', 'DCE6F2', '4A7FC1'] }],
          [{ t: 'area', k: 'sky', x: 0, y: 0, w: 0.045, h: 1, c: '2C609F', c2: 'EEF3F9', seed: 9, sc: 5 }, { t: 'area', k: 'facets', x: 0, y: 0.5, w: 0.045, h: 0.5, dens: 'b', cell: 0.06, seed: 6, cols: ['FFFFFF', 'DCE6F2', '4A7FC1'] }],
        ],
        thanks: [
          { t: 'area', k: 'sky', shape: 'circle', x: 0.5, y: 0.38, s: 0.14, c: '2C609F', c2: 'EEF3F9', seed: 5 },
          { t: 'area', k: 'facets', shape: 'circle', x: 0.5, y: 0.38, s: 0.14, dens: 'r', cell: 0.05, seed: 8, cols: ['FFFFFF', 'DCE6F2', '4A7FC1'] },
        ],
      },
      tlT: { x: 1, y: 3.55, w: 8, h: 0.8, size: 34, align: 'center' },
    },
    {
      id: 'corp-mist', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Корпоратив: светлый', ro: 'Corporate: luminos', en: 'Corporate: light' },
      bg: { base: ['EEF2FB', 'F9FAFE'], angle: 100, blobs: [[0.9, 0.15, 0.4, 'DCE5FA', 0.8], [0.08, 0.95, 0.4, 'E2E9FB', 0.7]] },
      card: { fill: 'FFFFFF', transp: 0, line: 'DCE3F2', lineTransp: 0, shadow: true, radius: 0.03 },
      c: { title: '111111', kicker: '3A5BD9', footer: '8A93A8', cardText: '111111', cardMuted: '545C70', accent: '3A5BD9', accent2: '8FA6EA' },
      tl: { x: 1.5, y: 1.85, w: 7, h: 1.15, size: 46, align: 'center', valign: 'middle', color: '111111', sub: '545C70' },
      font: CORP, doc: { accent: '3A5BD9', band: ['111111', '3A5BD9'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'rect', x: 0.5, y: 0.5, w: 0.64, h: 0.28, c: 'FFFFFF', a: 0.85, sh: 0.025 }],
        content: [
          [{ t: 'rect', x: 0.045, y: 0.16, w: 0.005, h: 0.08, c: 'A', a: 1 }],
          [{ t: 'rect', x: 0.5, y: 0.955, w: 0.88, h: 0.0012, c: '111111', a: 0.15 }],
        ],
        thanks: [{ t: 'rect', x: 0.5, y: 0.5, w: 0.64, h: 0.28, c: 'FFFFFF', a: 0.85, sh: 0.025 }],
      },
      tlT: { y: 1.8, h: 1.2, size: 46 },
    },
    {
      id: 'corp-circle', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Корпоратив: круг', ro: 'Corporate: cerc', en: 'Corporate: circle' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'EAF4F8', transp: 0, line: 'C6DDE8', lineTransp: 0, shadow: false, radius: 0.04 },
      c: { title: '0F2A44', kicker: '1E78B8', footer: '6B8294', cardText: '0F2A44', cardMuted: '4A6275', accent: '1E78B8', accent2: '7CC4E4' },
      tl: { x: 3.1, y: 1.75, w: 3.8, h: 1.3, size: 32, align: 'center', valign: 'middle', color: '0F2A44', sub: '4A6275' },
      font: CORP, doc: { accent: '1E78B8', band: ['0F2A44', '1E78B8'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 1, c: '1B72B5', c2: 'A9DCEB', n: 80, seed: 11 }, { t: 'circle', x: 0.5, y: 0.5, s: 0.22, c: 'FFFFFF', a: 0.9 }],
        content: [
          [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 0.04, h: 1, c: '1B72B5', c2: 'A9DCEB', n: 18, seed: 11 }],
          [{ t: 'area', k: 'mesh', x: 0, y: 0.9, w: 1, h: 0.1, c: '1B72B5', c2: 'A9DCEB', n: 30, seed: 13 }],
        ],
        thanks: [{ t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 1, c: '1B72B5', c2: 'A9DCEB', n: 80, seed: 15 }, { t: 'circle', x: 0.5, y: 0.5, s: 0.22, c: 'FFFFFF', a: 0.9 }],
      },
      tlT: { x: 3.1, y: 1.9, w: 3.8, h: 1.0, size: 32 },
    },
    {
      id: 'editorial-bordeaux', dark: true, upper: true, kickless: true, hbold: false, cat: 'dark',
      name: { ru: 'Журнал: бордо', ro: 'Revistă: bordo', en: 'Editorial: bordeaux' },
      bg: { base: ['6B0F0A', '6B0F0A'], angle: 180 },
      card: { fill: 'F6E3BD', transp: 0, line: 'E9C98F', lineTransp: 0, shadow: false, radius: 0.02 },
      c: { title: 'F6E3BD', kicker: 'FF8A73', footer: 'E6A08F', cardText: '3A0B08', cardMuted: '7A3B30', accent: 'E2553F', accent2: 'FF8A73' },
      tl: { x: 0.8, y: 1.2, w: 8.4, h: 2.3, size: 64, align: 'center', valign: 'middle', color: 'F6E3BD', sub: 'FF8A73' },
      font: { head: 'Georgia', body: 'Georgia' }, doc: { accent: 'B3261E', band: ['6B0F0A', 'B3261E'], font: 'Georgia', paper: 'FFFFFF' },
      deco: {
        title: [
          { t: 'rect', x: 0.5, y: 0.085, w: 0.9, h: 0.0012, c: 'F6E3BD', a: 0.5 }, { t: 'rect', x: 0.5, y: 0.895, w: 0.9, h: 0.0012, c: 'F6E3BD', a: 0.5 },
        ],
        content: [
          [{ t: 'rect', x: 0.5, y: 0.902, w: 0.88, h: 0.0012, c: 'F6E3BD', a: 0.4 }],
          [{ t: 'rect', x: 0.5, y: 0.902, w: 0.88, h: 0.0012, c: 'F6E3BD', a: 0.4 }, { t: 'rect', x: 0.06, y: 0.902, w: 0.06, h: 0.008, c: 'FF8A73', a: 1 }],
        ],
        thanks: [
          { t: 'rect', x: 0.5, y: 0.085, w: 0.9, h: 0.0012, c: 'F6E3BD', a: 0.5 }, { t: 'rect', x: 0.5, y: 0.895, w: 0.9, h: 0.0012, c: 'F6E3BD', a: 0.5 },
        ],
      },
      tlT: { size: 58 },
    },
    {
      id: 'corp-navy', dark: true, kickless: true, hbold: true, cat: 'dark',
      name: { ru: 'Корпоратив: тёмно-синий', ro: 'Corporate: bleumarin', en: 'Corporate: navy' },
      bg: { base: ['0E1B33', '12244A'], angle: 150 },
      card: { fill: '1A2F57', transp: 0, line: '2F4A7C', lineTransp: 0, shadow: false, radius: 0.04 },
      c: { title: 'FFFFFF', kicker: '7DB8FF', footer: '8FA5C8', cardText: 'FFFFFF', cardMuted: 'B9CCE8', accent: '6FB4FF', accent2: '3E7FD6' },
      tl: { x: 0.8, y: 1.55, w: 6.2, h: 1.7, size: 44, align: 'left', valign: 'middle', color: 'FFFFFF', sub: 'B9CCE8' },
      font: CORP, doc: { accent: '2F6FD0', band: ['0E1B33', '3E7FD6'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [
          { t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 1, c: '0A1E40', c2: '2A62A8', n: 60, seed: 7 },
          { t: 'blob', x: 0.25, y: 0.5, s: 0.45, c: '0A1E40', a: 0.8 },
          { t: 'area', k: 'facets', x: 0.62, y: 0, w: 0.38, h: 1, dens: 'r', cell: 0.06, seed: 5, cols: ['4A7FC1', '2A62A8', 'FFFFFF'] },
        ],
        content: [
          [{ t: 'area', k: 'facets', x: 0, y: 0, w: 0.04, h: 1, dens: 'b', cell: 0.06, seed: 3, cols: ['4A7FC1', '2A62A8', 'FFFFFF'] }],
          [{ t: 'area', k: 'facets', x: 0.7, y: 0.9, w: 0.3, h: 0.1, dens: 'r', cell: 0.05, seed: 4, cols: ['4A7FC1', '2A62A8', 'FFFFFF'] }],
        ],
        thanks: [
          { t: 'area', k: 'mesh', x: 0, y: 0, w: 1, h: 1, c: '0A1E40', c2: '2A62A8', n: 60, seed: 9 },
          { t: 'blob', x: 0.25, y: 0.5, s: 0.45, c: '0A1E40', a: 0.8 },
          { t: 'area', k: 'facets', x: 0.62, y: 0, w: 0.38, h: 1, dens: 'r', cell: 0.06, seed: 7, cols: ['4A7FC1', '2A62A8', 'FFFFFF'] },
        ],
      },
      tlT: { x: 0.8, w: 6.2, y: 1.7, h: 1.4, size: 48, align: 'left' },
    },
    // ---- строгие и редакционные ----
    {
      id: 'academic', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Академический', ro: 'Academic', en: 'Academic' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'F4F6FA', transp: 0, line: 'DBE1EC', lineTransp: 0, shadow: false, radius: 0.03 },
      c: { title: '14264A', kicker: '8A6D25', footer: '7A8499', cardText: '14264A', cardMuted: '505B74', accent: '1F3A6E', accent2: 'B8953F' },
      tl: { x: 0.8, y: 0.75, w: 8.4, h: 2.35, size: 44, align: 'left', valign: 'bottom', color: 'FFFFFF', sub: 'E4C877' },
      tlT: { y: 0.9, h: 2.2, size: 44 },
      font: { head: 'Cambria', body: 'Calibri' }, doc: { accent: '1F3A6E', band: ['14264A', '1F3A6E'], font: 'Calibri', paper: 'FFFFFF' },
      deco: {
        title: [box(0, 0, 1, 0.72, '14264A'), box(0, 0.72, 1, 0.012, 'B8953F')],
        content: [
          [box(0, 0, 1, 0.016, '14264A'), box(0.06, 0.272, 0.055, 0.008, 'B8953F')],
          [box(0, 0, 0.018, 1, '14264A'), box(0.06, 0.272, 0.055, 0.008, 'B8953F')],
        ],
        thanks: [box(0, 0, 1, 0.72, '14264A'), box(0, 0.72, 1, 0.012, 'B8953F')],
      },
    },
    {
      id: 'swiss', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Швейцарская сетка', ro: 'Grilă elvețiană', en: 'Swiss grid' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'F2F2F2', transp: 0, line: 'E2E2E2', lineTransp: 0, shadow: false, radius: 0.001 },
      c: { title: '0A0A0A', kicker: 'D71F17', footer: '6E6E6E', cardText: '0A0A0A', cardMuted: '454545', accent: 'D71F17', accent2: '0A0A0A' },
      tl: { x: 0.6, y: 1.9, w: 5.3, h: 2.4, size: 46, align: 'left', valign: 'bottom', color: '0A0A0A', sub: '454545' },
      tlT: { x: 4.3, y: 1.5, w: 5.1, h: 2.0, size: 46 },
      font: { head: 'Arial', body: 'Arial' }, doc: { accent: 'D71F17', band: ['0A0A0A', 'D71F17'], font: 'Arial', paper: 'FFFFFF' },
      deco: {
        title: [box(0.63, 0, 0.37, 0.895, 'D71F17'), box(0.06, 0.09, 0.12, 0.014, '0A0A0A')],
        content: [
          [box(0.06, 0.05, 0.88, 0.007, '0A0A0A')],
          [box(0.957, 0.07, 0.02, 0.036, 'D71F17'), box(0.06, 0.902, 0.88, 0.0025, '0A0A0A')],
        ],
        thanks: [box(0, 0, 0.37, 0.895, 'D71F17'), box(0.82, 0.09, 0.12, 0.014, '0A0A0A')],
      },
    },
    {
      id: 'blueprint', dark: true, kickless: true, hbold: true, cat: 'dark',
      name: { ru: 'Чертёж', ro: 'Schiță tehnică', en: 'Blueprint' },
      bg: { base: ['10305A', '0B2344'], angle: 160, pattern: 'grid', patternColor: '2B578F' },
      card: { fill: '143761', transp: 0, line: '4F7DB8', lineTransp: 0, shadow: false, radius: 0.02 },
      c: { title: 'FFFFFF', kicker: '7FD8FF', footer: '9BBAE0', cardText: 'FFFFFF', cardMuted: 'C6D9F2', accent: '7FD8FF', accent2: 'FFC857' },
      tl: { x: 0.9, y: 1.25, w: 8.2, h: 2.2, size: 46, align: 'left', valign: 'bottom', color: 'FFFFFF', sub: '7FD8FF' },
      tlT: { y: 1.4, h: 2.0, size: 52 },
      font: { head: 'Bahnschrift', body: 'Segoe UI' }, doc: { accent: '1F5F99', band: ['0B2344', '1F5F99'], font: 'Segoe UI', paper: 'FFFFFF' },
      deco: {
        title: [...corners(0.02, 0.03, 'C6D9F2'), ...ruler(0.09, 0.86, 0.5, '7FD8FF')],
        content: [
          [box(0.022, 0.04, 0.035, 0.004, '7FD8FF'), box(0.022, 0.04, 0.0025, 0.062, '7FD8FF'), box(0.943, 0.956, 0.035, 0.004, '7FD8FF'), box(0.976, 0.898, 0.0025, 0.062, '7FD8FF')],
          [...ruler(0.06, 0.935, 0.22, '7FD8FF')],
        ],
        thanks: [...corners(0.02, 0.03, 'C6D9F2'), ...ruler(0.09, 0.86, 0.5, '7FD8FF')],
      },
    },
    {
      id: 'editorial-white', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Журнал: белый', ro: 'Revistă: alb', en: 'Editorial: white' },
      bg: { base: ['FBFBF9', 'FBFBF9'], angle: 180 },
      card: { fill: 'F0EFEA', transp: 0, line: 'DDDBD3', lineTransp: 0, shadow: false, radius: 0.01 },
      c: { title: '111111', kicker: 'A80F27', footer: '77736C', cardText: '111111', cardMuted: '4C4944', accent: 'A80F27', accent2: '111111' },
      tl: { x: 0.8, y: 1.35, w: 8.4, h: 2.2, size: 54, align: 'center', valign: 'middle', color: '111111', sub: 'A80F27' },
      tlT: { size: 56 },
      font: { head: 'Palatino Linotype', body: 'Palatino Linotype' }, doc: { accent: 'A80F27', band: ['111111', '3A3A3A'], font: 'Palatino Linotype', paper: 'FFFFFF' },
      deco: {
        title: [box(0.05, 0.072, 0.9, 0.016, '111111'), box(0.05, 0.102, 0.9, 0.003, '111111'), box(0.05, 0.855, 0.9, 0.003, '111111'), box(0.05, 0.872, 0.9, 0.016, '111111')],
        content: [
          [box(0.06, 0.047, 0.88, 0.012, '111111')],
          [box(0.06, 0.268, 0.88, 0.003, '111111')],
        ],
        thanks: [box(0.05, 0.072, 0.9, 0.016, '111111'), box(0.05, 0.102, 0.9, 0.003, '111111'), box(0.05, 0.855, 0.9, 0.003, '111111'), box(0.05, 0.872, 0.9, 0.016, '111111')],
      },
    },
    {
      id: 'editorial-forest', dark: true, kickless: true, hbold: false, cat: 'dark',
      name: { ru: 'Журнал: лес', ro: 'Revistă: pădure', en: 'Editorial: forest' },
      bg: { base: ['123A2E', '123A2E'], angle: 180 },
      card: { fill: 'F2EBD9', transp: 0, line: 'D9CFB4', lineTransp: 0, shadow: false, radius: 0.02 },
      c: { title: 'F2EBD9', kicker: 'E8B96B', footer: 'A9C2B4', cardText: '123A2E', cardMuted: '3F5E50', accent: 'B8741A', accent2: 'E8B96B' },
      tl: { x: 0.7, y: 1.0, w: 5.9, h: 2.5, size: 50, align: 'left', valign: 'bottom', color: 'F2EBD9', sub: 'E8B96B' },
      tlT: { x: 3.75, w: 5.7, y: 1.0, h: 2.4, size: 52 },
      font: { head: 'Georgia', body: 'Georgia' }, doc: { accent: '1F5443', band: ['123A2E', '1F5443'], font: 'Georgia', paper: 'FFFFFF' },
      deco: {
        title: [...arch(0.825, 0.43, 0.125, '1F5443', 0.89), ...arch(0.825, 0.47, 0.085, 'E8B96B', 0.89), box(0.06, 0.89, 0.89, 0.003, 'F2EBD9', 0.45)],
        content: [
          [box(0.06, 0.902, 0.88, 0.003, 'F2EBD9', 0.45)],
          [{ t: 'half', x: 0.05, y: 1.0, s: 0.035, c: 'E8B96B', a: 1 }],
        ],
        thanks: [...arch(0.175, 0.43, 0.125, '1F5443', 0.89), ...arch(0.175, 0.47, 0.085, 'E8B96B', 0.89), box(0.05, 0.89, 0.89, 0.003, 'F2EBD9', 0.45)],
      },
    },
    {
      id: 'corp-peaks', dark: false, kickless: true, hbold: true, cat: 'light',
      name: { ru: 'Корпоратив: горы', ro: 'Corporate: munți', en: 'Corporate: peaks' },
      bg: { base: ['FFFFFF', 'FFFFFF'], angle: 180 },
      card: { fill: 'EDF2F7', transp: 0, line: 'D0DCE8', lineTransp: 0, shadow: false, radius: 0.04 },
      c: { title: '10233B', kicker: '2C5F8A', footer: '6C7D91', cardText: '10233B', cardMuted: '4A5A70', accent: '2C5F8A', accent2: '7FA8C9' },
      tl: { x: 0.7, y: 0.4, w: 8.6, h: 1.55, size: 42, align: 'left', valign: 'bottom', color: '10233B', sub: '4A5A70' },
      tlT: { y: 0.4, h: 1.55, size: 48 },
      font: CORP, doc: { accent: '2C5F8A', band: ['10233B', '2C5F8A'], font: 'Open Sans', paper: 'FFFFFF' },
      deco: {
        title: [{ t: 'area', k: 'peaks', x: 0, y: 0.42, w: 1, h: 0.482, c: '12324F', c2: 'FFFFFF', seed: 5 }],
        content: [
          [box(0, 0, 0.018, 1, '2C5F8A')],
          [{ t: 'area', k: 'peaks', x: 0, y: 0.89, w: 0.46, h: 0.11, c: '12324F', c2: 'FFFFFF', seed: 8 }],
        ],
        thanks: [{ t: 'area', k: 'peaks', x: 0, y: 0.42, w: 1, h: 0.482, c: '12324F', c2: 'FFFFFF', seed: 11 }],
      },
    },
  ];

  // ---------- Новогодние шаблоны ----------
  // Рисунки (ели, сугробы, игрушки, гирлянда) рисует paint.js; здесь только расстановка
  const art = (k, o) => ({ t: 'winter', k, ...o });
  const flurry = (seed, n, big = 0, c = 'FFFFFF', a = 1) => art('flurry', { seed, n, big, c, a });
  const hill = (c, c2, ...pts) => art('hill', { c, c2, pts });
  const fir = (x, y, s, c, c2, snow) => art('fir', { x, y, s, c, c2, snow });
  const winter = (o) => ({
    dark: true, kickless: true, hbold: true, cat: 'dark', ny: true, font: FONT,
    tl: { x: 1, y: 1.05, w: 8, h: 1.8, size: 50, align: 'center', valign: 'bottom', color: o.c.title, sub: o.c.cardText },
    ...o,
  });

  const NIGHT = (x, y, s) => fir(x, y, s, '1D5C4C', '2A7A62', 'E8F1FF');
  const nightGround = [hill('6F8FD0', '4C6BB0', 0.82, 0.77, 0.86, 0.9, 0.8, 0.84), hill('F4F8FF', 'BFD3F5', 0.9, 0.94, 0.91, 0.96, 0.92, 0.89)];
  const nightLow = [hill('6F8FD0', '4C6BB0', 0.945, 0.975, 0.955, 0.985, 0.96), hill('F4F8FF', 'BFD3F5', 0.985, 0.965, 0.995, 0.97, 0.98)];
  const FROST = (x, y, s) => fir(x, y, s, '3F7CAC', '5B98C6', 'FFFFFF');
  const frostGround = [hill('C3DDF3', 'A9CBEA', 0.83, 0.78, 0.87, 0.9, 0.81, 0.85), hill('FFFFFF', 'E3F0FB', 0.9, 0.94, 0.91, 0.96, 0.92, 0.89)];
  const frostLow = [hill('C3DDF3', 'A9CBEA', 0.945, 0.975, 0.955, 0.985, 0.96), hill('FFFFFF', 'E3F0FB', 0.985, 0.965, 0.995, 0.97, 0.98)];
  const gold = (x, y, s) => art('bauble', { x, y, s, c: 'E5AE38', c2: 'FFF0B8', c3: '8A5C10' });
  const green = (x, y, s) => art('bauble', { x, y, s, c: '1F7A55', c2: 'A8E6C8', c3: '0B3A27' });
  const ivory = (x, y, s) => art('bauble', { x, y, s, c: 'EDE3D0', c2: 'FFFFFF', c3: 'A8967A' });
  const sprig = (x, y, s, r, seed) => art('sprig', { x, y, s, r, seed });
  const lights = (y, sag, swags, o = {}) => art('lights', { y, sag, swags, ...o });

  LIST.push(
    winter({
      id: 'ny-night', name: { ru: 'Новый год: зимняя ночь', ro: 'Anul Nou: noapte de iarnă', en: 'New Year: winter night' },
      bg: { base: ['070F2E', '2A4C8F'], angle: 180, blobs: [[0.5, 0.95, 0.45, '5C7FC9', 0.45]] },
      card: { fill: 'FFFFFF', transp: 88, line: 'FFFFFF', lineTransp: 75, shadow: false, radius: 0.14 },
      c: { title: 'FFFFFF', kicker: 'FFD97A', footer: '243660', cardText: 'FFFFFF', cardMuted: 'D5DEF5', accent: 'FFD97A', accent2: '8FB4F5' },
      doc: { accent: '23407A', band: ['0B1640', '23407A'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [flurry(11, 130, 7), art('moon', { x: 0.865, y: 0.19, s: 0.033 }), ...nightGround,
          NIGHT(0.075, 0.93, 0.19), NIGHT(0.165, 0.94, 0.12), NIGHT(0.925, 0.91, 0.16), NIGHT(0.85, 0.95, 0.09)],
        content: [
          [flurry(3, 60, 0, 'FFFFFF', 0.7), ...nightLow, NIGHT(0.028, 0.975, 0.075)],
          [flurry(8, 60, 0, 'FFFFFF', 0.7), ...nightLow, NIGHT(0.972, 0.975, 0.075)],
        ],
        thanks: [flurry(21, 130, 7), ...nightGround, NIGHT(0.09, 0.93, 0.2), NIGHT(0.18, 0.95, 0.11), NIGHT(0.91, 0.93, 0.2), NIGHT(0.82, 0.95, 0.11)],
      },
    }),
    winter({
      id: 'ny-red', name: { ru: 'Новый год: красный', ro: 'Anul Nou: roșu', en: 'New Year: red' },
      bg: { base: ['5E0A16', 'A91D2C'], angle: 150, grain: true, blobs: [[0.5, 0.35, 0.45, 'D6424A', 0.55]] },
      card: { fill: 'FFF8EC', transp: 0, line: 'E9C77B', lineTransp: 0, shadow: true, radius: 0.14 },
      c: { title: 'FFF1C9', kicker: 'FFD97A', footer: 'F6D8C8', cardText: '4A0D15', cardMuted: '7C3A40', accent: 'C28A1E', accent2: '1F6B4F' },
      tl: { x: 1, y: 1.2, w: 8, h: 1.8, size: 50, align: 'center', valign: 'bottom', color: 'FFF1C9', sub: 'FFE7D6' },
      doc: { accent: 'A51C2C', band: ['7A0F1D', 'B3202F'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [flurry(5, 70, 0, 'FFE3A0', 0.7), gold(0.085, 0.27, 0.035), ivory(0.165, 0.16, 0.022), green(0.915, 0.31, 0.04), gold(0.83, 0.17, 0.025),
          sprig(-0.01, 1.01, 0.22, -32, 4), sprig(1.01, 1.01, 0.22, 212, 9)],
        content: [
          [flurry(7, 40, 0, 'FFE3A0', 0.45), sprig(-0.012, 1.012, 0.1, -20, 4)],
          [flurry(9, 40, 0, 'FFE3A0', 0.45), sprig(-0.012, 1.012, 0.1, -20, 12)],
        ],
        thanks: [flurry(13, 80, 0, 'FFE3A0', 0.7), gold(0.1, 0.3, 0.042), green(0.9, 0.3, 0.042), sprig(-0.01, 1.01, 0.24, -30, 6), sprig(1.01, 1.01, 0.24, 210, 2)],
      },
    }),
    winter({
      id: 'ny-frost', dark: false, cat: 'light', name: { ru: 'Новый год: мороз', ro: 'Anul Nou: ger', en: 'New Year: frost' },
      bg: { base: ['F6FBFF', 'CFE4F7'], angle: 180, blobs: [[0.86, 0.14, 0.3, 'FFFFFF', 0.9]] },
      card: { fill: 'FFFFFF', transp: 10, line: 'C4DCF0', lineTransp: 0, shadow: false, radius: 0.14 },
      c: { title: '12365C', kicker: '2F78C4', footer: '4A6580', cardText: '12365C', cardMuted: '45627F', accent: '2F78C4', accent2: '7FB8E6' },
      doc: { accent: '2F78C4', band: ['12365C', '2F78C4'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [flurry(17, 70, 10, '6FA6DA', 0.8), ...frostGround, FROST(0.075, 0.93, 0.19), FROST(0.165, 0.94, 0.12), FROST(0.925, 0.91, 0.16), FROST(0.85, 0.95, 0.09)],
        content: [
          [flurry(19, 45, 0, '6FA6DA', 0.7), ...frostLow, FROST(0.028, 0.975, 0.075)],
          [flurry(23, 45, 0, '6FA6DA', 0.7), ...frostLow, FROST(0.972, 0.975, 0.075)],
        ],
        thanks: [flurry(29, 70, 10, '6FA6DA', 0.8), ...frostGround, FROST(0.09, 0.93, 0.2), FROST(0.18, 0.95, 0.11), FROST(0.91, 0.93, 0.2), FROST(0.82, 0.95, 0.11)],
      },
    }),
    winter({
      id: 'ny-lights', name: { ru: 'Новый год: гирлянда', ro: 'Anul Nou: ghirlandă', en: 'New Year: lights' },
      bg: { base: ['071F19', '14503C'], angle: 170, grain: true, blobs: [[0.5, 0.45, 0.4, '1F7055', 0.6]] },
      card: { fill: 'FFFFFF', transp: 89, line: 'E9C77B', lineTransp: 55, shadow: false, radius: 0.14 },
      c: { title: 'FFE7A3', kicker: 'FFD34D', footer: 'B9D3C6', cardText: 'FFFFFF', cardMuted: 'D2E6DC', accent: 'FFD34D', accent2: 'FF7A6B' },
      doc: { accent: '16493A', band: ['0C2A22', '16493A'], font: 'Onest', paper: 'FFFFFF' },
      deco: {
        title: [flurry(31, 45, 0, 'FFE9A8', 0.55), lights(0.015, 0.085, 4), sprig(-0.01, 1.01, 0.22, -30, 7), sprig(1.01, 1.01, 0.22, 210, 3)],
        content: [
          [lights(-0.006, 0.022, 6, { size: 0.0075 })],
          [lights(-0.006, 0.022, 6, { size: 0.0075, shift: 2 })],
        ],
        thanks: [flurry(37, 45, 0, 'FFE9A8', 0.55), lights(0.015, 0.085, 4, { shift: 1 }), sprig(-0.01, 1.01, 0.24, -30, 8), sprig(1.01, 1.01, 0.24, 210, 5)],
      },
    }),
  );

  // Шрифты на выбор. app — встроены в приложение (есть кириллица), win — стандартные шрифты Windows/Office
  const FONTS = [
    { n: 'Onest', g: 'app' }, { n: 'Unbounded', g: 'app' }, { n: 'Inter', g: 'app' }, { n: 'Montserrat', g: 'app' },
    { n: 'Roboto', g: 'app' }, { n: 'Open Sans', g: 'app' }, { n: 'Source Sans 3', g: 'app' }, { n: 'Fira Sans', g: 'app' },
    { n: 'Lora', g: 'app', serif: true }, { n: 'Bitter', g: 'app', serif: true }, { n: 'Comic Relief', g: 'app' },
    { n: 'Segoe UI', g: 'win' }, { n: 'Arial', g: 'win' }, { n: 'Calibri', g: 'win' }, { n: 'Verdana', g: 'win' },
    { n: 'Tahoma', g: 'win' }, { n: 'Trebuchet MS', g: 'win' }, { n: 'Century Gothic', g: 'win' }, { n: 'Bahnschrift', g: 'win' },
    { n: 'Georgia', g: 'win', serif: true }, { n: 'Cambria', g: 'win', serif: true }, { n: 'Times New Roman', g: 'win', serif: true },
    { n: 'Palatino Linotype', g: 'win', serif: true }, { n: 'Impact', g: 'win' }, { n: 'Consolas', g: 'win' }, { n: 'Courier New', g: 'win' },
  ];
  const fontOk = (n) => typeof n === 'string' && FONTS.some((f) => f.n === n);
  // Копия шаблона с выбранными пользователем шрифтами (только из белого списка)
  function withFonts(D, head, body) {
    const h = fontOk(head) ? head : null, b = fontOk(body) ? body : null;
    if (!h && !b) return D;
    return { ...D, font: { head: h || D.font.head, body: b || D.font.body }, doc: { ...D.doc, font: b || D.doc.font } };
  }

  const byId = (id) => LIST.find((d) => d.id === id) || LIST[0];

  // ---------- Свои темы: из нескольких цветов собирается полноценный шаблон ----------
  const HEX = /^[0-9A-Fa-f]{6}$/;
  const lum = (hex) => {
    const n = parseInt(hex, 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  };
  const shade = (hex, k) => {
    const n = parseInt(hex, 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return (c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255)).toUpperCase();
  };
  const onAccent = (hex) => (lum(hex) > 0.62 ? '111111' : 'FFFFFF');
  // Фон-картинка только у чётных слайдов: у нечётных чистый фон шаблона с декором (разнообразие)
  const photoBg = () => false; // картинки только в аккуратных рамках, не под текстом

  function makeCustom(o) {
    const nm2 = { ru: String(o.name || 'Моя тема'), ro: String(o.name || 'Tema mea'), en: String(o.name || 'My theme') };
    if (o.base) {
      const B = LIST.find((d) => d.id === o.base && !d.custom) || LIST[0];
      return { ...withFonts(B, o.fHead, o.fBody), id: String(o.id), custom: true, old: false, name: nm2, author: '' };
    }
    const bg1 = HEX.test(o.bg1 || '') ? o.bg1.toUpperCase() : '1B1B2F';
    const bg2 = HEX.test(o.bg2 || '') ? o.bg2.toUpperCase() : bg1;
    const ac = HEX.test(o.accent || '') ? o.accent.toUpperCase() : '007AFF';
    const ac2 = HEX.test(o.accent2 || '') ? o.accent2.toUpperCase() : ac;
    const dark = lum(bg1) < 0.5;
    const head = o.head === 'Onest' ? 'Onest' : 'Unbounded';
    return withFonts({
      id: String(o.id), custom: true, dark, name: nm2,
      bg: { base: [bg1, bg2], angle: 160, blobs: [[0.85, 0.2, 0.45, ac, 0.28]] },
      card: dark ? GLASS : { fill: 'FFFFFF', transp: 0, line: 'FFFFFF', lineTransp: 100, shadow: true, radius: 0.22 },
      cat: o.cat || (dark ? 'dark' : 'light'), author: o.author ? String(o.author).slice(0, 40) : '',
      c: dark
        ? { title: 'FFFFFF', kicker: ac, footer: 'D8DEEE', cardText: 'FFFFFF', cardMuted: 'D3DAEA', accent: ac, accent2: ac2 }
        : { title: '111111', kicker: '8E8E93', footer: '8E8E93', cardText: '111111', cardMuted: '6C6C70', accent: ac, accent2: ac2 },
      deco: o.deco && typeof o.deco === 'object' ? o.deco : null,
      font: { head, body: 'Onest' },
      doc: { accent: ac, band: dark ? [bg1, ac] : [ac, shade(ac, 0.6)], font: 'Onest', paper: 'FFFFFF' },
    }, o.fHead, o.fBody);
  }
  // Список фигур декора для слайда: kind = title | content | thanks, idx = номер слайда (чередует варианты)
  function decoFor(D, kind, idx = 0) {
    const dc = D && D.deco;
    if (!dc) return [];
    if (kind === 'title') return dc.title || [];
    if (kind === 'thanks') return dc.thanks || dc.title || [];
    const v = dc.content || [];
    return v.length ? v[Math.abs(idx) % v.length] : [];
  }

  // Добавляет (или заменяет) свои темы в общем списке; остальные не трогает
  function setCustom(list) {
    for (let i = LIST.length - 1; i >= 0; i--) if (LIST[i].custom) LIST.splice(i, 1);
    for (const o of Array.isArray(list) ? list : []) if (o && /^c-[\w-]{1,24}$/.test(o.id)) LIST.push(makeCustom(o));
  }
  const css = (hex, a) => {
    const n = parseInt(hex, 16);
    const rgb = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    return a == null || a === 1 ? `#${hex}` : `rgba(${rgb},${a})`;
  };
  const nm = (d, lang) => d.name[lang] || d.name.en;

  // ---------- Разбор пунктов и выбор раскладки ----------
  // «Термин — определение» или «Термин: определение» превращаются в пары.
  function parseItem(b) {
    const s = String(b).trim();
    const m = s.match(/^(.{2,60}?)\s+[—–-]\s+(.+)$/) || s.match(/^([^:]{2,60}):\s+(.+)$/);
    return m ? { t: m[1].trim(), d: m[2].trim() } : { t: s, d: '' };
  }

  // Фото на весь слайд: у каждого третьего раздела с картинкой и текстом
  const hasChart = (s) => !!(s.chart && s.chart.values && s.chart.values.length >= 2);
  const statsOf = (s) => (Array.isArray(s.stats) ? s.stats.filter((x) => x && (x.v || x.l)).slice(0, 4) : []);
  const isPhoto = () => false;

  // Область под основное содержимое: ниже блока цифр, если он есть
  const isBig = (s) => statsOf(s).length === 1 && (s.bullets || []).length <= 1 && !hasChart(s) && !s.image;
  const bodyArea = (s) => (statsOf(s).length && !isBig(s) ? { X: 0.6, Y: 2.9, W: 8.8, H: 2.05, stats: true } : { X: 0.6, Y: 1.75, W: 8.8, H: 3.2, stats: false });

  // Цвета графиков: акцент шаблона первым
  const chartColors = (D) => {
    const base = ['F26B1D', '5B4BDB', '14B8A6', 'F59E0B', 'EC4899', '3B82F6'];
    return [D.c.accent, ...base.filter((c) => c !== D.c.accent)].slice(0, 6);
  };

  const isDateItem = (it) => /^(\d{3,4}|\d{1,2}[.\s]+\p{L}+(\s+\d{3,4})?|[IVXL]+\s)/u.test(it.t);

  // idx — номер слайда: подходящие макеты чередуются, чтобы соседние слайды не выглядели одинаково
  // Ручной выбор макета: section.layout. Возвращает null, если макет не подходит к содержимому.
  const LAYOUTS = ['list', 'numbered', 'stack', 'duo', 'cols2', 'row', 'flow', 'statement', 'compare', 'band', 'split', 'agenda', 'team', 'quote', 'steps', 'circle', 'photoR'];
  function layoutOk(t, section, items) {
    const n = items.length, hasImg = !!section.image;
    switch (t) {
      case 'list': case 'numbered': return n >= 1;
      case 'row': return n >= 2 && n <= 4;
      case 'stack': return n >= 2 && n <= 6;
      case 'duo': return n >= 3;
      case 'cols2': return n >= 4;
      case 'flow': return n >= 3 && n <= 5;
      case 'statement': return n <= 2;
      case 'compare': return n === 2;
      case 'band': return hasImg && n >= 2 && n <= 4;
      case 'split': return hasImg;
      case 'circle': return hasImg && n >= 1 && n <= 5;
      case 'photoR': return hasImg;
      case 'agenda': return n >= 3 && n <= 7;
      case 'team': return n >= 2 && n <= 4;
      case 'quote': return n >= 1 && n <= 2;
      case 'steps': return n >= 3 && n <= 5;
    }
    return false;
  }
  function forceLayout(section, items) {
    const t = section.layout;
    if (!t || t === 'auto' || !LAYOUTS.includes(t) || statsOf(section).length || !layoutOk(t, section, items)) return null;
    if (t === 'flow') return { type: 'timeline', items: items.map((i, k) => ({ t: String(k + 1), d: i.d ? `${i.t} — ${i.d}` : i.t })) };
    if (t === 'split') return { type: 'split', variant: 'narrow', items };
    if (t === 'photoR') return { type: 'split', variant: 'wide', items };
    return { type: t, items };
  }
  function availableLayouts(section) {
    const items = (section.bullets || []).map(parseItem);
    if (statsOf(section).length) return [];
    return LAYOUTS.filter((t) => layoutOk(t, section, items));
  }

  function pickLayout(section, idx = 0) {
    const items = (section.bullets || []).map(parseItem);
    const n = items.length;
    if (hasChart(section)) return { type: 'chart', items };
    const forced = forceLayout(section, items);
    if (forced) return forced;
    if (isBig(section)) return { type: 'bignum', items, stat: statsOf(section)[0] };
    if (section.image) {
      const k = Math.abs(idx) % 4;
      if (k === 3 && n >= 2 && n <= 4 && !statsOf(section).length) return { type: 'band', items };
      return { type: 'split', variant: k % 2 ? 'wide' : 'narrow', items };
    }
    const stats = statsOf(section).length > 0;
    if (n >= 3 && n <= 5 && items.every(isDateItem)) return { type: 'timeline', items };
    if (n <= 1) return { type: stats ? 'list' : 'statement', items };
    const withDesc = items.filter((i) => i.d).length;
    const maxLen = Math.max(...items.map((i) => (i.t + i.d).length));
    const short = items.every((i) => (i.t + i.d).length <= 48);
    if (n === 2 && items.every((i) => i.d) && maxLen <= 130 && !stats) return { type: 'compare', items };
    if (n >= 3 && n <= 5 && short && !stats && Math.abs(idx) % 3 === 1) {
      return { type: 'timeline', items: items.map((i, k) => ({ t: String(k + 1), d: i.d ? `${i.t} — ${i.d}` : i.t })) };
    }
    let opts;
    if (n <= 6 && withDesc >= Math.ceil(n / 2) && maxLen <= 90) opts = ['numbered', 'stack', 'duo', 'numbered', 'cols2'];
    else if (!stats && n <= 4 && withDesc < Math.ceil(n / 2) && maxLen <= 70) opts = ['row', 'duo', 'list', 'cols2'];
    else opts = n >= 4 ? ['list', 'cols2', 'duo', 'list', 'stack'] : ['list', 'duo'];
    if (stats) opts = opts.filter((t) => t !== 'stack');
    if (opts.includes('stack') && (n > 6 || maxLen > 140 || items.some((i) => !i.d && i.t.length > 60))) opts = opts.filter((t) => t !== 'stack');
    if (opts.includes('duo') && (n < 3 || maxLen > 160 || items[0].t.length > 70)) opts = opts.filter((t) => t !== 'duo');
    if (opts.includes('cols2') && (n < 4 || maxLen > 160)) opts = opts.filter((t) => t !== 'cols2');
    return { type: opts[Math.abs(idx) % opts.length], items };
  }

  // Цитата: «Текст — Автор» режем по ПОСЛЕДНЕМУ тире; автор может быть и вторым пунктом
  function quoteParts(items) {
    const full = (i) => (i.d ? `${i.t} \u2014 ${i.d}` : i.t);
    const first = items[0] ? full(items[0]) : '';
    if (items[1]) return { q: first, a: items[1].t };
    const k = first.lastIndexOf(' \u2014 ');
    return k > 0 ? { q: first.slice(0, k), a: first.slice(k + 3) } : { q: first, a: '' };
  }

  // Инициалы для кружка «команда»: «Анна Петрова» -> «АП»
  const initials = (name) => String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0].toUpperCase()).join('') || '?';

  // Оценка высоты (дюймы) абзацев texts при ширине w (дюймы) и размере pt.
  // Оценка с запасом: широкие шрифты (Onest, Unbounded) и подстановка шрифтов в PowerPoint занимают больше места.
  // ind — отступ маркера слева (дюймы).
  function textHeight(texts, w, pt, ind) {
    const cpl = Math.max(4, Math.floor(((w - (ind || 0)) * 72) / (pt * 0.6)));
    let lines = 0;
    for (const t of texts) lines += Math.max(1, Math.ceil(String(t).length / cpl));
    return (lines * pt * 1.27) / 72 + (texts.length * Math.max(3, pt * 0.35)) / 72;
  }

  // Подбор размера шрифта (pt), чтобы текст влез в рамку w x h (дюймы).
  function fitSize(texts, w, h, maxPt, minPt, ind) {
    for (let pt = maxPt; pt >= minPt; pt -= 0.5) {
      if (textHeight(texts, w, pt, ind) <= h) return pt;
    }
    return minPt;
  }

  // Абзацы списка: у термина с описанием два абзаца (термин и описание).
  const flatTexts = (items) => items.flatMap((it) => (it.d ? [it.t, it.d] : [it.t]));

  // Размер шрифта, число колонок и высота текста для списка
  function listMetrics(items, w, h, maxPt) {
    const cols = items.length > 7 ? 2 : 1;
    const per = Math.ceil(items.length / cols);
    const cw = (w - (cols - 1) * 0.2) / cols;
    const parts = Array.from({ length: cols }, (_, c) => items.slice(c * per, (c + 1) * per));
    const IND = 0.42; // отступ маркера
    const pt = Math.min(...parts.map((p) => fitSize(flatTexts(p), cw - 0.1, h, maxPt, 9, IND)));
    const textH = Math.max(...parts.map((p) => textHeight(flatTexts(p), cw - 0.1, pt, IND)));
    return { cols, cw, parts, pt, textH };
  }

  const api = { LIST, FONTS, fontOk, withFonts, byId, isBig, onAccent, photoBg, makeCustom, setCustom, decoFor, isPhoto, hasChart, statsOf, bodyArea, chartColors, css, nm, parseItem, pickLayout, availableLayouts, initials, quoteParts, fitSize, textHeight, flatTexts, listMetrics };
  const decks = typeof module === 'object' && module.exports ? require('./decks.js') : self.DECKS;
  return decks(api);
});
