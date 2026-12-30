/* Дополнительные возможности: превращение проекта, источники, вопросы к защите, повторение,
 * озвучка заметок, импорт PowerPoint, PNG, резервная копия, подсказки. Загружается после renderer.js. */

// ---------- Окно с действиями ----------
function actionDialog(title, body, ...buttons) {
  const dlg = h('dialog', { class: 'info-dlg' },
    h('h3', {}, title), h('div', { class: 'info-body' }, body),
    h('div', { class: 'info-foot' }, ...buttons, h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.close'))));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
  return dlg;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('x2.copied')); }
  catch (e) { fail(e); }
}

// ---------- Превратить в… (всегда копия, оригинал не меняется) ----------
function splitForSlides(sections) {
  const out = [];
  for (const s of sections) {
    const b = s.bullets || [];
    if (b.length <= 4) { out.push(s); continue; }
    for (let i = 0; i < b.length; i += 4) {
      out.push({ ...s, heading: i ? `${s.heading} (${i / 4 + 1})` : s.heading, bullets: b.slice(i, i + 4), layout: '', place: undefined, extra: i ? undefined : s.extra, image: i ? null : s.image, stats: i ? [] : s.stats, chart: i ? null : s.chart, notes: i ? '' : s.notes });
    }
  }
  return out;
}
function sectionsFromCards(cards) {
  const out = [], flat = (x) => String(x || '').replace(/\s*\n\s*[•-]?\s*/g, '; ').trim();
  for (let i = 0; i < cards.length; i += 4) {
    out.push({ heading: cards.length > 4 ? `${doc.title} (${i / 4 + 1})` : doc.title, image: null, bullets: cards.slice(i, i + 4).map((c) => `${flat(c.q)} — ${flat(c.a)}`) });
  }
  return out;
}
async function convertTo(kind) {
  if (!doc) return;
  if (doc.kind === kind) return toast(t('cv.same'));
  const copy = JSON.parse(JSON.stringify(doc));
  delete copy.id; delete copy.exam;
  copy.kind = kind;
  // прежнюю приписку вида «(карточки)» убираем, чтобы они не накапливались
  const marks = ['notes', 'slides', 'cards'].map((k) => `(${t('kind.' + k).toLowerCase()})`);
  let base = doc.title || t('hub.untitled');
  for (const m of marks) base = base.split(' ' + m).join('');
  copy.title = `${base} (${t('kind.' + kind).toLowerCase()})`;
  if (kind === 'cards') {
    if (!copy.cards.length) copy.cards = cardsFromNotes();
    if (!copy.cards.length) return toast(t('c.noneFound'), true);
  } else {
    if (!copy.sections.length) copy.sections = sectionsFromCards(copy.cards);
    if (!copy.sections.length) return toast(t('toast.noSections'), true);
    if (kind === 'slides') copy.sections = splitForSlides(copy.sections);
  }
  if (!(await saveNow())) return; // оригинал не записан: не уходим от него
  doc = copy;
  await saveNow();
  openEditor(kind === 'cards' ? 'cards' : 'material');
  toast(t('cv.done'));
}

