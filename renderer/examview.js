/* Экран подготовки к экзамену: новый экзамен из файла, план по дням, слабые темы, тест.
 * Расчёты в exam.js. Загружается после extras.js. */

const examDay = (day, o = { weekday: 'short', day: 'numeric', month: 'long' }) => new Date(day + 'T12:00:00').toLocaleDateString(S.lang === 'en' ? 'en-GB' : S.lang, o);
const examLeft = (date) => { const n = EXAM.daysTo(dayKey(), date); return n < 0 ? t('xm.past') : n === 0 ? t('xm.today') : n === 1 ? t('xm.tomorrow') : t('xm.left', { n }); };
const examTopic = (id) => doc.sections.find((s) => s.xid === id);
const examParts = (text) => EXAM.countParts(text, EXAM.partSize(S.provider));

// ---------- Разбор текста по частям ----------
/* Обрабатывает d.exam.rest часть за частью и сразу складывает готовое в проект.
 * Неразобранный остаток не теряется: после ошибки или остановки можно продолжить. stop.now прерывает ожидание */
async function examRead(d, stop, status) {
  const total = examParts(d.exam.rest), sum = { topics: 0, cards: 0, questions: 0 }, subj = subjectById(d.subject);
  const halt = new Promise((r) => { stop.now = () => { stop.on = true; r(null); }; });
  for (let k = 1; d.exam.rest && !stop.on; k++) {
    status(t('xm.reading', { i: k, n: total }));
    const [part, rest] = EXAM.take(d.exam.rest, EXAM.partSize(S.provider));
    const ask = window.api.exam({ text: part, title: d.title, known: EXAM.topicsOf(d).map((s) => s.heading), level: LEVELS_AI[S.level] || LEVELS_AI[0], hint: subj.hint, subjectName: subj.id === 'none' ? '' : subj.name.en });
    ask.catch(() => {}); // если остановили, поздняя ошибка уже не важна
    const r = await Promise.race([ask, halt]);
    if (!r || stop.on) break;
    const add = EXAM.merge(d, EXAM.normalize(r));
    for (const x in sum) sum[x] += add[x];
    if (r.partial) d.exam.cut = true;
    d.exam.rest = rest; d.aiMade = true;
  }
  return sum;
}

// Без ИИ: темы из заголовков и абзацев, карточки и вопросы из строк «Термин — определение»
function examLocal(d) {
  const secs = splitTextToSections(d.exam.rest); if (!secs.length) return 0;
  const topics = secs.map((s) => ({ name: s.heading, points: s.bullets, cards: s.bullets.map((b) => DESIGNS.parseItem(b)).filter((i) => i.d).map((i) => ({ q: i.t, a: i.d })), questions: [] }));
  EXAM.merge(d, topics.filter((x) => x.name));
  d.exam.quiz.push(...EXAM.localQuiz(d.cards)); d.exam.rest = '';
  return EXAM.topicsOf(d).length;
}

