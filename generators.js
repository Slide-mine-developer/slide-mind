// Экспорт проекта { title, subtitle, footer, thanks, sections: [{ heading, bullets, image }], cards: [{ q, a }] }
// в pptx / docx / pdf / xlsx, а также карточек в xlsx / pdf / pptx. Внешний вид задаёт шаблон (design).

const fs = require('fs');
const os = require('os');
const path = require('path');
const DS = require('./renderer/designs.js');
const ICONS = require('./renderer/icons.js');

const DEFAULT_LABELS = {
  question: 'Вопрос', answer: 'Ответ', thanks: 'Спасибо за внимание!', cardsWord: 'карточки',
  section: 'Раздел', sheetTerm: 'Раздел', sheetPoint: 'Пункт', sheetQ: 'Вопрос', sheetA: 'Ответ', cards: 'Карточки', notes: 'Конспект',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const stripData = (u) => String(u).replace(/^data:/, '');

function parseDataUrl(src) {
  const m = /^data:(image\/[\w+.-]+);base64,(.+)$/s.exec(src || '');
  return m ? { mime: m[1], b64: m[2] } : null;
}

// Вписывает картинку в рамку maxW x maxH, сохраняя пропорции.
function fit(img, maxW, maxH) {
  const ratio = (img.w || 4) / (img.h || 3);
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) { h = maxH; w = h * ratio; }
  return { w, h };
}

const kickerOf = (doc, D) => (D && D.plain ? String(doc.title || '') : String(doc.title || '').toUpperCase()).slice(0, 46);
const KU = (D, str) => (D.plain ? String(str) : String(str).toUpperCase());

// =====================================================================
//                              PowerPoint
// =====================================================================

function newDeck(PptxGenJS, doc, D, assets) {
  const pres = new PptxGenJS();
  // Unbounded заметно шире обычных шрифтов — уменьшаем кегль заголовков, чтобы текст не вылезал
  const _addSlide = pres.addSlide.bind(pres);
  pres.addSlide = (...a) => {
    const s = _addSlide(...a);
    const _addText = s.addText.bind(s);
    s.addText = (txt, o) => (o && o.fontFace === 'Unbounded' && o.fontSize ? _addText(txt, { ...o, fontSize: Math.round(o.fontSize * 0.84 * 10) / 10 }) : _addText(txt, o));
    return s;
  };
  pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 дюйма
  pres.__chartAdd = (slide, kind, data, opts) => {
    const T = { bar: pres.charts.BAR, line: pres.charts.LINE, doughnut: pres.charts.DOUGHNUT };
    slide.addChart(T[kind], data, opts);
  };
  pres.title = doc.title || '';
  const background = assets && assets.bg ? { data: stripData(assets.bg) } : { color: D.bg.base[0] };
  const objects = doc.footer && !D.v2
    ? [{ text: { text: doc.footer, options: { x: 5.4, y: 5.15, w: 4.0, h: 0.3, fontSize: 10, color: D.c.footer, align: 'right', fontFace: D.font.body } } }]
    : [];
  pres.defineSlideMaster({ title: 'MAIN', background, objects });
  return pres;
}

function glass(pres, slide, D, x, y, w, h, variant) {
  const card = D.card;
  const o = {
    x, y, w, h, rectRadius: card.radius != null ? card.radius : 0.1,
    fill: { color: card.fill, transparency: card.transp },
    line: { color: card.line, transparency: card.lineTransp, width: 0.75 },
  };
  if (variant === 'solid') {
    o.fill = { color: D.c.accent, transparency: 0 };
    o.line = { color: D.c.accent, transparency: 100, width: 0.5 };
  }
  if (variant === 'accent') {
    o.fill = { color: D.c.accent, transparency: D.dark ? 80 : 88 };
    o.line = { color: D.c.accent, transparency: 40, width: 1 };
  }
  if (card.shadow) o.shadow = { type: 'outer', color: '000000', opacity: 0.14, blur: 8, offset: 2, angle: 90 };
  slide.addShape(pres.ShapeType.roundRect, o);
}

// Цвет акцента для текста внутри карточек: если карточка залита цветом акцента, берём цвет текста карточки
const cAcc = (D) => (D.card.fill === D.c.accent && D.card.transp < 50 ? D.c.cardText : D.c.accent);
const hb = (D) => (D.hbold != null ? !!D.hbold : !D.upper);

function header(slide, D, kicker, title, onPhoto) {
  if (D.upper) title = String(title).toUpperCase();
  if (!D.kickless) {
    slide.addText(kicker, {
      x: 0.6, y: 0.38, w: 8.8, h: 0.3, fontSize: 11, bold: true, color: onPhoto ? 'FFFFFF' : D.c.kicker,
      fontFace: D.font.body, charSpacing: D.plain ? 0 : 2, margin: 0,
    });
  }
  const len = String(title).length;
  slide.addText(title, {
    x: 0.6, y: D.kickless ? 0.5 : 0.7, w: 8.8, h: 0.85, fontSize: len > 62 ? 20 : len > 42 ? 24 : 28, bold: hb(D),
    color: onPhoto ? 'FFFFFF' : D.c.title, fontFace: D.font.head, valign: 'top', margin: 0,
  });
}

// Пункты списка. Термин: жирный абзац с маркером, под ним описание мельче и приглушённее.
// (Один run на абзац: смешанные run'ы с маркером pptxgenjs превращает в невалидный XML.)
function bulletRuns(items, pt, D) {
  const runs = [];
  for (const it of items) {
    runs.push({ text: it.t, options: { bullet: true, bold: !!it.d, breakLine: true } });
    if (it.d) {
      runs.push({
        text: it.d,
        options: { bullet: { code: '0020' }, fontSize: Math.max(9, pt * 0.78), color: D.c.cardMuted, breakLine: true },
      });
    }
  }
  return runs;
}

const flatTexts = DS.flatTexts;
const listMetrics = DS.listMetrics;
const itemText = (it) => (it.d ? `${it.t} — ${it.d}` : it.t);

function drawList(slide, D, m, x, y, h) {
  m.parts.forEach((part, c) => {
    slide.addText(bulletRuns(part, m.pt, D), {
      x: x + c * (m.cw + 0.2), y, w: m.cw, h, fontSize: m.pt, color: D.c.cardText, fontFace: D.font.body,
      valign: 'top', paraSpaceAfter: Math.max(3, m.pt * 0.35), margin: 0,
    });
  });
}

function drawStats(pres, slide, D, stats) {
  const n = stats.length, gap = 0.2, W = 8.8, cw = (W - gap * (n - 1)) / n;
  stats.forEach((st, i) => {
    const x = 0.6 + i * (cw + gap);
    glass(pres, slide, D, x, 1.75, cw, 1.0);
    const v = String(st.v || '');
    slide.addText(v, {
      x: x + 0.15, y: 1.82, w: cw - 0.3, h: 0.5, fontSize: DS.fitSize([v], cw - 0.3, 0.5, 26, 12), bold: true,
      color: cAcc(D), fontFace: D.font.head, valign: 'middle', margin: 0,
    });
    if (st.l) {
      slide.addText(String(st.l), {
        x: x + 0.15, y: 2.32, w: cw - 0.3, h: 0.36, fontSize: DS.fitSize([String(st.l)], cw - 0.3, 0.36, 11, 8), color: D.c.cardMuted,
        fontFace: D.font.body, valign: 'top', margin: 0,
      });
    }
  });
}

