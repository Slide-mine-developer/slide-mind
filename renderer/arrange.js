/* Перемещение блоков мышью прямо на слайде (только новые шаблоны, см. decks.js).
 * Сдвиги хранятся в разделе: section.place[шаблон][блок] = { x, y } или { x, y, w, h } в дюймах,
 * а для обложки и последнего слайда в doc.place.title и doc.place.thanks. */

const MV_MARGIN = 0.6, MV_SNAP = 0.08;
let mvSel = null; // { slide: номер слайда, key: имя блока }
let mvApi = null; // действия со своими элементами текущего слайда для панели elements.js

const mvRound = (v) => Math.round(v * 1000) / 1000;

function enableArrange(slide, v, view) {
  const D = DESIGNS.withFonts(DESIGNS.byId(doc.design), view.fonts && view.fonts.head, view.fonts && view.fonts.body);
  const host = $('preview'), at = pv;
  const owner = () => (v.kind === 'section' ? v.section : doc.place || {});
  const slot = v.kind === 'section' ? 'place' : v.kind;
  const store = (all) => { // пустых записей в проекте не оставляем
    if (v.kind === 'section') { if (Object.keys(all).length) v.section.place = all; else delete v.section.place; } else {
      const rest = { ...(doc.place || {}) }; if (Object.keys(all).length) rest[slot] = all; else delete rest[slot];
      if (Object.keys(rest).length) doc.place = rest; else delete doc.place;
    }
    view.place = owner()[slot];
  };
  const places = () => (owner()[slot] && owner()[slot][D.id]) || {};
  const setPlace = (key, p) => {
    const mine = { ...places() }; delete mine[key]; if (p) mine[key] = p; // последний передвинутый блок оказывается сверху
    const all = { ...(owner()[slot] || {}) }; if (Object.keys(mine).length) all[D.id] = mine; else delete all[D.id];
    store(all);
  };
  $('mvHint').textContent = t(D.v2 ? 'mv.hint' : 'mv.old');
  const syncReset = () => $('mvResetAll').classList.toggle('hidden', !D.v2 || !Object.keys(places()).length);
  syncReset();
  $('mvResetAll').onclick = () => {
    const all = { ...(owner()[slot] || {}) }; delete all[D.id]; store(all);
    mvSel = null; changed(); renderPreview();
  };
  mvApi = null;
  if (!D.v2) { syncElBar(); return; }
  slide.classList.add('arrange'); slide.removeAttribute('title');

  const layer = h('div', { class: 'mv-layer' });
  const frame = h('div', { class: 'mv-frame hidden', tabindex: '-1', role: 'group', 'aria-label': t('mv.keys') });
  const back = h('button', { class: 'mv-back', type: 'button', title: t('mv.reset'), 'aria-label': t('mv.reset') }, '↺');
  for (const d of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) frame.append(h('i', { class: 'mv-h mv-' + d, 'data-d': d }));
  frame.append(back); layer.append(frame); host.append(layer);

  const orderOf = (list) => list.map((o) => o.g || '-').join();
  let ops = opsOf(D, view), groups = DESIGNS.groupsOf(ops), order = orderOf(ops), key = null, eat = false;
  // Свои элементы: ключ блока 'x:' + id. Списки не меняем на месте, чтобы копии слайдов не были связаны
  const extras = () => (v.kind === 'section' ? v.section.extra : doc.extra && doc.extra[v.kind]) || [];
  const setExtras = (list) => {
    if (v.kind === 'section') { if (list.length) v.section.extra = list; else delete v.section.extra; } else {
      const rest = { ...(doc.extra || {}) }; if (list.length) rest[v.kind] = list; else delete rest[v.kind];
      if (Object.keys(rest).length) doc.extra = rest; else delete doc.extra;
      view.extra = rest[v.kind];
    }
  };
  const elOf = (k) => (k && k.startsWith('x:') ? extras().find((e) => 'x:' + e.id === k) : null) || null;
  const putEl = (k, p) => setExtras(extras().map((e) => ('x:' + e.id === k ? { ...e, ...p } : e)));
  // Если размер меняли, рамка такая, какую задал пользователь, а не по тексту внутри
  const boxOf = (k) => { const b = groups[k], p = places()[k], el = elOf(k); if (b && el) return { x: b.x, y: b.y, w: b.w, h: b.h, lock: el.t === 'icon', corner: el.t === 'text' || el.t === 'img' }; return b && p && p.w != null ? { ...b, x: p.x, y: p.y, w: p.w, h: p.h } : b; };
  const pct = (e, b) => Object.assign(e.style, { left: b.x * 10 + '%', top: (b.y / 5.625) * 100 + '%', width: b.w * 10 + '%', height: (b.h / 5.625) * 100 + '%' });
  const showFrame = () => {
    const b = key && boxOf(key);
    frame.classList.toggle('hidden', !b);
    if (!b) return;
    pct(frame, b); frame.classList.toggle('low', b.y < 0.45); back.classList.toggle('hidden', !places()[key]);
    const el = elOf(key); frame.classList.toggle('sides', !!el && el.t === 'text');
  };
  const select = (k, focus) => {
    key = k && groups[k] ? k : null; mvSel = key ? { slide: at, key } : null;
    showFrame(); syncElBar(); if (key && focus) frame.focus({ preventScroll: true });
  };
  // Перерисовываем только фигуры блока: каждой фигуре соответствует один элемент слайда в том же порядке
  const redraw = () => {
    ops = opsOf(D, view); groups = DESIGNS.groupsOf(ops);
    const now = orderOf(ops);
    if (now !== order) { order = now; slide.replaceChildren(...ops.map((o) => opNode(o, D))); } else ops.forEach((o, i) => {
      if (o.g !== key) return;
      const old = slide.children[i];
      if (o.k === 'i') place(old, o.x, o.y, o.w, o.h); else old.replaceWith(opNode(o, D));
    });
    showFrame();
  };
  const commit = () => { syncReset(); changed(); };

  // Притягивание к краям и серединам слайда и соседних блоков
  const guides = (b, edges, off) => {
    layer.querySelectorAll('.mv-guide').forEach((e) => e.remove());
    const out = { x: 0, y: 0 }; if (off) return out;
    for (const [ax, size, pos, len] of [['x', 10, 'x', 'w'], ['y', 5.625, 'y', 'h']]) {
      const lines = [0, MV_MARGIN, size / 2, size - MV_MARGIN, size];
      for (const [k, o] of Object.entries(groups)) if (k !== key) lines.push(o[pos], o[pos] + o[len] / 2, o[pos] + o[len]);
      let best = null;
      for (const e of edges[ax]) for (const l of lines) { const d = l - (b[pos] + b[len] * e); if (Math.abs(d) <= MV_SNAP && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, l }; }
      if (!best) continue;
      out[ax] = best.d;
      const line = h('div', { class: 'mv-guide mv-g' + ax });
      line.style[ax === 'x' ? 'left' : 'top'] = (best.l / size) * 100 + '%'; // строкой нельзя: запрещает CSP
      layer.append(line);
    }
    return out;
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  const keptSize = (b, b0, dir, e) => dir.length === 2 || e.shiftKey;
  function drag(ev, dir) {
    const b0 = { ...boxOf(key) }, el0 = elOf(key), was = places()[key], sized = !!dir || (was && was.w != null), sx = ev.clientX, sy = ev.clientY, unit = 10 / slide.offsetWidth;
    let moved = false, raf = 0, last = ev;
    const step = () => {
      raf = 0;
      const dx = (last.clientX - sx) * unit, dy = (last.clientY - sy) * unit; let b = { ...b0 };
      if (!dir) {
        b.x += dx; b.y += dy;
        const s = guides(b, { x: [0, 0.5, 1], y: [0, 0.5, 1] }, last.altKey);
        b.x = clamp(b.x + s.x, 0, Math.max(0, 10 - b.w)); b.y = clamp(b.y + s.y, 0, Math.max(0, 5.625 - b.h));
      } else {
        const L = dir.includes('w'), R = dir.includes('e'), T = dir.includes('n'), B = dir.includes('s');
        let l = b0.x + (L ? dx : 0), r = b0.x + b0.w + (R ? dx : 0), tp = b0.y + (T ? dy : 0), bt = b0.y + b0.h + (B ? dy : 0);
        const keep = b0.lock || last.shiftKey || (b0.corner && dir.length === 2);
        const s = guides({ x: l, y: tp, w: r - l, h: bt - tp }, { x: L ? [0] : R ? [1] : [], y: T ? [0] : B ? [1] : [] }, last.altKey || keep);
        if (L) l += s.x; if (R) r += s.x; if (T) tp += s.y; if (B) bt += s.y;
        const least = el0 && el0.t === 'shape' ? 0.03 : 0.3, mw = el0 ? least : Math.min(0.5, b0.w), mh = el0 ? Math.min(least, b0.h) : Math.min(0.3, b0.h);
        l = clamp(l, 0, L ? r - mw : 10); r = clamp(r, l + mw, 10); tp = clamp(tp, 0, T ? bt - mh : 5.625); bt = clamp(bt, tp + mh, 5.625);
        if (keep) { // пропорции: берём сторону, которую тянут сильнее, и не выходим за слайд
          const kx = (r - l) / b0.w, ky = (bt - tp) / b0.h, right = b0.x + b0.w, low = b0.y + b0.h;
          const k = Math.min(L || R ? (T || B ? Math.max(kx, ky) : kx) : ky, (L ? right : 10 - b0.x) / b0.w, (T ? low : 5.625 - b0.y) / b0.h);
          l = L ? right - b0.w * k : b0.x; r = l + b0.w * k; tp = T ? low - b0.h * k : b0.y; bt = tp + b0.h * k;
        }
        b = { x: l, y: tp, w: r - l, h: bt - tp };
      }
      if (el0) {
        const p = { x: mvRound(b.x), y: mvRound(b.y) };
        if (dir) p.w = mvRound(b.w);
        if (dir && el0.t !== 'text') p.h = mvRound(b.h);
        if (dir && el0.t === 'text' && keptSize(b, b0, dir, last)) p.size = Math.max(6, Math.min(120, Math.round((el0.size * b.w * 2) / b0.w) / 2)); // за угол растёт и текст, за бок только рамка
        putEl(key, p);
      } else setPlace(key, { x: mvRound(b.x), y: mvRound(b.y), ...(sized ? { w: mvRound(b.w), h: mvRound(b.h) } : {}) });
      redraw();
    };
    const move = (e) => {
      last = e;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 4) return;
      if (!moved) { moved = true; host.setPointerCapture(ev.pointerId); host.classList.add('mv-on'); }
      raf = raf || requestAnimationFrame(step);
    };
    const end = (e) => {
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', end); host.removeEventListener('pointercancel', end);
      if (raf) { cancelAnimationFrame(raf); step(); }
      host.classList.remove('mv-on'); layer.querySelectorAll('.mv-guide').forEach((x) => x.remove());
      if (moved) { eat = true; setTimeout(() => { eat = false; }, 0); }
      if (moved && e.type === 'pointercancel') { if (el0) putEl(key, el0); else setPlace(key, was); redraw(); } else if (moved) { commit(); if (el0) syncElBar(); }
      frame.focus({ preventScroll: true });
    };
    host.addEventListener('pointermove', move); host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  }

  slide.addEventListener('pointerdown', (e) => {
    eat = false;
    if (e.button !== 0 || host.querySelector('.inline-edit')) return;
    const el = e.target.closest('[data-g]'), k = el && el.getAttribute('data-g');
    if (!k) { if (key) { eat = true; select(null); } return; }
    if (k !== key) { eat = true; select(k); } // первое нажатие выделяет, второе открывает текст
    e.preventDefault(); drag(e, '');
  });
  slide.addEventListener('click', (e) => { if (eat) { eat = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  slide.addEventListener('click', (e) => {
    const el = elOf(key); if (el && el.t === 'text' && e.target.closest('[data-g]')?.getAttribute('data-g') === key) editText();
  });
  function editText(fresh) {
    const k = key, el = elOf(k), node = [...slide.querySelectorAll('[data-g]')].find((n) => n.getAttribute('data-g') === k); if (!el || !node) return;
    inlineEditor(node, el.s, Math.max(3, el.s.split('\n').length + 1), false, (save, text) => {
      if (!slide.isConnected || !elOf(k)) return;
      const s = text.trim(); if (!save) { if (!fresh) return; } else if (s) putEl(k, { s }); else setExtras(extras().filter((x) => 'x:' + x.id !== k));
      redraw(); commit(); if (key === k) select(elOf(k) ? k : null);
    });
  }
  const newId = () => { let id; do id = Math.random().toString(36).slice(2, 8); while (!id || extras().some((e) => e.id === id)); return id; };
  const endText = () => host.querySelector('.inline-edit')?.blur(); // сначала сохраняем открытую правку
  mvApi = {
    heading: (v.section && v.section.heading) || doc.title || '',
    el: () => { const e = elOf(key); return e && e.t === 'text' ? { ...e, size: e.size || 20 } : e; },
    pal: () => ops.pal,
    add: ({ edit, ...e }) => {
      endText(); if (extras().length >= 60) return;
      const n = extras().length % 6, ht = e.h || 0.5, id = newId();
      setExtras([...extras(), { id, ...e, x: mvRound((10 - e.w) / 2 + n * 0.15), y: mvRound(Math.min(5.625 - ht, (5.625 - ht) / 2 + n * 0.15)) }]);
      redraw(); select('x:' + id, true); commit(); if (edit) editText(true);
    },
    update: (p) => { if (!elOf(key)) return; putEl(key, p); redraw(); commit(); },
    remove: () => { endText(); const k = key; setExtras(extras().filter((e) => 'x:' + e.id !== k)); redraw(); select(null); commit(); },
    dup: () => {
      endText();
      const e = elOf(key), b = boxOf(key); if (!e || extras().length >= 60) return; const id = newId();
      setExtras([...extras(), { ...e, id, x: mvRound(Math.min(10 - b.w, b.x + 0.2)), y: mvRound(Math.min(5.625 - b.h, b.y + 0.2)) }]);
      redraw(); select('x:' + id, true); commit();
    },
    clear: () => { endText(); select(null); },
  };
  frame.addEventListener('pointerdown', (e) => {
    const d = e.target.getAttribute('data-d'); if (!d || e.button !== 0) return;
    e.preventDefault(); drag(e, d);
  });
  back.addEventListener('click', () => { setPlace(key, null); redraw(); commit(); });
  frame.addEventListener('keydown', (e) => {
    const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); select(null); }
    const own = elOf(key);
    if (own && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); e.stopPropagation(); mvApi.remove(); return; }
    if (own && (e.ctrlKey || e.metaKey) && e.code === 'KeyD') { e.preventDefault(); e.stopPropagation(); mvApi.dup(); return; }
    if (own && own.t === 'text' && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); editText(); return; }
    if (!a || !key || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); e.stopPropagation();
    const n = e.shiftKey ? 0.25 : 0.05, b = boxOf(key), was = places()[key];
    const to = { x: mvRound(clamp(b.x + a[0] * n, 0, Math.max(0, 10 - b.w))), y: mvRound(clamp(b.y + a[1] * n, 0, Math.max(0, 5.625 - b.h))) };
    if (own) putEl(key, to); else setPlace(key, { ...(was && was.w != null ? { w: was.w, h: was.h } : {}), ...to });
    redraw(); commit();
  });
  if (mvSel && mvSel.slide === at) select(mvSel.key); else { mvSel = null; syncElBar(); }
}
