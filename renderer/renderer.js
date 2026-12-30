// Интерфейс Slide-Mind

const $ = (id) => document.getElementById(id);

const ACCENTS = {
  violet: '#804012', blue: '#5b63d6', teal: '#0f9d94', green: '#2f9e5b', orange: '#e0742a', pink: '#d6336c',
};
const LANGS = { ru: 'Русский', ro: 'Română', en: 'English' };
const KIND_ICON = { notes: 'notes', slides: 'slides', cards: 'cards' };
function ico(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'i');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + name);
  svg.append(u);
  return svg;
}

// ---------- Состояние ----------
let S = { lang: 'ru', appTheme: 'auto', accent: 'violet', aiLang: 'auto', model: 'auto', level: 0,
  defaultDesign: DESIGNS.fresh(), footer: '', thanks: true };
let MODELS = [];
let GROQ_MODELS = [];
let doc = null;            // текущий проект
let tab = 'material';
let selected = 0;          // выбранный раздел
let pv = 1;                // индекс показанного слайда: 0 титул, 1..n разделы, n+1 «спасибо»
let saveTimer = null;
let imgTarget = null;      // раздел или 'background'
let deck = null;           // режим заучивания
let projectsCache = [];
let filterKind = 'all';
let filterTag = '';
let renderToken = 0;

const t = (key, vars) => I18N.t(S.lang, key, vars);

// ---------- Вспомогательное ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : String(kid));
  }
  return el;
}

function cleanErr(e) {
  return String(e && e.message ? e.message : e).replace(/^Error invoking remote method '.*?': (Error: )?/, '');
}

window.addEventListener('error', (e) => { try { window.api.logAdd(`${e.message} @${e.filename || ''}:${e.lineno || ''}`); } catch { /* ok */ } });
window.addEventListener('unhandledrejection', (e) => { try { window.api.logAdd('promise: ' + (e.reason && e.reason.message || e.reason)); } catch { /* ok */ } });

let toastTimer;
function toast(msg, isErr = false) {
  if (isErr) { try { window.api.logAdd('toast: ' + msg); } catch { /* ok */ } }
  const el = $('toast');
  el.textContent = msg;
  el.className = 'toast' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), isErr ? 6000 : 3500);
}

// Настоящий сбой (не подсказка вроде «введите тему»): отдельное окно с текстом ошибки.
// Если то же самое повторяется, например при автосохранении, окно второй раз не открываем
let lastFail = '', lastFailAt = 0;
async function fail(e, prefix = '') {
  const msg = prefix + cleanErr(e);
  const again = msg === lastFail && Date.now() - lastFailAt < 60000;
  lastFail = msg; lastFailAt = Date.now();
  let shown = false;
  if (!again) { try { window.api.logAdd('fail: ' + msg); shown = await window.api.showError(msg); } catch { /* покажем подсказку */ } }
  if (!shown) toast(msg, true);
}

function show(view) {
  if (typeof hideTip === 'function') hideTip();
  for (const v of ['hub', 'editor', 'study']) $('view-' + v).classList.toggle('hidden', v !== view);
  window.scrollTo(0, 0);
}

const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

const subjectById = (id) => SUBJECTS.find((s) => s.id === id) || SUBJECTS[0];
const subjectName = (s) => s.name[S.lang] || s.name.en;
const designName = (d) => DESIGNS.nm(d, S.lang);

function measureImage(src) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => resolve({ w: 4, h: 3 });
    im.src = src;
  });
}

// ---------- Язык, тема, акцент ----------
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
}

function applySettings() {
  const root = document.documentElement;
  root.lang = S.lang;
  const dark = S.appTheme === 'dark' || (S.appTheme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  const acc = ACCENTS[S.accent] || ACCENTS.violet;
  // основной цвет в тёмной теме берётся из палитры, остальные акценты осветляются
  root.style.setProperty('--brand', !dark ? acc : acc === ACCENTS.violet ? '#db9f75' : `color-mix(in srgb, ${acc} 55%, #ffffff)`);
  document.title = t('app.name');
  applyI18n();
}

const optionList = (pairs) => pairs.map(([v, label]) => h('option', { value: v }, label));

function fillSelect(sel, pairs, value) {
  const old = value !== undefined ? value : sel.value;
  sel.replaceChildren(...optionList(pairs));
  if ([...sel.options].some((o) => o.value === old)) sel.value = old;
}

function buildStaticSelects() {
  fillSelect($('langQuick'), Object.entries(LANGS), S.lang);
  fillSelect($('nKind'), ['notes', 'slides', 'cards'].map((k) => [k, t('kind.' + k)]));
  fillSelect($('nSubject'), SUBJECTS.map((s) => [s.id, `${s.emoji} ${subjectName(s)}`]));
  fillSelect($('nDesign'), DESIGNS.offered().map((d) => [d.id, designName(d)]), S.defaultDesign);
}

// ---------- Слайд (общий для предпросмотра и миниатюр) ----------
const PT = 0.1389; // 1 pt в единицах cqw при ширине слайда 10 дюймов (100cqw)
const cq = (inches) => `${(inches * 10).toFixed(3)}cqw`;
const ptq = (pt) => `${(pt * PT).toFixed(3)}cqw`;

function place(el, x, y, w, hh) {
  el.style.left = cq(x); el.style.top = cq(y); el.style.width = cq(w); el.style.height = cq(hh);
  return el;
}

// Иконка из контуров icons.js; толщина линии задана в пунктах слайда
function iconSvg(o) {
  const ns = 'http://www.w3.org/2000/svg', e = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ d: ICONS.PATHS[o.ic], fill: 'none', stroke: DESIGNS.css(o.c), 'stroke-width': (o.pt / 72 / o.w) * 24, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v);
  e.setAttribute('viewBox', '0 0 24 24'); e.append(p);
  return e;
}

// Новые шаблоны: рисует список фигур из DESIGNS.compose (тот же список уходит в PowerPoint)
const opsOf = (D, view) => DESIGNS.compose(D, { ...view, madeWith: view.madeWith ? t('x.madeWith') : '' });
function drawOps(el, D, view) {
  el.classList.add('v2');
  el.style.backgroundColor = DESIGNS.css(D.k.bg);
  el.append(...opsOf(D, view).map((o) => opNode(o, D)));
  return el;
}
function opNode(o, D) {
  const cls = { title: 'ttl', sub: 'muted', foot: 'foot' };
  const make = () => {
    if (o.k === 't') {
      const e = place(h('div', { class: 'tx op ' + (cls[o.role] || '') }, h('div', {}, o.s)), o.x, o.y, o.w, o.h);
      Object.assign(e.style, {
        fontFamily: `'${o.font}', 'Segoe UI', sans-serif`, fontSize: ptq(o.font === 'Unbounded' ? o.size * 0.84 : o.size), fontWeight: o.b ? 700 : 400, lineHeight: o.lh,
        color: DESIGNS.css(o.c), textAlign: o.al, justifyContent: o.va === 'bottom' ? 'flex-end' : o.va === 'middle' ? 'center' : 'flex-start',
      });
      return e;
    }
    if (o.k === 'i') return place(h('img', { class: 'pic bleed' + (o.art ? ' art' : '') + (o.round ? ' circ' : ''), src: o.art ? `art/${o.art}.jpg` : o.img.src, alt: '', draggable: 'false' }), o.x, o.y, o.w, o.h);
    if (o.k === 'p') return place(iconSvg(o), o.x, o.y, o.w, o.h);
    if (o.k === 'c') return place(chartSvg(o.chart, o.w * 0.72, o.h * 0.72, D), o.x, o.y, o.w, o.h);
    if (o.k === 'hit') return place(h('div', { class: 'gl op' }), o.x, o.y, o.w, o.h);
    const e = place(h('div', {}), o.x, o.k === 'l' ? o.y - o.pt / 144 : o.y, o.w, o.k === 'l' ? o.pt / 72 : o.h);
    e.style.background = DESIGNS.css(o.c, o.a);
    if (o.k === 'v') e.style.clipPath = `polygon(${o.pts.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(',')})`;
    if (o.thin) e.className = 'thin';
    if (o.k === 'o') e.style.borderRadius = '50%'; else if (o.r) e.style.borderRadius = cq(o.r);
    return e;
  };
  const e = make();
  if (o.g) e.setAttribute('data-g', o.g); // блок, который можно двигать (arrange.js)
  return e;
}

/**
 * view: { kind: 'title'|'section'|'thanks', title, subtitle, kicker, footer, section, idx, thanksText }
 */
function buildSlide(designId, view) {
  const D = DESIGNS.withFonts(DESIGNS.byId(designId), view.fonts && view.fonts.head, view.fonts && view.fonts.body);
  const el = h('div', { class: 'slide' });
  if (D.v2) return drawOps(el, D, view);
  const set = (k, v) => el.style.setProperty(k, v);
  const c = D.c;
  set('--c-title', DESIGNS.css(c.title)); set('--c-kicker', DESIGNS.css(c.kicker)); set('--c-footer', DESIGNS.css(c.footer));
  set('--c-text', DESIGNS.css(c.cardText)); set('--c-muted', DESIGNS.css(c.cardMuted)); set('--c-accent', DESIGNS.css(c.accent)); set('--c-cacc', DESIGNS.css(D.card.fill === c.accent && D.card.transp < 50 ? c.cardText : c.accent)); set('--c-bg0', DESIGNS.css(D.bg.base[0])); set('--c-onaccent', DESIGNS.css(DESIGNS.onAccent(c.accent)));
  set('--card-bg', DESIGNS.css(D.card.fill, 1 - D.card.transp / 100));
  set('--card-line', DESIGNS.css(D.card.line, 1 - D.card.lineTransp / 100));
  set('--card-r', ((D.card.radius != null ? D.card.radius : 0.1) * 10) + 'cqw');
  set('--card-shadow', D.card.shadow ? '0 0.3cqw 1.2cqw rgba(0,0,0,.14)' : 'none');
  set('--f-head', `'${D.font.head}', 'Segoe UI', sans-serif`);
  set('--f-body', `'${D.font.body}', 'Segoe UI', sans-serif`);
  el.style.backgroundColor = DESIGNS.css(D.bg.base[0]);
  if (D.upper) el.classList.add('upper');
  if (D.plain) el.classList.add('plain');
  if (D.hbold === true) el.classList.add('hb1'); else if (D.hbold === false) el.classList.add('hb0');

  const glassBox = (x, y, w, hh, cls) => place(h('div', { class: 'gl' + (cls ? ' ' + cls : '') }), x, y, w, hh);
  const text = (x, y, w, hh, pt, cls, content) => {
    const e = place(h('div', { class: 'tx ' + cls }, content), x, y, w, hh);
    e.style.fontSize = ptq(/\bttl\b/.test(cls) ? pt * 0.84 : pt);
    return e;
  };
  const header = (kicker, title, onPhoto) => {
    if (D.upper) title = String(title).toUpperCase();
    if (!D.kickless) el.append(text(0.6, 0.38, 8.8, 0.3, 11, 'kick' + (onPhoto ? ' onphoto' : ''), kicker));
    const len = String(title).length;
    el.append(text(0.6, D.kickless ? 0.5 : 0.7, 8.8, 0.85, len > 62 ? 20 : len > 42 ? 24 : 28, 'ttl' + (onPhoto ? ' onphoto' : ''), title));
  };

  // Свободная титульная вёрстка: крупный текст прямо на фоне, без карточки
  const freeText = (txt, sub, spec, big) => {
    const T = spec, up = (v) => (D.upper ? String(v || '').toUpperCase() : (v || ''));
    const pt = DESIGNS.fitSize([txt || ''], T.w, T.h, T.size * (big ? 1 : 0.8), 22);
    const tt = text(T.x, T.y, T.w, T.h, pt, 'ttl free ' + (T.valign === 'bottom' ? 'vb' : 'mid') + (T.align === 'center' ? ' center' : ''), up(txt));
    tt.style.color = DESIGNS.css(T.color); tt.style.textAlign = T.align; el.append(tt);
    if (sub) {
      const st = text(T.x, T.y + T.h + 0.12, T.w, 0.5, 15, 'muted free' + (T.align === 'center' ? ' center' : ''), sub);
      st.style.color = DESIGNS.css(T.sub); st.style.textAlign = T.align; el.append(st);
    }
  };
  if (view.kind === 'title' && D.tl) {
    const cov = view.cover;
    if (cov) el.append(place(h('img', { class: 'pic bleed', src: cov.src, alt: '' }), 6.1, 0, 3.9, 5.625));
    freeText(view.title, view.subtitle, cov ? { ...D.tl, x: 0.6, w: 5.2, align: 'left' } : D.tl, true);
  } else if (view.kind === 'thanks' && D.tl) {
    freeText(view.thanksText, view.title, { ...D.tl, y: 1.7, h: 1.4, size: 52, ...(D.tlT || {}) }, true);
  } else if (view.kind === 'title') {
    const cov = view.cover;
    const gw = cov ? 5.0 : 7.2, tw = gw - 0.6;
    if (cov) el.append(place(h('img', { class: 'pic bleed', src: cov.src, alt: '' }), 6.1, 0, 3.9, 5.625));
    el.append(glassBox(0.6, 1.3, gw, 2.9));
    el.append(text(0.9, 1.55, tw, 0.3, 12, 'kick' + (D.card.fill === D.c.kicker ? ' accentc' : ''), D.plain ? String(view.kicker || '') : String(view.kicker || '').toUpperCase()));
    const pt = DESIGNS.fitSize([view.title || ''], tw, 1.4, 34, 20);
    el.append(text(0.9, 2.0, tw, 1.4, pt, 'ttl ctext', D.upper ? String(view.title || '').toUpperCase() : (view.title || '')));
    if (view.subtitle) el.append(text(0.9, 3.6, tw, 0.4, 13, 'muted', view.subtitle));
  } else if (view.kind === 'thanks') {
    el.append(glassBox(2.0, 1.6, 6.0, 2.3));
    el.append(text(2.2, 1.8, 5.6, 1.4, 32, 'ttl ctext center mid', view.thanksText));
    el.append(text(2.2, 3.2, 5.6, 0.5, 12, 'muted center', view.title || ''));
  } else {
    const s = view.section;
    const photo = DESIGNS.isPhoto(s, view.idx || 0);
    if (photo) {
      el.append(place(h('img', { class: 'pic bleed', src: s.image.src, alt: '' }), 0, 0, 10, 5.625));
      el.append(place(h('div', { class: 'shade' }), 0, 0, 10, 5.625));
    }
    header((D.plain ? String(view.title || '') : String(view.title || '').toUpperCase()).slice(0, 46), s.heading || '', photo);
    drawSectionPreview(el, glassBox, text, s, view.idx || 0, D);
  }
  if (view.footer) {
    const f = text(5.4, 5.15, 4.0, 0.3, 10, 'foot', view.footer);
    el.append(f);
  }
  if (view.madeWith) el.append(text(0.6, 5.15, 3.5, 0.3, 10, 'foot left', t('x.madeWith')));
  return el;
}

// ---- SVG-графики для предпросмотра (1 дюйм = 100 единиц) ----
const SVGNS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs, text) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}
function fmtNum(v) { return Math.abs(v) >= 1000 ? String(Math.round(v)) : String(Math.round(v * 100) / 100); }