function drawChart(pres, slide, D, ch, x, y, w, h, bare) {
  if (!bare) glass(pres, slide, D, x, y, w, h);
  let cy = y + 0.1, chH = h - 0.2;
  if (ch.title && !bare) {
    slide.addText(ch.title, {
      x: x + 0.2, y: y + 0.1, w: w - 0.4, h: 0.35, fontSize: 12, bold: true, color: D.c.cardText, fontFace: D.font.head, valign: 'top', margin: 0,
    });
    cy = y + 0.5; chH = h - 0.6;
  }
  const colors = DS.chartColors(D);
  const data = [{ name: ch.title || 'Data', labels: ch.labels, values: ch.values }];
  const common = {
    x: x + 0.1, y: cy, w: w - 0.2, h: chH, catAxisLabelColor: D.c.cardMuted, valAxisLabelColor: D.c.cardMuted,
    catAxisLabelFontSize: 10, valAxisLabelFontSize: 9, dataLabelColor: D.c.cardText, dataLabelFontSize: 10,
    legendColor: D.c.cardText, legendFontSize: 10, catAxisLabelFontFace: D.font.body, valAxisLabelFontFace: D.font.body,
  };
  if (bare) common.dataLabelFormatCode = 'General';
  const grid = { color: bare ? D.k.line : '9CA3AF', size: 0.5 };
  if (ch.type === 'doughnut') {
    pres.__chartAdd(slide, 'doughnut', data, {
      ...common, holeSize: 58, chartColors: ch.labels.map((_, i) => colors[i % colors.length]),
      showLegend: true, legendPos: 'b', showPercent: true, showValue: false, dataLabelColor: 'FFFFFF',
    });
  } else if (ch.type === 'line') {
    pres.__chartAdd(slide, 'line', data, {
      ...common, chartColors: [colors[0]], lineSize: 3, lineDataSymbolSize: 8, showValue: true, dataLabelPosition: 't',
      valGridLine: grid, catGridLine: { style: 'none' }, showLegend: false,
    });
  } else {
    pres.__chartAdd(slide, 'bar', data, {
      ...common, barDir: 'col', chartColors: [colors[0]], showValue: true, dataLabelPosition: 'outEnd', barGapWidthPct: 60,
      valGridLine: grid, catGridLine: { style: 'none' }, showLegend: false,
    });
  }
}

// Готовые картинки шаблонов лежат рядом с интерфейсом
const artCache = new Map();
function artImage(name) {
  if (!artCache.has(name)) {
    try { artCache.set(name, { mime: 'image/jpeg', b64: fs.readFileSync(path.join(__dirname, 'renderer', 'art', `${name}.jpg`)).toString('base64') }); } catch { return null; }
  }
  return artCache.get(name);
}

// Контур иконки (M, L, C, Z в сетке 24) в точках PowerPoint размером w дюймов
function iconPoints(name, w) {
  const k = w / 24;
  return (ICONS.PATHS[name].match(/[MLCZ][^MLCZ]*/g) || []).flatMap((seg) => {
    if (seg[0] === 'Z') return [{ close: true }];
    const v = (seg.slice(1).match(/-?[\d.]+/g) || []).map((q) => +q * k), out = [];
    if (seg[0] === 'C') for (let i = 0; i < v.length; i += 6) out.push({ x: v[i + 4], y: v[i + 5], curve: { type: 'cubic', x1: v[i], y1: v[i + 1], x2: v[i + 2], y2: v[i + 3] } });
    else for (let i = 0; i < v.length; i += 2) out.push({ x: v[i], y: v[i + 1], ...(seg[0] === 'M' && !i ? { moveTo: true } : {}) });
    return out;
  });
}

// Новые шаблоны: те же фигуры, что и в предпросмотре, но настоящими объектами PowerPoint
function drawOps(pres, slide, D, view) {
  const none = { type: 'none' };
  for (const o of DS.compose(D, view)) {
    const at = { x: o.x, y: o.y, w: o.w, h: o.h };
    if (o.k === 't') {
      slide.addText(o.s, {
        ...at, fontSize: o.size, color: o.c, fontFace: o.font, bold: o.b, italic: o.it, align: o.al, valign: o.va, margin: 0, lineSpacingMultiple: Math.round(o.mul * 100) / 100,
      });
    } else if (o.k === 'r') {
      slide.addShape(o.r ? pres.ShapeType.roundRect : pres.ShapeType.rect, { ...at, fill: { color: o.c, transparency: Math.round((1 - o.a) * 100) }, line: none, ...(o.r ? { rectRadius: o.r } : {}) });
    } else if (o.k === 'o') slide.addShape(pres.ShapeType.ellipse, { ...at, fill: { color: o.c }, line: none });
    else if (o.k === 'v') slide.addShape(pres.ShapeType.custGeom, { ...at, points: [...o.pts.map(([x, y], i) => ({ x: x * o.w, y: y * o.h, ...(i ? {} : { moveTo: true }) })), { close: true }], fill: { color: o.c }, line: none });
    else if (o.k === 'l') slide.addShape(pres.ShapeType.line, { ...at, line: { color: o.c, width: o.pt } });
    else if (o.k === 'c') drawChart(pres, slide, D, o.chart, o.x, o.y, o.w, o.h, true);
    else if (o.k === 'p') slide.addShape(pres.ShapeType.custGeom, { ...at, points: iconPoints(o.ic, o.w), line: { color: o.c, width: o.pt } });
    else if (o.k === 'i') {
      const img = o.art ? artImage(o.art) : parseDataUrl(o.img.src); if (!img) continue;
      if (o.bg) { slide.background = { data: `${img.mime};base64,${img.b64}` }; continue; }
      const iw = o.img.w || 4, ih = o.img.h || 3, k = Math.max(o.w / iw, o.h / ih);
      slide.addImage({ data: `${img.mime};base64,${img.b64}`, x: o.x, y: o.y, w: iw * k, h: ih * k, rounding: !!o.round, sizing: { type: 'cover', w: o.w, h: o.h } });
    }
  }
}

function drawTimeline(pres, slide, D, items, X, Y, W, H) {
  const n = items.length, cw = W / n;
  slide.addShape(pres.ShapeType.line, { x: X + cw / 2, y: Y + 0.95, w: W - cw, h: 0, line: { color: D.c.accent, width: 2 } });
  items.forEach((it, i) => {
    const cx = X + i * cw;
    const pt = DS.fitSize([it.t], cw - 0.3, 0.55, 22, 11);
    slide.addText(it.t, {
      x: cx + 0.15, y: Y + 0.2, w: cw - 0.3, h: 0.6, fontSize: pt, bold: true, color: D.c.accent, fontFace: D.font.head,
      align: 'center', valign: 'bottom', margin: 0,
    });
    slide.addShape(pres.ShapeType.ellipse, { x: cx + cw / 2 - 0.1, y: Y + 0.85, w: 0.2, h: 0.2, fill: { color: D.c.accent }, line: { color: 'FFFFFF', width: 1.5 } });
    if (it.d) {
      const bh = Math.min(H - 1.3, 1.3);
      glass(pres, slide, D, cx + 0.1, Y + 1.25, cw - 0.2, bh);
      const dh = bh - 0.3;
      slide.addText(it.d, {
        x: cx + 0.25, y: Y + 1.4, w: cw - 0.5, h: dh, fontSize: DS.fitSize([it.d], cw - 0.5, dh, 15, 9), color: D.c.cardText,
        fontFace: D.font.body, valign: 'top', align: 'center', margin: 0,
      });
    }
  });
}