function openExamDialog() {
  let file = '', stop = null;
  const name = h('input', { type: 'text', placeholder: t('xm.namePh'), maxlength: 120 }), date = h('input', { type: 'date', min: dayKey(), max: '2099-12-31' });
  const text = h('textarea', { rows: 7, placeholder: t('xm.textPh') }), info = h('p', { class: 'hint' }), status = h('p', { class: 'status', role: 'status' });
  const say = (s, bad) => { status.textContent = s; status.className = 'status' + (bad ? ' err' : ''); };
  const upd = () => { const s = text.value.trim(); info.textContent = s ? t('xm.size', { n: s.length.toLocaleString(S.lang), k: examParts(s) }) : t('xm.privacy'); };
  text.addEventListener('input', upd);
  // поле даты показывает числа в порядке, заданном в Windows: рядом пишем дату словами
  const dateName = h('span', {}, t('xm.date'));
  date.addEventListener('input', () => { dateName.textContent = t('xm.date') + (EXAM.isDay(date.value) ? ': ' + examDay(date.value, { day: 'numeric', month: 'long', year: 'numeric' }) : ''); });
  const pick = h('button', { class: 'btn', type: 'button', onclick: async () => {
    try {
      const f = await window.api.readTextFile({ exam: true }); if (!f) return;
      if (f.text.replace(/\s/g, '').length < 200) return say(t('xm.noText'), true);
      text.value = f.text; file = f.name; upd();
      if (!name.value.trim()) name.value = f.name.replace(/\.[^.]+$/, '');
      say(t('nd.fileLoaded', { name: f.name }) + (f.cut ? ' ' + t('xm.fileCut') : ''));
    } catch { say(t('nd.fileFail'), true); }
  } }, t('xm.file'));
  const start = () => {
    if (text.value.trim().length < 200) { say(t('xm.needText'), true); return null; }
    if (!EXAM.isDay(date.value) || date.value < dayKey()) { say(t('xm.needDate'), true); date.focus(); return null; }
    const d = makeDoc('cards', 'none', name.value.trim() || t('xm.title'), S.defaultDesign);
    d.exam = { date: date.value, start: dayKey(), file, rest: text.value.trim(), done: {}, res: {}, quiz: [] };
    return d;
  };
  const open = async (d) => { doc = d; await saveNow(); dlg.close(); openEditor(); };
  const busy = (on) => { for (const e of [name, date, text, pick, plain, go]) e.disabled = on; no.textContent = t(on ? 'as.stop' : 'common.cancel'); };
  const plain = h('button', { class: 'btn', type: 'button', onclick: async () => { const d = start(); if (!d) return; if (!examLocal(d)) return say(t('xm.nothing'), true); await open(d); } }, t('xm.plain'));
  const go = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
    const d = start(); if (!d) return;
    if (!(await window.api.hasKey())) return say(t('xm.noKey'), true);
    stop = {}; busy(true); let err = null, sum = null;
    try { sum = await examRead(d, stop, say); } catch (e) { err = e; }
    const stopped = stop.on; stop = null; busy(false);
    if (!EXAM.topicsOf(d).length) return dlg.isConnected && say(err ? cleanErr(err) : stopped ? t('xm.stopped') : t('xm.nothing'), !stopped || !!err);
    await open(d);
    if (err) toast(t('xm.partial') + ' ' + cleanErr(err), true); else if (sum && !stopped) toast(t('xm.added', sum));
  } }, t('xm.make'));
  const no = h('button', { class: 'btn ghost', type: 'button', onclick: () => (stop ? stop.now() : dlg.close()) }, t('common.cancel'));
  const dlg = h('dialog', { class: 'wide xm-new' }, h('h2', {}, t('xm.new')),
    h('div', { class: 'row' }, h('label', {}, h('span', {}, t('xm.name')), name), h('label', {}, dateName, date)),
    h('div', { class: 'xm-src' }, pick, h('span', { class: 'hint' }, t('xm.formats'))), text, info, status,
    h('div', { class: 'dialog-actions' }, no, plain, go));
  dlg.addEventListener('cancel', (e) => { if (stop) { e.preventDefault(); stop.now(); } });
  dlg.addEventListener('close', () => { stop?.now(); dlg.remove(); });
  document.body.append(dlg); upd(); dlg.showModal();
}
$('examNew').addEventListener('click', openExamDialog);

// Дочитать остаток файла
async function examContinue() {
  if (!(await window.api.hasKey())) { openSettings(); return toast(t('toast.needKey'), true); }
  const d = doc, stop = {}, status = h('p', { class: 'status', role: 'status' });
  const dlg = h('dialog', { class: 'info-dlg' }, h('h3', {}, t('xm.more')), status, h('div', { class: 'info-foot' }, h('button', { class: 'btn', type: 'button', onclick: () => stop.now() }, t('as.stop'))));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); stop.now(); });
  document.body.append(dlg); dlg.showModal();
  let sum = null, err = null;
  try { sum = await examRead(d, stop, (s) => { status.textContent = s; }); } catch (e) { err = e; }
  dlg.close(); dlg.remove(); changed(); renderMaterial(); renderCards(); renderExam();
  if (err) toast(cleanErr(err), true); else if (sum.topics + sum.cards + sum.questions) toast(t('xm.added', sum));
}