function chartSvg(ch, w, hh, D, forDoc) {
  const W = w * 100, H = hh * 100, colors = DESIGNS.chartColors(D).map((c) => DESIGNS.css(c));
  const txt = forDoc ? '#1C1D2B' : DESIGNS.css(D.c.cardText), mut = forDoc ? '#555555' : DESIGNS.css(D.c.cardMuted);
  const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none' });
  const vals = ch.values.map(Number), labs = ch.labels;
  const fs = 12;
  if (ch.type === 'doughnut') {
    const total = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
    const R = Math.min(W * 0.5, H - 60) / 2, cx = W / 2, cy = (H - 40) / 2 + 5;
    svg.setAttribute('data-ring', [cx, cy, R, R * 0.58].join());
    let a0 = -Math.PI / 2;
    vals.forEach((v, i) => {
      const a1 = a0 + (Math.max(0, v) / total) * Math.PI * 2;
      const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const r2 = R * 0.58;
      // дуги длиннее ~180° режем пополам, иначе SVG рисует их неоднозначно
      const parts = a1 - a0 > Math.PI * 0.9 ? [[a0, (a0 + a1) / 2], [(a0 + a1) / 2, a1]] : [[a0, a1]];
      for (const [b0, b1] of parts) {
        const [x0, y0] = p(R, b0), [x1, y1] = p(R, b1), [x2, y2] = p(r2, b1), [x3, y3] = p(r2, b0);
        svg.append(sv('path', { d: `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r2} ${r2} 0 0 0 ${x3} ${y3}Z`, fill: colors[i % colors.length], class: 'g-arc' }));
      }
      const [lx, ly] = p((R + r2) / 2, (a0 + a1) / 2);
      if (a1 - a0 > 0.3) svg.append(sv('text', { x: lx, y: ly + 4, 'text-anchor': 'middle', 'font-size': 11, fill: '#fff', 'font-weight': 700, class: 'g-val' }, Math.round(v / total * 100) + '%'));
      a0 = a1;
    });
    let lx = 10;
    labs.forEach((l, i) => {
      svg.append(sv('rect', { x: lx, y: H - 22, width: 10, height: 10, fill: colors[i % colors.length] }));
      svg.append(sv('text', { x: lx + 15, y: H - 13, 'font-size': 11, fill: txt }, l));
      lx += 24 + String(l).length * 6.5;
    });
    return svg;
  }
  const L = 38, T = 22, B = 28, R = 12, pw = W - L - R, ph = H - T - B;
  // Ровная шкала: шаг 1, 2, 2.5 или 5 × степень десяти, чтобы на оси не было «104.85»
  const dmax = Math.max(...vals, 0), dmin = Math.min(...vals, 0), rawStep = ((dmax - dmin) || 1) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep))), nrm = rawStep / mag;
  const stepV = (nrm <= 1 ? 1 : nrm <= 2 ? 2 : nrm <= 2.5 ? 2.5 : nrm <= 5 ? 5 : 10) * mag;
  const min = Math.floor(dmin / stepV) * stepV, max = Math.ceil(dmax / stepV) * stepV, span = (max - min) || 1;
  const yv = (v) => T + ph - ((v - min) / span) * ph;
  const ticks = Math.max(1, Math.round(span / stepV));
  for (let g = 0; g <= ticks; g++) {
    const v = min + stepV * g, y = yv(v);
    svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: '#9CA3AF', 'stroke-width': 0.6, opacity: 0.6 }));
    svg.append(sv('text', { x: L - 5, y: y + 3, 'text-anchor': 'end', 'font-size': 9, fill: mut }, fmtNum(v)));
  }
  const n = vals.length, step = pw / n;
  if (ch.type === 'line') {
    const pts = vals.map((v, i) => [L + step * (i + 0.5), yv(v)]);
    svg.append(sv('polyline', { points: pts.map((q) => q.join(',')).join(' '), fill: 'none', stroke: colors[0], 'stroke-width': 3, 'stroke-linejoin': 'round', class: 'g-line' }));
    pts.forEach(([x, y], i) => {
      svg.append(sv('circle', { cx: x, cy: y, r: 4.5, fill: colors[0], class: 'g-dot' }));
      svg.append(sv('text', { x, y: y - 9, 'text-anchor': 'middle', 'font-size': 10, fill: txt, class: 'g-val' }, fmtNum(vals[i])));
    });
  } else {
    vals.forEach((v, i) => {
      const bw = step * 0.62, x = L + step * i + (step - bw) / 2, y = yv(Math.max(v, 0)), y0 = yv(Math.min(v, 0)); // от нуля вверх или вниз
      svg.append(sv('rect', { x, y, width: bw, height: Math.max(1, Math.abs(y0 - y)), fill: colors[0], rx: 2, class: 'g-bar' + (v < 0 ? ' neg' : '') }));
      svg.append(sv('text', { x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', 'font-size': 10, fill: txt, class: 'g-val' }, fmtNum(v)));
    });
  }
  labs.forEach((l, i) => svg.append(sv('text', { x: L + step * (i + 0.5), y: H - 10, 'text-anchor': 'middle', 'font-size': fs - 1, fill: mut }, String(l).slice(0, 14))));
  return svg;
}

function drawSectionPreview(el, glassBox, text, s, idx, D) {
  const L = DESIGNS.pickLayout(s, idx);
  const items = L.items;
  const A = DESIGNS.bodyArea(s);
  const { X, Y, W, H } = A;

  if (A.stats) {
    const st = DESIGNS.statsOf(s), n = st.length, gap = 0.2, cw = (W - gap * (n - 1)) / n;
    st.forEach((q, i) => {
      const x = X + i * (cw + gap);
      el.append(glassBox(x, 1.75, cw, 1.0));
      const v = String(q.v || '');
      el.append(text(x + 0.15, 1.82, cw - 0.3, 0.5, DESIGNS.fitSize([v], cw - 0.3, 0.5, 26, 12), 'ttl accent mid', v));
      if (q.l) el.append(text(x + 0.15, 2.32, cw - 0.3, 0.36, DESIGNS.fitSize([String(q.l)], cw - 0.3, 0.36, 11, 8), 'muted', String(q.l)));
    });
  }

  const listIn = (m, x, y, hh) => {
    m.parts.forEach((part, ci) => {
      const col = place(h('div', { class: 'tx list' }), x + ci * (m.cw + 0.2), y, m.cw, hh);
      col.style.fontSize = ptq(m.pt);
      for (const it of part) {
        col.append(h('div', { class: 'li' + (it.d ? ' term' : '') }, it.t));
        if (it.d) col.append(h('div', { class: 'li desc' }, it.d));
      }
      el.append(col);
    });
  };

  if (DESIGNS.isPhoto(s, idx)) {
    el.append(glassBox(X, Y, 5.4, H));
    listIn(DESIGNS.listMetrics(items, 4.9, H - 0.44, 18), X + 0.25, Y + 0.22, H - 0.44);
    if (s.image.credit) el.append(text(5.0, 5.15, 4.4, 0.25, 8, 'onphoto right', s.image.credit));
    return;
  }

  if (L.type === 'chart') {
    const hasList = items.length > 0, lw = hasList ? 4.3 : 0, cx = X + (hasList ? lw + 0.2 : 0), cw = W - (hasList ? lw + 0.2 : 0);
    if (hasList) {
      el.append(glassBox(X, Y, lw, H));
      listIn(DESIGNS.listMetrics(items, lw - 0.5, H - 0.44, 17), X + 0.25, Y + 0.22, H - 0.44);
    }
    el.append(glassBox(cx, Y, cw, H));
    let cy = Y + 0.1, chH = H - 0.2;
    if (s.chart.title) { el.append(text(cx + 0.2, Y + 0.1, cw - 0.4, 0.35, 12, 'ttl ctext', s.chart.title)); cy = Y + 0.5; chH = H - 0.6; }
    el.append(place(chartSvg(s.chart, cw - 0.2, chH, D), cx + 0.1, cy, cw - 0.2, chH));
    return;
  }

  if (L.type === 'timeline') {
    const n = items.length, cw = W / n;
    el.append(place(h('div', { class: 'tline' }), X + cw / 2, Y + 0.95, W - cw, 0.03));
    items.forEach((it, i) => {
      const cx = X + i * cw;
      el.append(text(cx + 0.15, Y + 0.2, cw - 0.3, 0.6, DESIGNS.fitSize([it.t], cw - 0.3, 0.55, 22, 11), 'ttl accentbg center bottom', it.t));
      el.append(place(h('div', { class: 'tdot' }), cx + cw / 2 - 0.1, Y + 0.85, 0.2, 0.2));
      if (it.d) {
        const bh = Math.min(H - 1.3, 1.3);
        el.append(glassBox(cx + 0.1, Y + 1.25, cw - 0.2, bh));
        el.append(text(cx + 0.25, Y + 1.4, cw - 0.5, bh - 0.3, DESIGNS.fitSize([it.d], cw - 0.5, bh - 0.3, 15, 9), 'ctext-body center', it.d));
      }
    });
    return;
  }

  if (L.type === 'band') {
    const ih = Math.min(2.0, H * 0.42), rest = H - ih - 0.2;
    el.append(glassBox(X, Y, W, ih));
    el.append(place(h('img', { class: 'pic bleed rnd', src: s.image.src, alt: '' }), X + 0.1, Y + 0.1, W - 0.2, ih - 0.2));
    el.append(glassBox(X, Y + ih + 0.2, W, rest));
    if (items.length >= 3) {
      const half = Math.ceil(items.length / 2), cw = (W - 0.8) / 2;
      [items.slice(0, half), items.slice(half)].forEach((p, k) => listIn(DESIGNS.listMetrics(p, cw, rest - 0.4, 16), X + 0.25 + k * (cw + 0.3), Y + ih + 0.4, rest - 0.4));
    } else listIn(DESIGNS.listMetrics(items, W - 0.5, rest - 0.4, 16), X + 0.25, Y + ih + 0.4, rest - 0.4);
    if (s.image.credit) el.append(text(X, Y + ih - 0.3, W - 0.2, 0.25, 8, 'onphoto right', s.image.credit));
    return;
  }
  if (L.type === 'split') {
    const boxW = items.length ? (L.variant === 'wide' ? 5.0 : 3.7) : W;
    const left = L.variant !== 'wide';
    const imgX = items.length ? (left ? X : X + W - boxW) : X;
    el.append(glassBox(imgX, Y, boxW, H));
    const im = place(h('img', { class: 'pic bleed rnd', src: s.image.src, alt: '' }), imgX + 0.1, Y + 0.1, boxW - 0.2, H - 0.2 - (s.image.credit ? 0.3 : 0));
    el.append(im);
    if (s.image.credit) el.append(text(imgX, Y + H - 0.32, boxW, 0.25, 8, 'muted center', s.image.credit));
    if (items.length) {
      const px = left ? X + boxW + 0.25 : X;
      const pw = W - boxW - 0.25;
      el.append(glassBox(px, Y, pw, H));
      listIn(DESIGNS.listMetrics(items, pw - 0.5, H - 0.44, 18), px + 0.25, Y + 0.22, H - 0.44);
    }
    return;
  }
  if (L.type === 'compare') {
    const [a, b] = items, gap = 0.5, cw = (W - gap) / 2;
    [a, b].forEach((it, k) => {
      const x = X + k * (cw + gap);
      el.append(glassBox(x, Y, cw, H, k ? '' : 'solid'));
      el.append(text(x + 0.3, Y + 0.25, cw - 0.6, 0.9, DESIGNS.fitSize([it.t], cw - 0.6, 0.85, 24, 13), 'ttl ' + (k ? 'accent' : 'onsolid') + ' mid', it.t));
      el.append(text(x + 0.3, Y + 1.25, cw - 0.6, H - 1.5, DESIGNS.fitSize([it.d], cw - 0.6, H - 1.5, 17, 10), k ? 'ctext-body' : 'onsolid', it.d));
    });
    el.append(place(h('div', { class: 'vsdot' }, 'VS'), X + cw + gap / 2 - 0.28, Y + H / 2 - 0.28, 0.56, 0.56));
    return;
  }
  if (L.type === 'bignum') {
    const st = L.stat, tail = items[0] ? (items[0].d ? `${items[0].t} — ${items[0].d}` : items[0].t) : '';
    el.append(glassBox(X, 1.75, W, 3.1));
    el.append(text(X + 0.3, 1.9, W - 0.6, 1.5, DESIGNS.fitSize([st.v], W - 0.6, 1.4, 72, 28), 'ttl accent center mid', st.v));
    if (st.l) el.append(text(X + 0.5, 3.4, W - 1.0, 0.5, DESIGNS.fitSize([st.l], W - 1.0, 0.5, 20, 11), 'ttl ctext center', st.l));
    if (tail) el.append(text(X + 0.6, 3.95, W - 1.2, 0.75, DESIGNS.fitSize([tail], W - 1.2, 0.75, 14, 9), 'muted center', tail));
    return;
  }
  if (L.type === 'statement') {
    el.append(glassBox(X, 1.9, W, 2.6));
    const txt = items[0] ? (items[0].d ? `${items[0].t} — ${items[0].d}` : items[0].t) : '';
    if (txt) el.append(text(X + 0.4, 2.1, W - 0.8, 2.2, DESIGNS.fitSize([txt], W - 0.8, 2.1, 26, 14), 'ttl ctext mid light', txt));
    return;
  }
  if (L.type === 'row') {
    const n = items.length, gap = 0.2, cw = (W - gap * (n - 1)) / n, ch = 2.1;
    items.forEach((it, i) => {
      const x = X + i * (cw + gap);
      el.append(glassBox(x, 2.0, cw, ch));
      const pt = DESIGNS.fitSize(DESIGNS.flatTexts([it]), cw - 0.4, ch - 0.4, 20, 12);
      const box = text(x + 0.2, 2.2, cw - 0.4, ch - 0.4, pt, 'ttl ctext mid', it.t);
      if (it.d) box.append(h('div', { class: 'sub' }, it.d));
      el.append(box);
    });
    return;
  }
  if (L.type === 'numbered') {
    const n = items.length, cols = n <= 4 ? n : 3, rows = Math.ceil(n / cols), gap = 0.2;
    const cw = (W - gap * (cols - 1)) / cols, ch = (H - gap * (rows - 1)) / rows, tight = ch < 2;
    items.forEach((it, i) => {
      const x = X + (i % cols) * (cw + gap), y = Y + Math.floor(i / cols) * (ch + gap);
      el.append(glassBox(x, y, cw, ch));
      el.append(text(x + 0.2, y + 0.12, 1, tight ? 0.3 : 0.5, tight ? 14 : 22, 'ttl accent', String(i + 1).padStart(2, '0')));
      const ty = y + (tight ? 0.42 : 0.7);
      el.append(text(x + 0.2, ty, cw - 0.4, tight ? 0.4 : 0.5, DESIGNS.fitSize([it.t], cw - 0.4, tight ? 0.4 : 0.5, tight ? 14 : 17, 11), 'ttl ctext', it.t));
      if (it.d) {
        const dy = ty + (tight ? 0.42 : 0.58), dh = y + ch - dy - 0.12;
        el.append(text(x + 0.2, dy, cw - 0.4, dh, DESIGNS.fitSize([it.d], cw - 0.4, dh, tight ? 11 : 13, 8.5), 'muted', it.d));
      }
    });
    return;
  }
  if (L.type === 'duo') {
    const lw = W * 0.4, first = items[0], rest = items.slice(1);
    el.append(glassBox(X, Y, lw, H, 'solid'));
    el.append(text(X + 0.3, Y + 0.25, lw - 0.6, first.d ? H * 0.55 : H - 0.5, DESIGNS.fitSize([first.t], lw - 0.6, H * 0.55, 28, 14), first.d ? 'ttl onsolid bottom' : 'ttl onsolid mid', first.t));
    if (first.d) el.append(text(X + 0.3, Y + 0.25 + H * 0.58, lw - 0.6, H * 0.3, DESIGNS.fitSize([first.d], lw - 0.6, H * 0.3, 14, 9), 'onsolid', first.d));
    const rw = W - lw - 0.2;
    el.append(glassBox(X + lw + 0.2, Y, rw, H));
    listIn(DESIGNS.listMetrics(rest, rw - 0.5, H - 0.44, 18), X + lw + 0.45, Y + 0.22, H - 0.44);
    return;
  }
  if (L.type === 'cols2') {
    const half = Math.ceil(items.length / 2), parts = [items.slice(0, half), items.slice(half)], cw = (W - 0.2) / 2;
    parts.forEach((p, k) => {
      const x = X + k * (cw + 0.2);
      el.append(glassBox(x, Y, cw, H));
      listIn(DESIGNS.listMetrics(p, cw - 0.5, H - 0.44, 18), x + 0.25, Y + 0.22, H - 0.44);
    });
    return;
  }
  if (L.type === 'stack') {
    const n = items.length, gap = 0.14, rh = Math.min(1.0, (H - gap * (n - 1)) / n);
    items.forEach((it, i) => {
      const y = Y + i * (rh + gap), off = i % 2 ? 0.35 : 0;
      el.append(glassBox(X + off, y, W - off, rh));
      el.append(text(X + off + 0.2, y, 0.8, rh, 20, 'ttl accent mid', String(i + 1).padStart(2, '0')));
      const tw = it.d ? (W - off) * 0.34 : W - off - 1.4;
      el.append(text(X + off + 1.0, y + 0.05, tw, rh - 0.1, DESIGNS.fitSize([it.t], tw, rh - 0.1, 17, 10), 'ttl ctext mid', it.t));
      if (it.d) {
        const dx = X + off + 1.0 + tw + 0.2, dw = W - off - 1.0 - tw - 0.4;
        el.append(text(dx, y + 0.05, dw, rh - 0.1, DESIGNS.fitSize([it.d], dw, rh - 0.1, 13, 8.5), 'muted mid', it.d));
      }
    });
    return;
  }
  if (L.type === 'circle') {
    const d = Math.min(H - 0.5, 3.5), cy = Y + (H - d) / 2, tx = X + 0.45 + d + 0.4, tw = W - d - 1.2;
    el.append(glassBox(X, Y, W, H));
    el.append(place(h('img', { class: 'pic circ', src: s.image.src, alt: '' }), X + 0.45, cy, d, d));
    listIn(DESIGNS.listMetrics(items, tw, H - 0.5, 20), tx, Y + 0.25, H - 0.5);
    if (s.image.credit) el.append(text(X, Y + H - 0.3, W - 0.2, 0.25, 8, 'muted right', s.image.credit));
    return;
  }
  if (L.type === 'agenda') {
    const n = items.length, cols = n > 4 ? 2 : 1, per = Math.ceil(n / cols), gap = 0.3, ix = X + 0.3, iw = W - 0.6;
    const cw = (iw - gap * (cols - 1)) / cols, rh = Math.min(0.8, (H - 0.4) / per);
    const apt = Math.min(...items.map((it) => DESIGNS.fitSize(DESIGNS.flatTexts([it]), cw - 1.0, rh - 0.06, 19, 10)));
    el.append(glassBox(X, Y, W, Math.min(H, per * rh + 0.4)));
    items.forEach((it, i) => {
      const c = Math.floor(i / per), r = i % per, x = ix + c * (cw + gap), y = Y + 0.2 + r * rh;
      el.append(text(x, y, 0.9, rh, 26, 'ttl accent mid', String(i + 1).padStart(2, '0')));
      const tw = cw - 1.0, box = text(x + 1.0, y + 0.03, tw, rh - 0.06, apt, 'ttl ctext mid', it.t);
      if (it.d) box.append(h('div', { class: 'sub' }, it.d));
      el.append(box);
      if (r < per - 1) el.append(place(h('div', { class: 'hair' }), x, y + rh - 0.005, cw, 0.01));
    });
    return;
  }
  if (L.type === 'team') {
    const n = items.length, gap = 0.25, cw = (W - gap * (n - 1)) / n, ch = Math.min(H, 3.1), y0 = Y + (H - ch) / 2, d = Math.min(1.3, cw - 0.6);
    items.forEach((it, i) => {
      const x = X + i * (cw + gap);
      el.append(glassBox(x, y0, cw, ch));
      el.append(text(x + (cw - d) / 2, y0 + 0.3, d, d, d * 24, 'ttl avatar center mid', DESIGNS.initials(it.t)));
      el.append(text(x + 0.15, y0 + 0.3 + d + 0.15, cw - 0.3, 0.5, DESIGNS.fitSize([it.t], cw - 0.3, 0.5, 18, 11), 'ttl ctext center mid', it.t));
      if (it.d) el.append(text(x + 0.15, y0 + d + 0.95, cw - 0.3, Math.max(0.4, ch - d - 1.15), DESIGNS.fitSize([it.d], cw - 0.3, Math.max(0.4, ch - d - 1.15), 13, 9), 'muted center', it.d));
    });
    return;
  }
  if (L.type === 'quote') {
    const { q: qt, a: author } = DESIGNS.quoteParts(items);
    el.append(glassBox(X, Y + 0.1, W, H - 0.2));
    el.append(text(X + 0.35, Y + 0.1, 1.3, 1.5, 100, 'ttl accent', '“'));
    el.append(text(X + 1.5, Y + 0.55, W - 2.0, H - 1.9, DESIGNS.fitSize([qt], W - 2.0, H - 1.9, 28, 13), 'ttl ctext mid light', qt));
    if (author) el.append(text(X + 1.5, Y + H - 1.2, W - 2.0, 0.5, 17, 'ttl accent mid', '— ' + author));
    return;
  }
  if (L.type === 'steps') {
    const n = items.length, cw = W / n, hh = 0.85, sbh = Math.min(H - 1.3, 1.9);
    const spt = Math.min(...items.map((it) => DESIGNS.fitSize(DESIGNS.flatTexts([it]), cw - 0.44, sbh - 0.26, n <= 3 ? 18 : 14, 9)));
    items.forEach((it, i) => {
      const x = X + i * cw;
      el.append(place(h('div', { class: 'chev' + (i === 0 ? ' first' : '') }), x, Y + 0.15, cw + 0.12, hh));
      el.append(text(x + 0.3, Y + 0.15, cw - 0.4, hh, 22, 'ttl onsolid center mid', String(i + 1)));
      const bh = sbh;
      el.append(glassBox(x + 0.08, Y + 1.25, cw - 0.16, bh));
      const box = text(x + 0.22, Y + 1.38, cw - 0.44, bh - 0.26, spt, 'ttl ctext', it.t);
      if (it.d) box.append(h('div', { class: 'sub' }, it.d));
      el.append(box);
    });
    return;
  }
  const m = DESIGNS.listMetrics(items, W - 0.6, H - 0.5, items.length <= 4 ? 22 : 20);
  const ph = Math.min(H, Math.max(1.5, m.textH + 0.6));
  el.append(glassBox(X, Y, W, ph));
  listIn(m, X + 0.3, Y + 0.25, ph - 0.5);
}

// Свой размытый фон слайда из его же картинки (если включено)
function bgFor(v) {
  if (doc.autoBg === false) return null;
  if (v.kind === 'section' && DESIGNS.photoBg(v.section, v.idx)) return v.section.image;
  return null;
}

const bgKind = (v) => (v.kind === 'title' ? 'title' : v.kind === 'thanks' ? 'thanks' : 'content');
async function setSlideBg(slideEl, designId, custom, w = 960, hgt = 540, kind = 'title', idx = 0) {
  const url = await Paint.background(designId, w, hgt, custom, kind, idx, 0.86, doc && doc.heroPhoto ? doc.heroPhoto.src : null);
  slideEl.style.backgroundImage = `url("${url}")`;
}

// Сколько слайдов в проекте и что показывать
function slideViews() {
  const v = [{ kind: 'title' }];
  doc.sections.forEach((s, i) => v.push({ kind: 'section', idx: i, section: s }));
  if (doc.thanks !== false) v.push({ kind: 'thanks' });
  if (doc.madeWith) v[v.length - 1].madeWith = true;
  return v;
}

// Всё, что нужно для рисования слайда; place: блоки, передвинутые вручную
const fullView = (v, d = doc) => ({
  ...v, title: d.title, subtitle: d.subtitle, cover: d.cover, footer: d.footer, kicker: kindLabel(), fonts: docFonts(), thanksText: t('x.thanks'), custom: !!d.background,
  place: v.kind === 'section' ? v.section.place : d.place && d.place[v.kind], extra: d.extra && d.extra[v.kind],
});

const kindLabel = () => {
  const subj = subjectById(doc.subject);
  const k = t('kind.' + doc.kind);
  return subj.id === 'none' ? k : `${subjectName(subj)} · ${k}`;
};

async function renderPreview() {
  const token = ++renderToken;
  const vs = slideViews();
  pv = Math.max(0, Math.min(pv, vs.length - 1));
  const v = vs[pv];
  const view = fullView(v), slide = buildSlide(doc.design, view);
  $('preview').replaceChildren(slide);
  enableInlineEdit(slide, v);
  enableArrange(slide, v, view);
  renderStrip(vs);
  $('previewLabel').textContent = t('ed.slideOf', { n: pv + 1, total: vs.length });
  $('pvPrev').disabled = pv === 0;
  $('pvNext').disabled = pv === vs.length - 1;
  await setSlideBg(slide, doc.design, bgFor(v) || doc.background, 960, 540, bgKind(v), v.idx || 0);
  if (token !== renderToken) return;
}


// ---------- Правка текста прямо на слайде ----------
// Клик по заголовку, подзаголовку или тексту на слайде открывает поле для правки.
function enableInlineEdit(slide, v) {
  if (v.kind === 'thanks') return;
  slide.classList.add('editable');
  slide.title = t('ed.clickToEdit');
  slide.addEventListener('click', (e) => {
    if ($('preview').querySelector('.inline-edit')) return;
    if (e.target.closest('[data-g^="x:"]')) return; // свои элементы правит arrange.js
    const tx = e.target.closest('.tx, .gl');
    if (!tx || tx.classList.contains('kick') || tx.classList.contains('foot')) return;
    const s = v.kind === 'section' ? doc.sections[v.idx] : null;
    if (v.kind === 'section' && !s) return;

    let value; let apply; let box; let rows = 2;
    if (tx.classList.contains('ttl')) {
      if (v.kind === 'title') { value = doc.title || ''; apply = (x) => { doc.title = x.replace(/\n/g, ' '); }; }
      else { value = s.heading || ''; apply = (x) => { s.heading = x.replace(/\n/g, ' '); }; }
      box = tx;
    } else if (v.kind === 'title' && tx.classList.contains('muted')) {
      value = doc.subtitle || ''; apply = (x) => { doc.subtitle = x.replace(/\n/g, ' '); }; box = tx;
    } else if (v.kind === 'section') {
      value = (s.bullets || []).join('\n');
      apply = (x) => { s.bullets = x.split('\n').map((l) => l.trim()).filter(Boolean); };
      box = slide.querySelector('.gl') || tx; rows = Math.max(4, (s.bullets || []).length + 2);
    } else return;

    inlineEditor(box, value, rows, rows === 2, (save, text) => {
      if (save) { apply(text); changed(); }
      $('docTitle').value = doc.title || '';
      $('dpSubtitle').value = doc.subtitle || '';
      if (tab === 'material') renderMaterial(); else renderPreview();
    });
  });
}

// Поле правки поверх элемента слайда; done(сохранить, текст) вызывается один раз
let endInline = null; // завершить открытую правку: нужно перед закрытием окна
function inlineEditor(box, value, rows, enterSaves, done) {
    const host = $('preview');
    const hr = host.getBoundingClientRect(); const br = box.getBoundingClientRect();
    const ta = h('textarea', { class: 'inline-edit', rows, spellcheck: 'true' });
    ta.value = value;
    ta.style.left = Math.max(0, br.left - hr.left) + 'px';
    ta.style.top = Math.max(0, br.top - hr.top) + 'px';
    ta.style.width = Math.max(220, br.width) + 'px';
    host.append(ta);
    ta.focus(); ta.select();
    let closed = false;
    const close = (save) => {
      if (closed) return; closed = true; endInline = null;
      const text = ta.value; ta.remove(); done(save, text);
    };
    ta.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); close(false); }
      else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey || enterSaves)) { ev.preventDefault(); close(true); }
    });
    ta.addEventListener('blur', () => close(true));
    endInline = () => { if (ta.isConnected) close(true); };
}