// ---------- Слайд «Источники» ----------
function collectSources() {
  const out = new Set();
  const addImg = (im) => {
    const credit = im && String(im.credit || '').trim();
    if (credit) out.add(im.title && !credit.includes(im.title) ? `${String(im.title).slice(0, 80)} (${credit})` : credit);
  };
  addImg(doc.cover); addImg(doc.background);
  for (const e of Object.values(doc.extra || {}).flat()) addImg(e.img);
  for (const s of doc.sections) {
    if (s.sources) continue;
    addImg(s.image); for (const e of s.extra || []) addImg(e.img);
    const txt = [s.heading, ...(s.bullets || []), s.notes].join(' ');
    for (const m of txt.match(/https?:\/\/[^\s<>"«»]+/g) || []) out.add(m.replace(/[.,;:!?)\]]+$/, ''));
  }
  return [...out];
}
function addSources() {
  const list = collectSources();
  if (!list.length) return toast(t('src.none'), true);
  doc.sections = doc.sections.filter((s) => !s.sources);
  for (let i = 0; i < list.length; i += 6) {
    doc.sections.push({ heading: t('src.title') + (list.length > 6 ? ` (${i / 6 + 1})` : ''), bullets: list.slice(i, i + 6), image: null, layout: 'list', sources: true });
  }
  selected = doc.sections.length - 1; pv = selected + 1;
  changed(); renderMaterial();
  toast(t('src.done', { n: list.length }));
}

// ---------- Вопросы к защите (ИИ) ----------
async function openDefense() {
  if (!doc || !doc.sections.some((s) => (s.bullets || []).length)) return toast(t('c.needMaterial'), true);
  if (!(await window.api.hasKey())) { openSettings(); return toast(t('toast.needKey'), true); }
  const body = h('div', {}, h('p', { class: 'hint' }, t('def.making')));
  let list = [];
  const copyBtn = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => copyText(list.map((x, i) => `${i + 1}. ${x.q}\n${x.a}`).join('\n\n')) }, t('x2.copy'));
  const cardsBtn = h('button', {
    class: 'btn primary', type: 'button', disabled: true,
    onclick: () => { doc.cards.push(...list.map((x) => ({ q: x.q, a: x.a }))); changed(); renderCards(); cardsBtn.disabled = true; toast(t('c.added', { n: list.length })); },
  }, t('def.toCards'));
  const dlg = actionDialog(t('def.title'), body, copyBtn, cardsBtn);
  try {
    const r = await window.api.defense({ doc: { title: doc.title, sections: doc.sections }, level: LEVELS_AI[S.level] || LEVELS_AI[0] });
    if (!dlg.open) return;
    list = r.questions;
    body.replaceChildren(h('p', { class: 'hint' }, t('def.hint')),
      ...list.map((x, i) => h('div', { class: 'chk-row' }, h('div', { class: 'chk-head' }, `${i + 1}. ${x.q}`), h('p', { class: 'def-a' }, x.a))));
    copyBtn.disabled = cardsBtn.disabled = false;
  } catch (e) { body.replaceChildren(h('p', { class: 'status err' }, cleanErr(e))); }
}

// ---------- Подсказка про длину доклада (в окне «Проверка») ----------
function talkRow() {
  if (!doc || doc.kind !== 'slides') return null;
  const n = slideViews().length;
  const spoken = doc.sections.reduce((a, s) => a + words(s.notes), 0) / 130;
  const out = h('p', { class: 'hint' });
  const inp = h('input', { type: 'number', min: 1, max: 120, value: doc.minutes || '', class: 'talk-min' });
  const upd = () => {
    const m = Number(inp.value);
    if (!(m >= 1)) { out.textContent = t('talk.ask'); return; }
    const key = n > m * 1.3 + 2 ? 'talk.many' : n < m * 0.5 ? 'talk.few' : 'talk.ok';
    out.textContent = t(key, { m, n, k: Math.max(3, Math.round(m + 2)) }) + (spoken >= 0.5 ? ' ' + t('talk.notes', { x: spoken.toFixed(1) }) : '');
  };
  inp.addEventListener('input', () => { doc.minutes = Math.max(0, Math.min(120, Number(inp.value) || 0)); changed(); upd(); });
  upd();
  return h('div', { class: 'talk-box' }, h('label', {}, h('span', {}, t('talk.label')), inp), out);
}

// ---------- Повторение по расписанию ----------
const SRS_DAYS = [1, 3, 7, 14, 30, 60];
function dayKey(add = 0) {
  const d = new Date(); d.setDate(d.getDate() + add);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const dueCards = () => (doc ? doc.cards.filter((c) => (c.q || c.a) && (!c.due || c.due <= dayKey())) : []);
// Карточка, на которую ответили «не знаю», в этот день уровень не получает, даже если угадана при повторе
function srsRecord(card, knows, d = doc) {
  const today = dayKey(), counts = card.missed !== today && (!knows || !card.due || card.due <= today);
  if (d.exam && card.t && counts) EXAM.record(d.exam, card.t, knows);
  if (!knows) { card.box = 0; card.due = today; card.missed = today; }
  else if (card.missed === today) { card.due = dayKey(1); }
  else if (!card.due || card.due <= today) {
    const box = Math.min(SRS_DAYS.length, (card.box || 0) + 1);
    card.box = box; card.due = dayKey(SRS_DAYS[box - 1]);
  }
  if (d.exam) EXAM.capDue(card, d.exam.date, today);
  if (d === doc) { changed(); updateDueBtn(); } else saveLater(d);
}
function updateDueBtn() { $('cToday').textContent = `${t('srs.today')} (${dueCards().length})`; }
$('cToday').addEventListener('click', () => {
  const list = dueCards();
  if (!list.length) return toast(t(doc.cards.length ? 'srs.nothing' : 'c.addFirst'));
  startStudy(list);
});

// «Повторить сегодня» на главном экране: карточки из всех проектов, у которых подошёл срок.
// Новые карточки, которые ещё ни разу не учили, сюда не входят: их сотни, и повторять в них нечего
function renderDue() {
  const today = dayKey(), days = projectsCache.flatMap((p) => p.due), n = days.filter((d) => d <= today).length;
  $('dueBar').classList.toggle('hidden', !days.length);
  $('dueBar').classList.toggle('done', !n);
  $('dueNum').textContent = n;
  $('dueTitle').textContent = t(n ? 'due.title' : 'due.done');
  if (n) $('dueSub').textContent = t('due.count', { n, p: projectsCache.filter((p) => p.due.some((d) => d <= today)).length });
  else if (days.length) {
    const next = days.reduce((a, b) => (b < a ? b : a));
    $('dueSub').textContent = t('due.later', { date: examDay(next, { day: 'numeric', month: 'long' }), n: days.filter((d) => d === next).length });
  }
}
$('dueStart').addEventListener('click', async () => {
  const today = dayKey(), own = new Map();
  // deck ставим до чтения: ответ ИИ, пришедший в это время, должен попасть и в уже прочитанную копию (landIn)
  const mine = deck = { own, queue: [], i: 0 };
  const cancel = () => { if (deck === mine) deck = null; };
  let bad = null;
  $('dueStart').disabled = true;
  try {
    for (const p of projectsCache.filter((x) => x.due.some((d) => d <= today))) {
      let d;
      try { d = await window.api.loadProject(p.id); } catch (e) { bad = e; continue; } // остальные проекты повторить можно
      for (const c of d.cards || []) if ((c.q || c.a) && EXAM.isDay(c.due) && c.due <= today) own.set(c, d);
    }
    if (doc) return cancel(); // пока читали, открыли проект
    if (own.size) startStudy([...own.keys()], own); else { cancel(); renderHub(); if (bad) fail(bad, t('toast.openFail')); }
  } catch (e) { cancel(); fail(e, t('toast.openFail')); } finally { $('dueStart').disabled = false; }
});

// ---------- Anki ----------
async function exportAnki() {
  const cell = (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
  const rows = doc.cards.filter((c) => c.q || c.a).map((c) => `${cell(c.q)}\t${cell(c.a)}`);
  if (!rows.length) return toast(t('c.addFirst'), true);
  try {
    const p = await window.api.saveText({ name: (doc.title || 'Slide-Mind') + ' Anki', text: ['#separator:tab', '#html:true', ...rows].join('\n') + '\n' });
    if (p) toast(t('toast.exported') + p);
  } catch (e) { fail(e, t('toast.saveFail')); }
}

// ---------- Озвучка заметок голосом Windows ----------
let speaking = null; // кнопка, которая сейчас читает
const synth = window.speechSynthesis;
synth?.getVoices();
function stopSpeak() {
  synth?.cancel();
  if (speaking) { speaking.textContent = t('tts.listen'); speaking = null; }
}
function speakButton(getText) {
  const btn = h('button', {
    class: 'btn small', type: 'button',
    onclick: (e) => {
      e.stopPropagation();
      if (speaking === btn) return stopSpeak();
      stopSpeak();
      const text = String(getText() || '').trim();
      if (!text) return toast(t('tts.empty'), true);
      if (!synth) return toast(t('tts.noVoice'), true);
      const lang = /[а-яё]/i.test(text) ? 'ru' : /[ăâîșțşţ]/i.test(text) ? 'ro' : S.lang === 'ro' ? 'ro' : 'en';
      const voices = synth.getVoices();
      const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
      if (voices.length && !voice) return toast(t('tts.noVoice'), true);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : lang;
      if (voice) u.voice = voice;
      u.onend = u.onerror = () => { if (speaking === btn) stopSpeak(); };
      speaking = btn; btn.textContent = t('tts.stop');
      synth.speak(u);
    },
  }, t('tts.listen'));
  return btn;
}

// ---------- Мой шаблон в один клик: текущее оформление + шрифты ----------
async function saveMyTemplate() {
  const mine = S.customDesigns || [];
  if (mine.length >= 12) return toast(t('ct.max'), true);
  const cur = DESIGNS.byId(doc.design);
  if (isPack(cur)) return toast(t('my.pack'));
  const orig = cur.custom ? mine.find((x) => x.id === cur.id) : null;
  const fHead = doc.fontHead || (orig && orig.fHead) || '', fBody = doc.fontBody || (orig && orig.fBody) || '';
  const id = 'c-' + Date.now().toString(36);
  const name = `${t('my.name')} ${mine.length + 1}`;
  const item = orig ? { ...orig, id, name, fHead, fBody } : { id, name, base: cur.id, fHead, fBody };
  await persistSettings({ customDesigns: [...mine, item] });
  doc.design = id; changed(); syncDesignPanel(); renderPreview(); renderCards();
  toast(t('my.saved', { name }));
}

// ---------- Открыть PowerPoint ----------
$('pptxBtn').addEventListener('click', async () => {
  try {
    const r = await window.api.importPptx();
    if (!r) return;
    const next = makeDoc('slides', 'none', r.title || r.fileName, null);
    next.subtitle = r.subtitle || '';
    next.thanks = r.thanks;
    const pic = async (src) => {
      if (!src) return null;
      try { const d = await measureImage(src); return { src, w: d.w, h: d.h, credit: '' }; } catch { return null; }
    };
    next.cover = await pic(r.cover);
    next.sections = [];
    for (const s of r.sections) next.sections.push({ heading: s.heading, bullets: s.bullets, notes: s.notes, image: await pic(s.image) });
    doc = next;
    await saveNow();
    openEditor('material');
    toast(t(r.cut ? 'imp.cut' : 'imp.done', { n: r.sections.length + 1 }));
  } catch (e) { fail(t('imp.fail')); }
});

// ---------- Слайды картинками ----------
async function exportPng() {
  if (!doc.sections.length) return toast(t('toast.noSections'), true);
  let stage = null;
  try {
    const dir = await window.api.pngPick(doc.title);
    if (!dir) return;
    const box = h('div', { class: 'png-box' });
    stage = h('div', { class: 'png-stage' }, box);
    document.body.append(stage);
    document.documentElement.style.overflow = 'hidden'; // иначе на снимке видна полоса прокрутки
    box.style.width = Math.floor(Math.min(window.innerWidth, window.innerHeight * 16 / 9)) + 'px';
    const vs = slideViews();
    const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      const slide = buildSlide(doc.design, fullView(v));
      box.replaceChildren(slide);
      await setSlideBg(slide, doc.design, bgFor(v) || doc.background, 1920, 1080, bgKind(v), v.idx || 0);
      // ждём картинки, шрифты и фон, иначе на снимке будет пустое место
      const bg = slide.style.backgroundImage.slice(5, -2);
      await Promise.all([...slide.querySelectorAll('img'), Object.assign(new Image(), { src: bg })].map((im) => im.decode().catch(() => {})));
      await document.fonts.ready;
      await nextFrame();
      await new Promise((r) => setTimeout(r, 120));
      const b = slide.getBoundingClientRect();
      await window.api.pngShot({ rect: { x: b.x, y: b.y, width: b.width, height: b.height }, index: i + 1 });
    }
    toast(t('toast.exported') + dir);
  } catch (e) { fail(e, t('toast.saveFail')); }
  finally { stage?.remove(); document.documentElement.style.overflow = ''; }
}

// ---------- Резервная копия ----------
$('sBackup').addEventListener('click', async () => {
  try {
    const r = await window.api.backupExport();
    if (r && r.broken) infoDialog(t('bk.save'), h('p', {}, t('bk.saved', { n: r.n })), h('p', {}, t('bk.missed', { n: r.broken })));
    else if (r) toast(t('bk.saved', { n: r.n }));
  } catch (e) { fail(e, t('toast.saveFail')); }
});
$('sRestore').addEventListener('click', async () => {
  try {
    const r = await window.api.backupImport();
    if (!r) return;
    S.customDesigns = r.customDesigns; S.templates = r.templates;
    registerAll(); buildStaticSelects();
    $('settingsDialog').close();
    const done = t('bk.restored', { n: r.added + r.copies, s: r.skipped });
    if (r.bad) infoDialog(t('bk.restore'), h('p', {}, done), h('p', {}, t('bk.skipped', { n: r.bad }))); else toast(done);
    refreshCurrentView();
  } catch { fail(t('bk.bad')); }
});

// ---------- Корзина ----------
$('brokenOpen').addEventListener('click', () => window.api.openProjectsFolder());
$('trashBtn').addEventListener('click', async () => {
  const box = h('div', { class: 'trash-list' });
  const act = (f) => async () => { try { await f(); } catch (e) { fail(e); } await draw().catch(fail); };
  const row = (p) => {
    const name = p.title || t('hub.untitled');
    return h('div', { class: 'trash-row' },
      h('div', { class: 'trash-name' }, h('b', { title: name }, name),
        h('span', {}, t('trash.when', { date: new Date(p.deleted).toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang), n: p.left }))),
      h('button', { class: 'btn small', type: 'button', onclick: act(async () => {
        const r = await window.api.trashRestore(p.name);
        toast(t(r.copy ? 'trash.restoredCopy' : 'trash.restored')); renderHub();
      }) }, t('trash.restore')),
      h('button', { class: 'btn small danger', type: 'button', onclick: act(async () => {
        if (await askYes(t('trash.confirm', { name }), t('trash.remove'))) await window.api.trashRemove(p.name);
      }) }, t('trash.remove')));
  };
  const draw = async () => {
    const list = await window.api.trashList();
    box.replaceChildren(...(list.length ? list.map(row) : [h('p', {}, t('trash.empty'))]));
  };
  try { await draw(); infoDialog(t('trash.title'), h('p', { class: 'hint' }, t('trash.hint')), box); } catch (e) { fail(e); }
});

// ---------- Подсказки при первом запуске ----------
const TIPS = { hub: [['.starts', 'tip.topic'], ['#hubCatalog', 'tip.tpl']], editor: [['#exportMenu summary', 'tip.export']] };
let tipEl = null;
function hideTip() { tipEl?.remove(); tipEl = null; }
const tipsSeen = () => { try { return JSON.parse(localStorage.getItem('sm-tips')) || {}; } catch { return {}; } };
const markTips = (keys) => { try { localStorage.setItem('sm-tips', JSON.stringify({ ...tipsSeen(), ...Object.fromEntries(keys.map((k) => [k, true])) })); } catch { /* ok */ } };
function showTips(where, i = 0) {
  hideTip();
  let welcomed = false;
  try { welcomed = localStorage.getItem('sm-welcomed') === '1'; } catch { /* ok */ }
  if (!welcomed || tipsSeen()[where] || document.querySelector('dialog[open]')) return;
  const step = TIPS[where][i];
  const target = step && document.querySelector(step[0]);
  if (!target) return markTips([where]);
  target.scrollIntoView({ block: 'nearest' });
  const last = i === TIPS[where].length - 1;
  tipEl = h('div', { class: 'tip', role: 'status' }, h('p', {}, t(step[1])),
    h('div', { class: 'tip-row' },
      h('button', { class: 'btn small', type: 'button', onclick: () => { if (last) { hideTip(); markTips([where]); } else showTips(where, i + 1); } }, t('tip.ok')),
      h('button', { class: 'btn small ghost', type: 'button', onclick: () => { hideTip(); markTips(Object.keys(TIPS)); } }, t('tip.skip'))));
  document.body.append(tipEl);
  const r = target.getBoundingClientRect(), w = tipEl.offsetWidth, hh = tipEl.offsetHeight;
  tipEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + 'px';
  tipEl.style.top = (r.bottom + 10 + hh < window.innerHeight ? r.bottom + 10 : Math.max(8, r.top - hh - 10)) + 'px';
}

// ---------- Меню «Ещё» и кнопки ----------
for (const b of document.querySelectorAll('#moreMenu [data-act]')) {
  b.addEventListener('click', () => {
    $('moreMenu').open = false;
    const [act, arg] = b.dataset.act.split(':');
    if (act === 'to') convertTo(arg);
    else if (act === 'sources') addSources();
    else openDefense();
  });
}
$('dpSaveTpl').addEventListener('click', saveMyTemplate);
$('dpMade').addEventListener('change', (e) => { doc.madeWith = e.target.checked; changed(); renderPreview(); });
$('backBtn').addEventListener('click', stopSpeak);

// ---------- Запуск (после того как все функции объявлены) ----------
init();
setTimeout(checkForUpdate, 4000);
