/* ИИ-помощник: просьба словами → список правок → просмотр «было и станет» → принять или отклонить.
 * До нажатия «Применить» презентация не меняется. Загружается после elements.js. */
const chats = new WeakMap(); // переписка живёт, пока открыт проект; в файл проекта не попадает
const chatOf = (d) => { if (!chats.has(d)) chats.set(d, { msgs: [], plan: null, busy: 0 }); return chats.get(d); };
let asstDlg = null, asstRun = 0;

const asstDesigns = () => DESIGNS.LIST.filter((d) => d.v2 && !d.old);
const asstFields = { heading: 'heading', bullets: 'bullets', notes: 'notes', stats: 'stats', chart: 'chart', layout: 'layout', imageQuery: 'photo', image: 'nophoto' };

function asstThumb(d, v) {
  const slide = buildSlide(d.design, fullView(v, d));
  setSlideBg(slide, d.design, bgFor(v) || d.background, 480, 270, bgKind(v), v.idx || 0);
  return h('div', { class: 'thumb-wrap' }, slide);
}

// Одна правка: что было, что станет и галочка
function asstRow(plan, o, i, redraw) {
  const on = plan.on.has(i), design = plan.ops.find((x, k) => x.op === 'design' && plan.on.has(k));
  const after = { ...doc, design: design ? design.id : doc.design }, sec = (s, idx) => ({ kind: 'section', idx, section: s });
  let title, was, will; const more = [];
  if (o.op === 'title') { title = t('as.r.title'); was = [doc, { kind: 'title' }]; will = [{ ...after, title: o.title || doc.title, subtitle: o.subtitle || doc.subtitle }, { kind: 'title' }]; }
  else if (o.op === 'design') { title = t('as.r.design', { name: designName(DESIGNS.byId(o.id)) }); was = [doc, { kind: 'title' }]; will = [{ ...doc, design: o.id }, { kind: 'title' }]; }
  else if (o.op === 'add') {
    title = t('as.r.add', { n: o.after }); will = [after, sec(o.section, o.after - 1)];
    if (o.section.notes) more.push([t('as.f.notes'), o.section.notes]);
    if (o.section.imageQuery) more.push([t('as.f.photo'), t('as.photoLater')]);
  } else {
    const s = doc.sections[o.n - 2]; was = [doc, sec(s, o.n - 2)];
    if (o.op === 'delete') title = t('as.r.delete', { n: o.n });
    else if (o.op === 'move') title = t(o.after === 1 ? 'as.r.first' : 'as.r.move', { n: o.n, m: o.after });
    else {
      const keys = Object.keys(o.patch).filter((k) => asstFields[k]);
      title = t('as.r.edit', { n: o.n, what: keys.map((k) => t('as.f.' + asstFields[k])).join(', ') });
      if (keys.some((k) => !['notes', 'imageQuery'].includes(k))) will = [after, sec({ ...s, ...o.patch }, o.n - 2)];
      if ('notes' in o.patch) more.push([t('as.f.notes'), o.patch.notes || t('as.removed')]);
      if (o.patch.imageQuery) more.push([t('as.f.photo'), t('as.photoLater')]);
    }
  }
  const box = h('input', { type: 'checkbox', checked: on, onchange: (e) => { if (e.target.checked) plan.on.add(i); else plan.on.delete(i); redraw(o.op === 'design'); } });
  const fig = (label, p) => h('figure', {}, asstThumb(...p), h('figcaption', {}, label));
  return h('div', { class: 'as-row' + (on ? '' : ' off') + (o.op === 'delete' ? ' del' : '') },
    h('label', { class: 'as-check' }, box, h('span', {}, title)),
    h('div', { class: 'as-pair' }, was ? fig(t(will ? 'as.was' : o.op === 'delete' ? 'as.gone' : 'as.same'), was) : null, will ? fig(t(was ? 'as.will' : 'as.new'), will) : null),
    ...more.map(([k, v]) => h('p', { class: 'as-note' }, h('b', {}, k[0].toUpperCase() + k.slice(1) + ': '), v)));
}