// ---------- Лента слайдов под предпросмотром ----------
function renderStrip(vs) {
  const strip = $('slideStrip');
  strip.replaceChildren(...vs.map((v, i) => {
    const label = v.kind === 'title' ? (doc.title || t('hub.untitled')) : v.kind === 'thanks' ? t('x.thanks') : (v.section.heading || '…');
    return h('button', { class: 'chip-slide' + (i === pv ? ' on' : ''), type: 'button', title: label, onclick: () => gotoSlide(i) },
      h('b', {}, i + 1), h('span', {}, label));
  }));
  strip.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// ---------- Отмена и повтор ----------
let hist = []; let histPos = -1; let histTimer = null;
const imgIds = new Map(); const imgById = new Map();
function imgToken(src) {
  if (!imgIds.has(src)) { const id = 'img' + imgIds.size; imgIds.set(src, id); imgById.set(id, src); }
  return imgIds.get(src);
}
function histSnap() {
  return JSON.stringify({
    title: doc.title, subtitle: doc.subtitle, design: doc.design, place: doc.place, extra: doc.extra,
    sections: doc.sections,
  }, (k, x) => (k === 'src' && typeof x === 'string' ? imgToken(x) : x)); // картинки в истории хранятся один раз
}
function histButtons() {
  $('undoBtn').disabled = histPos <= 0;
  $('redoBtn').disabled = histPos >= hist.length - 1;
}
function histReset() {
  clearTimeout(histTimer);
  hist = [histSnap()]; histPos = 0; histButtons();
}
function histPush() {
  if (!doc) return;
  clearTimeout(histTimer);
  histTimer = setTimeout(() => {
    if (!doc) return; // уже вышли на главный экран
    const s = histSnap();
    if (s === hist[histPos]) return;
    hist = hist.slice(0, histPos + 1); hist.push(s);
    if (hist.length > 60) hist.shift();
    histPos = hist.length - 1; histButtons();
  }, 450);
}
function histGo(i) {
  if (!doc || i < 0 || i >= hist.length) return;
  clearTimeout(histTimer);
  const o = JSON.parse(hist[i], (k, x) => (k === 'src' ? imgById.get(x) || x : x));
  histPos = i;
  doc.title = o.title; doc.subtitle = o.subtitle; doc.place = o.place; doc.extra = o.extra;
  doc.sections = o.sections;
  const look = doc.design !== o.design; doc.design = o.design;
  $('docTitle').value = doc.title || '';
  $('dpSubtitle').value = doc.subtitle || '';
  changed(); histButtons();
  if (look) { syncDesignPanel(); renderCards(); }
  renderMaterial();
}
$('undoBtn').addEventListener('click', () => { histFlush(); histGo(histPos - 1); });
$('redoBtn').addEventListener('click', () => histGo(histPos + 1));
function histFlush() {
  if (!doc || !histTimer) return;
  clearTimeout(histTimer); histTimer = null;
  const s = histSnap();
  if (s !== hist[histPos]) { hist = hist.slice(0, histPos + 1); hist.push(s); histPos = hist.length - 1; histButtons(); }
}

// ---------- Показ слайдов на весь экран ----------
let presentAct = null; // что делать по кнопке в окне докладчика
window.api.onPresent((id) => presentAct?.(id));
// Слайд для другого окна: дерево простых данных. Готовый HTML передать нельзя, защита страницы (CSP) не пропустит стили
const packNode = (e) => (e.nodeType === 3 ? e.data : { svg: e.namespaceURI === SVGNS, tag: e.localName, css: e.style.cssText,
  attr: [...e.attributes].filter((a) => a.name !== 'style').map((a) => [a.name, a.value]), kids: [...e.childNodes].filter((k) => k.nodeType === 1 || k.nodeType === 3).map(packNode) });
function startPresent(rehearse = false) {
  if (!doc) return;
  const vs = slideViews();
  if (!vs.length) return;
  let i = Math.max(0, Math.min(pv, vs.length - 1));
  const stage = h('div', { class: 'p-stage' });
  const count = h('div', { class: 'p-count' });
  const noteEl = h('div', { class: 'p-notes hidden' });
  const nextBox = h('div', { class: 'pp-next' });
  const timerEl = h('div', { class: 'pp-timer' }, '00:00');
  const ppNotes = h('div', { class: 'pp-notes' }), stepEl = h('div', { class: 'pp-step' });
  let now = null; // открытый слайд: какие пункты уже видны (show.js)
  const syncStep = () => { stepEl.textContent = now.count ? t('pres.step', { n: now.at + 1, total: now.count + 1 }) : ''; };
  const panel = h('div', { class: 'p-pres hidden' },
    h('div', { class: 'pp-row' }, timerEl, h('span', { class: 'pp-hint' }, t('pres.hint'))), stepEl,
    h('div', { class: 'pp-label' }, t('pres.next')), nextBox,
    h('div', { class: 'pp-label' }, t('notes.label')), ppNotes);
  const ov = h('div', { class: 'present' }, stage, count, noteEl, panel);
  document.body.append(ov);
  const t0 = Date.now();
  const times = vs.map(() => 0);
  let lastT = Date.now();
  const lap = () => { const n = Date.now(); times[i] += n - lastT; lastT = n; };
  const tick = setInterval(() => {
    const sec = Math.floor((Date.now() - t0) / 1000), m = Math.floor(sec / 60);
    timerEl.textContent = String(m).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }, 1000);
  // Второй экран есть: слайд уезжает на него, а здесь остаётся окно докладчика (presenter.js)
  let two = false, frame = null, over = false, fs = Promise.resolve(); // fs: вход в полный экран, он занимает доли секунды
  const full = () => { fs = ov.requestFullscreen().catch(() => { /* не страшно */ }); };
  const steps = () => ({ hide: [...stage.firstChild.children].map((e) => e.classList.contains('p-hide')), step: stepEl.textContent,
    back: i > 0 || now.at > 0, fwd: i < vs.length - 1 || now.at < now.count });
  const tell = (whole) => { if (two && frame) window.api.presentState(whole ? { ...frame, ...steps() } : steps()); };
  if (rehearse) full();
  else window.api.presentOpen().then((ok) => {
    if (over) return; // показ успели закончить, окно докладчика закрыл end()
    two = ok; if (ok) tell(true); else full();
  }, full);
  presentAct = (id) => {
    if (id === 'lost') two = false;
    else if (id === 'end') end();
    else go(id === 'prev' ? -1 : 1, id === 'skip');
  };
  const draw = async (back) => {
    const v = vs[i];
    const slide = buildSlide(doc.design, fullView(v));
    stage.replaceChildren(slide);
    now = SHOW.live(slide, { full: back || S.live === false }); syncStep();
    stage.className = 'p-stage';
    if (S.transition && S.transition !== 'none') { void stage.offsetWidth; stage.classList.add('tr-' + S.transition); }
    count.textContent = `${i + 1} / ${vs.length}`;
    noteEl.textContent = (v.section && v.section.notes) || '';
    ppNotes.textContent = (v.section && v.section.notes) || t('pres.noNotes');
    const nv = vs[i + 1];
    if (nv) nextBox.replaceChildren(buildSlide(doc.design, fullView(nv)));
    else nextBox.replaceChildren(h('div', { class: 'pp-end' }, t('pres.end')));
    const paint = (el, x) => setSlideBg(el, doc.design, bgFor(x) || doc.background, 960, 540, bgKind(x), x.idx || 0);
    await paint(slide, v);
    if (rehearse) return;
    // Окну докладчика — чистые копии: на экране зрителей слайд в это время ещё движется
    const cur = buildSlide(doc.design, fullView(v)), next = nv && buildSlide(doc.design, fullView(nv));
    cur.style.backgroundImage = slide.style.backgroundImage;
    if (next) await paint(next, nv);
    if (vs[i] !== v || over) return; // уже листнули дальше
    frame = { cur: packNode(cur), next: next ? packNode(next) : null, notes: noteEl.textContent, n: i + 1, total: vs.length, t0, lang: S.lang };
    tell(true);
  };
  // Сначала пункты этого слайда, потом следующий слайд. whole (Shift): сразу весь слайд
  const go = (d, whole) => {
    if (over) return;
    if (!whole && S.live !== false && (d > 0 ? now.next() : now.back())) { syncStep(); return tell(); }
    const n = i + d; if (n >= 0 && n < vs.length) { lap(); i = n; draw(d < 0); }
  };
  const end = () => {
    if (over) return;
    over = true;
    clearInterval(tick);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('fullscreenchange', onFs);
    presentAct = null;
    // Esc сразу после начала: убрать слайд до входа в полный экран нельзя, иначе окно так и останется на весь экран
    fs.then(() => {
      const out = document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : null;
      ov.remove();
      return out;
    }).then(() => window.api.presentClose());
    lap();
    pv = i; renderPreview();
    if (rehearse) showRehearseSummary(vs, times);
  };
  const onKey = (e) => {
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(1, e.shiftKey); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); go(-1, e.shiftKey); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
    else if (e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') { e.preventDefault(); e.stopPropagation(); panel.classList.toggle('hidden'); }
    else if (e.key === 'n' || e.key === 'N' || e.key === 'т' || e.key === 'Т') { e.preventDefault(); e.stopPropagation(); noteEl.classList.toggle('hidden'); }
  };
  const onFs = () => { if (!document.fullscreenElement) end(); };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('fullscreenchange', onFs);
  panel.addEventListener('click', (e) => e.stopPropagation());
  ov.addEventListener('click', (e) => go(e.clientX < window.innerWidth / 3 ? -1 : 1));
  draw();
}
$('presentBtn').addEventListener('click', () => startPresent(false));
$('rehearseBtn').addEventListener('click', () => startPresent(true));
$('checkBtn').addEventListener('click', openCheck);

// ---------- Диалог-справка (для проверки и итогов тренировки) ----------
function infoDialog(title, ...nodes) {
  const dlg = h('dialog', { class: 'info-dlg' },
    h('h3', {}, title), h('div', { class: 'info-body' }, ...nodes),
    h('div', { class: 'info-foot' }, h('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, t('common.close'))));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
  return dlg;
}
// Вопрос «да или нет» внутри окна. Не confirm(): он останавливает страницу, и при закрытии программа не может сохранить проект
function askYes(text, yes) {
  return new Promise((ok) => {
    let res = false;
    const dlg = h('dialog', { class: 'info-dlg' }, h('p', { class: 'ask-text' }, text),
      h('div', { class: 'info-foot' },
        h('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, t('common.cancel')),
        h('button', { class: 'btn primary', type: 'button', onclick: () => { res = true; dlg.close(); } }, yes)));
    dlg.addEventListener('close', () => { dlg.remove(); ok(res); });
    document.body.append(dlg); dlg.showModal();
  });
}
const words = (x) => String(x || '').trim().split(/\s+/).filter(Boolean).length;
const fmtTime = (ms) => { const s = Math.round(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// Проверка перед показом: длинный текст, пустые слайды, нет заметок
// Числа и даты в слайде: именно здесь ИИ ошибается чаще всего
function factCount(sc) {
  const txt = [sc.heading, ...(sc.bullets || [])].join(' ');
  const nums = (txt.match(/\d[\d\s.,]*\d|\d{2,}/g) || []).length;
  return nums + (sc.stats || []).filter((x) => /\d/.test(x.v)).length + (sc.chart && sc.chart.values && sc.chart.values.length ? 1 : 0);
}
function updateFactsBar() {
  const bar = $('factsBar');
  if (!bar) return;
  const need = !!doc && !!doc.aiMade && !doc.factsDismissed && doc.sections.some((sc) => !sc.factsOk && factCount(sc));
  bar.classList.toggle('hidden', !need);
}
$('factsGo').addEventListener('click', () => openCheck());
$('factsX').addEventListener('click', () => { if (doc) { doc.factsDismissed = true; changed(); } updateFactsBar(); });
function checkDeck() {
  const out = [], seen = new Map();
  doc.sections.forEach((sc, k) => {
    const probs = [], bl = sc.bullets || [], head = String(sc.heading || '').trim();
    if (!head) probs.push(t('chk.noHead'));
    else if (seen.has(head.toLowerCase())) probs.push(t('chk.dup')); else seen.set(head.toLowerCase(), k);
    const long = bl.filter((b) => words(b) > 16).length;
    if (long) probs.push(t('chk.long', { n: long }));
    if (bl.length > 6) probs.push(t('chk.many', { n: bl.length }));
    if (doc.kind === 'slides' && !sc.sources) {
      if (!sc.image && !(sc.stats || []).length && !sc.chart && bl.length >= 3) probs.push(t('chk.noPic'));
      if (!String(sc.notes || '').trim()) probs.push(t('chk.noNotes'));
    }
    const facts = doc.aiMade && !sc.factsOk ? factCount(sc) : 0;
    if (facts) probs.push(t('chk.facts', { n: facts }));
    if (probs.length) out.push({ k, head, probs, facts });
  });
  return out;
}
function openCheck() {
  if (!doc) return;
  const res = checkDeck();
  if (!res.length) { infoDialog(t('chk.title'), ...[talkRow(), h('p', {}, t('chk.ok'))].filter(Boolean)); return; }
  let dlg;
  const rows = res.map((r) => h('div', { class: 'chk-row' },
    h('div', { class: 'chk-head' }, `${r.k + 2}. ${r.head || '\u2014'}`),
    h('ul', {}, ...r.probs.map((p) => h('li', {}, p))),
    h('button', { class: 'btn small', type: 'button', onclick: () => { dlg.close(); pv = r.k + 1; selected = r.k; renderMaterial(); renderPreview(); } }, t('chk.go')),
    r.facts ? h('button', { class: 'btn small', type: 'button', onclick: () => { doc.sections[r.k].factsOk = true; changed(); dlg.close(); openCheck(); } }, t('chk.factsOk')) : null));
  dlg = infoDialog(t('chk.title'), ...[talkRow(), h('p', { class: 'hint' }, t('chk.summary', { n: res.length, total: doc.sections.length })), ...rows].filter(Boolean));
}

// Итоги тренировки: время на каждом слайде против темпа по заметкам (~130 слов в минуту)
function showRehearseSummary(vs, times) {
  const total = times.reduce((a, b) => a + b, 0);
  if (total < 3000) return;
  const rows = vs.map((v, k) => {
    if (!times[k]) return null;
    const title = v.kind === 'title' ? doc.title : v.kind === 'thanks' ? t('x.thanks') : v.section.heading;
    const nw = v.section ? words(v.section.notes) : 0, plan = nw ? (nw / 130) * 60000 : 0;
    let flag = '';
    if (plan >= 8000 && times[k] < plan * 0.5) flag = t('rh.fast'); else if (plan >= 8000 && times[k] > plan * 1.7) flag = t('rh.slow');
    return h('div', { class: 'rh-row' + (flag ? ' warn' : '') },
      h('span', { class: 'rh-t' }, `${k + 1}. ${title || '\u2014'}`),
      h('span', { class: 'rh-m' }, fmtTime(times[k]) + (plan ? ` \u00B7 ${t('rh.plan', { time: fmtTime(plan) })}` : '') + (flag ? ` \u00B7 ${flag}` : '')));
  }).filter(Boolean);
  infoDialog(t('rh.title'), h('p', { class: 'hint' }, t('rh.total', { time: fmtTime(total) }) + ' \u00B7 ' + t('rh.tip')), ...rows);
}
$('shareBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(t('hub.shareText') + ' https://slide-mind.slidemind.workers.dev/'); toast(t('hub.shareDone')); }
  catch { window.api.openUrl?.('https://slide-mind.slidemind.workers.dev/'); }
});

// ---------- Горячие клавиши редактора ----------
document.addEventListener('keydown', (e) => {
  if ($('view-editor').classList.contains('hidden') || document.querySelector('.present')) return;
  if (document.querySelector('dialog[open]')) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow().then((ok) => { if (ok) toast(t('toast.saved')); }); }
  else if (e.key === 'F5') { e.preventDefault(); startPresent(); }
  else if (mod && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) histGo(histPos + 1); else { histFlush(); histGo(histPos - 1); } }
  else if (mod && !typing && e.key.toLowerCase() === 'y') { e.preventDefault(); histGo(histPos + 1); }
  else if (!typing && !mod && tab === 'material' && e.key === 'ArrowRight') gotoSlide(pv + 1);
  else if (!typing && !mod && tab === 'material' && e.key === 'ArrowLeft') gotoSlide(pv - 1);
});

function gotoSlide(i) {
  pv = i;
  const sec = pv - 1;
  if (sec >= 0 && sec < doc.sections.length) { selected = sec; markSelected(); }
  renderPreview();
}

// ---------- Сохранение ----------
function changed() {
  histPush();
  updateFactsBar();
  $('saveState').textContent = t('ed.saving');
  if (doc) saver.mark(doc);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => runSave(saver.save), 700);
}

const saver = SAVER.make((d) => window.api.saveProject(d));
// Проект изменён, но на экране не он
function saveLater(d) {
  saver.mark(d);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => runSave(saver.save), 700);
}
async function runSave(save) {
  clearTimeout(saveTimer);
  try {
    await save();
    if (saver.clean()) $('saveState').textContent = t('ed.saved');
    return true;
  } catch (e) {
    $('saveState').textContent = t('ed.notSaved');
    fail(e, t('toast.saveFail'));
    return false;
  }
}
// true: на диске последняя версия
async function saveNow() {
  if (doc) saver.mark(doc);
  return runSave(saver.flush);
}

// Ответ ИИ — в тот проект, из которого спросили (saver.js). show обновляет экран, если проект открыт
async function landIn(d, edit, show) {
  const studied = () => deck?.own && [...deck.own.values()].find((x) => x.id === d.id); // проект открыт в общем повторении
  let p = null; // куда легла правка: за время записи doc и deck могли смениться
  const where = await SAVER.land(d, (x) => { p = x; return edit(x); }, { current: () => doc || studied(), flush: saver.flush, load: window.api.loadProject, write: window.api.saveProject });
  if (where === 'open' && p === doc) { changed(); show(); } else if (where === 'open') saveLater(p); else if (where && !doc && !deck) renderHub();
  return where;
}
// Перед уходом с экрана. false: не записалось, и пользователь решил остаться
async function leaveSaved(list) {
  clearTimeout(saveTimer);
  try { await saver.flush(); }
  catch (e) {
    $('saveState').textContent = t('ed.notSaved');
    if (!(await askYes(t('toast.saveFail') + cleanErr(e) + '\n\n' + t('close.back'), t('close.leave')))) return false;
    list.forEach(saver.drop);
  }
  return true;
}
function landToast(where, msg, d) {
  toast(where === 'open' ? msg : where ? t('ai.landed', { name: d.title || t('hub.untitled') }) : t('ai.lost'), !where);
}
// Тот же раздел после отмены правки или повторного открытия: объект уже другой, узнаём по тексту на момент запроса
const secMark = (s) => JSON.stringify([s.heading || '', s.bullets || []]);
const secIn = (d, s, mark) => (d.sections.includes(s) ? s : d.sections.find((x) => secMark(x) === mark));

// Окно закрывается: дописываем открытое поле и всё, что ждало своей очереди. Ответ: '' или текст ошибки
window.api.onFlush(async () => {
  try {
    if (endInline) endInline();
    document.activeElement?.blur();
    clearTimeout(saveTimer); // об ошибке спросит главный процесс, второе окно не нужно
    if (!saver.clean()) $('saveState').textContent = t('ed.saving');
    await saver.flush();
    if (doc) $('saveState').textContent = t('ed.saved');
    return '';
  } catch (e) {
    $('saveState').textContent = t('ed.notSaved');
    return cleanErr(e) || 'error';
  }
});

// ---------- Хаб ----------
async function buildDesignGalleries() {
  const sample = { kind: 'title', title: t('sample.project'), subtitle: t('sample.heading') };
  const make = async (box, selectedId, onPick) => {
    box.replaceChildren();
    for (const d of DESIGNS.offered()) {
      const slide = buildSlide(d.id, sample);
      const card = h('button', { class: 'design-card' + (d.id === selectedId ? ' selected' : ''), onclick: () => onPick(d.id) },
        h('div', { class: 'thumb-wrap' }, slide), h('span', null, designName(d)));
      box.append(card);
      setSlideBg(slide, d.id, null, 480, 270, 'title');
    }
  };
  await make($('designGallery'), null, (id) => openNewDialog('slides', 'none', id));
}

function buildSubjectChips() {
  const box = $('subjectChips');
  box.replaceChildren();
  for (const s of SUBJECTS.filter((x) => x.id !== 'none')) {
    box.append(h('button', { class: 'chip', onclick: () => openNewDialog(s.kind || 'notes', s.id) }, subjectName(s)));
  }
}

function buildFilters() {
  const box = $('projFilters');
  box.replaceChildren();
  for (const k of ['all', 'notes', 'slides', 'cards']) {
    box.append(h('button', {
      class: 'fchip' + (filterKind === k ? ' active' : ''),
      onclick: () => { filterKind = k; buildFilters(); renderProjects(); },
    }, t('f.' + k)));
  }
  const tags = [...new Set(projectsCache.flatMap((p) => p.tags || []))].sort();
  for (const tg of tags) {
    box.append(h('button', {
      class: 'fchip' + (filterTag === tg ? ' active' : ''),
      onclick: () => { filterTag = filterTag === tg ? '' : tg; buildFilters(); renderProjects(); },
    }, '#' + tg));
  }
}

function projectCard(p) {
  const date = p.updated ? new Date(p.updated).toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang) : '';
  const meta = p.exam && EXAM.isDay(p.exam) ? `${examLeft(p.exam)} · ${t('hub.nCards', { n: p.cards })}` : p.kind === 'cards'
    ? t('hub.nCards', { n: p.cards })
    : t('hub.nSections', { n: p.sections }) + (p.cards ? ` · ${t('hub.nCards', { n: p.cards })}` : '');
  const slide = buildSlide(p.design || 'aurora', { kind: 'title', title: p.title, kicker: t('kind.' + p.kind) });
  setSlideBg(slide, p.design || 'aurora', null, 480, 270);
  return h('div', { class: 'proj', onclick: () => openProject(p.id) },
    h('div', { class: 'proj-thumb' }, slide),
    h('div', { class: 'proj-info' },
      h('div', { class: 'proj-title', title: p.title }, p.title || t('hub.untitled')),
      h('div', { class: 'proj-meta' }, h('span', { class: 'kind' }, ico(KIND_ICON[p.kind] || 'notes'), t('kind.' + p.kind)), meta)),
    h('div', { class: 'proj-date' }, date),
    h('button', {
      class: 'icon dup', title: t('hub.dup'),
      onclick: async (e) => {
        e.stopPropagation();
        try {
          const full = await window.api.loadProject(p.id);
          delete full.id;
          full.title = (full.title || '') + ' ' + t('hub.copySuffix');
          await window.api.saveProject(full);
          toast(t('hub.duplicated'));
          renderHub();
        } catch (err) { fail(err); }
      },
    }, '⧉'),
    h('button', {
      class: 'icon danger del', title: t('common.delete'),
      onclick: async (e) => {
        e.stopPropagation();
        if (!(await askYes(t('confirm.deleteProject', { name: p.title }), t('common.delete')))) return;
        try { await window.api.deleteProject(p.id); toast(t('trash.moved')); } catch (err) { fail(err); }
        renderHub();
      },
    }, ico('trash')));
}

function renderProjects() {
  const q = $('projSearch').value.trim().toLowerCase();
  const list = projectsCache.filter((p) => (filterKind === 'all' || p.kind === filterKind)
    && (!filterTag || (p.tags || []).includes(filterTag))
    && (!q || (p.title || '').toLowerCase().includes(q) || (p.text || '').includes(q) || (p.tags || []).some((x) => x.toLowerCase().includes(q))));
  $('projects').replaceChildren(...list.map(projectCard));
  $('emptyProjects').classList.toggle('hidden', projectsCache.length > 0);
}

async function renderHub() {
  show('hub');
  buildFilters();
  buildSubjectChips();
  buildDesignGalleries();
  try {
    const r = await window.api.listProjects();
    projectsCache = r.list;
    renderDue();
    $('brokenBar').classList.toggle('hidden', !r.broken);
    $('brokenText').textContent = t('broken.text', { n: r.broken });
    if (filterTag && !projectsCache.some((p) => (p.tags || []).includes(filterTag))) filterTag = '';
    buildFilters();
    renderProjects();
    showTips('hub');
  } catch (e) {
    fail(e);
  }
}

async function openProject(id) {
  try {
    doc = await window.api.loadProject(id);
    doc.sections = doc.sections || [];
    doc.cards = doc.cards || [];
    doc.design = DESIGNS.byId(doc.design || S.defaultDesign).id;
    doc.background = doc.background || null;
    openEditor(doc.kind === 'cards' ? 'cards' : 'material');
  } catch (e) {
    fail(e, t('toast.openFail'));
  }
}

// ---------- Новый проект ----------
function renderNewPickers() {
  const kind = $('nKind').value;
  $('nKindPick').replaceChildren(...['notes', 'slides', 'cards'].map((k) => h('button', {
    type: 'button', class: 'seg-btn' + (k === kind ? ' on' : ''),
    onclick: () => { $('nKind').value = k; $('nKind').dispatchEvent(new Event('change')); renderNewPickers(); },
  }, ico(KIND_ICON[k]), h('span', null, t('kind.' + k)))));
  const sample = { kind: 'title', title: $('nTopic').value.trim() || t('sample.project'), kicker: t('sample.heading') };
  const cur = $('nDesign').value;
  $('nDesignPick').replaceChildren(...DESIGNS.offered(cur).map((d) => {
    const slide = buildSlide(d.id, sample);
    setSlideBg(slide, d.id, null, 480, 270, 'title');
    return h('button', {
      type: 'button', class: 'dpick-item' + (d.id === cur ? ' on' : ''), title: designName(d),
      onclick: () => { $('nDesign').value = d.id; renderNewPickers(); },
    }, h('div', { class: 'thumb-wrap' }, slide), h('span', null, designName(d)));
  }));
  const on = $('nDesignPick').querySelector('.on');
  if (on) on.scrollIntoView({ block: 'nearest' });
}
$('nCatalog').addEventListener('click', () => { $('newDialog').close(); openCatalog(); });

function openNewDialog(kind, subjectId = 'none', designId = null) {
  buildStaticSelects();
  $('nKind').value = kind;
  $('nSubject').value = subjectId;
  $('nDesign').value = designId || S.defaultDesign;
  $('nTopic').value = '';
  $('nSource').value = '';
  setNewStatus('');
  $('nCount').value = kind === 'cards' ? 12 : 6;
  renderNewPickers();
  $('newDialog').showModal();
  $('nTopic').focus();
}

$('nKind').addEventListener('change', () => { $('nCount').value = $('nKind').value === 'cards' ? 12 : 6; });

function makeDoc(kind, subjectId, topic, designId) {
  const subj = subjectById(subjectId);
  const secs = subj.sections[S.lang] || subj.sections.en;
  return {
    id: null,
    title: topic || (subj.id === 'none' ? t('hub.newProject') : t('hub.newTopic', { subject: subjectName(subj) })),
    kind,
    subject: subj.id,
    design: designId || S.defaultDesign,
    background: null,
    subtitle: '',
    footer: S.footer || '',
    thanks: S.thanks !== false,
    sections: kind === 'cards' ? [] : secs.map(([hd, b, lay]) => ({ heading: hd, bullets: [...b], image: null, ...(lay ? { layout: lay } : {}) })),
    cards: [],
  };
}

function setNewStatus(msg, isErr = false) {
  $('nStatus').textContent = msg;
  $('nStatus').className = 'status' + (isErr ? ' err' : '');
}

$('nBlank').addEventListener('click', async () => {
  doc = makeDoc($('nKind').value, $('nSubject').value, $('nTopic').value.trim(), $('nDesign').value);
  await saveNow();
  $('newDialog').close();
  openEditor(doc.kind === 'cards' ? 'cards' : 'material');
  if ($('nTopic').value.trim()) autoFillImages({ silent: true });
});

// ---------- Слайды из своего текста без ИИ ----------
function splitTextToSections(text) {
  const clean = (x) => String(x).replace(/\s+/g, ' ').trim();
  const cutWords = (x, n) => { const w = x.split(' '); return w.length > n ? w.slice(0, n).join(' ').replace(/[,;:\u2014-]+$/, '') + '\u2026' : x; };
  const sentences = (p) => p.split(/(?<=[.!?])\s+(?=[A-ZА-ЯЁĂÂÎȘȚ0-9\u00AB"])/u).map(clean).filter(Boolean);
  const lines = String(text).replace(/\r/g, '').split('\n');
  const blocks = [];                       // { head, paras: [строки или абзацы] }
  let cur = null, para = [];
  const flushPara = () => {
    if (para.length && cur) {
      if (!cur.head && cur.paras.length) { cur = { head: '', paras: [] }; blocks.push(cur); }   // текст без заголовков: один абзац — один слайд
      cur.paras.push(para.join(' '));
    }
    para = [];
  };
  const newBlock = (head) => { flushPara(); cur = { head: clean(head), paras: [] }; blocks.push(cur); };
  const isTitleLine = (i) => {
    const l = clean(lines[i]);
    if (!l || l.length > 70 || /[.!?;,]$/.test(l) || /^[-*\u2022]/.test(l)) return false;
    const prevBlank = i === 0 || !clean(lines[i - 1]);
    let j = i + 1; while (j < lines.length && !clean(lines[j])) j++;
    return prevBlank && j < lines.length && clean(lines[j]).length > l.length;
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i], l = clean(raw);
    const md = raw.match(/^\s*#{1,4}\s+(.+)/);
    if (md) { newBlock(md[1]); continue; }
    if (!l) { flushPara(); continue; }
    if (isTitleLine(i)) { newBlock(l.replace(/^\d+[.)]\s+/, '')); continue; }
    if (!cur) newBlock('');
    const bl = raw.match(/^\s*(?:[-*\u2022]|\d+[.)])\s+(.+)/);
    if (bl) { flushPara(); cur.paras.push('\u0000' + clean(bl[1])); } else para.push(l);
  }
  flushPara();
  const out = [];
  for (const b of blocks) {
    const items = [];
    b.paras.forEach((p) => { if (p.startsWith('\u0000')) items.push(p.slice(1)); else items.push(...sentences(p)); });
    if (!items.length && !b.head) continue;
    let head = b.head;
    if (!head && items.length) { const first = items[0]; head = first.length <= 60 ? first.replace(/[.!?]$/, '') : cutWords(first, 6).replace(/\u2026$/, ''); if (first.length <= 60) items.shift(); }
    const chunks = [];
    for (let k = 0; k < items.length; k += 5) chunks.push(items.slice(k, k + 5));
    if (!chunks.length) chunks.push([]);
    chunks.forEach((c, k) => out.push({ heading: k ? `${head} (${k + 1})` : head, bullets: c.map((x) => cutWords(x.replace(/[.]$/, ''), 18)), image: null }));
  }
  return out.slice(0, 30);
}

function buildFromText(kind, topic, source) {
  const secs = splitTextToSections(source);
  if (!secs.length) return null;
  const d = makeDoc(kind, $('nSubject').value, topic, $('nDesign').value);
  d.sections = secs;
  if (!topic) d.title = secs[0].heading.replace(/\u2026$/, '') || d.title;
  return d;
}

async function openFromText(msgKey) {
  const kind = $('nKind').value;
  if (kind === 'cards') return setNewStatus(t('nd.splitCards'), true);
  const source = $('nSource').value.trim();
  if (!source) return setNewStatus(t('nd.splitNeed'), true);
  const d = buildFromText(kind, $('nTopic').value.trim(), source);
  if (!d) return setNewStatus(t('nd.splitNeed'), true);
  doc = d;
  await saveNow();
  $('newDialog').close();
  openEditor('material');
  toast(t(msgKey || 'nd.splitDone', { n: d.sections.length }));
  autoFillImages({ silent: true });
}
$('nSplit').addEventListener('click', () => openFromText());

$('nAI').addEventListener('click', async () => {
  const topic = $('nTopic').value.trim();
  const source = $('nSource').value.trim();
  const kind = $('nKind').value;
  if (!topic && !source) return setNewStatus(t('nd.needTopic'), true);
  if (!(await window.api.hasKey())) {
    if (source && kind !== 'cards') return openFromText('nd.noKeySplit');
    $('newDialog').close();
    openSettings();
    toast(t('toast.needKey'), true);
    return;
  }
  const subj = subjectById($('nSubject').value);
  const params = {
    topic, source, kind,
    count: Number($('nCount').value) || 6,
    level: LEVELS_AI[S.level] || LEVELS_AI[0],
    hint: subj.hint,
    subjectName: subj.id === 'none' ? '' : subj.name.en,
  };
  $('nAI').disabled = true;
  setNewStatus(t('nd.generating'));
  try {
    const d = makeDoc(kind, subj.id, topic, $('nDesign').value);
    if (kind === 'cards') {
      d.cards = (await window.api.generateCards(params)).cards;
      d.title = topic || t('kind.cards');
    } else {
      const r = await window.api.generate(params);
      d.title = r.title || topic || d.title;
      d.sections = r.sections.map((s) => ({ heading: s.heading, bullets: s.bullets, notes: s.notes || '', imageQuery: s.imageQuery, stats: s.stats || [], chart: s.chart || null, image: null }));
      d.coverQuery = r.coverQuery;
      d.aiMade = true;
    }
    doc = d;
    await saveNow();
    $('newDialog').close();
    openEditor(kind === 'cards' ? 'cards' : 'material');
    autoFillImages({ silent: true });
  } catch (e) {
    setNewStatus(cleanErr(e), true); fail(e);
  } finally {
    $('nAI').disabled = false;
  }
});

// ---------- Автоподбор картинок ----------
let autoBusy = false;
async function imgDims(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => res(null);
    im.src = src;
  });
}