// ---------- Тест ----------
function openExamQuiz(topics, title) {
  const qs = EXAM.pickQuiz(doc, topics, 10).map((q) => { const order = EXAM.shuffle(q.options.map((_, i) => i)); return { src: q, t: q.t, q: q.q, explain: q.explain, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) }; });
  if (!qs.length) return toast(t('xm.noQuiz'), true);
  const body = h('div'), dlg = h('dialog', { class: 'wide quiz' }, h('h2', {}, title || t('quiz.btn')), body), miss = new Map();
  dlg.addEventListener('close', () => { dlg.remove(); renderExam(); });
  document.body.append(dlg);
  quizRun(body, qs, {
    close: () => dlg.close(), again: () => { dlg.close(); openExamQuiz(topics, title); },
    answer: (q, right) => { q.src.last = right ? 1 : 0; q.src.seen = (q.src.seen || 0) + 1; EXAM.record(doc.exam, q.t, right); if (!right) miss.set(q.t, (miss.get(q.t) || 0) + 1); changed(); },
    done: () => {
      // тест по одной теме не засчитываем за тест дня, если тем в плане больше
      const day = EXAM.plan(doc, dayKey()).days[0];
      if (!topics || (day && day.kind === 'learn' && day.learn.length && day.learn.every((id) => topics.includes(id)))) doc.exam.tested = dayKey();
      changed();
      if (!miss.size) return h('p', {}, t('xm.noMiss'));
      return h('div', {}, h('p', {}, t('xm.misses')), ...[...miss].filter(([id]) => examTopic(id)).map(([id, n]) => h('div', { class: 'xm-row' }, h('span', { class: 'xm-name' }, examTopic(id).heading), h('span', { class: 'hint' }, t('xm.errors', { n })), h('button', { class: 'btn small', type: 'button', onclick: () => { dlg.close(); openTopic(id); } }, t('xm.open')))));
    },
  });
  dlg.showModal();
}