function drawSection(pres, slide, D, doc, s, idx, assets) {
  const photo = DS.isPhoto(s, idx);
  const L = DS.pickLayout(s, idx);
  const items = L.items;
  const A = DS.bodyArea(s);
  const { X, Y, W, H } = A;

  if (photo) {
    const full = assets && assets.photo && assets.photo[idx];
    const img = parseDataUrl(full || s.image.src);
    if (img) {
      slide.addImage({ data: `${img.mime};base64,${img.b64}`, x: 0, y: 0, w: 10, h: 5.625 });
    }
    slide.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: '050814', transparency: 55 }, line: { type: 'none' } });
    header(slide, D, kickerOf(doc, D), s.heading || '', true);
    glass(pres, slide, D, X, Y, 5.4, H);
    drawList(slide, D, listMetrics(items, 4.9, H - 0.44, 18), X + 0.25, Y + 0.22, H - 0.44);
    if (s.image.credit) {
      slide.addText(s.image.credit, { x: 5.0, y: 5.15, w: 4.4, h: 0.25, fontSize: 8, color: 'FFFFFF', align: 'right', fontFace: D.font.body, margin: 0 });
    }
    return;
  }
  header(slide, D, kickerOf(doc, D), s.heading || '');
  if (A.stats) drawStats(pres, slide, D, DS.statsOf(s));

  if (L.type === 'chart') {
    const hasList = items.length > 0;
    const lw = hasList ? 4.3 : 0;
    if (hasList) {
      glass(pres, slide, D, X, Y, lw, H);
      drawList(slide, D, listMetrics(items, lw - 0.5, H - 0.44, 17), X + 0.25, Y + 0.22, H - 0.44);
    }
    drawChart(pres, slide, D, s.chart, X + (hasList ? lw + 0.2 : 0), Y, W - (hasList ? lw + 0.2 : 0), H);
    return;
  }

  if (L.type === 'timeline') {
    drawTimeline(pres, slide, D, items, X, Y, W, H);
    return;
  }

  if (L.type === 'circle') {
    const d = Math.min(H - 0.5, 3.5), cy = Y + (H - d) / 2, tx = X + 0.45 + d + 0.4, tw = W - d - 1.2, img = parseDataUrl(s.image.src);
    glass(pres, slide, D, X, Y, W, H);
    if (img) {
      const iw0 = s.image.w || 4, ih0 = s.image.h || 3, k = Math.max(d / iw0, d / ih0);
      slide.addImage({ data: `${img.mime};base64,${img.b64}`, x: X + 0.45, y: cy, w: iw0 * k, h: ih0 * k, rounding: true, sizing: { type: 'cover', w: d, h: d } });
    }
    drawList(slide, D, listMetrics(items, tw, H - 0.5, 20), tx, Y + 0.25, H - 0.5);
    if (s.image.credit) slide.addText(s.image.credit, { x: X, y: Y + H - 0.3, w: W - 0.2, h: 0.25, fontSize: 8, color: D.c.cardMuted, align: 'right', fontFace: D.font.body, margin: 0 });
    return;
  }

  if (L.type === 'agenda') {
    const n = items.length, cols = n > 4 ? 2 : 1, per = Math.ceil(n / cols), gap = 0.3, ix = X + 0.3, iw = W - 0.6;
    const cw = (iw - gap * (cols - 1)) / cols, rh = Math.min(0.8, (H - 0.4) / per);
    const apt = Math.min(...items.map((it) => DS.fitSize(DS.flatTexts([it]), cw - 1.0, rh - 0.06, 19, 10)));
    glass(pres, slide, D, X, Y, W, Math.min(H, per * rh + 0.4));
    items.forEach((it, i) => {
      const c = Math.floor(i / per), r = i % per, x = ix + c * (cw + gap), y = Y + 0.2 + r * rh, tw = cw - 1.0;
      slide.addText(String(i + 1).padStart(2, '0'), { x, y, w: 0.9, h: rh, fontSize: 22, bold: true, color: cAcc(D), fontFace: D.font.head, valign: 'middle', margin: 0 });
      const pt = apt;
      const runs = [{ text: it.t, options: { bold: true, fontSize: pt, color: D.c.cardText, breakLine: !!it.d } }];
      if (it.d) runs.push({ text: it.d, options: { fontSize: Math.max(9, pt * 0.72), color: D.c.cardMuted } });
      slide.addText(runs, { x: x + 1.0, y: y + 0.03, w: tw, h: rh - 0.06, fontFace: D.font.body, valign: 'middle', margin: 0 });
      if (r < per - 1) slide.addShape(pres.ShapeType.line, { x, y: y + rh, w: cw, h: 0, line: { color: D.c.cardMuted, width: 0.5, transparency: 70 } });
    });
    return;
  }

  if (L.type === 'team') {
    const n = items.length, gap = 0.25, cw = (W - gap * (n - 1)) / n, ch = Math.min(H, 3.1), y0 = Y + (H - ch) / 2, d = Math.min(1.3, cw - 0.6), onA = DS.onAccent(D.c.accent);
    items.forEach((it, i) => {
      const x = X + i * (cw + gap);
      glass(pres, slide, D, x, y0, cw, ch);
      slide.addShape(pres.ShapeType.ellipse, { x: x + (cw - d) / 2, y: y0 + 0.3, w: d, h: d, fill: { color: D.c.accent }, line: { color: D.c.accent, width: 0 } });
      slide.addText(DS.initials(it.t), { x: x + (cw - d) / 2, y: y0 + 0.3, w: d, h: d, fontSize: Math.round(d * 24), bold: true, color: onA, fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0 });
      slide.addText(it.t, { x: x + 0.15, y: y0 + 0.3 + d + 0.15, w: cw - 0.3, h: 0.5, fontSize: DS.fitSize([it.t], cw - 0.3, 0.5, 18, 11), bold: true, color: D.c.cardText, fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0 });
      if (it.d) {
        const dh = Math.max(0.4, ch - d - 1.15);
        slide.addText(it.d, { x: x + 0.15, y: y0 + d + 0.95, w: cw - 0.3, h: dh, fontSize: DS.fitSize([it.d], cw - 0.3, dh, 13, 9), color: D.c.cardMuted, fontFace: D.font.body, align: 'center', valign: 'top', margin: 0 });
      }
    });
    return;
  }

  if (L.type === 'quote') {
    const { q: qt, a: author } = DS.quoteParts(items);
    glass(pres, slide, D, X, Y + 0.1, W, H - 0.2);
    slide.addText('“', { x: X + 0.35, y: Y + 0.1, w: 1.3, h: 1.5, fontSize: 100, bold: true, color: cAcc(D), fontFace: D.font.head, valign: 'top', margin: 0 });
    slide.addText(qt, { x: X + 1.5, y: Y + 0.55, w: W - 2.0, h: H - 1.9, fontSize: DS.fitSize([qt], W - 2.0, H - 1.9, 28, 13), italic: true, color: D.c.cardText, fontFace: D.font.head, valign: 'middle', margin: 0 });
    if (author) slide.addText('— ' + author, { x: X + 1.5, y: Y + H - 1.2, w: W - 2.0, h: 0.5, fontSize: 17, bold: true, color: cAcc(D), fontFace: D.font.head, valign: 'middle', margin: 0 });
    return;
  }

  if (L.type === 'steps') {
    const n = items.length, cw = W / n, hh = 0.85, onA = DS.onAccent(D.c.accent), sbh = Math.min(H - 1.3, 1.9);
    const spt = Math.min(...items.map((it) => DS.fitSize(DS.flatTexts([it]), cw - 0.44, sbh - 0.26, n <= 3 ? 18 : 14, 9)));
    items.forEach((it, i) => {
      const x = X + i * cw, bh = sbh;
      slide.addShape(pres.ShapeType.chevron, { x, y: Y + 0.15, w: cw + 0.12, h: hh, fill: { color: D.c.accent }, line: { color: D.c.accent, width: 0 } });
      slide.addText(String(i + 1), { x: x + 0.3, y: Y + 0.15, w: cw - 0.4, h: hh, fontSize: 20, bold: true, color: onA, fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0 });
      glass(pres, slide, D, x + 0.08, Y + 1.25, cw - 0.16, bh);
      const pt = spt;
      const runs = [{ text: it.t, options: { bold: true, fontSize: pt, color: D.c.cardText, breakLine: !!it.d } }];
      if (it.d) runs.push({ text: it.d, options: { fontSize: Math.max(9, pt * 0.78), color: D.c.cardMuted } });
      slide.addText(runs, { x: x + 0.22, y: Y + 1.38, w: cw - 0.44, h: bh - 0.26, fontFace: D.font.body, valign: 'top', margin: 0 });
    });
    return;
  }

  if (L.type === 'band') {
    const img = parseDataUrl(s.image.src);
    const ih = Math.min(2.0, H * 0.42), rest = H - ih - 0.2;
    glass(pres, slide, D, X, Y, W, ih);
    if (img) {
      const bw = W - 0.2, bh = ih - 0.2, iw0 = s.image.w || 4, ih0 = s.image.h || 3, k = Math.max(bw / iw0, bh / ih0);
      slide.addImage({ data: `${img.mime};base64,${img.b64}`, x: X + 0.1, y: Y + 0.1, w: iw0 * k, h: ih0 * k, sizing: { type: 'cover', w: bw, h: bh } });
    }
    glass(pres, slide, D, X, Y + ih + 0.2, W, rest);
    if (items.length >= 3) {
      const half = Math.ceil(items.length / 2), cw = (W - 0.8) / 2;
      [items.slice(0, half), items.slice(half)].forEach((p, k) => drawList(slide, D, listMetrics(p, cw, rest - 0.4, 16), X + 0.25 + k * (cw + 0.3), Y + ih + 0.4, rest - 0.4));
    } else drawList(slide, D, listMetrics(items, W - 0.5, rest - 0.4, 16), X + 0.25, Y + ih + 0.4, rest - 0.4);
    return;
  }

  if (L.type === 'split') {
    const img = parseDataUrl(s.image.src);
    const boxW = items.length ? (L.variant === 'wide' ? 5.0 : 3.7) : W;
    const left = L.variant !== 'wide';
    const imgX = items.length ? (left ? X : X + W - boxW) : X;
    glass(pres, slide, D, imgX, Y, boxW, H);
    if (img) {
      const reserve = s.image.credit ? 0.3 : 0;
      const bw = boxW - 0.2, bh = H - 0.2 - reserve, iw0 = s.image.w || 4, ih0 = s.image.h || 3, k = Math.max(bw / iw0, bh / ih0);
      slide.addImage({ data: `${img.mime};base64,${img.b64}`, x: imgX + 0.1, y: Y + 0.1, w: iw0 * k, h: ih0 * k, sizing: { type: 'cover', w: bw, h: bh } });
      if (s.image.credit) {
        slide.addText(s.image.credit, {
          x: imgX, y: Y + H - 0.32, w: boxW, h: 0.25, fontSize: 8, color: D.c.cardMuted,
          align: 'center', fontFace: D.font.body, margin: 0,
        });
      }
    }
    if (items.length) {
      const px = left ? X + boxW + 0.25 : X;
      const pw = W - boxW - 0.25;
      glass(pres, slide, D, px, Y, pw, H);
      drawList(slide, D, listMetrics(items, pw - 0.5, H - 0.44, 18), px + 0.25, Y + 0.22, H - 0.44);
    }
    return;
  }

  if (L.type === 'compare') {
    const [a, b] = items, gap = 0.5, cw = (W - gap) / 2, onA = DS.onAccent(D.c.accent);
    [a, b].forEach((it, k) => {
      const x = X + k * (cw + gap);
      glass(pres, slide, D, x, Y, cw, H, k ? undefined : 'solid');
      slide.addText(it.t, {
        x: x + 0.3, y: Y + 0.25, w: cw - 0.6, h: 0.9, fontSize: DS.fitSize([it.t], cw - 0.6, 0.85, 24, 13), bold: true,
        color: k ? cAcc(D) : onA, fontFace: D.font.head, valign: 'middle', margin: 0,
      });
      slide.addText(it.d, {
        x: x + 0.3, y: Y + 1.25, w: cw - 0.6, h: H - 1.5, fontSize: DS.fitSize([it.d], cw - 0.6, H - 1.5, 17, 10),
        color: k ? D.c.cardText : onA, fontFace: D.font.body, valign: 'top', margin: 0,
      });
    });
    slide.addShape(pres.ShapeType.ellipse, { x: X + cw + gap / 2 - 0.28, y: Y + H / 2 - 0.28, w: 0.56, h: 0.56, fill: { color: D.c.title }, line: { color: D.c.title, width: 0 } });
    slide.addText('VS', { x: X + cw + gap / 2 - 0.28, y: Y + H / 2 - 0.28, w: 0.56, h: 0.56, fontSize: 12, bold: true, color: D.bg.base[0], fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0 });
    return;
  }

  if (L.type === 'bignum') {
    const st = L.stat, tail = items[0] ? itemText(items[0]) : '';
    glass(pres, slide, D, X, 1.75, W, 3.1);
    slide.addText(st.v, {
      x: X + 0.3, y: 1.9, w: W - 0.6, h: 1.5, fontSize: DS.fitSize([st.v], W - 0.6, 1.4, 72, 28), bold: true,
      color: cAcc(D), fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0,
    });
    if (st.l) {
      slide.addText(st.l, {
        x: X + 0.5, y: 3.4, w: W - 1.0, h: 0.5, fontSize: DS.fitSize([st.l], W - 1.0, 0.5, 20, 11), bold: true,
        color: D.c.cardText, fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0,
      });
    }
    if (tail) {
      slide.addText(tail, {
        x: X + 0.6, y: 3.95, w: W - 1.2, h: 0.75, fontSize: DS.fitSize([tail], W - 1.2, 0.75, 14, 9),
        color: D.c.cardMuted, fontFace: D.font.body, align: 'center', valign: 'top', margin: 0,
      });
    }
    return;
  }

  if (L.type === 'statement') {
    glass(pres, slide, D, X, 1.9, W, 2.6);
    const text = items[0] ? itemText(items[0]) : '';
    if (text) {
      const pt = DS.fitSize([text], W - 0.8, 2.1, 26, 14);
      slide.addText(text, {
        x: X + 0.4, y: 2.1, w: W - 0.8, h: 2.2, fontSize: pt, color: D.c.cardText,
        fontFace: D.font.head, valign: 'middle', margin: 0,
      });
    }
    return;
  }

  if (L.type === 'row') {
    const n = items.length, gap = 0.2, cw = (W - gap * (n - 1)) / n, ch = 2.1, y = 2.0;
    items.forEach((it, i) => {
      const x = X + i * (cw + gap);
      glass(pres, slide, D, x, y, cw, ch);
      const pt = DS.fitSize(flatTexts([it]), cw - 0.4, ch - 0.4, 20, 12);
      const runs = [{ text: it.t, options: { bold: true, fontSize: pt, color: D.c.cardText, breakLine: true } }];
      if (it.d) runs.push({ text: it.d, options: { fontSize: Math.max(9, pt * 0.7), color: D.c.cardMuted, breakLine: true } });
      slide.addText(runs, {
        x: x + 0.2, y: y + 0.2, w: cw - 0.4, h: ch - 0.4, fontSize: pt,
        fontFace: D.font.head, valign: 'middle', margin: 0, paraSpaceAfter: 4,
      });
    });
    return;
  }

  if (L.type === 'numbered') {
    const n = items.length;
    const cols = n <= 4 ? n : 3;
    const rows = Math.ceil(n / cols);
    const gap = 0.2;
    const cw = (W - gap * (cols - 1)) / cols;
    const ch = (H - gap * (rows - 1)) / rows;
    const tight = ch < 2;
    items.forEach((it, i) => {
      const x = X + (i % cols) * (cw + gap);
      const y = Y + Math.floor(i / cols) * (ch + gap);
      glass(pres, slide, D, x, y, cw, ch);
      slide.addText(String(i + 1).padStart(2, '0'), {
        x: x + 0.2, y: y + 0.12, w: 1, h: tight ? 0.3 : 0.5, fontSize: tight ? 14 : 22, bold: true,
        color: cAcc(D), fontFace: D.font.head, margin: 0,
      });
      const ty = y + (tight ? 0.42 : 0.7);
      const tpt = DS.fitSize([it.t], cw - 0.4, tight ? 0.4 : 0.5, tight ? 14 : 17, 11);
      slide.addText(it.t, {
        x: x + 0.2, y: ty, w: cw - 0.4, h: tight ? 0.4 : 0.5, fontSize: tpt, bold: true,
        color: D.c.cardText, fontFace: D.font.head, valign: 'top', margin: 0,
      });
      if (it.d) {
        const dy = ty + (tight ? 0.42 : 0.58);
        const dh = y + ch - dy - 0.12;
        const dpt = DS.fitSize([it.d], cw - 0.4, dh, tight ? 11 : 13, 8.5);
        slide.addText(it.d, {
          x: x + 0.2, y: dy, w: cw - 0.4, h: dh, fontSize: dpt, color: D.c.cardMuted,
          fontFace: D.font.body, valign: 'top', margin: 0,
        });
      }
    });
    return;
  }

  if (L.type === 'duo') {
    const lw = W * 0.4, first = items[0], rest = items.slice(1);
    glass(pres, slide, D, X, Y, lw, H, 'solid');
    const onA = DS.onAccent(D.c.accent);
    slide.addText(first.t, {
      x: X + 0.3, y: Y + 0.25, w: lw - 0.6, h: first.d ? H * 0.55 : H - 0.5, fontSize: DS.fitSize([first.t], lw - 0.6, H * 0.55, 28, 14), bold: true,
      color: onA, fontFace: D.font.head, valign: first.d ? 'bottom' : 'middle', margin: 0,
    });
    if (first.d) {
      slide.addText(first.d, {
        x: X + 0.3, y: Y + 0.25 + H * 0.58, w: lw - 0.6, h: H * 0.3, fontSize: DS.fitSize([first.d], lw - 0.6, H * 0.3, 14, 9),
        color: onA, fontFace: D.font.body, valign: 'top', margin: 0,
      });
    }
    const rw = W - lw - 0.2;
    glass(pres, slide, D, X + lw + 0.2, Y, rw, H);
    drawList(slide, D, listMetrics(rest, rw - 0.5, H - 0.44, 18), X + lw + 0.45, Y + 0.22, H - 0.44);
    return;
  }
  if (L.type === 'cols2') {
    const half = Math.ceil(items.length / 2), parts = [items.slice(0, half), items.slice(half)], cw = (W - 0.2) / 2;
    parts.forEach((p, k) => {
      const x = X + k * (cw + 0.2);
      glass(pres, slide, D, x, Y, cw, H);
      drawList(slide, D, listMetrics(p, cw - 0.5, H - 0.44, 18), x + 0.25, Y + 0.22, H - 0.44);
    });
    return;
  }
  if (L.type === 'stack') {
    const n = items.length, gap = 0.14, rh = Math.min(1.0, (H - gap * (n - 1)) / n);
    items.forEach((it, i) => {
      const y = Y + i * (rh + gap), off = i % 2 ? 0.35 : 0;
      glass(pres, slide, D, X + off, y, W - off, rh);
      slide.addText(String(i + 1).padStart(2, '0'), {
        x: X + off + 0.2, y, w: 0.8, h: rh, fontSize: 20, bold: true, color: cAcc(D), fontFace: D.font.head, valign: 'middle', margin: 0,
      });
      const tw = it.d ? (W - off) * 0.34 : W - off - 1.4;
      slide.addText(it.t, {
        x: X + off + 1.0, y: y + 0.05, w: tw, h: rh - 0.1, fontSize: DS.fitSize([it.t], tw, rh - 0.1, 17, 10), bold: true,
        color: D.c.cardText, fontFace: D.font.head, valign: 'middle', margin: 0,
      });
      if (it.d) {
        const dx = X + off + 1.0 + tw + 0.2, dw = W - off - 1.0 - tw - 0.4;
        slide.addText(it.d, {
          x: dx, y: y + 0.05, w: dw, h: rh - 0.1, fontSize: DS.fitSize([it.d], dw, rh - 0.1, 13, 8.5),
          color: D.c.cardMuted, fontFace: D.font.body, valign: 'middle', margin: 0,
        });
      }
    });
    return;
  }

  // list: панель по высоте содержимого
  const m = listMetrics(items, W - 0.6, H - 0.5, items.length <= 4 ? 22 : 20);
  const ph = Math.min(H, Math.max(1.5, m.textH + 0.6));
  glass(pres, slide, D, X, Y, W, ph);
  drawList(slide, D, m, X + 0.3, Y + 0.25, ph - 0.5);
}