// Слова-«якоря» темы (латиницей), по которым проверяем, что найденная картинка относится к теме
const STOP = new Set(['with', 'from', 'that', 'this', 'the', 'and', 'concept', 'view', 'photo', 'picture', 'history', 'origin', 'design']);
function mustTokens(s) {
  return [...new Set(String(s || '').toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) || [])].filter((w) => !STOP.has(w)).slice(0, 4);
}

async function autoFillImages(opts = {}) {
  if (autoBusy || !doc || doc.kind === 'cards') return 0;
  autoBusy = true;
  const target = doc;
  try {
    const jobs = [];
    const subject = (target.coverQuery || '').trim();
    const must = mustTokens(subject || target.title);
    const only = opts.only; // только эти разделы, даже если картинка уже есть
    if (!target.cover && !only) jobs.push({ cover: true, q: [subject, target.title].filter(Boolean) });
    target.sections.forEach((s, i) => {
      if (only ? !only.includes(s) : s.image) return;
      // Запрос всегда начинается с названия объекта темы: «Maybach Exelero origin», а не просто «origin»
      let base = (s.imageQuery || '').trim();
      if (base && subject && !base.toLowerCase().includes(subject.toLowerCase().split(/\s+/)[0])) base = `${subject} ${base}`;
      const q = [base, `${subject || target.title} ${s.heading}`, subject || target.title].filter(Boolean);
      jobs.push({ s, mark: secMark(s), q });
    });
    if (!jobs.length) return 0;
    if (!opts.silent) toast(t('toast.autoStart'));
    const found = await window.api.autoImages(jobs.map((j) => ({ q: j.q, must })));
    let n = 0;
    opts.onApply?.();
    const put = (d) => {
      n = 0;
      found.forEach((f, k) => {
        if (!f) return;
        const img = { src: f.src, w: f.w, h: f.h, credit: f.credit }, { cover, s, mark } = jobs[k];
        if (cover) d.cover = img;
        else {
          const to = only ? (d.sections.includes(s) ? s : null) : secIn(d, s, mark); // only: правку успели отменить
          if (!to || (to.image && !only)) return;
          to.image = img;
        }
        n++;
      });
      return n > 0;
    };
    const where = await landIn(target, put, () => { renderMaterial(); renderPreview(); });
    if (where === 'open') toast(t('toast.autoDone', { n }));
    else if (target === doc && !opts.silent) toast(t('toast.autoNone'), true);
    return n;
  } catch (e) {
    fail(e);
    return 0;
  } finally {
    autoBusy = false;
  }
}

