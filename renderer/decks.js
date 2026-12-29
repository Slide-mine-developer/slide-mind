/* Новые шаблоны презентаций (v2).
 * compose() описывает слайд списком простых фигур в дюймах (10 x 5.625). Один и тот же список рисуют
 * и предпросмотр (renderer.js), и экспорт в PowerPoint (generators.js), поэтому они не расходятся.
 * Трёхмерные картинки лежат в renderer/art, их рисует build/art. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DECKS = factory();
})(typeof self !== 'undefined' ? self : this, () => function install(DS) {

  const IC = typeof module === 'object' && module.exports ? require('./icons.js') : self.ICONS;
  const ART = { cover: [1920, 1080], loud: [1920, 1080], end: [1920, 1080], panel: [800, 1250], strip: [2000, 300] };

  // ---------- Шаблоны ----------
  // k: палитра обычного слайда, f: палитра акцентного слайда (цитата, большая цифра, тезис) поверх картинки
  // bg фон, ink текст, mut второстепенный текст, acc акцент, on текст на акценте, tint плашка, line линейка
  // skin: где стоит картинка на слайдах с пунктами (right, left); st: карточки fill или линейки rule
  const pal = (bg, ink, mut, acc, on, tint, line) => ({ bg, ink, mut, acc, on, tint, line });
  const U = 'Segoe UI', US = 'Segoe UI Semibold', UB = 'Segoe UI Black', G = 'Georgia', B = 'Bahnschrift';
  const deck = (id, ru, ro, en, dark, k, f, o) => ({
    id, v2: true, ny: !!o.ny, dark, cat: dark ? 'dark' : 'light', name: { ru, ro, en }, kickless: true, hbold: true, art: id.slice(2),
    bg: { base: [k.bg, k.bg], angle: 180 },
    card: { fill: k.tint, transp: 0, line: k.line, lineTransp: 0, shadow: false, radius: o.r == null ? 0.14 : o.r || 0.02 },
    c: { title: k.ink, kicker: k.acc, footer: k.mut, cardText: k.ink, cardMuted: k.mut, accent: k.acc, accent2: o.acc2 || k.mut },
    font: { head: o.head, body: o.body || U }, bold: o.bold !== false,
    doc: { accent: o.docAcc || k.acc, band: o.band || [f.bg, k.acc], font: o.body || U, paper: 'FFFFFF' },
    k, f, st: o.st || 'fill', r: o.r == null ? 0.14 : o.r, tints: o.tints || [k.tint], skin: o.skin || 'right', strip: o.strip, hs: o.hs || 30,
    cover: { x: 0.7, y: 0.75, w: 4.9, h: 2.75, size: 50, va: 'middle', ...o.cover },
  });

  const NEW = [
    deck('d-clear', 'Ясность', 'Claritate', 'Clear', false,
      pal('FFFFFF', '10131A', '566074', '2150F5', 'FFFFFF', 'EDF2FF', 'C9D0E0'), pal('2258E6', 'FFFFFF', 'EAF0FF', 'FFD25A', '10131A', '3E68F8', '8CA6FF'), {
        head: US, bold: false, tints: ['EDF2FF', 'FFF5DD', 'EDF2FF', 'E6F6FB'], strip: 'FFFFFF', cover: { bg: '2258E6', c: 'FFFFFF', sub: 'EAF0FF' },
      }),
    deck('d-poster', 'Плакат', 'Afiș', 'Poster', false,
      pal('FFF6EE', '1F0B04', '6B4A3C', 'CF3A10', 'FFFFFF', 'FFE3D0', '1F0B04'), pal('EF5420', '1F0B04', '2E1006', '1F0B04', 'FFFFFF', 'FF7A57', '1F0B04'), {
        head: 'Arial Black', body: 'Arial', bold: false, hs: 25, r: 0, tints: ['FFE3D0', 'FFD0B0', 'FFF0C8', 'FFE3D0'], acc2: 'F2B441', strip: '1F0B04', cover: { bg: 'EF5420', c: '1F0B04', sub: '1F0B04', y: 0.6, h: 2.3, size: 46, va: 'top' },
      }),
    deck('d-ink', 'Хром', 'Crom', 'Chrome', true,
      pal('0B0B0D', 'FFFFFF', 'B0B0B8', 'E9EAF0', '0B0B0D', '1C1C21', '4A4A52'), pal('050505', 'FFFFFF', 'C4C4CC', 'FFFFFF', '0B0B0D', '1C1C21', '4A4A52'), {
        head: US, bold: false, hs: 31, docAcc: '101012', band: ['101012', '4A4A52'], strip: 'FFFFFF', cover: { c: 'FFFFFF', sub: 'C4C4CC', size: 58, w: 4.7 },
      }),
    deck('d-lines', 'Золотая нить', 'Fir de aur', 'Golden thread', true,
      pal('0C2422', 'F3EDE0', 'B3C6BE', 'E3C58F', '0C2422', '16362F', '4E6E66'), pal('0C2422', 'F3EDE0', 'C9D6CF', 'E3C58F', '0C2422', '16362F', '4E6E66'), {
        head: G, bold: false, hs: 31, st: 'rule', r: 0.08, skin: 'left', docAcc: '1F5A50', band: ['0C2422', '1F5A50'], strip: 'F3EDE0', cover: { c: 'F3EDE0', sub: 'E3C58F', size: 54, w: 4.7 },
      }),
    deck('d-dunes', 'Дюны', 'Dune', 'Dunes', false,
      pal('FCF4E9', '3B1D14', '76503F', 'B34421', 'FFFFFF', 'F6E1C9', 'D9B99B'), pal('E2A877', '32160D', '32160D', '5E1A08', 'FFF6EA', 'CB6440', 'E39A78'), {
        head: G, tints: ['F6E1C9', 'FBE9CF', 'F3D6BC', 'F6E1C9'], acc2: 'E5A15A', strip: '32160D', cover: { bg: 'E8B58A', c: '32160D', sub: '32160D', y: 0.5, h: 2.1, size: 50, w: 5.3 },
      }),
    deck('d-teal', 'Бирюза', 'Turcoaz', 'Teal', false,
      pal('F5FBF9', '0B3B3A', '456865', '0B7F78', 'FFFFFF', 'DAF0EB', 'B4DAD2'), pal('086B61', 'FFFFFF', 'DDF5EE', 'FFD9C2', '0B3B3A', '17736E', '4E9A93'), {
        head: US, bold: false, r: 0.2, tints: ['DAF0EB', 'FFEBDD', 'E9F3DC', 'DAF0EB'], acc2: 'F2A07B', strip: 'FFFFFF', cover: { bg: '086B61', c: 'FFFFFF', sub: 'DDF5EE', w: 3.9, size: 44 },
      }),
    deck('d-bento', 'Бенто', 'Bento', 'Bento', false,
      pal('F1F1F4', '15151A', '55555F', '4B3BFF', 'FFFFFF', 'FFFFFF', 'D8D8DF'), pal('15151A', 'FFFFFF', 'C6C6D0', 'FFC94A', '15151A', '2A2A33', '4A4A55'), {
        head: UB, bold: false, hs: 26, r: 0.22, tints: ['FFFFFF', 'DCD8FF', 'FFE2A6', 'CFF0DC'], acc2: 'FFC94A', strip: 'FFFFFF', cover: { bg: 'F1F1F4', c: '15151A', sub: '55555F', w: 4.1, size: 42 },
      }),
    deck('d-duet', 'Дуэт', 'Duet', 'Duet', false,
      pal('F8F4FF', '20123A', '5D4F79', '6B3FD4', 'FFFFFF', 'E7DDFF', 'C3B0EE'), pal('2B1660', 'FFFFFF', 'DDD0FF', 'FFA45C', '20123A', '43278A', '8566D6'), {
        head: B, hs: 32, r: 0.24, tints: ['E7DDFF', 'FFE2CC', 'E7DDFF', 'FFE2CC'], acc2: 'FF8A3D', skin: 'left', strip: '20123A', cover: { bg: 'DCC8F3', c: '20123A', sub: '4A2F85', size: 56, w: 4.3 },
      }),
    deck('d-flute', 'Стекло', 'Sticlă', 'Glass', false,
      pal('FFFFFF', '0A1B33', '4D5E78', '0B5FD0', 'FFFFFF', 'E8F3FD', 'C2D6EA'), pal('021B5E', 'FFFFFF', 'CDE7FF', '7FE3F5', '07284F', '134A8C', '5587BE'), {
        head: US, bold: false, tints: ['E8F3FD', 'E2F8FB', 'FBE9F5', 'E8F3FD'], acc2: '27C1E0', strip: 'FFFFFF', cover: { bg: '021B5E', c: 'FFFFFF', sub: 'BFE9FF', w: 3.7, size: 46 },
      }),
    deck('d-school', 'Школа', 'Școală', 'School', false,
      pal('FFFEF8', '1D2A4D', '505C78', '2C5FD6', 'FFFFFF', 'FFF1A8', 'B9C6E4'), pal('2A66D4', 'FFFFFF', 'EAF1FF', 'FFE067', '1D2A4D', '4C86EE', '9DBDF6'), {
        head: 'Segoe Print', hs: 25, r: 0.2, tints: ['FFF1A8', 'D8EBFF', 'FFDCDC', 'DDF5D8'], acc2: 'D63A2F', strip: '1D2A4D', cover: { bg: 'FBE76A', c: '1D2A4D', sub: '1D2A4D', x: 0.6, y: 0.55, w: 5.2, h: 1.9, size: 42, va: 'top' },
      }),
    deck('d-campus', 'Кампус', 'Campus', 'Campus', false,
      pal('FFFCFA', '241318', '654E54', '8E1B2E', 'FFFFFF', 'F9EDEB', 'DCC5C6'), pal('951C2C', 'FFFFFF', 'FBE3DE', 'F7CE85', '4A0F1F', 'A93444', 'C97682'), {
        head: G, hs: 28, st: 'rule', r: 0, skin: 'left', acc2: 'C99A3F', strip: 'FFFFFF', cover: { bg: '951C2C', c: 'FFFFFF', sub: 'FBDDA8', w: 4.0, size: 42 },
      }),
    deck('d-lattice', 'Мегаполис', 'Metropolă', 'Metropolis', true,
      pal('0D1330', 'FFFFFF', 'B4BCDD', 'FFB59E', '0D1330', '1A2350', '3C4880'), pal('0D1330', 'FFFFFF', 'CCD2EC', 'FFB59E', '0D1330', '1A2350', '3C4880'), {
        head: 'Segoe UI Light', bold: false, hs: 33, r: 0.1, docAcc: '3A4BB0', band: ['0D1330', '3A4BB0'], strip: 'FFFFFF', cover: { c: 'FFFFFF', sub: 'FFB59E', size: 56, w: 4.6 },
      }),
    deck('d-gazette', 'Газета', 'Ziar', 'Gazette', false,
      pal('FAF9F6', '121212', '504D48', 'B0121C', 'FFFFFF', 'ECEAE4', '121212'), pal('222222', 'FAF9F6', 'D2CEC6', 'FF7A78', '121212', '2A2A2A', '6B6B6B'), {
        head: 'Times New Roman', body: G, hs: 34, st: 'rule', r: 0, skin: 'left', band: ['121212', 'B0121C'], strip: '121212', cover: { bg: 'F1F0EC', c: '121212', sub: 'A80F19', w: 4.4, size: 56 },
      }),
    deck('d-orbit', 'Орбита', 'Orbită', 'Orbit', true,
      pal('0B0E24', 'FFFFFF', 'B6BCDC', 'FFC46B', '0B0E24', '1A1F45', '3A4170'), pal('120F38', 'FFFFFF', 'D3CEF5', 'FFC46B', '1C1450', '4F3FAE', '8073D6'), {
        head: B, hs: 32, r: 0.18, docAcc: '3B2C8F', band: ['0B0E24', '3B2C8F'], tints: ['1A1F45', '241D52', '1A1F45', '241D52'], strip: 'FFFFFF', cover: { c: 'FFFFFF', sub: 'FFC46B', size: 54, w: 4.3 },
      }),
    deck('d-botanic', 'Ботаника', 'Botanică', 'Botanic', false,
      pal('F9FBF4', '17301F', '4F6351', '2F6B3E', 'FFFFFF', 'E6EFDA', 'BCD0B2'), pal('1C5F2B', 'FFFFFF', 'DDEFD8', 'F0DC8A', '17301F', '2F6B3E', '6E9A74'), {
        head: G, bold: false, hs: 31, r: 0.2, tints: ['E6EFDA', 'F6F0D8', 'DCEBDD', 'E6EFDA'], acc2: 'C9B458', strip: '17301F', cover: { bg: 'E6EDD3', c: '17301F', sub: '2B5F38', size: 52, w: 4.6 },
      }),
    deck('d-retro', 'Ретро', 'Retro', 'Retro', false,
      pal('FDF5E3', '33211A', '6D5343', 'BF4023', 'FFFFFF', 'F8E3BC', 'D8BC90'), pal('17635A', 'FFF6E2', 'E3F1E8', 'FFC44D', '33211A', '24807F', '6FB0AA'), {
        head: 'Trebuchet MS', body: 'Trebuchet MS', r: 0.24, tints: ['F8E3BC', 'D9EEE8', 'FBD9C0', 'FBEBB4'], acc2: 'F2B134', strip: '33211A', cover: { bg: 'F7ECCB', c: '33211A', sub: '9E3118', y: 0.6, h: 2.0, size: 48 },
      }),
    // Новогодние
    deck('d-nynight', 'Новый год: зимняя ночь', 'Anul Nou: noapte de iarnă', 'New Year: winter night', true,
      pal('0F1C4A', 'FFFFFF', 'BECBEE', 'FFD27A', '0F1C4A', '1B2C66', '405599'), pal('0D1846', 'FFFFFF', 'D3DDF7', 'FFD27A', '0F1C4A', '1B2C66', '405599'), {
        ny: true, head: US, bold: false, hs: 30, r: 0.18, docAcc: '23407A', band: ['0B1640', '23407A'], tints: ['1B2C66', '24366F', '1B2C66', '24366F'], strip: 'FFFFFF', cover: { c: 'FFFFFF', sub: 'FFE0A3', y: 0.5, h: 2.1, size: 48, w: 5.1, va: 'top' },
      }),
    deck('d-nyred', 'Новый год: красный', 'Anul Nou: roșu', 'New Year: red', false,
      pal('FFF9F2', '3B0A10', '71464A', 'B3141F', 'FFFFFF', 'FCE6DC', 'E3BFB4'), pal('8A0F1A', 'FFFFFF', 'FFE3D6', 'FFD98A', '4A0A10', 'A62230', 'C9626B'), {
        ny: true, head: G, hs: 28, r: 0.18, tints: ['FCE6DC', 'FBEFD0', 'E3F0E4', 'FCE6DC'], acc2: 'C9962E', skin: 'left', strip: 'FFFFFF', cover: { bg: 'A81622', c: 'FFFFFF', sub: 'FFE7C2', size: 48, w: 3.9 },
      }),
    deck('d-nyfrost', 'Новый год: мороз', 'Anul Nou: ger', 'New Year: frost', false,
      pal('F7FBFF', '0D2F57', '48637F', '1766B8', 'FFFFFF', 'E1EFFB', 'BAD5EC'), pal('1550A6', 'FFFFFF', 'DDEDFC', 'C8F1FF', '0D2F57', '2C6DC2', '7FB0E6'), {
        ny: true, head: US, bold: false, hs: 30, r: 0.22, tints: ['E1EFFB', 'E4F6F8', 'EAEDFB', 'E1EFFB'], acc2: '6FB6E8', strip: '0D2F57', cover: { bg: 'A9D7F0', c: '0D2F57', sub: '0D3F73', y: 0.5, h: 2.1, size: 48, w: 5.1, va: 'top' },
      }),
    deck('d-nylights', 'Новый год: гирлянда', 'Anul Nou: ghirlandă', 'New Year: lights', true,
      pal('0A2A21', 'FFFFFF', 'B9D3C6', 'FFD35C', '0A2A21', '143D31', '3F6B5B'), pal('0A2A21', 'FFFFFF', 'CFE3D9', 'FFD35C', '0A2A21', '143D31', '3F6B5B'), {
        ny: true, head: G, hs: 28, r: 0.18, docAcc: '16593F', band: ['0A2A21', '16593F'], tints: ['143D31', '1B4A35', '143D31', '1B4A35'], skin: 'left', strip: 'FFFFFF', cover: { c: 'FFFFFF', sub: 'FFE29A', y: 1.35, h: 2.4, size: 48, w: 4.3 },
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
  /** v: { kind, title, subtitle, cover, footer, section, idx, thanksText, madeWith, custom, place } */
  function build(D, v) {
    // g: имя блока. Фигуры одного блока двигаются вместе; без имени стоят на месте (фон, полоса шаблона)
    let g = '';
    const ROLE = { title: 'title', sub: 'sub', foot: 'foot' }, put = (o) => { const k = g || ROLE[o.role]; if (k && !o.bg) o.g = k; ops.push(o); };
    const ops = [], HF = D.font.head, BF = D.font.body;
    const airy = HF === 'Segoe Print', HL = airy ? 1.4 : 1.08; // рукописному шрифту нужен больший интервал
    const s = v.section || {}, L = v.kind === 'section' ? DS.pickLayout(s, v.idx || 0) : null;
    const items = L ? L.items : [], stats = L ? DS.statsOf(s) : [];
    const loud = L && !v.custom && !(s.image && L.type === 'split') && ['statement', 'quote', 'bignum'].includes(L.type) && D.f;
    const C = loud ? D.f : D.k;

    const box = (x, y, w, h, c, o = {}) => put({ k: 'r', x, y, w, h, c, a: 1, r: 0, ...o });
    const line = (x, y, w, h, c, pt = 1, o = {}) => put({ k: 'l', x, y, w, h, c, pt, ...o });
    const dot = (x, y, d, c) => put({ k: 'o', x, y, w: d, h: d, c, u: [x, y] }); // u: пропорции не меняются, угол отсчёта
    const pic = (img, x, y, w, h, o = {}) => put({ k: 'i', img, x, y, w, h, ...o });
    // Текст: кегль подбирается под рамку; size задаёт его точно
    const art = (name, x, y, w, h, o = {}) => put({ k: 'i', art: `${D.art}-${name}`, img: { w: ART[name][0], h: ART[name][1] }, x, y, w, h, ...o });
    const text = (str, x, y, w, h, max, min, o = {}) => {
      str = String(str == null ? '' : str).trim(); if (!str) return;
      const head = !!o.head, font = head ? HF : BF, bold = o.b != null ? o.b : head ? D.bold : false, lh = head ? (airy ? HL : o.lh || HL) : o.lh || 1.25;
      put({ k: 't', s: str, x, y, w, h, size: o.size || fit(str, w - 0.05, h, max, min, font, bold, lh), c: o.c || C.ink, font, b: bold, al: o.al || 'left', va: o.va || 'top', it: !!o.it, lh, mul: lh / (FH[font] || 1.2), role: o.role || 'body', ...(o.u ? { u: o.u } : {}) });
    };
    const tall = (str, w, pt, head, b, lh) => (Math.min(6, linesOf(str, w - 0.05, pt, head ? HF : BF, b != null ? b : head ? D.bold : false)) * pt * (lh || (head ? HL : 1.25))) / 72;
    const same = (list, w, h, max, min, head, b) => Math.min(...list.map((q) => fit(q || '', w - 0.05, h, max, min, head ? HF : BF, b != null ? b : head ? D.bold : false, head ? HL : 1.25)));
    const foot = (x, c, w = 4.4) => { if (v.footer) text(v.footer, x, 5.15, w, 0.28, 11, 8, { c, role: 'foot', va: 'middle' }); };

    // ----- Обложка и последний слайд -----
    if (v.kind !== 'section') {
      ops.pal = { ...(D.f || D.k), ink: D.cover.c, mut: D.cover.sub, acc2: D.c.accent2 };
      const thanks = v.kind === 'thanks', K = D.cover, photo = !thanks && v.cover;
      let { x, y, w, h, al = 'left' } = K;
      if (v.custom) box(0, 0, 10, 5.625, K.bg || D.k.bg, { a: 0.72 });
      if (photo) { box(0, 0, 10, 5.625, K.bg || D.k.bg); g = 'img'; pic(v.cover, 5.9, 0, 4.1, 5.625); g = ''; x = 0.6; w = 4.9; al = 'left'; }
      if (!photo && !v.custom) art(thanks ? 'end' : 'cover', 0, 0, 10, 5.625, { bg: true });
      const main = thanks ? v.thanksText : v.title, sub = thanks ? v.title : v.subtitle;
      const lh = airy ? HL : 1.04, pt = fit(String(main || ''), w - 0.05, h, K.size * (thanks ? 0.92 : 1), 20, HF, D.bold, lh);
      text(main, x, y, w, h, 0, 0, { head: true, size: pt, lh, c: K.c, al, va: K.va, role: 'title' });
      // Подзаголовок встаёт сразу под текстом, а не под рамкой
      const used = (Math.min(9, linesOf(String(main || ''), w - 0.05, pt, HF, D.bold)) * pt * lh) / 72;
      const sy = K.va === 'top' ? y + Math.min(h, used) : K.va === 'middle' ? y + h / 2 + Math.min(h, used) / 2 : y + h;
      text(sub, x, sy + 0.18, w, 0.62, 18, 11, { c: K.sub, al, role: 'sub' });
      text([v.footer, v.madeWith].filter(Boolean).join('  ·  '), al === 'center' ? 1.5 : x, 5.15, al === 'center' ? 7 : 4.7, 0.28, 11, 8, { c: K.sub, al, role: 'foot', va: 'middle' });
      return ops;
    }

    // ----- Обычный слайд -----
    ops.pal = { ...C, acc2: D.c.accent2 };
    if (loud) art('loud', 0, 0, 10, 5.625, { bg: true });
    if (v.custom) box(0.3, 0.25, 9.4, 4.85, C.bg, { a: 0.92, r: 0.08 });
    const image = s.image && ['split', 'band', 'circle'].includes(L.type) ? s.image : null;
    const heading = s.heading || '';
    const empty = L.type === 'statement' && !items.length, n = items.length, LW = loud ? 5 : 8.4;
    const icons = IC.forItems(items);
    const fill = D.st === 'fill' || !!v.custom;
    let hd = { x: 0.6, y: 0.5, w: 8.8, h: 0.95 }, X = 0.6, Y = 1.75, W = 8.8, H = 3.2;
    // Пункты стоят рядом с высокой картинкой; остальным раскладкам нужна ширина, у них картинка полосой сверху
    const free = !image && !loud && !v.custom, long = Math.max(0, ...items.map((i) => (i.t + i.d).length));
    const panel = free && !stats.length && n > 0 && n <= 5 && long <= 100 && (['list', 'cols2', 'agenda', 'stack'].includes(L.type) || (D.skin === 'left' && ['row', 'numbered'].includes(L.type)));
    const photo = (...a) => { g = 'img'; pic(image, ...a); }; // подпись под фото двигается вместе с ним
    const credit = (x, y, w) => { if (image.credit) { box(x, y, w, 0.24, '000000', { a: 0.5 }); text(image.credit, x + 0.08, y, w - 0.16, 0.24, 8, 6, { c: 'FFFFFF', va: 'middle', role: 'foot' }); } g = ''; };

    if (panel) {
      const left = D.skin === 'left';
      art('panel', left ? 0 : 6.5, 0, 3.5, 5.625); X = left ? 4.0 : 0.6; W = 5.4; Y = 1.8; H = 3.15; hd = { x: X, y: 0.45, w: W, h: 1.15, va: 'middle' };
    } else if (free && !empty) {
      art('strip', 0, 0, 10, 1.5); ops.strip = { h: 1.5, on: D.strip, off: C.ink, inks: [C.ink, C.mut, C.acc] }; hd = { x: 0.6, y: 0.17, w: 4.9, h: 1.16, c: D.strip, va: 'middle' }; Y = 1.85; H = 3.1;
    } else if (image && L.type === 'split' && !items.length && !stats.length) {
      photo(0, 0, 10, 5.625); credit(6, 5.385, 4);
      g = 'title'; box(0.5, 3.7, 6.4, 1.35, C.bg); text(heading, 0.8, 3.85, 5.8, 1.05, D.hs, 16, { head: true, role: 'title', va: 'middle' });
      return ops;
    } else if (image && L.type === 'split' && !stats.length) {
      const left = L.variant !== 'wide';
      if (left) { photo(0, 0, 4.1, 5.625); credit(0, 5.385, 4.1); hd = { x: 4.6, y: 0.5, w: 4.8, h: 1.15 }; X = 4.6; Y = 1.95; W = 4.8; H = 3.0; } else { photo(5.4, 0, 4.6, 5.625); credit(5.4, 5.385, 4.6); hd = { x: 0.6, y: 0.5, w: 4.35, h: 1.15 }; Y = 1.95; W = 4.35; H = 3.0; }
    } else if (image && L.type === 'band') {
      photo(0, 0, 10, 2.1); credit(6, 1.86, 4); hd = { x: 0.6, y: 2.3, w: 8.8, h: 0.75 }; Y = 3.25; H = 1.75;
    }
    if (empty) { text(heading, 0.6, 1.0, loud ? LW : 8.6, 3.5, loud ? 44 : 58, 18, { head: true, va: 'middle', role: 'title', lh: 1.06 }); foot(0.6, C.mut); return ops; }
    ops.push({ k: 'hit', x: X, y: Y, w: W, h: H }); // щелчок по пустому месту открывает правку пунктов
    if (loud) hd = { x: 0.6, y: 0.45, w: LW, h: 0.72 };
    text(heading, hd.x, hd.y, hd.w, hd.h, loud ? Math.min(20, D.hs) : D.hs, loud ? 11 : 13, { head: true, role: 'title', al: hd.al, va: hd.va, c: hd.c || (loud ? C.mut : C.ink) });
    foot(panel ? X : image && L.type === 'split' && L.variant !== 'wide' && !stats.length ? 4.6 : 0.6, C.mut);

    // Плитка под один пункт: линейка сверху или цветная плашка. Возвращает внутренние поля.
    // Значок пункта: иконка по смыслу или номер
    const chip = (i, x, y, d) => {
      box(x, y, d, d, C.acc, { r: Math.min(D.r * 1.2, d * 0.3), u: [x, y] });
      if (icons) put({ k: 'p', u: [x, y], ic: icons[i], x: x + d * 0.2, y: y + d * 0.2, w: d * 0.6, h: d * 0.6, c: C.on, pt: Math.max(1, d * 2.7) });
      else text(String(i + 1), x, y, d, d, 0, 0, { head: true, size: Math.round(d * 34), c: C.on, al: 'center', va: 'middle', u: [x, y] });
    };
    const tile = (x, y, w, h, i, solid) => {
      if (solid) box(x, y, w, h, C.acc, { r: D.r });
      else if (fill) box(x, y, w, h, D.tints[i % D.tints.length], { r: D.r });
      else line(x, y, w, 0, C.line, 1.25);
      return fill || solid ? { px: 0.24, py: 0.22 } : { px: 0, py: 0.18 };
    };

    const block = (k) => { g = k || ''; }, one = (it) => block(`${type}${items.length}:${items.indexOf(it)}`);
    let type = L.type;
    if (stats.length && L.type !== 'bignum') {
      const n = stats.length, gap = 0.3, cw = (W - gap * (n - 1)) / n, vs = same(stats.map((q) => q.v), cw - (fill ? 0.4 : 0), 0.62, 38, 14, true);
      stats.forEach((q, i) => {
        block(`stat${n}:${i}`); const x = X + i * (cw + gap), p = tile(x, Y, cw, 1.15, i);
        text(q.v, x + p.px, Y + 0.1, cw - p.px * 2, 0.62, 0, 0, { head: true, size: vs, c: C.acc, va: 'middle' });
        text(q.l, x + p.px, Y + 0.74, cw - p.px * 2, 0.36, 14, 8, { c: C.mut });
      });
      block(); Y += 1.4; H -= 1.4;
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
          one(it); const yy = y + i * rh;
          line(x, yy, w, 0, i ? C.line : C.ink, i ? 0.75 : 1.25);
          const tall = !it.d && !stack;
          text(it.t, x, yy + 0.1, tall ? w : tw, stack && it.d ? rh * 0.42 : rh - 0.14, 0, 0, { size: pt, b: true });
          if (it.d) text(it.d, stack ? x : x + tw + 0.3, stack ? yy + 0.1 + (Math.min(2, linesOf(it.t, tw - 0.05, pt, BF, true)) * pt * 1.25) / 72 + 0.02 : yy + 0.1, dw, stack ? rh * 0.5 : rh - 0.14, 0, 0, { size: dt, c: C.mut });
        });
      } else {
        const pt = same(list.map((i) => i.t), w - 0.4, rh - 0.12, max + (n <= 3 ? 2 : 0), 9, false);
        list.forEach((it, i) => {
          one(it); const yy = y + i * rh, m = pt / 72;
          (D.r ? dot : (a, b, d, c) => box(a, b, d, d, c, { u: [a, b] }))(x, yy + m * 0.46, 0.11, C.acc);
          text(it.t, x + 0.34, yy, w - 0.34, rh, 0, 0, { size: pt });
        });
      }
    };
    const full = (it) => (it.d ? `${it.t}: ${it.d}` : it.t);
    if (panel && type !== 'agenda') type = 'stack';
    if (W < 7 && ((type === 'row' && n > 2) || (['timeline', 'steps', 'numbered', 'team'].includes(type) && n > 3))) type = type === 'team' ? 'list' : 'stack';
    // Длинные слова и описания не помещаются в узкие колонки: тогда пункты идут строками
    const tight = items.some((i) => (n > 3 && i.d.length > 110) || i.t.split(/\s+/).some((q) => widthOf(q, 13, HF, D.bold) > W / Math.min(n, type === 'numbered' && n > 3 ? 3 : n) - (type === 'numbered' && n > 3 ? 1.35 : 0.6)));
    if (tight && ['row', 'numbered', 'steps', 'team'].includes(type)) type = 'stack';
    if (stats.length && ['duo', 'cols2', 'numbered', 'split', 'band', 'circle'].includes(type)) type = 'list';

    switch (type) {
      case 'chart': {
        const lw = n ? W * 0.38 : 0, cx = X + (n ? lw + 0.4 : 0), cw = W - (n ? lw + 0.4 : 0);
        rows(items, X, Y, lw, H, 20); block('chart');
        if (fill) box(cx, Y, cw, H, D.tints[0], { r: D.r });
        text(s.chart.title, cx + 0.15, Y + 0.08, cw - 0.3, 0.38, 14, 7, { b: true });
        const t = s.chart.title ? 0.5 : 0.05;
        put({ k: 'c', chart: s.chart, x: cx + 0.05, y: Y + t, w: cw - 0.1, h: H - t - 0.05 });
        break;
      }
      case 'bignum': {
        block('num'); text(L.stat.v, X, 1.25, loud ? LW : W, 2.25, 140, 34, { head: true, c: C.acc, va: 'middle', lh: 1 });
        block('numtext'); text(L.stat.l, X, 3.5, loud ? LW : W, 0.65, 26, 12, { head: true });
        if (items[0]) text(full(items[0]), X, 4.2, loud ? 4.2 : 7.6, 0.8, 18, 9, { c: C.mut });
        break;
      }
      case 'statement': one(items[0]); text(full(items[0]), X, 1.25, LW, 3.7, loud ? 36 : 40, 14, { head: true, va: 'middle', lh: 1.14 }); break;
      case 'quote': {
        const { q, a } = DS.quoteParts(items);
        block('quote'); text('“', X - 0.05, 1.0, 1.6, 1.2, 0, 0, { head: true, size: 88, c: C.acc, lh: 1 });
        const qx = loud ? X : X + 1.4, qw = loud ? LW : 7.1;
        text(q, qx, loud ? 1.95 : 1.35, qw, loud ? 2.3 : 2.75, loud ? 28 : 34, 12, { head: true, va: loud ? 'top' : 'middle', lh: 1.16 });
        if (a) text(a, qx, 4.42, qw, 0.4, 17, 10, { c: C.acc, b: true });
        break;
      }
      case 'timeline': case 'steps': {
        const gap = 0.25, cw = (W - gap * (n - 1)) / n, ts = type === 'timeline';
        const cards = ts && fill, pd = cards ? 0.18 : 0;
        const pt = same(items.map((i) => i.t), cw - 0.1 - pd * 2, 0.62, ts ? 30 : 21, 10, true), dt = same(items.filter((i) => i.d).map((i) => i.d), cw - 0.1 - pd * 2, H - 1.75, cards ? 17 : 19, 8, false);
        items.forEach((it, i) => {
          one(it); const x = X + i * (cw + gap);
          if (cards) {
            line(x + 0.2, Y + 0.1, cw + (i < n - 1 ? gap : -0.2) - 0.02, 0, C.line, 1.5, { out: true }); dot(x + pd, Y + 0.01, 0.18, C.acc);
            box(x, Y + 0.38, cw, H - 0.45, D.tints[i % D.tints.length], { r: D.r });
            text(it.t, x + pd, Y + 0.55, cw - pd * 2, 0.62, 0, 0, { head: true, size: pt, c: C.acc, va: 'middle' });
            text(it.d, x + pd, Y + 1.25, cw - pd * 2, H - 1.4, 0, 0, { size: dt });
          } else if (ts) {
            text(it.t, x, Y + 0.05, cw, 0.68, 0, 0, { head: true, size: pt, c: C.acc, va: 'bottom' });
            line(x + 0.2, Y + 1.02, cw + (i < n - 1 ? gap : -0.2) - 0.02, 0, C.line, 1.5, { out: true }); dot(x, Y + 0.93, 0.18, C.acc);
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
        const gap = 0.25, cw = (W - gap) / 2, pt = same(items.map((i) => i.t), cw - 0.64, 0.9, 32, 13, true), dt = same(items.map((i) => i.d), cw - 0.64, H - 1.5, 22, 10, false);
        items.forEach((it, i) => {
          one(it); const x = X + i * (cw + gap);
          box(x, Y, cw, H, i ? (fill ? D.tints[1 % D.tints.length] : C.tint) : C.acc, { r: D.r });
          text(it.t, x + 0.32, Y + 0.3, cw - 0.64, 0.95, 0, 0, { head: true, size: pt, c: i ? C.ink : C.on });
          text(it.d, x + 0.32, Y + 1.25, cw - 0.64, H - 1.5, 0, 0, { size: dt, c: i ? C.ink : C.on });
        });
        break;
      }
      case 'duo': {
        const lw = W * 0.38, a = items[0];
        one(a); box(X, Y, lw, H, C.acc, { r: D.r });
        text(a.t, X + 0.3, Y + 0.3, lw - 0.6, a.d ? H * 0.5 : H - 0.6, 30, 13, { head: true, c: C.on });
        if (a.d) text(a.d, X + 0.3, Y + H * 0.58, lw - 0.6, H * 0.42 - 0.25, 19, 9, { c: C.on, va: 'bottom' });
        rows(items.slice(1), X + lw + 0.45, Y, W - lw - 0.45, H, 21);
        break;
      }
      case 'row': {
        const gap = fill ? 0.2 : 0.35, cw = (W - gap * (n - 1)) / n, h = 2.9, pt = same(items.map((i) => i.t), cw - (fill ? 0.48 : 0), 1.1, 27, 12, true);
        items.forEach((it, i) => {
          one(it); const x = X + i * (cw + gap), p = tile(x, Y, cw, h, i);
          chip(i, x + p.px, Y + p.py, 0.62);
          const th = tall(it.t, cw - p.px * 2, pt, true);
          text(it.t, x + p.px, Y + p.py + 0.8, cw - p.px * 2, it.d ? th + 0.05 : 1.4, 0, 0, { head: true, size: pt });
          if (it.d) text(it.d, x + p.px, Y + p.py + 0.9 + th, cw - p.px * 2, h - p.py - 1.0 - th, 17, 7, { c: C.mut });
        });
        break;
      }
      case 'numbered': {
        const cols = n <= 3 ? n : W < 7 || n === 4 ? 2 : 3, rc = Math.ceil(n / cols), gap = fill ? 0.18 : 0.35, cw = (W - gap * (cols - 1)) / cols, ch = (H - 0.18 * (rc - 1)) / rc, low = rc > 1;
        const iw = cw - (fill ? 0.48 : 0) - (low ? 0.65 : 0), pt = same(items.map((i) => i.t), iw, low ? 0.5 : 0.7, low ? 19 : 25, 10, true);
        const dt = same(items.filter((i) => i.d).map((i) => i.d), iw, low ? ch - 1.0 : ch - 1.95, low ? 15 : 19, 7, false);
        items.forEach((it, i) => {
          one(it); const x = X + (i % cols) * (cw + gap), y = Y + Math.floor(i / cols) * (ch + 0.18), p = tile(x, y, cw, ch, i), tx = x + p.px + (low ? 0.65 : 0);
          chip(i, x + p.px, y + p.py, low ? 0.48 : 0.62);
          const ty = y + p.py + (low ? 0 : 0.8), th = tall(it.t, iw, pt, true);
          text(it.t, tx, ty, iw, Math.min(low ? 0.55 : 0.75, th + 0.05), 0, 0, { head: true, size: pt });
          text(it.d, tx, ty + Math.min(0.75, th) + 0.09, iw, y + ch - ty - th - 0.2, 0, 0, { size: dt, c: C.mut });
        });
        break;
      }
      case 'stack': {
        const rh = Math.min(H / n, 1.05), nw = fill ? 0.95 : 0.8, cd = Math.min(0.56, rh - 0.24), tw = items.some((i) => i.d) ? (W - nw) * 0.36 : W - nw, dw = W - nw - tw - 0.25;
        const pt = same(items.map((i) => i.t), tw - 0.1, rh - 0.14, 22, 10, true), dt = same(items.filter((i) => i.d).map((i) => i.d), dw, rh - 0.14, 19, 8, false);
        items.forEach((it, i) => {
          one(it); const y = Y + i * rh, pad = fill ? 0.15 : 0;
          if (fill) box(X, y + 0.04, W, rh - 0.08, D.tints[i % D.tints.length], { r: D.r }); else line(X, y, W, 0, i ? C.line : C.ink, i ? 0.75 : 1.25);
          chip(i, X + pad, y + (rh - cd) / 2, cd);
          text(it.t, X + nw, y, tw - 0.05, rh, 0, 0, { head: true, size: pt, va: 'middle' });
          if (it.d) text(it.d, X + nw + tw + 0.15, y, dw - pad, rh, 0, 0, { size: dt, c: C.mut, va: 'middle' });
        });
        break;
      }
      case 'agenda': {
        const cols = n > 4 && W > 7 ? 2 : 1, per = Math.ceil(n / cols), cw = (W - 0.5 * (cols - 1)) / cols, rh = Math.min(0.9, H / per), pt = same(items.map(full), cw - 0.95, rh - 0.1, 25, 7, true);
        items.forEach((it, i) => {
          one(it); const x = X + Math.floor(i / per) * (cw + 0.5), y = Y + (i % per) * rh;
          line(x, y, cw, 0, i % per ? C.line : C.ink, i % per ? 0.75 : 1.25);
          text(String(i + 1), x, y, 0.8, rh, 0, 0, { head: true, size: 24, c: C.acc, va: 'middle' });
          text(full(it), x + 0.9, y, cw - 0.9, rh, 0, 0, { head: true, size: pt, va: 'middle' });
        });
        break;
      }
      case 'team': {
        const gap = 0.3, cw = (W - gap * (n - 1)) / n, d = Math.min(1.45, cw - 0.3), pt = same(items.map((i) => i.t), cw - 0.1, 0.6, 20, 11, true);
        items.forEach((it, i) => {
          one(it); const x = X + i * (cw + gap);
          dot(x, Y, d, i % 2 ? C.ink : C.acc);
          text(DS.initials(it.t), x, Y, d, d, 0, 0, { head: true, size: Math.round(d * 25), c: i % 2 ? C.bg : C.on, al: 'center', va: 'middle', u: [x, Y] });
          text(it.t, x, Y + d + 0.22, cw, 0.62, 0, 0, { head: true, size: pt });
          text(it.d, x, Y + d + 0.27 + tall(it.t, cw, pt, true), cw, H - d - 0.9, 17, 7, { c: C.mut });
        });
        break;
      }
      case 'band': {
        const gap = 0.35, cw = (W - gap * (n - 1)) / n, pt = same(items.map((i) => i.t), cw, 0.65, 20, 9, false, true), dt = same(items.filter((i) => i.d).map((i) => i.d), cw, H - 0.95, 17, 7, false);
        items.forEach((it, i) => {
          one(it); const x = X + i * (cw + gap); line(x, Y, cw, 0, C.line, 1.25);
          const th = tall(it.t, cw, pt, false, true);
          text(it.t, x, Y + 0.12, cw, it.d ? th + 0.05 : H - 0.15, 0, 0, { size: pt, b: !!it.d });
          text(it.d, x, Y + 0.18 + th, cw, H - th - 0.2, 0, 0, { size: dt, c: C.mut });
        });
        break;
      }
      case 'circle': {
        photo(6.05, 1.65, 3.35, 3.35, { round: true, u: [6.05, 1.65] });
        if (image.credit) text(image.credit, 6.05, 5.02, 3.35, 0.2, 8, 6, { c: C.mut, al: 'center', role: 'foot' });
        block(); rows(items, X, Y, 5.0, H, 22);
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

  // ---------- Блоки, которые пользователь передвинул ----------
  // Рамка каждого блока: общая граница его фигур (хвосты линий между карточками не считаются)
  // Высота, которую текст занимает на самом деле: рамка в шаблоне обычно с запасом
  function snug(o) {
    if (o.k !== 't') return o;
    const h = Math.min(o.h, (linesOf(o.s, o.w - 0.05, o.size, o.font, o.b) * o.size * o.lh) / 72 + 0.002);
    return { x: o.x, w: o.w, h, y: o.va === 'bottom' ? o.y + o.h - h : o.va === 'middle' ? o.y + (o.h - h) / 2 : o.y };
  }
  function groupsOf(ops) {
    const out = {};
    for (const o of ops) {
      if (!o.g || o.out) continue;
      const b = out[o.g], q = snug(o);
      if (!b) out[o.g] = { x: q.x, y: q.y, w: q.w, h: q.h, lock: !!o.round };
      else { const r = Math.max(b.x + b.w, q.x + q.w), d = Math.max(b.y + b.h, q.y + q.h); b.x = Math.min(b.x, q.x); b.y = Math.min(b.y, q.y); b.w = r - b.x; b.h = d - b.y; b.lock = b.lock || !!o.round; }
    }
    return out;
  }
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  // place: { имя блока: { x, y } или { x, y, w, h } } в дюймах; w и h есть, только если меняли размер
  function arrange(ops, place) {
    const G = groupsOf(ops), S = ops.strip, done = [];
    for (const [key, p] of Object.entries(place)) {
      const b = G[key]; if (!b || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      done.push(key); const sized = Number.isFinite(p.w) && Number.isFinite(p.h) && b.w > 0 && b.h > 0;
      const W = sized ? lim(p.w, Math.min(0.3, b.w), 10) : b.w, H = sized ? lim(p.h, Math.min(0.2, b.h), 5.625) : b.h, X = lim(p.x, 0, Math.max(0, 10 - W)), Y = lim(p.y, 0, Math.max(0, 5.625 - H));
      const sx = W / (b.w || 1), sy = H / (b.h || 1), m = Math.min(sx, sy), mine = ops.filter((o) => o.g === key);
      const plate = mine.some((o) => o.k === 'r' && !o.u && o.w * o.h > b.w * b.h * 0.5);
      if (!plate) for (const o of mine) if (o.k === 't' && !o.u) Object.assign(o, snug(o));
      // Все тексты блока меняются в одно и то же число раз, чтобы заголовок не стал мельче пояснения
      let tk = Infinity;
      if (sized) for (const o of mine) if (o.k === 't' && !o.u) {
        const f = (w, h, max) => fit(o.s, w - 0.05, h + 0.004, max, 5, o.font, o.b, o.lh);
        tk = Math.min(tk, f(o.w * sx, o.h * sy, lim(o.size * Math.max(sx, sy), 6, 150)) / f(o.w, o.h, o.size));
      }
      for (const o of mine) {
        if (!sized) { o.x += X - b.x; o.y += Y - b.y; if (o.out) o.w = lim(o.w, 0, Math.max(0, 10 - o.x)); continue; }
        if (o.u) { // значок, точка, круглое фото: растут целиком, без искажений
          const [ux, uy] = o.u;
          Object.assign(o, { x: X + (ux - b.x) * sx + (o.x - ux) * m, y: Y + (uy - b.y) * sy + (o.y - uy) * m, w: o.w * m, h: o.h * m });
          if (o.r) o.r *= m; if (o.pt) o.pt = Math.max(0.5, o.pt * m); if (o.size) o.size = lim(Math.round(o.size * m), 6, 150);
          continue;
        }
        const w = o.w * sx, h = o.h * sy;
        if (o.k === 't') o.size = lim(Math.round(o.size * tk * 2) / 2, 6, 150);
        Object.assign(o, { x: X + (o.x - b.x) * sx, y: Y + (o.y - b.y) * sy, w, h });
        if (o.out) o.w = lim(o.w, 0, Math.max(0, 10 - o.x));
      }
      // Рамка текста бывает чуть больше плашки под ним: за край слайда её не выпускаем
      for (const o of mine) if (o.k === 't') {
        const x = lim(o.x, 0, 10), y = lim(o.y, 0, 5.625);
        o.w = Math.max(0, Math.min(10, o.x + o.w) - x); o.h = Math.max(0, Math.min(5.625, o.y + o.h) - y); o.x = x; o.y = y;
      }
      // Цвет текста на полосе шаблона и под ней разный: меняем, если текст переехал и у него нет своей плашки
      if (S && !plate) {
        for (const o of mine) if (o.k === 't' && !o.u) {
          const on = o.y + o.h / 2 < S.h;
          if (on && S.inks.includes(o.c)) o.c = S.on; else if (!on && o.c === S.on && o.role === 'title') o.c = S.off;
        }
      }
    }
    // Передвинутое лежит сверху (последнее выше всех), фотографии остаются под текстом
    const top = done.filter((k) => !ops.some((o) => o.g === k && o.k === 'i'));
    return top.length ? [...ops.filter((o) => !top.includes(o.g)), ...top.flatMap((k) => ops.filter((o) => o.g === k))] : ops;
  }
  // ---------- Свои элементы: надписи, фигуры, иконки, картинки ----------
  // Хранятся в section.extra (для обложки и последнего слайда в doc.extra.title и doc.extra.thanks):
  // { id, t: text|shape|icon|img, x, y, w, h, c: цвет палитры или RRGGBB, back, ... }. Цвет палитры меняется вместе с шаблоном.
  const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.21 : 0.5, a = -Math.PI / 2 + (i * Math.PI) / 5; return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a)]; });
  const SHAPES = { arrow: [[0, 0.3], [0.62, 0.3], [0.62, 0], [1, 0.5], [0.62, 1], [0.62, 0.7], [0, 0.7]], triangle: [[0.5, 0], [1, 1], [0, 1]], star };
  function textHeight(s, w, pt, font, b, lh) {
    let n = linesOf(s, w - 0.05, pt, font, b);
    if (!Number.isFinite(n)) n = s.split('\n').reduce((q, p) => q + Math.ceil(widthOf(p, pt, font, b) / Math.max(0.2, w - 0.05)) + 1, 0); // слово шире рамки переносится по буквам
    return (n * pt * lh) / 72 + 0.002;
  }
  function extraOps(D, list, pal, S) {
    const res = { back: [], front: [] }, num = (q, d) => (Number.isFinite(q) ? q : d);
    for (const e of (Array.isArray(list) ? list : []).slice(0, 60)) {
      if (!e || !/^[a-z0-9]{1,12}$/i.test(e.id)) continue;
      const g = 'x:' + e.id, col = (d) => (/^[0-9A-F]{6}$/.test(e.c) ? e.c : pal[e.c] || pal[d]), to = res[e.back ? 'back' : 'front'];
      const thin = e.t === 'shape' ? 0.03 : 0.2, w = lim(num(e.w, 2), thin, 10), h = lim(num(e.h, 1), thin, 5.625), x = lim(num(e.x, 1), 0, 10 - w), y = lim(num(e.y, 1), 0, 5.625 - h);
      if (e.t === 'text') {
        const s = String(e.s || '').slice(0, 2000).trim(), size = lim(num(e.size, 20), 6, 120), font = D.font.body, lh = 1.25; if (!s) continue;
        const th = Math.min(5.625, textHeight(s, w, size, font, !!e.b, lh)), ty = lim(num(e.y, 1), 0, 5.625 - th);
        const auto = !e.c || e.c === 'ink'; // обычный цвет текста на полосе шаблона другой
        to.push({ k: 't', s, x, y: ty, w, h: th, size, c: auto && S && ty + th / 2 < S.h ? S.on : col('ink'), font, b: !!e.b, al: ['center', 'right'].includes(e.al) ? e.al : 'left', va: 'top', it: false, lh, mul: lh / (FH[font] || 1.2), role: 'free', g });
      } else if (e.t === 'icon') {
        const d = Math.min(w, h); if (IC.PATHS[e.ic]) to.push({ k: 'p', ic: e.ic, x, y, w: d, h: d, c: col('acc'), pt: Math.max(1, d * 2.7), g });
      } else if (e.t === 'img') {
        const im = e.img; if (!im || !/^data:image\//.test(im.src)) continue;
        to.push({ k: 'i', img: { src: im.src, w: num(im.w, 4), h: num(im.h, 3) }, x, y, w, h, g });
        const credit = String(im.credit || '').slice(0, 200), ch = Math.min(0.22, h);
        if (credit) to.push({ k: 'r', x, y: y + h - ch, w, h: ch, c: '000000', a: 0.5, r: 0, g }, { k: 't', s: credit, x: x + 0.06, y: y + h - ch, w: Math.max(0.1, w - 0.12), h: ch, size: fit(credit, w - 0.17, ch, 8, 6, D.font.body, false, 1.25), c: 'FFFFFF', font: D.font.body, b: false, al: 'left', va: 'middle', it: false, lh: 1.25, mul: 1.25 / (FH[D.font.body] || 1.2), role: 'foot', g });
      } else if (e.t === 'shape') {
        const c = col('acc'), at = { x, y, w, h, c, a: 1, g };
        if (SHAPES[e.sh]) to.push({ k: 'v', pts: SHAPES[e.sh], ...at });
        else if (e.sh === 'oval') to.push({ k: 'o', ...at });
        else to.push({ k: 'r', ...at, r: e.sh === 'round' ? Math.min(w, h) * 0.18 : 0, ...(Math.min(w, h) < 0.12 ? { thin: true } : {}) });
      }
    }
    return res;
  }
  // Готовый слайд: раскладка шаблона, сдвиги, сделанные именно в этом шаблоне, и свои элементы
  function compose(D, v) {
    const base = build(D, v), place = v.place && v.place[D.id], ops = place && typeof place === 'object' ? arrange(base, place) : base;
    const list = v.kind === 'section' ? v.section && v.section.extra : v.extra;
    ops.pal = base.pal;
    if (!Array.isArray(list) || !list.length) return ops;
    const own = extraOps(D, list, base.pal, base.strip), i = ops.findIndex((o) => o.g || o.k === 'hit'), at = i < 0 ? ops.length : i;
    const all = [...ops.slice(0, at), ...own.back, ...ops.slice(at), ...own.front]; // «под текстом» значит над фоном шаблона
    all.pal = base.pal;
    return all;
  }

  for (const d of DS.LIST) d.old = true; // прежние шаблоны остаются только для готовых проектов
  DS.LIST.unshift(...NEW);
  DS.compose = compose;
  DS.groupsOf = groupsOf;
  DS.SHAPES = SHAPES;
  // Что предлагать в списках: прежний шаблон виден, только если он уже выбран
  DS.offered = (cur) => DS.LIST.filter((d) => !d.old || d.id === cur);
  DS.fresh = (id) => { const d = DS.LIST.find((x) => x.id === id); return !d ? NEW[0].id : !d.old ? d.id : (d.ny && NEW.find((x) => x.id === 'd-' + id.replace('-', '')) || NEW[0]).id; };
  return DS;
});