function freeTitle(slide, D, txt, sub, T) {
  const up = (v) => (D.upper ? String(v || '').toUpperCase() : String(v || ''));
  const pt = DS.fitSize([txt], T.w, T.h, T.size, 22);
  slide.addText(up(txt), { x: T.x, y: T.y, w: T.w, h: T.h, fontSize: pt, bold: hb(D), color: T.color, fontFace: D.font.head, align: T.align, valign: T.valign === 'bottom' ? 'bottom' : 'middle', margin: 0 });
  if (sub) slide.addText(sub, { x: T.x, y: T.y + T.h + 0.12, w: T.w, h: 0.5, fontSize: 15, color: T.sub, fontFace: D.font.body, align: T.align, valign: 'top', margin: 0 });
}

function titleSlide(pres, D, doc, lab, kicker, assets) {
  const slide = pres.addSlide({ masterName: 'MAIN' });
  if (assets && assets.slideBg && assets.slideBg.title) slide.background = { data: stripData(assets.slideBg.title) };
  if (D.v2) {
    drawOps(pres, slide, D, { kind: 'title', place: doc.place && doc.place.title, extra: doc.extra && doc.extra.title, title: doc.title, subtitle: doc.subtitle, footer: doc.footer, custom: !!doc.background, cover: assets && assets.cover ? { src: assets.cover, w: 3.9, h: 5.625 } : null });
    return slide;
  }
  const cov = assets && assets.cover && parseDataUrl(assets.cover);
  if (D.tl) {
    const T = cov ? { ...D.tl, x: 0.6, w: 5.2, align: 'left' } : D.tl;
    if (cov) slide.addImage({ data: `${cov.mime};base64,${cov.b64}`, x: 6.1, y: 0, w: 3.9, h: 5.625 });
    freeTitle(slide, D, doc.title || '', doc.subtitle || '', T);
    return slide;
  }
  const gw = cov ? 5.0 : 7.2, tw = gw - 0.6;
  if (cov) slide.addImage({ data: `${cov.mime};base64,${cov.b64}`, x: 6.1, y: 0, w: 3.9, h: 5.625 });
  glass(pres, slide, D, 0.6, 1.3, gw, 2.9);
  slide.addText(kicker, {
    x: 0.9, y: 1.55, w: tw, h: 0.3, fontSize: 12, bold: true, color: D.card.fill === D.c.kicker ? D.c.accent : D.c.kicker, fontFace: D.font.body, charSpacing: D.plain ? 0 : 2, margin: 0,
  });
  const title = doc.title || '';
  const pt = DS.fitSize([title], tw, 1.4, 34, 20);
  slide.addText(D.upper ? title.toUpperCase() : title, {
    x: 0.9, y: 2.0, w: tw, h: 1.4, fontSize: pt, bold: !D.upper, color: D.c.cardText, fontFace: D.font.head, valign: 'top', margin: 0,
  });
  if (doc.subtitle) {
    slide.addText(doc.subtitle, {
      x: 0.9, y: 3.6, w: tw, h: 0.4, fontSize: 13, color: D.c.cardMuted, fontFace: D.font.body, valign: 'top', margin: 0,
    });
  }
  return slide;
}