$('dpAutoImg').addEventListener('click', () => autoFillImages());
$('dpCoverDel').addEventListener('click', () => { doc.cover = null; changed(); renderPreview(); });

$('nCancel').addEventListener('click', () => $('newDialog').close());

// ---------- Редактор ----------
function openEditor(startTab = 'material') {
  if (doc.exam) startTab = 'exam';
  $('examTab').classList.toggle('hidden', !doc.exam);
  selected = 0;
  pv = doc.sections.length ? 1 : 0;
  $('docTitle').value = doc.title || '';
  $('saveState').textContent = doc.id ? t('ed.saved') : '';
  $('designPanel').classList.add('hidden');
  $('asstBtn').classList.toggle('hidden', doc.kind === 'cards');
  syncDesignPanel();
  setTab(startTab);
  renderMaterial();
  renderCards();
  histReset();
  show('editor');
  updateFactsBar();
  setTimeout(() => showTips('editor'), 200);
}

function setTab(name) {
  tab = name;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  $('panel-material').classList.toggle('hidden', name !== 'material');
  $('panel-cards').classList.toggle('hidden', name !== 'cards');
  $('panel-exam').classList.toggle('hidden', name !== 'exam');
  if (name === 'exam') renderExam();
}

document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
$('docTitle').addEventListener('input', (e) => { doc.title = e.target.value; changed(); if (tab === 'material') renderPreview(); });

$('backBtn').addEventListener('click', async () => {
  const left = doc;
  if (!left) return;
  saver.mark(left);
  if (!(await leaveSaved([left]))) return;
  doc = null;
  renderHub();
});

// --- Разделы ---
function renderMaterial() {
  $('secList').replaceChildren(...doc.sections.map(sectionCard));
  if (selected >= doc.sections.length) selected = Math.max(0, doc.sections.length - 1);
  markSelected();
  renderPreview();
}

function markSelected() {
  document.querySelectorAll('#secList .sec').forEach((e, i) => e.classList.toggle('selected', i === selected));
}

function selectSection(i) {
  if (selected === i && pv === i + 1) return;
  selected = i;
  pv = i + 1;
  markSelected();
  renderPreview();
}

function moveSection(i, d) {
  const j = i + d;
  if (j < 0 || j >= doc.sections.length) return;
  [doc.sections[i], doc.sections[j]] = [doc.sections[j], doc.sections[i]];
  selected = j; pv = j + 1;
  changed();
  renderMaterial();
}

function sectionCard(s, i) {
  const imgRow = h('div', { class: 'img-row' });

  const renderImgRow = () => {
    imgRow.replaceChildren();
    if (s.image) {
      imgRow.append(
        h('img', { class: 'thumb', src: s.image.src, alt: '' }),
        h('button', { class: 'btn small', onclick: () => { s.image = null; changed(); renderImgRow(); renderPreview(); } }, ico('close'), t('ed.removeImg')),
      );
    }
    imgRow.append(
      h('button', {
        class: 'btn small',
        onclick: async () => {
          try {
            const r = await window.api.pickImage();
            if (!r) return;
            const dims = await measureImage(r.src);
            s.image = { src: r.src, w: dims.w, h: dims.h, credit: '' };
            changed(); renderImgRow(); selectSection(i); renderPreview();
          } catch (e) { fail(e); }
        },
      }, ico('image'), t('ed.imgFile')),
      h('button', { class: 'btn small', onclick: () => openImageSearch(s) }, ico('search'), t('ed.imgWeb')),
    );
  };
  renderImgRow();

  const dataBox = dataEditor(s, i);

  return h('div', { class: 'sec', onclick: () => selectSection(i) },
    h('div', { class: 'sec-head' },
      h('div', { class: 'sec-num' }, i + 1),
      h('input', {
        class: 'sec-h', placeholder: t('ed.headingPh'), value: s.heading || '',
        onfocus: () => selectSection(i),
        oninput: (e) => { s.heading = e.target.value; changed(); renderPreview(); },
      }),
      h('button', { class: 'icon', title: t('ed.up'), onclick: (e) => { e.stopPropagation(); moveSection(i, -1); } }, '↑'),
      h('button', { class: 'icon', title: t('ed.down'), onclick: (e) => { e.stopPropagation(); moveSection(i, 1); } }, '↓'),
      h('button', {
        class: 'icon', title: t('ed.dup'),
        onclick: (e) => {
          e.stopPropagation();
          const copy = JSON.parse(JSON.stringify(s));
          doc.sections.splice(i + 1, 0, copy);
          selected = i + 1; changed(); renderMaterial();
        },
      }, '⧉'),
      h('button', {
        class: 'icon danger', title: t('common.delete'),
        onclick: async (e) => {
          e.stopPropagation();
          if (!(await askYes(t('confirm.deleteSection'), t('common.delete')))) return;
          doc.sections.splice(i, 1);
          changed();
          renderMaterial();
        },
      }, ico('trash'))),
    h('textarea', {
      rows: Math.max(3, (s.bullets || []).length + 1),
      placeholder: t('ed.bulletsPh'),
      value: (s.bullets || []).join('\n'),
      onfocus: () => selectSection(i),
      oninput: (e) => {
        s.bullets = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean);
        changed(); renderPreview();
      },
    }),
    rewriteRow(s, i),
    layoutRow(s, i),
    notesBox(s, i),
    imgRow, dataBox);
}

// Выбор макета слайда вручную (только для презентаций)
function layoutRow(s, i) {
  if (!doc || doc.kind !== 'slides') return h('span', { class: 'hidden' });
  const opts = DESIGNS.availableLayouts(s);
  if (!opts.length) return h('span', { class: 'hidden' });
  const sel = h('select', {
    class: 'layout-sel',
    onclick: (e) => e.stopPropagation(),
    onchange: (e) => { s.layout = e.target.value === 'auto' ? '' : e.target.value; changed(); selectSection(i); renderPreview(); },
  }, h('option', { value: 'auto' }, t('lay.auto')),
    ...opts.map((o) => h('option', { value: o }, t('lay.' + o))));
  sel.value = opts.includes(s.layout) ? s.layout : 'auto';
  return h('div', { class: 'layout-row' }, h('span', { class: 'notes-label' }, t('lay.label')), sel);
}