async function openAssistant() {
  if (!doc || doc.kind === 'cards' || asstDlg) return;
  if (!(await window.api.hasKey())) { openSettings(); return toast(t('toast.needKey'), true); }
  if (!doc || asstDlg) return;
  histFlush();
  const target = doc, chat = chatOf(doc);
  if (chat.plan && chat.plan.snap !== histSnap()) chat.plan = null; // презентацию успели изменить руками
  const log = h('div', { class: 'as-log', role: 'log', 'aria-live': 'polite' }), chips = h('div', { class: 'chips as-chips' });
  const input = h('textarea', { rows: 2, class: 'as-input', placeholder: t('as.ph'), 'aria-label': t('as.ph') });
  const send = h('button', { class: 'btn primary', type: 'button' }), list = h('div', { class: 'as-list' });
  const side = h('h3', {}), foot = h('div', { class: 'as-foot' });
  const dlg = asstDlg = h('dialog', { class: 'as-dlg', 'aria-label': t('as.title') },
    h('section', { class: 'as-chat' }, h('h2', {}, t('as.title')), log, chips, h('div', { class: 'as-send' }, input, send), h('p', { class: 'hint' }, t('as.privacy'))),
    h('section', { class: 'as-side' }, h('div', { class: 'as-head' }, side, h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.close'))), list, foot));
  const alive = () => asstDlg === dlg && doc === target;

  const drawLog = () => {
    log.replaceChildren(h('div', { class: 'as-msg ai' }, t('as.hello')), ...chat.msgs.map((m) => h('div', { class: 'as-msg ' + (m.err ? 'ai err' : m.role) }, m.text,
      m.done ? h('div', { class: 'as-act' }, h('button', { class: 'btn small', type: 'button', disabled: m.undone, onclick: () => undo(m) }, t(m.undone ? 'as.undone' : 'as.undo'))) : null)),
    ...(chat.busy ? [h('div', { class: 'as-msg ai wait' }, t('as.wait'))] : []));
    log.scrollTop = log.scrollHeight;
    chips.replaceChildren(...(chat.msgs.length ? [] : ['short', 'notes', 'end', 'simple', 'design', 'en']).map((k) => h('button', { class: 'chip', type: 'button', onclick: () => ask(t('as.q.' + k)) }, t('as.q.' + k))));
    send.textContent = t(chat.busy ? 'as.stop' : 'as.send');
  };
  const drawSide = () => {
    const plan = chat.plan;
    if (plan) {
      side.textContent = t('as.changes', { n: plan.ops.length });
      const at = list.scrollTop;
      list.className = 'as-list';
      list.replaceChildren(...plan.ops.map((o, i) => asstRow(plan, o, i, drawSide)));
      list.scrollTop = at;
      foot.replaceChildren(h('button', { class: 'btn', type: 'button', onclick: reject }, t('as.reject')),
        h('button', { class: 'btn primary', type: 'button', disabled: !plan.on.size, onclick: accept }, plan.on.size === plan.ops.length ? t('as.acceptAll') : t('as.accept', { n: plan.on.size })));
      return;
    }
    side.textContent = t('as.deck');
    foot.replaceChildren(h('p', { class: 'hint' }, t('as.pick', { n: pv + 1 })));
    list.className = 'as-list as-deck';
    list.replaceChildren(...slideViews().map((v, i) => h('button', { class: 'as-slide' + (i === pv ? ' on' : ''), type: 'button', 'aria-pressed': String(i === pv), onclick: (e) => {
      gotoSlide(i);
      list.querySelectorAll('.as-slide').forEach((b) => { const me = b === e.currentTarget; b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); });
      foot.replaceChildren(h('p', { class: 'hint' }, t('as.pick', { n: pv + 1 }))); input.focus();
    } }, asstThumb(doc, v), h('span', {}, i + 1))));
  };
  const draw = () => { if (alive()) { drawLog(); drawSide(); } };

  async function ask(text) {
    text = String(text || '').trim();
    if (!text || chat.busy) return;
    input.value = '';
    const history = chat.msgs.filter((m) => !m.err).slice(-6).map((m) => ({ role: m.role, text: m.text, state: m.done ? (m.undone ? 'undone' : 'applied') : m.role === 'ai' && m.ops ? (chat.plan && chat.plan.msg === m ? 'waiting' : 'rejected') : '', ops: chat.plan && chat.plan.msg === m ? m.ops : undefined }));
    chat.msgs.push({ role: 'user', text });
    const run = chat.busy = ++asstRun, snap = histSnap(); draw();
    try {
      const r = await window.api.assist({
        request: text, history, deck: DECKOPS.brief(target), current: pv + 1, level: LEVELS_AI[S.level] || LEVELS_AI[0],
        designs: asstDesigns().map((d) => ({ id: d.id, name: d.name.en, dark: !!d.dark })),
      });
      if (chat.busy !== run) return; // остановили
      if (doc !== target || histSnap() !== snap) { chat.msgs.push({ role: 'ai', err: true, text: t('as.stale') }); return; }
      const n = DECKOPS.normalize(target, r.ops, { designs: asstDesigns().map((d) => d.id), cut: r.cut, layouts: (s) => DESIGNS.availableLayouts(s) });
      const msg = { role: 'ai', text: [r.reply || t(n.ops.length ? 'as.ready' : 'as.nothing'), r.partial ? t('as.partial') : '', n.skipped ? t('as.skipped', { n: n.skipped }) : ''].filter(Boolean).join('\n\n') };
      if (n.ops.length) { msg.ops = r.ops; chat.plan = { msg, snap, ops: n.ops, on: new Set(n.ops.map((_, i) => i)) }; }
      chat.msgs.push(msg);
    } catch (e) {
      if (chat.busy === run) chat.msgs.push({ role: 'ai', err: true, text: cleanErr(e) });
    } finally {
      if (chat.busy === run) { chat.busy = 0; draw(); if (alive()) input.focus(); }
    }
  }
  function reject() { chat.plan = null; chat.msgs.push({ role: 'ai', text: t('as.rejected') }); draw(); input.focus(); }

  async function accept() {
    const plan = chat.plan; if (!plan) return;
    histFlush(); const before = histSnap();
    const r = DECKOPS.build(doc, plan.ops.filter((_, i) => plan.on.has(i))), cur = doc.sections[selected];
    const curAt = pv >= 1 && pv <= doc.sections.length ? plan.ops.find((o) => o.op === 'edit' && o.n === pv + 1) : null;
    doc.title = r.title; doc.subtitle = r.subtitle; doc.design = r.design; doc.sections = r.sections;
    if (r.facts) { doc.aiMade = true; doc.factsDismissed = false; }
    // остаёмся на том же слайде, даже если его передвинули
    const at = r.sections.findIndex((s) => s === cur || (curAt && s.heading === (curAt.patch.heading || cur?.heading)));
    if (at >= 0 && pv > 0) { selected = at; pv = at + 1; }
    const m = { role: 'ai', done: true, text: t('as.done', { n: plan.on.size }), before };
    chat.plan = null; chat.msgs.push(m);
    changed(); histFlush(); m.after = histSnap();
    $('docTitle').value = doc.title || ''; syncDesignPanel(); renderMaterial(); renderCards(); draw(); input.focus();
    if (!r.photos.length) return;
    let clean = false;
    const n = await autoFillImages({ silent: true, only: r.photos, onApply: () => { histFlush(); clean = histSnap() === m.after; } });
    if (doc !== target) return;
    histFlush(); if (clean) m.after = histSnap();
    if (!m.undone) { m.text += '\n' + t(n ? 'as.photos' : 'as.noPhotos', { n }); draw(); }
  }
  function undo(m) {
    histFlush();
    const i = hist.lastIndexOf(m.before);
    if (histSnap() !== m.after || i < 0) { chat.msgs.push({ role: 'ai', err: true, text: t('as.undoLater') }); draw(); return input.focus(); } // после правки что-то меняли: чужую работу не трогаем
    histGo(i); m.undone = true; draw(); input.focus();
  }

  send.addEventListener('click', () => { if (chat.busy) { chat.busy = 0; chat.msgs.push({ role: 'ai', text: t('as.stopped') }); draw(); input.focus(); } else ask(input.value); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); } });
  dlg.addEventListener('close', () => { dlg.remove(); if (asstDlg === dlg) asstDlg = null; });
  document.body.append(dlg); dlg.showModal(); draw(); input.focus();
}
$('asstBtn').addEventListener('click', openAssistant);