function thanksSlide(pres, D, doc, lab, assets) {
  const slide = pres.addSlide({ masterName: 'MAIN' });
  if (assets && assets.slideBg && assets.slideBg.thanks) slide.background = { data: stripData(assets.slideBg.thanks) };
  if (D.v2) {
    drawOps(pres, slide, D, { kind: 'thanks', place: doc.place && doc.place.thanks, extra: doc.extra && doc.extra.thanks, title: doc.title, footer: doc.footer, thanksText: lab.thanks, custom: !!doc.background, madeWith: doc.madeWith ? lab.madeWith || 'Slide-Mind' : '' });
    return slide;
  }
  if (D.tl) { freeTitle(slide, D, lab.thanks, doc.title || '', { ...D.tl, y: 1.7, h: 1.4, size: 52, ...(D.tlT || {}) }); return slide; }
  glass(pres, slide, D, 2.0, 1.6, 6.0, 2.3);
  slide.addText(lab.thanks, {
    x: 2.2, y: 1.8, w: 5.6, h: 1.4, fontSize: 32, bold: true, color: D.c.cardText,
    fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0,
  });
  slide.addText(doc.title || '', {
    x: 2.2, y: 3.2, w: 5.6, h: 0.5, fontSize: 12, color: D.c.cardMuted, fontFace: D.font.body, align: 'center', margin: 0,
  });
  return slide;
}