// ---------- Тема ----------
function openTopic(id) {
  const s = examTopic(id); if (!s) return;
  const cards = doc.cards.filter((c) => c.t === id && (c.q || c.a)), n = doc.exam.quiz.filter((q) => q.t === id).length;
  const dlg = h('dialog', { class: 'info-dlg xm-topic' });
  const later = (f) => () => { dlg.close(); f(); };
  const more = h('button', { class: 'btn', type: 'button', onclick: async () => {
    if (!(await window.api.hasKey())) { dlg.close(); openSettings(); return toast(t('toast.needKey'), true); }
    const d = doc; more.disabled = true; more.textContent = t('quiz.making');
    try {
      const r = await window.api.quiz({ doc: { title: d.title, sections: [{ heading: s.heading, bullets: [...s.bullets, ...cards.map((c) => `${c.q} — ${c.a}`)] }] }, count: 6, level: LEVELS_AI[S.level] || LEVELS_AI[0] });
      let add = [];
      const where = await landIn(d, (p) => {
        const have = new Set(p.exam.quiz.map((q) => EXAM.norm(q.q)));
        add = r.questions.filter((q) => !have.has(EXAM.norm(q.q))).map((q) => ({ q: q.q, options: q.options, correct: q.correct, explain: q.explain, t: id }));
        p.exam.quiz.push(...add);
      }, renderExam);
      landToast(where, t('xm.moreDone', { n: add.length }), d);
      if (dlg.isConnected) { dlg.close(); if (doc === d) openTopic(id); }
    } catch (e) { more.disabled = false; more.textContent = t('xm.moreQuiz'); toast(cleanErr(e), true); }
  } }, t('xm.moreQuiz'));
  const done = !!doc.exam.done[id];
  dlg.append(h('h3', {}, s.heading), h('div', { class: 'info-body' }, h('ul', { class: 'xm-points' }, ...(s.bullets || []).map((b) => h('li', {}, b)))),
    h('div', { class: 'xm-acts' },
      cards.length ? h('button', { class: 'btn', type: 'button', onclick: later(() => startStudy(cards)) }, `${t('kind.cards')} (${cards.length})`) : null,
      n ? h('button', { class: 'btn', type: 'button', onclick: later(() => openExamQuiz([id], s.heading)) }, `${t('quiz.btn')} (${Math.min(10, n)})`) : null, more),
    h('div', { class: 'info-foot' },
      h('button', { class: 'btn' + (done ? '' : ' primary'), type: 'button', onclick: later(() => { if (done) delete doc.exam.done[id]; else doc.exam.done[id] = dayKey(); changed(); renderExam(); }) }, t(done ? 'xm.undone' : 'xm.done')),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.close'))));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
}

// ---------- Экран ----------
function renderExam() {
  const box = $('panel-exam'); if (!doc || !doc.exam) return box.replaceChildren();
  const ex = doc.exam, today = dayKey(), all = EXAM.topicsOf(doc), p = EXAM.plan(doc, today), now = p.days[0], weak = EXAM.weakTopics(doc);
  const ready = all.filter((s) => ex.done[s.xid]).length, btn = (label, f, cls = '') => h('button', { class: 'btn small ' + cls, type: 'button', onclick: f }, label);
  const block = (title, ...kids) => h('section', { class: 'xm-box' }, h('h3', {}, title), ...kids);
  const row = (ok, name, sub, ...acts) => h('div', { class: 'xm-row' + (ok ? ' ok' : '') }, h('span', { class: 'xm-dot', 'aria-hidden': 'true' }, ok ? '✓' : ''), h('span', { class: 'xm-name' }, name, sub ? h('small', {}, sub) : null), ...acts);
  const share = (id) => { const l = EXAM.level(ex, id); return l.n ? t('xm.share', { p: Math.round(l.share * 100), n: l.n }) : t('xm.noData'); };

  const date = h('input', { type: 'date', value: ex.date, min: today, max: '2099-12-31', 'aria-label': t('xm.date'), onchange: (e) => { if (!EXAM.isDay(e.target.value)) { e.target.value = ex.date; return; } ex.date = e.target.value; for (const c of doc.cards) EXAM.capDue(c, ex.date, today); changed(); renderExam(); } });
  const bar = h('div', { class: 'progress-bar' }); bar.style.width = (all.length ? Math.round((ready / all.length) * 100) : 0) + '%';
  const head = h('header', { class: 'xm-head' }, h('div', {}, h('h2', {}, examLeft(ex.date)), h('p', { class: 'hint' }, `${examDay(ex.date, { day: 'numeric', month: 'long', year: 'numeric' })} · ${t('xm.progress', { a: ready, b: all.length })}`)), h('label', {}, h('span', {}, t('xm.date')), date), h('div', { class: 'progress' }, bar));

  let first;
  if (!now) first = block(t('xm.now'), h('p', { class: 'hint' }, t('xm.pastHint')));
  else {
    const due = EXAM.cardsToday(doc, today, now.learn), whole = now.kind !== 'learn' || !now.learn.length || p.days.length === 1, has = doc.exam.quiz.some((q) => whole || now.learn.includes(q.t));
    first = block(t('xm.now'),
      ...now.learn.map((id) => row(!!ex.done[id], examTopic(id).heading, ex.done[id] ? '' : t('xm.learn'), btn(t('xm.open'), () => openTopic(id), ex.done[id] ? '' : 'primary'))),
      doc.cards.length ? row(!due.length, due.length ? t('xm.cards', { n: due.length }) : t('xm.cardsDone'), '', due.length ? btn(t('xm.start'), () => startStudy(due)) : null) : null,
      has ? row(ex.tested === today, t(whole ? 'xm.testAll' : 'xm.testDay'), weak.length && whole ? t('xm.weakFirst') : '', btn(t('xm.start'), () => openExamQuiz(whole ? null : now.learn, t(whole ? 'xm.testAll' : 'xm.testDay')))) : null);
  }
  const bad = block(t('xm.weak'), ...(weak.length ? weak.map((x) => row(false, x.s.heading, share(x.s.xid), btn(t('xm.open'), () => openTopic(x.s.xid)))) : [h('p', { class: 'hint' }, t(Object.keys(ex.res).length ? 'xm.weakNone' : 'xm.weakEmpty'))]),
    weak.length > 1 ? btn(t('xm.weakTest'), () => openExamQuiz(weak.map((x) => x.s.xid), t('xm.weak'))) : null);
  const line = (d) => h('li', { class: 'xm-day' + (d === now ? ' on' : '') }, h('b', {}, d === now ? t('xm.dayNow') : examDay(d.date)),
    h('span', {}, [d.learn.map((id) => examTopic(id).heading).join('; '), d.kind === 'final' ? t('xm.final') : d.learn.length ? '' : t('xm.repeat')].filter(Boolean).join('. ')));
  const plan = p.days.length ? block(t('xm.plan'), h('ol', { class: 'xm-plan' }, ...p.days.slice(0, 7).map(line)),
    p.days.length > 7 ? h('details', { class: 'xm-rest' }, h('summary', {}, t('xm.moreDays', { n: p.days.length - 7 })), h('ol', { class: 'xm-plan' }, ...p.days.slice(7).map(line))) : null,
    h('p', { class: 'hint' }, t('xm.planHint'))) : null;
  const topics = block(t('xm.topics'), ...all.map((s) => row(!!ex.done[s.xid], s.heading, share(s.xid), btn(t('xm.open'), () => openTopic(s.xid)))), all.length ? null : h('p', { class: 'hint' }, t('xm.nothing')));
  const note = ex.rest ? h('div', { class: 'xm-note' }, h('span', {}, t('xm.restLeft', { k: examParts(ex.rest) })), btn(t('xm.more'), examContinue, 'primary')) : ex.cut ? h('div', { class: 'xm-note' }, h('span', {}, t('xm.cut')), btn(t('common.close'), () => { delete ex.cut; changed(); renderExam(); }, 'ghost')) : null;
  box.replaceChildren(...[head, note, h('div', { class: 'xm-grid' }, h('div', {}, first, bad, topics), h('div', {}, plan))].filter(Boolean));
}
