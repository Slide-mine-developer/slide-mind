/* Подготовка к экзамену: деление файла на части, проверка ответа ИИ, план по дням, выбор вопросов, слабые темы.
 * Только расчёты, без экрана (экран в examview.js). Темы — это разделы проекта с меткой xid,
 * всё остальное лежит в doc.exam: { date, file, rest, done: { тема: день }, res: { тема: [1, 0…] }, quiz: [вопросы] }. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.EXAM = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const str = (x, n) => (typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\s+/g, ' ').trim().slice(0, n) : '');
  const norm = (x) => String(x || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const list = (x) => (Array.isArray(x) ? x : []);

  // ---------- Текст по частям: одна часть — один запрос к ИИ ----------
  const partSize = (provider) => (provider === 'gemini' || !provider ? 20000 : provider === 'custom' ? 12000 : 5600);
  // Отрезает первую часть по границе абзаца, предложения или слова. Короткий хвост отдельной частью не оставляет
  function take(text, size) {
    const s = String(text || '').trim();
    if (s.length <= size * 1.25) return [s, ''];
    const head = s.slice(0, size), from = Math.floor(size * 0.6);
    let at = -1;
    for (const re of [/\n\s*\n/g, /\n/g, /[.!?…]\s/g, /\s/g]) {
      for (const m of head.matchAll(re)) if (m.index >= from) at = m.index + m[0].length;
      if (at > 0) break;
    }
    if (at <= 0) at = size;
    return [s.slice(0, at).trim(), s.slice(at).trim()];
  }
  function countParts(text, size) { let n = 0, rest = String(text || '').trim(); while (rest) { rest = take(rest, size)[1]; n++; } return n; }

  // ---------- Ответ ИИ ----------
  function cleanQuestion(x) {
    const q = str(x?.q, 400), right = str(x?.answer, 220), seen = new Set([norm(right) || right]);
    const wrong = list(x?.wrong).map((o) => str(o, 220)).filter((o) => { const k = norm(o) || o; if (!o || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
    return q && right && wrong.length >= 2 ? { q, options: [right, ...wrong], correct: 0, explain: str(x.explain, 400) } : null;
  }
  const cleanCard = (c) => { const q = str(c?.q, 400), a = str(c?.a, 800); return q && a ? { q, a } : null; };
  function normalize(raw) {
    return list(Array.isArray(raw) ? raw : raw?.topics).map((x) => ({
      name: str(x?.name, 120),
      points: list(x?.points).map((p) => str(p, 300)).filter(Boolean).slice(0, 8),
      cards: list(x?.cards).map(cleanCard).filter(Boolean).slice(0, 12),
      questions: list(x?.questions).map(cleanQuestion).filter(Boolean).slice(0, 12),
    })).filter((x) => x.name && (x.points.length || x.cards.length));
  }

  // Добавляет темы в проект. Тема с тем же названием дополняется, повторы карточек и вопросов пропускаются
  function merge(doc, topics) {
    const ex = doc.exam, add = { topics: 0, cards: 0, questions: 0 };
    const fresh = (have, items, of) => { const keys = new Set(have.map((x) => norm(of(x)))); return items.filter((x) => { const k = norm(of(x)); if (keys.has(k)) return false; keys.add(k); return true; }); };
    for (const x of topics) {
      let s = doc.sections.find((q) => q.xid && norm(q.heading) === norm(x.name));
      if (!s) {
        const n = Math.max(0, ex.last || 0, ...doc.sections.map((q) => Number(String(q.xid || '').slice(1)) || 0)) + 1;
        ex.last = n; // номер удалённой темы не выдаём снова: к нему привязаны результаты
        s = { heading: x.name, bullets: [], image: null, xid: 't' + n };
        doc.sections.push(s); add.topics++;
      } else if (x.points.length) delete ex.done[s.xid]; // в теме появилось новое: её снова нужно выучить
      s.bullets.push(...fresh(s.bullets, x.points, (p) => p));
      const cards = fresh(doc.cards, x.cards, (c) => c.q).map((c) => ({ ...c, t: s.xid })), qs = fresh(ex.quiz, x.questions, (q) => q.q).map((q) => ({ ...q, t: s.xid }));
      doc.cards.push(...cards); ex.quiz.push(...qs);
      add.cards += cards.length; add.questions += qs.length;
    }
    return add;
  }

  // Вопросы без ИИ: «какому термину подходит определение». pairs: [{ t: тема, q: термин, a: определение }]
  function localQuiz(pairs, rnd = Math.random) {
    const good = pairs.filter((p) => p.q.length <= 60 && p.a.length >= 12 && p.a.length <= 260 && !norm(p.a).includes(norm(p.q)));
    const terms = [...new Map(good.map((p) => [norm(p.q), p.q])).values()];
    if (terms.length < 4) return [];
    return good.map((p) => ({ q: p.a, options: [p.q, ...shuffle(terms.filter((x) => norm(x) !== norm(p.q)), rnd).slice(0, 3)], correct: 0, explain: '', t: p.t }));
  }
  function shuffle(a, rnd = Math.random) { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

  // ---------- Дни. День записан как «2027-01-15» ----------
  const isDay = (s) => { if (!/^\d{4}-\d\d-\d\d$/.test(s || '')) return false; const d = new Date(s + 'T00:00:00Z'); return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s; };
  const addDays = (day, n) => { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const daysTo = (today, date) => Math.round((new Date(date + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 864e5);

  // ---------- Слабые темы ----------
  const topicsOf = (doc) => doc.sections.filter((s) => s.xid);
  const KEEP = 10; // смотрим на последние ответы: старые ошибки не портят тему навсегда
  function record(ex, topic, right) { ex.res[topic] = [...(ex.res[topic] || []), right ? 1 : 0].slice(-KEEP); }
  function level(ex, topic) {
    const r = ex.res[topic] || [], ok = r.reduce((a, b) => a + b, 0), share = r.length ? ok / r.length : 0;
    return { n: r.length, share, state: r.length < 3 ? 'few' : share < 0.7 ? 'weak' : 'good' };
  }
  const weakTopics = (doc) => topicsOf(doc).map((s) => ({ s, ...level(doc.exam, s.xid) })).filter((x) => x.state === 'weak').sort((a, b) => a.share - b.share);

  // ---------- План ----------
  /* Строится заново каждый день из того, что осталось: пропущенный день сам распределяется по оставшимся.
   * Последняя четверть дней (не больше недели) — повторение. Внутри одного дня план не меняется */
  function plan(doc, today) {
    const ex = doc.exam, left = isDay(ex.date) ? daysTo(today, ex.date) : NaN;
    if (!(left >= 0)) return { left, days: [] };
    const n = Math.max(1, left), repeat = n > 1 ? Math.min(7, Math.max(1, Math.round(n / 4))) : 0, learnDays = n - repeat;
    const isDone = (s) => !!ex.done[s.xid], today1 = (s) => ex.done[s.xid] === today;
    const all = topicsOf(doc), todo = [...all.filter(today1), ...all.filter((s) => !isDone(s))];
    const days = Array.from({ length: n }, (_, i) => ({ date: addDays(today, i), learn: [], kind: i < learnDays ? 'learn' : i === n - 1 ? 'final' : 'repeat' }));
    todo.forEach((s, k) => days[today1(s) ? 0 : Math.floor((k * learnDays) / todo.length)].learn.push(s.xid));
    return { left, days };
  }
  // Карточки на сегодня: подошёл срок, а тема уже изучена или стоит в плане на сегодня
  function cardsToday(doc, today, learn = []) {
    const known = new Set(topicsOf(doc).map((s) => s.xid));
    return doc.cards.filter((c) => (c.q || c.a) && (!c.due || c.due <= today) && (!known.has(c.t) || doc.exam.done[c.t] || learn.includes(c.t)));
  }
  // Повторение не должно уйти за день экзамена
  function capDue(card, date, today) {
    if (!isDay(date) || !card.due || card.due < date) return;
    const last = addDays(date, -1); if (last > today) card.due = last;
  }

  // ---------- Выбор вопросов ----------
  // Сначала те, где была ошибка, потом новые, потом давно решённые. Слабым темам достаётся вдвое больше вопросов
  function pickQuiz(doc, topics, n = 10, rnd = Math.random) {
    const ids = topics || topicsOf(doc).map((s) => s.xid), weak = new Set(weakTopics(doc).map((x) => x.s.xid));
    const rank = (q) => (q.last === 0 ? 0 : q.seen ? 2 : 1), queues = ids.map((id) => ({ id, q: shuffle(doc.exam.quiz.filter((q) => q.t === id), rnd).sort((a, b) => rank(a) - rank(b) || (a.seen || 0) - (b.seen || 0)) }));
    const order = [...shuffle(queues.filter((x) => weak.has(x.id)), rnd), ...shuffle(queues.filter((x) => !weak.has(x.id)), rnd)], out = [];
    while (out.length < n && order.some((x) => x.q.length)) for (const x of order) for (let k = weak.has(x.id) ? 2 : 1; k > 0 && x.q.length && out.length < n; k--) out.push(x.q.shift());
    return shuffle(out, rnd);
  }

  return { partSize, take, countParts, normalize, merge, localQuiz, shuffle, isDay, addDays, daysTo, topicsOf, record, level, weakTopics, plan, cardsToday, capDue, pickQuiz, norm };
});