async function toPptx(doc, filePath, ctx) {
  const PptxGenJS = require('pptxgenjs');
  const D = ctx.design;
  const lab = ctx.labels;
  const pres = newDeck(PptxGenJS, doc, D, ctx.assets);

  let lastSlide = titleSlide(pres, D, doc, lab, KU(D, doc.kicker || lab.notes || ''), ctx.assets);
  (doc.sections || []).forEach((s, i) => {
    const sl = pres.addSlide({ masterName: 'MAIN' });
    lastSlide = sl;
    const sb = ctx.assets && ctx.assets.slideBg && ctx.assets.slideBg.sec && ctx.assets.slideBg.sec[i];
    if (sb) sl.background = { data: stripData(sb) };
    if (D.v2) drawOps(pres, sl, D, { kind: 'section', place: s.place, section: s, idx: i, title: doc.title, footer: doc.footer, custom: !!doc.background });
    else drawSection(pres, sl, D, doc, s, i, ctx.assets);
    if (s.notes && String(s.notes).trim()) sl.addNotes(String(s.notes));
  });
  if (doc.thanks !== false) lastSlide = thanksSlide(pres, D, doc, lab, ctx.assets);
  if (doc.madeWith && lastSlide && !(D.v2 && doc.thanks !== false)) {
    lastSlide.addText(lab.madeWith || 'Slide-Mind', { x: 0.6, y: 5.15, w: 3.5, h: 0.3, fontSize: 10, color: D.c.footer, fontFace: D.font.body, margin: 0 });
  }
  await pres.writeFile({ fileName: filePath });
}

// ----- Карточки в PowerPoint -----
async function cardsToPptx(doc, filePath, ctx) {
  const PptxGenJS = require('pptxgenjs');
  const D = ctx.design;
  const lab = ctx.labels;
  const pres = newDeck(PptxGenJS, doc, D, ctx.assets);
  const cards = doc.cards || [];

  titleSlide(pres, D, { ...doc, title: `${doc.title || ''}`, subtitle: doc.subtitle || `${cards.length} ${lab.cardsWord}` }, lab, KU(D, lab.cards), ctx.assets);

  cards.forEach((c, i) => {
    const q = pres.addSlide({ masterName: 'MAIN' });
    header(q, D, `${KU(D, lab.question)} ${i + 1} / ${cards.length}`, doc.title || '');
    glass(pres, q, D, 0.6, 1.75, 8.8, 3.2);
    q.addText(c.q || '', {
      x: 1.0, y: 1.95, w: 8.0, h: 2.8, fontSize: DS.fitSize([c.q || ''], 8.0, 2.8, 30, 16), bold: true,
      color: D.c.cardText, fontFace: D.font.head, align: 'center', valign: 'middle', margin: 0,
    });

    const a = pres.addSlide({ masterName: 'MAIN' });
    header(a, D, `${KU(D, lab.answer)} ${i + 1} / ${cards.length}`, doc.title || '');
    glass(pres, a, D, 0.6, 1.75, 8.8, 3.2, 'accent');
    a.addText(c.a || '', {
      x: 1.0, y: 1.95, w: 8.0, h: 2.8, fontSize: DS.fitSize([c.a || ''], 8.0, 2.8, 26, 14),
      color: D.c.cardText, fontFace: D.font.body, align: 'center', valign: 'middle', margin: 0,
    });
  });
  await pres.writeFile({ fileName: filePath });
}

// =====================================================================
//                                Word
// =====================================================================