// Заметки докладчика: текст для выступления (уходит в PPTX и показывается в режиме показа по клавише N)
function notesBox(s, i) {
  const ta = h('textarea', {
    rows: 2, placeholder: t('notes.ph'), value: s.notes || '',
    onfocus: () => selectSection(i),
    oninput: (e) => { s.notes = e.target.value; changed(); },
  });
  const ai = h('button', {
    class: 'btn small', type: 'button',
    onclick: async (e) => {
      e.stopPropagation();
      if (!(s.bullets || []).length) return toast(t('ai.noText'), true);
      if (!(await window.api.hasKey())) { openSettings(); return toast(t('toast.needKey'), true); }
      ai.disabled = true; toast(t('notes.making'));
      const d = doc, mark = secMark(s);
      try {
        const r = await window.api.speakerNotes({ title: d.title, heading: s.heading, bullets: s.bullets, level: LEVELS_AI[S.level] || LEVELS_AI[0] });
        const where = await landIn(d, (p) => { const x = secIn(p, s, mark); if (!x) return false; x.notes = r.notes; },
          () => { if (ta.isConnected) { ta.value = r.notes; ta.rows = 4; } else renderMaterial(); });
        landToast(where, t('ai.rewritten'), d);
      } catch (err) { fail(err); }
      ai.disabled = false;
    },
  }, ico('spark'), t('notes.ai'));
  if ((s.notes || '').length > 120) ta.rows = 4;
  return h('div', { class: 'notes-box' }, h('div', { class: 'notes-label' }, t('notes.label')), ta, h('div', { class: 'img-row' }, ai, speakButton(() => s.notes)));
}

// Кнопки ИИ: переписать текст раздела
function rewriteRow(s, i) {
  const btns = [['shorter', 'ai.shorter'], ['longer', 'ai.longer'], ['simpler', 'ai.simpler'], ['business', 'ai.business'], ['school', 'ai.school']].map(([mode, key]) => h('button', {
    class: 'btn small', type: 'button',
    onclick: async (e) => {
      e.stopPropagation();
      if (!(s.bullets || []).length) return toast(t('ai.noText'), true);
      if (!(await window.api.hasKey())) { openSettings(); return toast(t('toast.needKey'), true); }
      btns.forEach((b) => { b.disabled = true; });
      toast(t('ai.rewriting'));
      const d = doc, mark = secMark(s);
      try {
        const r = await window.api.rewrite({ heading: s.heading, bullets: s.bullets, mode, level: LEVELS_AI[S.level] || LEVELS_AI[0] });
        let x;
        const where = await landIn(d, (p) => { x = secIn(p, s, mark); if (!x) return false; x.bullets = r.bullets; },
          () => { selected = Math.max(0, doc.sections.indexOf(x)); renderMaterial(); });
        landToast(where, t('ai.rewritten'), d);
      } catch (err) { fail(err); btns.forEach((b) => { b.disabled = false; }); }
    },
  }, ico('spark'), t(key)));
  return h('div', { class: 'img-row' }, ...btns);
}

// Цифры и график раздела
function parseStats(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4).map((l) => {
    const [v, ...rest] = l.split('|');
    return { v: v.trim(), l: rest.join('|').trim() };
  });
}
function parseChartData(text) {
  const labels = [], values = [];
  for (const l of text.split('\n')) {
    const m = l.trim().match(/^(.*?)[:;=\t]\s*(-?[\d\s]*[.,]?\d+)\s*%?$/);
    if (!m) continue;
    const v = Number(m[2].replace(/\s/g, '').replace(',', '.'));
    if (Number.isFinite(v)) { labels.push(m[1].trim()); values.push(v); }
  }
  return { labels: labels.slice(0, 8), values: values.slice(0, 8) };
}

function dataEditor(s, i) {
  const ch = s.chart || null;
  const statsTa = h('textarea', {
    rows: 2, placeholder: t('ed.statsPh'), value: (s.stats || []).map((x) => `${x.v}${x.l ? ' | ' + x.l : ''}`).join('\n'),
    onfocus: () => selectSection(i),
    oninput: (e) => { s.stats = parseStats(e.target.value); changed(); renderPreview(); },
  });
  const apply = () => {
    const type = typeSel.value;
    if (type === 'none') { s.chart = null; } else {
      const d = parseChartData(dataTa.value);
      s.chart = { type, title: titleIn.value.trim(), labels: d.labels, values: d.values };
    }
    changed(); renderPreview();
  };
  const typeSel = h('select', { onchange: apply, onfocus: () => selectSection(i) },
    ...['none', 'bar', 'line', 'doughnut'].map((k) => h('option', { value: k }, t('ed.chart_' + k))));
  typeSel.value = ch ? ch.type : 'none';
  const titleIn = h('input', { placeholder: t('ed.chartTitlePh'), value: ch ? ch.title : '', oninput: apply, onfocus: () => selectSection(i) });
  const dataTa = h('textarea', {
    rows: 3, placeholder: t('ed.chartDataPh'),
    value: ch ? ch.labels.map((l, k) => `${l}: ${ch.values[k]}`).join('\n') : '',
    oninput: apply, onfocus: () => selectSection(i),
  });
  const box = h('details', { class: 'data-box' },
    h('summary', {}, ico('chart'), t('ed.data')),
    h('label', {}, h('span', {}, t('ed.stats')), statsTa),
    h('label', {}, h('span', {}, t('ed.chart')), typeSel),
    titleIn, dataTa);
  if ((s.stats && s.stats.length) || ch) box.open = true;
  return box;
}

$('addSec').addEventListener('click', () => {
  doc.sections.push({ heading: '', bullets: [], image: null });
  selected = doc.sections.length - 1;
  pv = selected + 1;
  changed();
  renderMaterial();
  const inputs = document.querySelectorAll('#secList .sec-h');
  const last = inputs[inputs.length - 1];
  if (last) { last.focus(); last.scrollIntoView({ block: 'center' }); }
});

$('pvPrev').addEventListener('click', () => gotoSlide(pv - 1));
$('pvNext').addEventListener('click', () => gotoSlide(pv + 1));

// --- Поиск картинок ---
function openImageSearch(target, query) {
  imgTarget = target; // раздел, 'background' или функция, которая получит картинку
  const q = query || target === 'background' ? (doc.title || '') : (target.imageQuery || target.heading || doc.title || '');
  $('iQuery').value = q;
  $('iResults').replaceChildren();
  $('iStatus').textContent = '';
  $('imgDialog').showModal();
  if (q) runImageSearch();
}

const IMG_KEYED = { pixabay: 'https://pixabay.com/api/docs/', pexels: 'https://www.pexels.com/api/' };
async function syncImgKey() {
  const s = $('iSource').value;
  const need = !!IMG_KEYED[s] && !(await window.api.hasImgKey(s));
  $('iKeyRow').classList.toggle('hidden', !need);
}
$('iSource').addEventListener('change', () => { syncImgKey(); if ($('iQuery').value.trim()) runImageSearch(); });
$('iKeySave').addEventListener('click', async () => {
  const k = $('iKey').value.trim();
  if (!k) return;
  await window.api.saveKey(k, $('iSource').value);
  $('iKey').value = '';
  syncImgKey(); runImageSearch();
});
$('iKeyGet').addEventListener('click', () => window.api.openUrl(IMG_KEYED[$('iSource').value] || ''));

async function runImageSearch() {
  const q = $('iQuery').value.trim();
  if (!q) return;
  $('iGo').disabled = true;
  $('iStatus').className = 'status';
  $('iStatus').textContent = t('im.searching');
  $('iResults').replaceChildren();
  try {
    const src = $('iSource').value;
    if (IMG_KEYED[src] && !(await window.api.hasImgKey(src))) { syncImgKey(); throw new Error(t('im.needKey')); }
    const res = await window.api.searchImages(q, src);
    $('iStatus').textContent = res.length ? t('im.pick') : t('im.none');
    $('iResults').replaceChildren(...res.map((r) => h('button', {
      class: 'img-item', title: r.title,
      onclick: () => {
        const image = { src: r.src, w: r.w, h: r.h, credit: r.credit };
        $('imgDialog').close();
        if (typeof imgTarget === 'function') imgTarget(image);
        else if (imgTarget === 'background') { doc.background = { src: r.src, w: r.w, h: r.h }; syncDesignPanel(); changed(); renderPreview(); }
        else { imgTarget.image = image; changed(); renderMaterial(); }
      },
    }, h('img', { src: r.src, alt: '' }), h('span', null, r.title))));
  } catch (e) {
    $('iStatus').className = 'status err';
    $('iStatus').textContent = cleanErr(e);
  } finally {
    $('iGo').disabled = false;
  }
}

$('iGo').addEventListener('click', runImageSearch);
$('iQuery').addEventListener('keydown', (e) => { if (e.key === 'Enter') runImageSearch(); });
$('iClose').addEventListener('click', () => $('imgDialog').close());

// --- Панель оформления ---
const docFonts = () => (doc ? { head: doc.fontHead, body: doc.fontBody } : null);

// Выбор шрифтов в панели «Оформление»
function fillFontSelect(sel, cur) {
  sel.replaceChildren(h('option', { value: '' }, t('dp.fontAuto')));
  for (const g of ['app', 'win']) {
    const grp = h('optgroup', { label: t('dp.fontGrp.' + g) });
    for (const f of DESIGNS.FONTS.filter((x) => x.g === g)) grp.append(h('option', { value: f.n }, f.n));
    sel.append(grp);
  }
  sel.value = DESIGNS.fontOk(cur) ? cur : '';
}
function syncFonts() {
  const hd = $('dpFontHead'), bd = $('dpFontBody');
  fillFontSelect(hd, doc.fontHead); fillFontSelect(bd, doc.fontBody);
  hd.onchange = () => { doc.fontHead = hd.value || ''; changed(); syncDesignPanel(); renderPreview(); renderCards(); };
  bd.onchange = () => { doc.fontBody = bd.value || ''; changed(); syncDesignPanel(); renderPreview(); renderCards(); };
}

function syncDesignPanel() {
  if (!doc) return;
  syncFonts();
  $('dpSubtitle').value = doc.subtitle || '';
  $('dpFooter').value = doc.footer || '';
  $('dpThanks').checked = doc.thanks !== false;
  $('dpMade').checked = !!doc.madeWith;
  $('dpAutoBg').checked = doc.autoBg !== false;
  $('bgClear').disabled = !doc.background;
  $('heroClear').disabled = !doc.heroPhoto;
  $('dpTags').value = (doc.tags || []).join(', ');
  customDelBtn().classList.toggle('hidden', !(DESIGNS.byId(doc.design).custom));
  const box = $('dpGallery');
  box.replaceChildren();
  const sample = { kind: 'title', title: doc.title || t('sample.project'), subtitle: doc.subtitle || t('sample.heading'), custom: !!doc.background };
  for (const d of DESIGNS.offered(doc.design)) {
    const slide = buildSlide(d.id, { ...sample, fonts: docFonts() });
    box.append(h('button', {
      class: 'design-card' + (d.id === doc.design ? ' selected' : ''),
      onclick: () => { doc.design = d.id; changed(); syncDesignPanel(); renderPreview(); renderCards(); },
    }, h('div', { class: 'thumb-wrap' }, slide), h('span', null, designName(d))));
    setSlideBg(slide, d.id, doc.background, 480, 270, 'title');
  }
}

