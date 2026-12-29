/* Панель под слайдом: добавить надпись, фигуру, иконку или картинку и настроить выбранное.
 * Сами элементы рисует decks.js (extraOps), двигает arrange.js; связь идёт через mvApi. */

const EL_SHAPES = ['rect', 'round', 'oval', 'line', 'arrow', 'triangle', 'star'];
const EL_COLORS = ['ink', 'acc', 'acc2', 'tint', 'bg'];
const EL_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 60, 72, 96];

function elGlyph(kind, name) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
  const add = (tag, a) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); svg.append(e); };
  if (kind === 'icon') add('path', { d: ICONS.PATHS[name], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  else if (name === 'oval') add('circle', { cx: 12, cy: 12, r: 9, fill: 'currentColor' });
  else if (DESIGNS.SHAPES[name]) add('polygon', { points: DESIGNS.SHAPES[name].map(([x, y]) => `${3 + x * 18},${3 + y * 18}`).join(' '), fill: 'currentColor' });
  else add('rect', name === 'line' ? { x: 2, y: 11, width: 20, height: 2, fill: 'currentColor' } : { x: 3, y: 5, width: 18, height: 14, rx: name === 'round' ? 5 : 0, fill: 'currentColor' });
  return svg;
}

const elAdd = (el) => { closeElPop(); if (mvApi) mvApi.add(el); };
async function elPicture(r) {
  if (!r || !r.src || !mvApi) return;
  const d = r.w && r.h ? r : await measureImage(r.src), k = Math.min(3.6 / d.w, 2.8 / d.h);
  elAdd({ t: 'img', w: mvRound(d.w * k), h: mvRound(d.h * k), img: { src: r.src, w: d.w, h: d.h, credit: r.credit || '' } });
}

function closeElPop() { document.querySelector('.el-pop')?.remove(); document.querySelectorAll('#elBar [aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
function openElPop(btn, cls, kids) {
  const was = btn.getAttribute('aria-expanded') === 'true'; closeElPop(); if (was) return;
  btn.setAttribute('aria-expanded', 'true');
  const pop = h('div', { class: 'el-pop ' + cls }, kids); $('elBar').append(pop);
  pop.style.left = Math.max(0, Math.min(btn.offsetLeft, $('elBar').offsetWidth - pop.offsetWidth)) + 'px';
  pop.querySelector('button')?.focus();
}
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.el-pop, #elBar [aria-expanded]')) closeElPop(); });
// Кнопки панели не забирают фокус: иначе правка текста закрылась бы раньше, чем сработает нажатие
$('elBar').addEventListener('mousedown', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
$('elBar').addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.querySelector('.el-pop')) { e.stopPropagation(); const b = document.querySelector('#elBar [aria-expanded="true"]'); closeElPop(); b?.focus(); }
  if (e.key.startsWith('Arrow')) e.stopPropagation(); // стрелки в панели не листают слайды
});

// Панель показывает либо «добавить», либо настройки выбранного элемента
function syncElBar() {
  const bar = $('elBar'), el = mvApi && mvApi.el();
  closeElPop(); bar.classList.toggle('hidden', !mvApi);
  if (!mvApi) { bar.replaceChildren(); return; }
  const btn = (label, on, kids, o = {}) => h('button', { class: 'el-btn' + (o.on ? ' on' : ''), type: 'button', title: label, 'aria-label': label, 'aria-pressed': o.on == null ? null : String(!!o.on), 'aria-expanded': o.pop ? 'false' : null, disabled: !!o.off, onclick: on }, kids);
  if (!el) {
    const menu = (key, sym, cls, kids) => { const b = btn(t(key), () => openElPop(b, cls, kids()), [sym, h('span', {}, t(key))], { pop: true }); return b; };
    bar.replaceChildren(
      btn(t('el.text'), () => elAdd({ t: 'text', w: 3.2, s: t('el.sample'), size: 20, edit: true }), [h('b', { class: 'el-a' }, 'T'), h('span', {}, t('el.text'))]),
      menu('el.shape', elGlyph('shape', 'round'), 'grid', () => EL_SHAPES.map((s) => btn(t('el.s.' + s), () => elAdd({ t: 'shape', sh: s, ...(s === 'line' ? { w: 3, h: 0.04 } : s === 'arrow' ? { w: 1.8, h: 0.9 } : ['oval', 'star'].includes(s) ? { w: 1.4, h: 1.4 } : { w: 2.4, h: 1.4 }) }), elGlyph('shape', s)))),
      menu('el.icon', elGlyph('icon', 'star'), 'grid icons', () => Object.keys(ICONS.PATHS).map((k) => btn(k, () => elAdd({ t: 'icon', ic: k, w: 0.9, h: 0.9 }), elGlyph('icon', k)))),
      menu('el.pic', elGlyph('icon', 'picture'), 'list', () => [
        h('button', { class: 'btn small', type: 'button', onclick: async () => { closeElPop(); try { await elPicture(await window.api.pickImage()); } catch (e) { fail(e); } } }, ico('image'), t('ed.imgFile')),
        h('button', { class: 'btn small', type: 'button', onclick: () => { closeElPop(); openImageSearch((im) => elPicture(im), mvApi.heading); } }, ico('search'), t('ed.imgWeb')),
      ]),
    );
    return;
  }
  const set = (p) => { mvApi.update(p); syncElBar(); };
  const kids = [btn(t('el.more'), () => mvApi.clear(), '+ ' + t('el.add'))];
  if (el.t === 'text') {
    const step = (d) => { const i = EL_SIZES.findIndex((s) => s >= el.size); return d > 0 ? EL_SIZES.find((s) => s > el.size) || el.size : EL_SIZES[Math.max(0, (i < 0 ? EL_SIZES.length : i) - 1)]; };
    kids.push(h('span', { class: 'el-sep' }), btn(t('el.smaller'), () => set({ size: step(-1) }), 'A−'), h('span', { class: 'el-num' }, Math.round(el.size)), btn(t('el.bigger'), () => set({ size: step(1) }), 'A+'),
      btn(t('el.bold'), () => set({ b: !el.b }), h('b', {}, 'B'), { on: !!el.b }));
    const next = { left: 'center', center: 'right', right: 'left' }, al = el.al || 'left';
    kids.push(btn(t('el.al.' + al), () => set({ al: next[al] }), h('i', { class: 'el-al ' + al }, h('i'), h('i'), h('i'))));
  }
  if (el.t !== 'img') {
    kids.push(h('span', { class: 'el-sep' }));
    const cur = el.c || (el.t === 'text' ? 'ink' : 'acc'), pal = mvApi.pal();
    for (const c of EL_COLORS) { const b = btn(t('el.c.' + c), () => set({ c }), h('i', { class: 'el-dot' }), { on: cur === c }); b.firstChild.style.background = DESIGNS.css(pal[c]); kids.push(b); }
    const own = /^[0-9A-F]{6}$/.test(cur), inp = h('input', { type: 'color', class: 'el-color' + (own ? ' on' : ''), title: t('el.c.own'), 'aria-label': t('el.c.own'), value: '#' + (own ? cur : pal[cur] || '000000').toLowerCase() });
    inp.addEventListener('input', () => mvApi.update({ c: inp.value.slice(1).toUpperCase() }));
    inp.addEventListener('change', () => syncElBar());
    kids.push(inp);
  }
  kids.push(h('span', { class: 'el-sep' }),
    btn(t(el.back ? 'el.front' : 'el.back'), () => set({ back: !el.back }), h('i', { class: 'el-layer' + (el.back ? ' up' : '') }, h('i'), h('i'))),
    btn(t('el.dup'), () => mvApi.dup(), h('i', { class: 'el-copy' }, h('i'), h('i'))), btn(t('el.del'), () => mvApi.remove(), ico('trash')));
  bar.replaceChildren(...kids);
}