async function toDocx(doc, filePath, ctx) {
  const {
    Document, Packer, Paragraph, HeadingLevel, TextRun, ImageRun, Table, TableRow, TableCell,
    WidthType, ShadingType, BorderStyle, AlignmentType, Footer, PageNumber,
  } = require('docx');
  const D = ctx.design;
  const lab = ctx.labels;
  const ac = D.doc.accent;
  const font = D.doc.font;
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const noBorders = { top: none, bottom: none, left: none, right: none };

  // Цветная плашка с заголовком (одна ячейка таблицы даёт нормальные поля)
  const bandChildren = [
    new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: (doc.kicker || lab.notes || '').toUpperCase(), bold: true, size: 18, color: 'FFFFFF', font, characterSpacing: 40 })] }),
    new Paragraph({ children: [new TextRun({ text: doc.title || '', bold: true, size: 52, color: 'FFFFFF', font })] }),
  ];
  if (doc.subtitle) {
    bandChildren.push(new Paragraph({ spacing: { before: 80 }, children: [new TextRun({ text: doc.subtitle, size: 24, color: 'E8E8F4', font })] }));
  }
  const children = [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: { ...noBorders, insideHorizontal: none, insideVertical: none },
      rows: [new TableRow({ children: [new TableCell({
        borders: noBorders,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: D.doc.band[0] },
        margins: { top: 320, bottom: 320, left: 400, right: 400 },
        children: bandChildren,
      })] })],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];

  (doc.sections || []).forEach((s, i) => {
    children.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 320, after: 140 },
      keepNext: true,
      border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: ac, space: 4 } },
      children: [
        new TextRun({ text: `${i + 1}  `, bold: true, color: ac, size: 32, font }),
        new TextRun({ text: s.heading || '', bold: true, color: '1C1D2B', size: 32, font }),
      ],
    }));

    const img = s.image && parseDataUrl(s.image.src);
    if (img) {
      const type = img.mime.includes('png') ? 'png' : img.mime.includes('gif') ? 'gif' : 'jpg';
      const { w, h } = fit(s.image, 420, 280);
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { before: 80 },
        children: [new ImageRun({ type, data: Buffer.from(img.b64, 'base64'), transformation: { width: Math.round(w), height: Math.round(h) } })],
      }));
      if (s.image.credit) {
        children.push(new Paragraph({
          alignment: AlignmentType.CENTER, spacing: { after: 120 },
          children: [new TextRun({ text: s.image.credit, italics: true, size: 16, color: '888888', font })],
        }));
      }
    }
    const st = DS.statsOf(s);
    if (st.length) {
      children.push(new Paragraph({
        spacing: { before: 80, after: 120 },
        children: st.flatMap((x, k) => [
          new TextRun({ text: (k ? '      ' : '') + x.v, bold: true, color: ac, size: 32, font }),
          new TextRun({ text: x.l ? ' ' + x.l : '', color: '555555', size: 20, font }),
        ]),
      }));
    }
    const chartImg = ctx.assets && ctx.assets.charts && ctx.assets.charts[i] && parseDataUrl(ctx.assets.charts[i]);
    if (chartImg) {
      if (s.chart.title) {
        children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120 }, keepNext: true,
          children: [new TextRun({ text: s.chart.title, bold: true, size: 22, font })] }));
      }
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER, spacing: { after: 140 },
        children: [new ImageRun({ type: 'png', data: Buffer.from(chartImg.b64, 'base64'), transformation: { width: 480, height: 208 } })],
      }));
    }
    for (const b of s.bullets || []) {
      const it = DS.parseItem(b);
      children.push(new Paragraph({
        bullet: { level: 0 }, spacing: { after: 70 },
        children: it.d
          ? [new TextRun({ text: it.t, bold: true, color: ac, size: 24, font }), new TextRun({ text: ' — ' + it.d, size: 24, font })]
          : [new TextRun({ text: it.t, size: 24, font })],
      }));
    }
  });

  const footerRuns = [];
  if (doc.footer) footerRuns.push(new TextRun({ text: doc.footer + '   ·   ', size: 18, color: '888888', font }));
  footerRuns.push(new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '888888', font }));

  const d = new Document({
    title: doc.title || '',
    styles: { default: { document: { run: { font, size: 24 } } } },
    sections: [{
      properties: { page: { margin: { top: 900, bottom: 1000, left: 1100, right: 1100 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: footerRuns })] }) },
      children,
    }],
  });
  fs.writeFileSync(filePath, await Packer.toBuffer(d));
}

// =====================================================================
//                                 PDF
// =====================================================================

function baseCss(D) {
  const ac = D.doc.accent;
  const [b1, b2] = D.doc.band;
  const grid = D.doc.pattern === 'grid'
    ? 'background-image:linear-gradient(#DCE6F5 1px,transparent 1px),linear-gradient(90deg,#DCE6F5 1px,transparent 1px);background-size:22px 22px;' : '';
  return `
  .stats{margin:6px 0 10px}.stat{display:inline-block;margin-right:22px;color:#555;font-size:12px}.stat b{font-size:22px;color:#${ac}}.ct{text-align:center;font-weight:700;font-size:13px;margin:6px 0}
  *{box-sizing:border-box}
  ${fontFaces()}
  h1,h2,h3,.kick{font-family:'Unbounded','Onest',sans-serif;font-weight:600}
  body{margin:0;font-family:'${D.doc.font}','Segoe UI',Arial,sans-serif;color:#1C1D2B;background-color:#${D.doc.paper};${grid}-webkit-print-color-adjust:exact}
  .band{background:linear-gradient(135deg,#${b1},#${b2});color:#fff;padding:26px 30px;border-radius:16px;margin-bottom:22px}
  .kick{font-size:11px;letter-spacing:2px;font-weight:700;opacity:.85;text-transform:uppercase}
  .band h1{margin:6px 0 0;font-size:26px;line-height:1.2}
  .band p{margin:8px 0 0;font-size:15px;opacity:.9}
  .sec{background:rgba(255,255,255,.88);border:1px solid #E4E6F2;border-left:6px solid #${ac};border-radius:12px;padding:14px 20px 8px;margin:0 0 16px;page-break-inside:avoid;overflow:hidden}
  h2{margin:0 0 10px;font-size:20px;color:#1C1D2B;display:flex;align-items:center;gap:10px}
  .num{background:#${ac};color:#fff;width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:14px;flex:none}
  ul{margin:0 0 8px;padding-left:22px}
  li{margin:6px 0;font-size:14.5px;line-height:1.45}
  li::marker{color:#${ac}}
  li b{color:#${ac}}
  figure{float:right;max-width:36%;margin:0 0 8px 18px}
  figure img{max-width:100%;max-height:230px;border-radius:10px;display:block}
  .sec.fl figure{float:left;margin:0 18px 8px 0}
  .sec.wide figure{float:none;max-width:100%;margin:0 0 12px}
  .sec.wide figure img{width:100%;max-height:210px;object-fit:cover}
  .sec.wide.cols ul{columns:2;column-gap:28px}
  .sec.wide li{break-inside:avoid}
  .sec.alt{background:#${ac}14;border-left-width:0;border-top:5px solid #${ac}}
  .sec.alt .num{border-radius:50%}
  .speaker{clear:both;margin:6px 0 10px;padding:9px 12px;border-radius:9px;background:#F3F4FA;color:#3a3d52;font-size:13px;line-height:1.45}
  figcaption{font-size:9.5px;color:#888;text-align:center;margin-top:3px}
  `;
}


// Шрифты Onest и Unbounded вшиваются в HTML, чтобы PDF выглядел одинаково на любом компьютере
let _fontCss = null;
function fontFaces() {
  if (_fontCss !== null) return _fontCss;
  try {
    const fs = require('fs');
    const path = require('path');
    const dir = path.join(__dirname, 'renderer', 'assets', 'fonts');
    const mk = (fam, file, range) => `@font-face{font-family:'${fam}';font-weight:${range};src:url(data:font/woff;base64,${fs.readFileSync(path.join(dir, file)).toString('base64')}) format('woff')}`;
    _fontCss = mk('Onest', 'Onest.woff', '100 900') + mk('Unbounded', 'Unbounded.woff', '200 900');
  } catch { _fontCss = ''; }
  return _fontCss;
}