$('designBtn').addEventListener('click', () => $('designPanel').classList.toggle('hidden'));
$('dpClose').addEventListener('click', () => $('designPanel').classList.add('hidden'));
$('dpTags').addEventListener('input', (e) => {
  doc.tags = [...new Set(e.target.value.split(',').map((x) => x.trim().replace(/^#/, '').slice(0, 20)).filter(Boolean))].slice(0, 8);
  changed();
});
$('dpSubtitle').addEventListener('input', (e) => { doc.subtitle = e.target.value; changed(); renderPreview(); });
$('dpFooter').addEventListener('input', (e) => { doc.footer = e.target.value; changed(); renderPreview(); });
$('dpAutoBg').addEventListener('change', (e) => { doc.autoBg = e.target.checked; changed(); renderPreview(); });
$('dpThanks').addEventListener('change', (e) => { doc.thanks = e.target.checked; changed(); renderPreview(); });
$('bgWeb').addEventListener('click', () => openImageSearch('background'));
$('bgClear').addEventListener('click', () => { doc.background = null; changed(); syncDesignPanel(); renderPreview(); });
$('heroClear').addEventListener('click', () => { doc.heroPhoto = null; changed(); syncDesignPanel(); renderPreview(); });
$('heroFile').addEventListener('click', async () => {
  try {
    const r = await window.api.pickImage();
    if (!r) return;
    const dims = await measureImage(r.src);
    doc.heroPhoto = { src: r.src, w: dims.w, h: dims.h };
    changed(); syncDesignPanel(); renderPreview();
  } catch (e) { fail(e); }
});
$('bgFile').addEventListener('click', async () => {
  try {
    const r = await window.api.pickImage();
    if (!r) return;
    const dims = await measureImage(r.src);
    doc.background = { src: r.src, w: dims.w, h: dims.h };
    changed(); syncDesignPanel(); renderPreview();
  } catch (e) { fail(e); }
});


// ---------- Каталог шаблонов ----------
function registerAll() { DESIGNS.setCustom([...(S.customDesigns || []), ...(S.templates || [])]); }
const isPack = (d) => /^c-t/.test(d.id);

async function openCatalog() {
  let filter = 'all';
  const dlg = h('dialog', { class: 'catalog-dlg' });
  const grid = h('div', { class: 'design-gallery cat-grid' });
  const chips = h('div', { class: 'chips' });
  const inEditor = () => doc && !$('view-editor').classList.contains('hidden');
  const pass = (d) => (filter === 'old' ? !!d.old : d.old ? false : filter === 'all') || (filter !== 'old' && !d.old && filter !== 'all') && (filter === 'ny' ? !!d.ny : filter === 'mine' ? d.custom : (d.cat || (d.dark ? 'dark' : 'light')) === filter);
  const draw = () => {
    chips.replaceChildren(...['all', 'light', 'dark', 'ny', 'mine', 'old'].map((k) =>
      h('button', { class: 'chip' + (k === filter ? ' on' : ''), type: 'button', onclick: () => { filter = k; draw(); } }, t('cat.f.' + k))));
    const items = DESIGNS.LIST.filter(pass);
    grid.replaceChildren(...items.map((d) => {
      const slide = buildSlide(d.id, { kind: 'title', title: t('sample.project'), kicker: t('sample.heading') });
      setSlideBg(slide, d.id, null, 480, 270, 'title');
      const pick = () => {
        dlg.close();
        if (inEditor()) { doc.design = d.id; changed(); syncDesignPanel(); renderPreview(); renderCards(); }
        else openNewDialog('slides', 'none', d.id);
      };
      const tools = isPack(d) ? h('span', { class: 'cat-tools' },
        h('button', { class: 'btn ghost', type: 'button', onclick: async (e) => { e.stopPropagation(); try { if (await window.api.tplExport(d.id)) toast(t('cat.exported')); } catch (x) { fail(x); } } }, t('cat.export')),
        h('button', { class: 'btn ghost', type: 'button', onclick: async (e) => {
          e.stopPropagation();
          S.templates = await window.api.tplDelete(d.id); registerAll();
          if (doc && doc.design === d.id) { doc.design = DESIGNS.fresh(); changed(); }
          draw();
        } }, t('ct.del'))) : null;
      return h('div', { class: 'design-card cat-card' + (inEditor() && doc.design === d.id ? ' selected' : ''), onclick: pick },
        h('div', { class: 'thumb-wrap' }, slide), h('span', null, designName(d), d.author ? ' · ' + d.author : ''), tools);
    }));
  };
  dlg.addEventListener('close', () => dlg.remove());
  dlg.append(
    h('h2', {}, t('cat.title')),
    h('p', { class: 'hint' }, t('cat.hint')),
    h('div', { class: 'dialog-actions cat-bar' },
      h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        try {
          const r = await window.api.tplImport();
          S.templates = r.list; registerAll();
          if (r.added) toast(t('cat.added', { n: r.added }));
          else if (r.skipped) toast(t('cat.bad'), true);
          draw();
        } catch (x) { fail(x); }
      } }, t('cat.import')),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.close'))),
    chips, grid);
  document.body.append(dlg);
  dlg.showModal();
  draw();
}

// ---------- Свои темы оформления ----------
function customDelBtn() {
  let b = $('dpCustomDel');
  if (!b) {
    b = h('button', {
      id: 'dpCustomDel', class: 'btn ghost hidden', type: 'button',
      onclick: async () => {
        const cur = DESIGNS.byId(doc.design);
        if (!cur.custom) return;
        await persistSettings({ customDesigns: (S.customDesigns || []).filter((x) => x.id !== cur.id) });
        doc.design = DESIGNS.fresh(); changed(); syncDesignPanel(); renderPreview();
      },
    }, t('ct.del'));
    $('dpCustom').after(b);
  }
  return b;
}

function openCustomTheme() {
  if ((S.customDesigns || []).length >= 12) return toast(t('ct.max'), true);
  const draft = { id: 'c-preview', name: '', bg1: '1B1B2F', bg2: '3B2A6B', accent: 'FFD166', head: 'Unbounded' };
  const hex = (v) => v.replace('#', '').toUpperCase();
  const dlg = h('dialog', { class: 'theme-dlg' });
  const name = h('input', { placeholder: t('ct.name'), maxlength: 30, value: '' });
  const mk = (key, label) => h('label', { class: 'color-field' }, h('span', {}, label),
    h('input', { type: 'color', value: '#' + draft[key], oninput: (e) => { draft[key] = hex(e.target.value); preview(); } }));
  const font = h('select', { onchange: (e) => { draft.head = e.target.value; preview(); } },
    h('option', { value: 'Unbounded' }, 'Unbounded'), h('option', { value: 'Onest' }, 'Onest'));
  const prev = h('div', { class: 'thumb-wrap' });
  const sample = { kind: 'section', idx: 0, title: t('sample.project'), section: { heading: t('sample.heading'), bullets: [t('sample.b1'), t('sample.b2'), t('sample.b3')] } };
  const preview = () => {
    DESIGNS.setCustom([...(S.customDesigns || []), ...(S.templates || []), draft]);
    const slide = buildSlide('c-preview', sample);
    prev.replaceChildren(slide);
    setSlideBg(slide, 'c-preview', null, 480, 270);
  };
  const cleanup = () => { registerAll(); dlg.remove(); };
  dlg.addEventListener('close', cleanup);
  dlg.append(
    h('h2', {}, t('ct.title')),
    h('label', {}, h('span', {}, t('ct.name')), name),
    h('div', { class: 'row' }, mk('bg1', t('ct.bg1')), mk('bg2', t('ct.bg2')), mk('accent', t('ct.accent'))),
    h('label', {}, h('span', {}, t('ct.font')), font),
    prev,
    h('div', { class: 'dialog-actions' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.cancel')),
      h('button', {
        class: 'btn primary', type: 'button',
        onclick: async () => {
          const id = 'c-' + Date.now().toString(36);
          const item = { ...draft, id, name: name.value.trim() || t('ct.title') };
          await persistSettings({ customDesigns: [...(S.customDesigns || []), item] });
          if (doc && !$('view-editor').classList.contains('hidden')) { doc.design = id; changed(); syncDesignPanel(); renderPreview(); }
          dlg.close(); toast(t('ct.saved'));
        },
      }, t('ct.save'))),
  );
  document.body.append(dlg);
  dlg.showModal();
  preview();
}
$('dpCustom').addEventListener('click', openCustomTheme);
$('dpCatalog').addEventListener('click', openCatalog);
$('hubCatalog').addEventListener('click', openCatalog);

// --- Карточки (редактор) ---
function renderCards() {
  $('cardList').replaceChildren(...doc.cards.map((c, i) => h('div', { class: 'card-row' },
    h('div', { class: 'num' }, i + 1),
    h('textarea', { rows: 2, placeholder: t('c.q'), value: c.q, oninput: (e) => { c.q = e.target.value; changed(); } }),
    h('textarea', { rows: 2, placeholder: t('c.a'), value: c.a, oninput: (e) => { c.a = e.target.value; changed(); } }),
    h('button', {
      class: 'icon danger', title: t('common.delete'),
      onclick: () => { doc.cards.splice(i, 1); changed(); renderCards(); },
    }, ico('trash')))));
  $('cardsEmpty').classList.toggle('hidden', doc.cards.length > 0);
  $('cardBadge').textContent = doc.cards.length;
  updateDueBtn();
}

function cardsFromNotes() {
  const out = [];
  for (const s of doc.sections) {
    const rest = [];
    for (const b of s.bullets || []) {
      const it = DESIGNS.parseItem(b);
      if (it.d) out.push({ q: it.t, a: it.d });
      else rest.push(b);
    }
    if (rest.length && s.heading) out.push({ q: s.heading, a: rest.map((x) => '• ' + x).join('\n') });
  }
  return out;
}

$('cAdd').addEventListener('click', () => {
  doc.cards.push({ q: '', a: '' });
  changed();
  renderCards();
  const rows = document.querySelectorAll('#cardList .card-row textarea');
  if (rows.length >= 2) rows[rows.length - 2].focus();
});

$('cFromNotes').addEventListener('click', () => {
  const add = cardsFromNotes();
  if (!add.length) return toast(t('c.noneFound'), true);
  doc.cards.push(...add);
  changed();
  renderCards();
  toast(t('c.added', { n: add.length }));
});

$('cAI').addEventListener('click', async () => {
  if (!doc.sections.some((s) => (s.bullets || []).length)) return toast(t('c.needMaterial'), true);
  if (!(await window.api.hasKey())) { openSettings(); toast(t('toast.needKey'), true); return; }
  const d = doc, subj = subjectById(d.subject);
  $('cAI').disabled = true;
  toast(t('c.creating'));
  try {
    const r = await window.api.generateCards({
      doc: { title: d.title, sections: d.sections },
      count: 12,
      level: LEVELS_AI[S.level] || LEVELS_AI[0],
      hint: subj.hint,
      subjectName: subj.id === 'none' ? '' : subj.name.en,
    });
    const where = await landIn(d, (p) => { (p.cards ||= []).push(...r.cards); }, renderCards);
    landToast(where, t('c.addedAi', { n: r.cards.length }), d);
  } catch (e) {
    fail(e);
  } finally {
    $('cAI').disabled = false;
  }
});

// ---------- Режим заучивания ----------
$('cStudy').addEventListener('click', () => {
  const cards = doc.cards.filter((c) => c.q || c.a);
  if (!cards.length) return toast(t('c.addFirst'), true);
  startStudy(cards);
});

// own: карточка → её проект, если повторяем сразу по всем проектам и открытого проекта нет
function startStudy(cards, own = null) {
  deck = { all: cards, queue: shuffle(cards), i: 0, known: 0, missed: [], flipped: false, own };
  const D = DESIGNS.byId(own ? S.defaultDesign : doc.design);
  const root = $('view-study');
  root.style.setProperty('--study-a', DESIGNS.css(D.doc.band[0]));
  root.style.setProperty('--study-b', DESIGNS.css(D.doc.band[1]));
  root.style.setProperty('--study-accent', DESIGNS.css(D.doc.accent));
  show('study');
  renderStudy();
}

function answer(knows) {
  if (!deck || deck.i >= deck.queue.length) return;
  if (knows) deck.known++; else deck.missed.push(deck.queue[deck.i]);
  srsRecord(deck.queue[deck.i], knows, deck.own?.get(deck.queue[deck.i]));
  deck.i++;
  deck.flipped = false;
  renderStudy();
}

function renderStudy() {
  const d = deck;
  const box = $('studyBox');
  box.replaceChildren();
  $('progressBar').style.width = `${Math.round((d.i / d.queue.length) * 100)}%`;
  $('studyCount').textContent = `${Math.min(d.i + 1, d.queue.length)} / ${d.queue.length}`;

  if (d.i >= d.queue.length) {
    const pct = Math.round((d.known / d.queue.length) * 100);
    box.append(h('div', { class: 'result' },
      h('div', { class: 'big' }, pct + '%'),
      h('h2', null, t('st.result', { k: d.known, n: d.queue.length })),
      h('p', { class: 'hint' }, d.missed.length ? t('st.repeatHint') : t('st.allKnown')),
      h('div', { class: 'study-actions' },
        d.missed.length ? h('button', {
          class: 'btn accent',
          onclick: () => { deck = { ...d, queue: shuffle(d.missed), i: 0, known: 0, missed: [], flipped: false }; renderStudy(); },
        }, t('st.repeat', { n: d.missed.length })) : null,
        h('button', { class: 'btn', onclick: () => startStudy(d.all, d.own) }, t('st.again')),
        h('button', { class: 'btn ghost', onclick: exitStudy }, t('st.exit')))));
    return;
  }

  const c = d.queue[d.i];
  box.append(
    h('div', { class: 'flip' + (d.flipped ? ' back' : ''), onclick: flipCard },
      h('div', { class: 'tag' }, (d.flipped ? t('x.answer') : t('x.question')) + (d.own ? ' · ' + (d.own.get(c).title || t('hub.untitled')) : '')),
      d.flipped ? c.a : c.q),
    h('div', { class: 'study-actions' },
      d.flipped
        ? [
          h('button', { class: 'btn dunno', onclick: () => answer(false) }, '✗ ' + t('st.dunno')),
          h('button', { class: 'btn know', onclick: () => answer(true) }, '✓ ' + t('st.know')),
        ]
        : h('button', { class: 'btn primary', onclick: flipCard }, t('st.show'))));
}

function flipCard() {
  if (!deck || deck.i >= deck.queue.length) return;
  deck.flipped = !deck.flipped;
  renderStudy();
}

async function exitStudy() {
  if (deck?.own) {
    if (!(await leaveSaved([...new Set(deck.own.values())]))) return;
    deck = null;
    return renderHub();
  }
  deck = null;
  show('editor');
  renderCards();
  if (tab === 'exam') renderExam();
}

$('studyExit').addEventListener('click', exitStudy);

document.addEventListener('keydown', (e) => {
  if ($('view-study').classList.contains('hidden') || !deck || document.querySelector('dialog[open]')) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipCard(); }
  else if (e.key === 'ArrowRight' && deck.flipped) answer(true);
  else if (e.key === 'ArrowLeft' && deck.flipped) answer(false);
});

// ---------- Экспорт ----------
function exportLabels() {
  return {
    question: t('x.question'), answer: t('x.answer'), thanks: t('x.thanks'), cardsWord: t('x.cardsWord'),
    cards: t('kind.cards'), notes: t('kind.notes'), sheetTerm: t('x.sheetTerm'), sheetPoint: t('x.sheetPoint'),
    sheetQ: t('x.question'), sheetA: t('x.answer'), speakerNotes: t('notes.label'), madeWith: t('x.madeWith'),
  };
}

// График -> PNG (для DOCX и PDF)
async function chartPng(ch, D) {
  const svg = chartSvg(ch, 6, 2.6, D, true);
  svg.setAttribute('xmlns', SVGNS); svg.setAttribute('width', 1200); svg.setAttribute('height', 520);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 520;
  cv.getContext('2d').drawImage(img, 0, 0, 1200, 520);
  return cv.toDataURL('image/png');
}

async function doExport(format) {
  if (format === 'png') return exportPng();
  if (format === 'anki') return exportAnki();
  if (format === 'project') {
    try {
      await saveNow();
      const p = await window.api.exportProject(doc);
      if (p) toast(t('proj.exported') + p);
    } catch (e) { fail(e, t('toast.saveFail')); }
    return;
  }
  if (format.startsWith('cards-')) {
    if (!doc.cards.length) return toast(t('c.addFirst'), true);
  } else if (!doc.sections.length) {
    return toast(t('toast.noSections'), true);
  }
  try {
    const assets = {};
    if (format === 'pptx' || format === 'cards-pptx') {
      assets.bg = await Paint.background(doc.design, 1600, 900, doc.background, 'content', 0);
      if (doc.cover) assets.cover = await Paint.crop(doc.cover.src, 3.9, 5.625);
      assets.slideBg = { sec: {} };
      const hero = doc.heroPhoto ? doc.heroPhoto.src : null;
      const hasDeco = !!DESIGNS.byId(doc.design).deco;
      if (hasDeco && !doc.background) assets.slideBg.title = await Paint.background(doc.design, 1600, 900, null, 'title', 0, 0.86, hero);
      if (hasDeco && !doc.background) assets.slideBg.thanks = await Paint.background(doc.design, 1600, 900, null, 'thanks', 0, 0.86, hero);
      if (format === 'pptx' && doc.autoBg !== false) {
        for (let i = 0; i < doc.sections.length; i++) {
          const sc = doc.sections[i];
          if (DESIGNS.photoBg(sc, i)) assets.slideBg.sec[i] = await Paint.background(doc.design, 1600, 900, sc.image);
          else if (hasDeco && !doc.background) assets.slideBg.sec[i] = await Paint.background(doc.design, 1600, 900, null, 'content', i, 0.86, hero);
        }
      }
      if (format === 'pptx') {
        assets.photo = {};
        for (let i = 0; i < doc.sections.length; i++) {
          if (DESIGNS.isPhoto(doc.sections[i], i)) assets.photo[i] = await Paint.crop(doc.sections[i].image.src, 10, 5.625);
        }
      }
    }
    if (['docx', 'pdf', 'html', 'handout'].includes(format)) {
      assets.charts = {};
      const D = DESIGNS.byId(doc.design);
      for (let i = 0; i < doc.sections.length; i++) {
        if (DESIGNS.hasChart(doc.sections[i])) assets.charts[i] = await chartPng(doc.sections[i].chart, D);
      }
    }
    const p = await window.api.exportDoc({ ...doc, kicker: kindLabel() }, format, { design: doc.design, assets, labels: exportLabels() });
    if (p) toast(t('toast.exported') + p);
  } catch (e) {
    fail(e, t('toast.saveFail'));
  }
}

document.querySelectorAll('.menu-list button[data-fmt]').forEach((b) => b.addEventListener('click', () => {
  b.closest('details').open = false;
  doExport(b.dataset.fmt);
}));

// ---------- Настройки ----------
function openSettings() {
  fillSelect($('sLang'), Object.entries(LANGS), S.lang);
  fillSelect($('sTheme'), [['auto', t('s.themeAuto')], ['light', t('s.themeLight')], ['dark', t('s.themeDark')]], S.appTheme);
  fillSelect($('sModel'), [['auto', t('s.modelAuto')], ...MODELS.map((m) => [m.id, m.name])], S.model);
  fillSelect($('sModelGroq'), [['auto', t('s.modelAuto')], ...GROQ_MODELS.map((m) => [m.id, m.name])], S.groqModel || 'auto');
  fillSelect($('sProvider'), [['gemini', 'Google Gemini'], ['groq', 'Groq'], ['openrouter', 'OpenRouter'], ['custom', t('s.customName')]], S.provider || 'gemini');
  $('sCustomUrl').value = S.customUrl || '';
  $('sCustomModel').value = S.customModel || '';
  $('sKeyCustom').value = '';
  $('sModelOr').value = S.orModel && S.orModel !== 'openrouter/free' ? S.orModel : '';
  $('sKeyOr').value = '';
  fillSelect($('sTransition'), ['fade', 'slide', 'zoom', 'none'].map((k) => [k, t('tr.' + k)]), S.transition || 'fade');
  syncProvider();
  $('sKeyGroq').value = '';
  fillSelect($('sAiLang'), [['auto', t('s.aiLangAuto')], ...Object.entries(LANGS)], S.aiLang);
  fillSelect($('sLevel'), [0, 1, 2, 3].map((i) => [String(i), t('lvl.' + i)]), String(S.level));
  fillSelect($('sDesign'), DESIGNS.offered().map((d) => [d.id, designName(d)]), S.defaultDesign);
  $('sFooter').value = S.footer || '';
  $('sThanks').checked = S.thanks !== false;
  $('sLive').checked = S.live !== false;
  $('sKey').value = '';
  const sw = $('sAccent');
  sw.replaceChildren(...Object.entries(ACCENTS).map(([id, color]) => {
    const b = h('button', { class: 'swatch' + (id === S.accent ? ' active' : ''), 'data-accent': id, title: id, type: 'button' });
    b.style.background = color;
    b.addEventListener('click', () => {
      sw.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('active', x === b));
    });
    return b;
  }));
  $('settingsDialog').showModal();
}

function syncProvider() {
  const v = $('sProvider').value;
  $('sGroqBox').classList.toggle('hidden', v !== 'groq');
  $('sOrBox').classList.toggle('hidden', v !== 'openrouter');
  $('sCustomBox').classList.toggle('hidden', v !== 'custom');
  $('sGeminiBox').classList.toggle('hidden', v !== 'gemini');
}
$('sProvider').addEventListener('change', syncProvider);

async function persistSettings(next) {
  S = { ...S, ...next };
  registerAll();
  await window.api.saveSettings(S);
  applySettings();
  buildStaticSelects();
}

$('settingsBtn').addEventListener('click', openSettings);
$('sCancel').addEventListener('click', () => $('settingsDialog').close());
$('sOpenFolder').addEventListener('click', () => window.api.openProjectsFolder());
$('sLoadModels').addEventListener('click', async () => {
  const info = $('sModelsInfo');
  info.textContent = '…';
  try {
    const ids = await window.api.listModels({ url: $('sCustomUrl').value.trim(), key: $('sKeyCustom').value.trim() });
    $('customModels').replaceChildren(...ids.map((id) => h('option', { value: id })));
    info.textContent = t('s.modelsFound', { n: ids.length });
  } catch { info.textContent = t('s.modelsFail'); }
});
$('sReport').addEventListener('click', async () => {
  try {
    const d = (await window.api.copyDiag()) || {};
    toast(t('s.reportDone'));
    const body = `${t('s.reportBody')}\n\n\n---\nSlide-Mind ${d.version || ''}\nOS: ${d.os || ''}\n`;
    window.api.openUrl('https://github.com/Slide-mine-developer/slide-mind/issues/new?body=' + encodeURIComponent(body));
  } catch (e) { fail(e); }
});

$('sSave').addEventListener('click', async () => {
  const key = $('sKey').value.trim();
  const accent = document.querySelector('#sAccent .swatch.active')?.dataset.accent || S.accent;
  const langChanged = $('sLang').value !== S.lang;
  try {
    const keyGroq = $('sKeyGroq').value.trim();
    if (key) await window.api.saveKey(key, 'gemini');
    if (keyGroq) await window.api.saveKey(keyGroq, 'groq');
    const keyOr = $('sKeyOr').value.trim();
    if (keyOr) await window.api.saveKey(keyOr, 'openrouter');
    const keyCustom = $('sKeyCustom').value.trim();
    if (keyCustom) await window.api.saveKey(keyCustom, 'custom');
    await persistSettings({
      provider: $('sProvider').value, groqModel: $('sModelGroq').value, transition: $('sTransition').value,
      orModel: $('sModelOr').value.trim() || 'openrouter/free',
      customUrl: $('sCustomUrl').value.trim(), customModel: $('sCustomModel').value.trim(),
      lang: $('sLang').value, appTheme: $('sTheme').value, accent, model: $('sModel').value, aiLang: $('sAiLang').value,
      level: Number($('sLevel').value), defaultDesign: $('sDesign').value, footer: $('sFooter').value.trim(), thanks: $('sThanks').checked, live: $('sLive').checked,
    });
    $('settingsDialog').close();
    toast(t('s.saved'));
    refreshCurrentView(langChanged);
  } catch (e) {
    fail(e);
  }
});

function refreshCurrentView() {
  if (!$('view-hub').classList.contains('hidden')) renderHub();
  else if (!$('view-editor').classList.contains('hidden') && doc) {
    syncDesignPanel(); renderMaterial(); renderCards();
  }
}

$('langQuick').addEventListener('change', async (e) => {
  await persistSettings({ lang: e.target.value });
  refreshCurrentView();
});

$('themeBtn').addEventListener('click', async () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  await persistSettings({ appTheme: dark ? 'light' : 'dark' });
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.appTheme === 'auto') applySettings(); });