function buildNotesHtml(doc, D, lab, assets, withNotes) {
  const secs = (doc.sections || []).map((s, i) => {
    const fig = s.image && parseDataUrl(s.image.src)
      ? `<figure><img src="${s.image.src}">${s.image.credit ? `<figcaption>${esc(s.image.credit)}</figcaption>` : ''}</figure>` : '';
    const lis = (s.bullets || []).map((b) => {
      const it = DS.parseItem(b);
      return it.d ? `<li><b>${esc(it.t)}</b> — ${esc(it.d)}</li>` : `<li>${esc(it.t)}</li>`;
    }).join('');
    const st = DS.statsOf(s).map((x) => `<span class="stat"><b>${esc(x.v)}</b> ${esc(x.l || '')}</span>`).join('');
    const cimg = assets && assets.charts && assets.charts[i]
      ? `<figure>${s.chart.title ? `<div class="ct">${esc(s.chart.title)}</div>` : ''}<img src="${assets.charts[i]}" style="max-width:100%"></figure>` : '';
    const v = ['', ' fl', ' wide'][i % 3] + ((s.bullets || []).length >= 4 ? ' cols' : '') + (i % 2 ? ' alt' : '');
    return `<div class="sec${v}"><h2><span class="num">${i + 1}</span>${esc(s.heading || '')}</h2>${st ? `<div class="stats">${st}</div>` : ''}${fig}${cimg}<ul>${lis}</ul>${withNotes && s.notes && String(s.notes).trim() ? `<div class="speaker"><b>${esc(lab.speakerNotes || 'Speaker notes')}:</b> ${esc(s.notes).replace(/\n/g, '<br>')}</div>` : ''}</div>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseCss(D)}</style></head><body>
    <div class="band"><div class="kick">${esc(doc.kicker || lab.notes || '')}</div><h1>${esc(doc.title || '')}</h1>${doc.subtitle ? `<p>${esc(doc.subtitle)}</p>` : ''}</div>
    ${secs}</body></html>`;
}

function buildCardsHtml(doc, D, lab) {
  const cards = (doc.cards || []).map((c, i) => `
    <div class="fc"><div class="fq"><span class="n">${i + 1}</span>${esc(c.q).replace(/\n/g, '<br>')}</div>
    <div class="fa">${esc(c.a).replace(/\n/g, '<br>')}</div></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${baseCss(D)}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
    .fc{border:2px dashed #${D.doc.accent};border-radius:14px;background:rgba(255,255,255,.92);page-break-inside:avoid;overflow:hidden}
    .fq{padding:14px 16px;font-weight:700;font-size:15px;color:#1C1D2B;border-bottom:1px dashed #C8CCE0}
    .fq .n{background:#${D.doc.accent};color:#fff;border-radius:7px;padding:1px 8px;margin-right:8px;font-size:12px}
    .fa{padding:14px 16px;font-size:14px;color:#3a3d52;min-height:56px}
  </style></head><body>
    <div class="band"><div class="kick">${esc(lab.cards)}</div><h1>${esc(doc.title || '')}</h1><p>${(doc.cards || []).length} ${esc(lab.cardsWord)}</p></div>
    <div class="grid">${cards}</div></body></html>`;
}

async function htmlToPdf(html, filePath, footerText) {
  const { BrowserWindow } = require('electron');
  const tmp = path.join(os.tmpdir(), `slide-mind-${Date.now()}.html`);
  fs.writeFileSync(tmp, html, 'utf8');
  const win = new BrowserWindow({ show: false });
  try {
    await win.loadFile(tmp);
    const footer = `<div style="font-size:9px;color:#888;width:100%;text-align:right;padding-right:0.6in;font-family:Arial">${esc(footerText || '')}${footerText ? ' &nbsp;·&nbsp; ' : ''}<span class="pageNumber"></span></div>`;
    const pdf = await win.webContents.printToPDF({
      pageSize: 'A4', printBackground: true,
      margins: { top: 0.5, bottom: 0.7, left: 0.6, right: 0.6 },
      displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: footer,
    });
    fs.writeFileSync(filePath, pdf);
  } finally {
    win.destroy();
    fs.rmSync(tmp, { force: true });
  }
}

const toPdf = (doc, filePath, ctx) => htmlToPdf(buildNotesHtml(doc, ctx.design, ctx.labels, ctx.assets, ctx.withNotes), filePath, doc.footer);
// Веб-страница: один самодостаточный .html файл (шрифты и картинки внутри)
const toHtml = (doc, filePath, ctx) => {
  const html = buildNotesHtml(doc, ctx.design, ctx.labels, ctx.assets, false)
    .replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(doc.title || 'Slide-Mind')}</title>`)
    .replace('</style>', 'body{max-width:860px;margin:0 auto;padding:24px 16px 48px}@media(max-width:600px){figure{float:none;max-width:100%;margin:0 0 10px}}</style>');
  fs.writeFileSync(filePath, html, 'utf8');
};
const cardsToPdf = (doc, filePath, ctx) => htmlToPdf(buildCardsHtml(doc, ctx.design, ctx.labels), filePath, doc.footer);

// =====================================================================
//                                Excel
// =====================================================================

async function styledSheet(wb, name, columns, ctx) {
  const ws = wb.addWorksheet(String(name).slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
  ws.columns = columns;
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + ctx.design.doc.accent } };
  head.height = 22;
  return ws;
}

async function toXlsx(doc, filePath, ctx) {
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  const ws = await styledSheet(wb, doc.title || ctx.labels.notes, [
    { header: ctx.labels.sheetTerm, key: 'h', width: 35 },
    { header: ctx.labels.sheetPoint, key: 'b', width: 90 },
  ], ctx);
  for (const s of doc.sections || []) for (const b of s.bullets || []) ws.addRow({ h: s.heading, b });
  ws.eachRow((row) => { row.alignment = { wrapText: true, vertical: 'top' }; });
  await wb.xlsx.writeFile(filePath);
}

async function cardsToXlsx(doc, filePath, ctx) {
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  const ws = await styledSheet(wb, ctx.labels.cards, [
    { header: ctx.labels.sheetQ, key: 'q', width: 50 },
    { header: ctx.labels.sheetA, key: 'a', width: 70 },
  ], ctx);
  for (const c of doc.cards || []) ws.addRow({ q: c.q, a: c.a });
  ws.eachRow((row) => { row.alignment = { wrapText: true, vertical: 'top' }; });
  await wb.xlsx.writeFile(filePath);
}

// =====================================================================

/**
 * opts: { design: id шаблона, assets: { bg: dataURL фона }, labels: подписи на языке интерфейса }
 */
async function exportDoc(doc, format, filePath, opts = {}) {
  if (Array.isArray(opts.customDesigns)) DS.setCustom(opts.customDesigns);
  const ctx = {
    design: DS.withFonts(DS.byId(opts.design || doc.design), doc.fontHead, doc.fontBody),
    assets: opts.assets || {},
    labels: { ...DEFAULT_LABELS, ...(opts.labels || {}) },
  };
  switch (format) {
    case 'pptx': return toPptx(doc, filePath, ctx);
    case 'docx': return toDocx(doc, filePath, ctx);
    case 'xlsx': return toXlsx(doc, filePath, ctx);
    case 'pdf': return toPdf(doc, filePath, ctx);
    case 'handout': return toPdf(doc, filePath, { ...ctx, withNotes: true });
    case 'html': return toHtml(doc, filePath, ctx);
    case 'cards-xlsx': return cardsToXlsx(doc, filePath, ctx);
    case 'cards-pdf': return cardsToPdf(doc, filePath, ctx);
    case 'cards-pptx': return cardsToPptx(doc, filePath, ctx);
    default: throw new Error('Unknown format: ' + format);
  }
}

module.exports = { exportDoc, buildNotesHtml, buildCardsHtml };