// ---------- Первый запуск ----------
const DEMO = {
  ru: { title: 'Солнечная система', sub: 'Путешествие по планетам', secs: [
    { heading: 'Восемь планет', bullets: ['Четыре каменные и четыре газовые'], stats: [{ v: '8', l: 'планет в Солнечной системе' }], notes: 'Начните с главного: планет восемь. Плутон с 2006 года считается карликовой планетой.' },
    { heading: 'Юпитер — самая большая планета', bullets: [], chart: { type: 'bar', title: 'Диаметр, тыс. км', labels: ['Меркурий', 'Венера', 'Земля', 'Марс', 'Юпитер', 'Сатурн', 'Уран', 'Нептун'], values: [4.9, 12.1, 12.7, 6.8, 139.8, 116.5, 50.7, 49.2] }, notes: 'Покажите разницу в размерах: Юпитер почти в 11 раз шире Земли.' },
    { heading: 'Как мы открывали планеты', bullets: ['1610 — Галилей видит спутники Юпитера', '1781 — Гершель открывает Уран', '1846 — найден Нептун', '1969 — человек на Луне'], notes: 'Хронология строится сама, если в пунктах есть даты.' },
    { heading: 'Земля и Марс — два разных мира', bullets: ['Земля — вода, плотная атмосфера и жизнь', 'Марс — холодная пустыня с тонкой атмосферой'], notes: 'Два пункта через тире превращаются в сравнение.' },
    { heading: 'Этапы исследования', layout: 'steps', bullets: ['Телескопы — первые наблюдения', 'Зонды — полёты к планетам', 'Роверы — работа на поверхности', 'Люди — экспедиции'], notes: 'Раскладку можно сменить в панели «Оформление».' },
    { heading: 'Главная мысль', layout: 'quote', bullets: ['Земля — колыбель разума, но нельзя вечно жить в колыбели — Константин Циолковский'], notes: 'Замените это своим материалом: нажмите «Новый проект» и введите тему.' },
  ] },
  ro: { title: 'Sistemul Solar', sub: 'Călătorie printre planete', secs: [
    { heading: 'Opt planete', bullets: ['Patru stâncoase și patru gazoase'], stats: [{ v: '8', l: 'planete în Sistemul Solar' }], notes: 'Începe cu esențialul: sunt opt planete. Pluto este planetă pitică din 2006.' },
    { heading: 'Jupiter este cea mai mare planetă', bullets: [], chart: { type: 'bar', title: 'Diametru, mii km', labels: ['Mercur', 'Venus', 'Pământ', 'Marte', 'Jupiter', 'Saturn', 'Uranus', 'Neptun'], values: [4.9, 12.1, 12.7, 6.8, 139.8, 116.5, 50.7, 49.2] }, notes: 'Arată diferența de mărime: Jupiter e de aproape 11 ori mai lat decât Pământul.' },
    { heading: 'Cum am descoperit planetele', bullets: ['1610 — Galilei vede lunile lui Jupiter', '1781 — Herschel descoperă Uranus', '1846 — este găsit Neptun', '1969 — omul pe Lună'], notes: 'Cronologia se face singură dacă punctele conțin date.' },
    { heading: 'Pământ și Marte — două lumi diferite', bullets: ['Pământ — apă, atmosferă densă și viață', 'Marte — deșert rece cu atmosferă subțire'], notes: 'Două puncte cu linie de pauză devin o comparație.' },
    { heading: 'Etapele explorării', layout: 'steps', bullets: ['Telescoape — primele observații', 'Sonde — zboruri spre planete', 'Roveri — lucru la suprafață', 'Oameni — expediții'], notes: 'Aranjarea se poate schimba în panoul „Design”.' },
    { heading: 'Ideea principală', layout: 'quote', bullets: ['Pământul este leagănul minții, dar nu poți trăi veșnic în leagăn — Konstantin Țiolkovski'], notes: 'Înlocuiește cu materialul tău: apasă „Proiect nou” și scrie o temă.' },
  ] },
  en: { title: 'The Solar System', sub: 'A journey through the planets', secs: [
    { heading: 'Eight planets', bullets: ['Four rocky and four gas worlds'], stats: [{ v: '8', l: 'planets in the Solar System' }], notes: 'Start with the main fact: there are eight planets. Pluto has been a dwarf planet since 2006.' },
    { heading: 'Jupiter is the largest planet', bullets: [], chart: { type: 'bar', title: 'Diameter, thousand km', labels: ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'], values: [4.9, 12.1, 12.7, 6.8, 139.8, 116.5, 50.7, 49.2] }, notes: 'Show the size gap: Jupiter is almost 11 times wider than Earth.' },
    { heading: 'How we found the planets', bullets: ['1610 — Galileo sees the moons of Jupiter', '1781 — Herschel discovers Uranus', '1846 — Neptune is found', '1969 — humans on the Moon'], notes: 'The timeline builds itself when the points contain dates.' },
    { heading: 'Earth and Mars — two different worlds', bullets: ['Earth — water, thick air and life', 'Mars — a cold desert with thin air'], notes: 'Two points with a dash become a comparison.' },
    { heading: 'Stages of exploration', layout: 'steps', bullets: ['Telescopes — first observations', 'Probes — flights to planets', 'Rovers — work on the surface', 'Humans — expeditions'], notes: 'You can change the layout in the Design panel.' },
    { heading: 'Main idea', layout: 'quote', bullets: ['Earth is the cradle of humanity, but one cannot stay in the cradle forever — Konstantin Tsiolkovsky'], notes: 'Replace this with your own material: click New project and enter a topic.' },
  ] },
};

async function openSample() {
  const D = DEMO[S.lang] || DEMO.en;
  doc = makeDoc('slides', 'none', D.title, 'd-orbit');
  doc.subtitle = D.sub;
  doc.sections = D.secs.map((x) => JSON.parse(JSON.stringify({ image: null, ...x })));
  await saveNow();
  openEditor('material');
}

function showWelcome() {
  const fillLangs = () => $('wLang').replaceChildren(...Object.entries(LANGS).map(([id, name]) => {
    const b = h('button', { type: 'button', class: id === S.lang ? 'active' : '' }, name);
    b.addEventListener('click', async () => { await persistSettings({ lang: id }); fillLangs(); renderHub(); });
    return b;
  }));
  fillLangs();
  const done = () => { try { localStorage.setItem('sm-welcomed', '1'); } catch { /* ok */ } $('welcomeDialog').close(); setTimeout(() => { if (!$('view-hub').classList.contains('hidden')) showTips('hub'); }, 100); };
  $('wKey').placeholder = 'AIza…';
  $('wGetKey').onclick = () => window.api.openUrl('https://aistudio.google.com/app/apikey');
  const wStatus = (msg, ok) => { $('wStatus').textContent = msg || ''; $('wStatus').className = 'status' + (ok ? ' ok' : msg ? ' err' : ''); };
  $('wPaste').onclick = async () => {
    try { const v = await window.api.readClipboard(); if (v) { $('wKey').value = v; wStatus(''); } else wStatus(t('w.keyEmpty')); }
    catch { wStatus(t('w.keyEmpty')); }
  };
  $('wCheck').onclick = async () => {
    const key = $('wKey').value.trim();
    if (!key) return wStatus(t('w.keyEmpty'));
    wStatus(t('w.checking'));
    $('wCheck').disabled = true;
    try {
      const r = await window.api.testKey(key);
      if (r.ok) wStatus(t('w.keyOk'), true); else wStatus(t(r.status === -1 ? 'w.keyNet' : 'w.keyBad'));
    } catch { wStatus(t('w.keyNet')); }
    finally { $('wCheck').disabled = false; }
  };
  $('wStart').onclick = async () => {
    const key = $('wKey').value.trim();
    try { if (key) await window.api.saveKey(key); } catch (e) { return fail(e); }
    done();
    toast(key ? t('s.saved') : t('w.hotkey'));
  };
  $('wSample').onclick = async () => { done(); await openSample(); };
  $('welcomeDialog').addEventListener('cancel', () => { try { localStorage.setItem('sm-welcomed', '1'); } catch { /* ok */ } });
  $('welcomeDialog').showModal();
}

// ---------- Запуск ----------
async function init() {
  try {
    const s = await window.api.getSettings();
    MODELS = s.models || [];
    GROQ_MODELS = s.groqModels || [];
    S = { ...S, ...s };
    delete S.models;
    try { S.templates = await window.api.tplList(); } catch { S.templates = []; }
    registerAll();
  } catch { /* первый запуск или ошибка чтения: остаются значения по умолчанию */ }
  applySettings();
  buildStaticSelects();
  document.querySelectorAll('[data-new]').forEach((b) => b.addEventListener('click', () => openNewDialog(b.dataset.new)));
  $('projSearch').addEventListener('input', renderProjects);
  renderHub();
  let seen = false;
  try { seen = localStorage.getItem('sm-welcomed') === '1'; } catch { /* ok */ }
  if (!seen) showWelcome();
}

// ---------- Свой файл как источник ----------
$('nFile').addEventListener('click', async () => {
  try {
    const f = await window.api.readTextFile();
    if (!f) return;
    $('nSource').value = f.text;
    $('nSource').closest('details').open = true;
    if (!$('nTopic').value.trim()) $('nTopic').value = f.name.replace(/\.[^.]+$/, '');
    setNewStatus(t('nd.fileLoaded', { name: f.name }) + (f.cut ? ' ' + t('nd.fileCut') : ''));
  } catch (e) { setNewStatus(String(e && e.message).includes('PDFDEP') ? t('nd.pdfDep') : t('nd.fileFail'), true); }
});

// ---------- Импорт проекта ----------
$('importBtn').addEventListener('click', async () => {
  try {
    const id = await window.api.importProject();
    if (!id) return;
    toast(t('hub.imported'));
    await openProject(id);
  } catch { fail(t('hub.importFail')); }
});

// ---------- Тест: вопросы и результат ----------
// o: close(), again(), answer(вопрос, верно), done() → что показать под результатом
function quizRun(body, qs, o) {
  let i = 0; let score = 0;
  const closeBtn = () => h('button', { class: 'btn ghost', type: 'button', onclick: o.close }, t('quiz.close'));
  const ask = () => {
    const q = qs[i];
    let answered = false;
    const fb = h('p', { class: 'quiz-fb', role: 'status' });
    const next = h('button', { class: 'btn primary hidden', type: 'button', onclick: () => { i++; if (i < qs.length) ask(); else done(); } }, i + 1 < qs.length ? t('quiz.next') : t('quiz.finish'));
    const opts = q.options.map((x, k) => h('button', {
      class: 'quiz-opt', type: 'button',
      onclick: () => {
        if (answered) return;
        answered = true;
        if (k === q.correct) score++;
        o.answer?.(q, k === q.correct);
        opts.forEach((b, j) => { b.disabled = true; if (j === q.correct) b.classList.add('ok'); else if (j === k) b.classList.add('bad'); });
        fb.textContent = (k === q.correct ? t('quiz.right') : t('quiz.wrong')) + (q.explain ? '. ' + q.explain : '');
        next.classList.remove('hidden'); next.focus();
      },
    }, x));
    body.replaceChildren(
      h('p', { class: 'hint' }, t('quiz.q', { i: i + 1, m: qs.length })),
      h('p', { class: 'quiz-q' }, q.q),
      h('div', { class: 'quiz-opts' }, ...opts), fb,
      h('div', { class: 'dialog-actions' }, closeBtn(), next),
    );
  };
  const done = () => {
    const extra = o.done?.();
    body.replaceChildren(
      h('p', { class: 'quiz-score' }, t('quiz.result', { n: score, m: qs.length })), ...(extra ? [extra] : []),
      h('div', { class: 'dialog-actions' }, closeBtn(), h('button', { class: 'btn primary', type: 'button', onclick: o.again }, t('quiz.again'))),
    );
  };
  ask();
}

// ---------- Тест по конспекту ----------
function openQuiz() {
  if (!doc || !(doc.sections || []).some((s) => (s.bullets || []).length)) return toast(t('quiz.needText'), true);
  const dlg = h('dialog', { class: 'wide quiz' });
  const body = h('div');
  dlg.append(h('h2', {}, t('quiz.title')), body);
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  const closeBtn = () => h('button', { class: 'btn ghost', onclick: () => dlg.close() }, t('quiz.close'));

  const intro = () => {
    const n = h('input', { type: 'number', min: 3, max: 20, value: 8 });
    const status = h('p', { class: 'status' });
    const go = h('button', {
      class: 'btn primary',
      onclick: async () => {
        if (!(await window.api.hasKey())) { dlg.close(); openSettings(); return toast(t('toast.needKey'), true); }
        go.disabled = true; status.className = 'status'; status.textContent = t('quiz.making');
        try {
          const r = await window.api.quiz({ doc, count: Math.max(3, Math.min(20, Number(n.value) || 8)), level: LEVELS_AI[S.level] || LEVELS_AI[0] });
          run(r.questions);
        } catch (e) { status.className = 'status err'; status.textContent = cleanErr(e); go.disabled = false; }
      },
    }, t('quiz.start'));
    body.replaceChildren(h('label', {}, h('span', {}, t('quiz.count')), n), status, h('div', { class: 'dialog-actions' }, closeBtn(), go));
  };

  const run = (qs) => quizRun(body, qs, { close: () => dlg.close(), again: intro });
  intro();
  dlg.showModal();
}
$('quizBtn').addEventListener('click', () => (doc && doc.exam ? openExamQuiz(null, t('xm.testAll')) : openQuiz()));

// run() возвращает true, если обновление началось: дальше всё показывает его окно
function updateBar(text, run) {
  document.querySelector('.update-bar')?.remove();
  const bar = h('div', { class: 'update-bar' }, h('span', {}, text),
    h('button', { class: 'btn primary', type: 'button', onclick: async () => { try { if (await run()) bar.remove(); } catch (e) { fail(e); } } }, t('upd.btn')),
    h('button', { class: 'btn', type: 'button', onclick: () => bar.remove() }, t('upd.later')));
  document.body.append(bar);
}
// Новый код в папке проекта (только у разработчика). Об одной и той же версии спрашиваем один раз
let devKey = '';
async function checkDevUpdate() {
  if (document.querySelector('.present')) return false; // не мешаем показу
  const d = await window.api.devCheck().catch(() => null);
  if (d && d.key !== devKey) { devKey = d.key; updateBar(t('upd.dev', { n: d.n }), window.api.devUpdate); }
  return !!d;
}
window.addEventListener('focus', checkDevUpdate);
async function checkForUpdate() {
  if (await checkDevUpdate()) return;
  let info = null;
  try { info = await window.api.checkUpdate(); } catch { /* нет сети */ }
  if (info) updateBar(t('upd.avail', { v: info.version }), window.api.installUpdate);
}


// Метка версии в углу окна
window.api.appVersion?.().then((v) => { const b = document.getElementById('verBadge'); if (b && v) b.textContent = 'Slide-Mind v' + v; }).catch(() => {});

// Волна при нажатии на кнопки и другие элементы управления
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest && e.target.closest('.btn, .nav-btn, .icon, .tab, .chip, .seg-btn, .fchip, .chip-slide, .menu-list button, button.start');
  if (!el || el.disabled) return;
  const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
  const s = document.createElement('span');
  s.className = 'rpl';
  s.style.width = s.style.height = d + 'px';
  s.style.left = (e.clientX - r.left - d / 2) + 'px';
  s.style.top = (e.clientY - r.top - d / 2) + 'px';
  el.append(s);
  setTimeout(() => s.remove(), 650);
}, true);
