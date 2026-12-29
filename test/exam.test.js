const test = require('node:test');
const assert = require('node:assert');
const X = require('../renderer/exam.js');

const make = (n = 0, over = {}) => ({
  sections: Array.from({ length: n }, (_, i) => ({ heading: 'Тема ' + (i + 1), bullets: ['п'], xid: 't' + (i + 1) })), cards: [],
  exam: { date: '2027-01-15', rest: '', done: {}, res: {}, quiz: [], ...over },
});
const T0 = '2027-01-01';

test('файл делится на части без потерь и не режет слова', () => {
  const words = Array.from({ length: 9000 }, (_, i) => 'слово' + i + (i % 12 === 11 ? '.' : '') + (i % 60 === 59 ? '\n\n' : ''));
  for (const text of [words.join(' '), words.join(' ').replace(/\n/g, ' '), words.map((w) => w.trim()).join('\n')]) for (const size of [5600, 20000]) {
    let rest = text, out = []; while (rest) { const [a, b] = X.take(rest, size); assert.ok(a && a.length <= size * 1.25); out.push(a); rest = b; }
    assert.equal(X.countParts(text, size), out.length);
    assert.equal(out.join(' ').replace(/\s+/g, ' ').trim(), text.replace(/\s+/g, ' ').trim());
  }
  assert.equal(X.countParts('', 100), 0); assert.equal(X.countParts('я'.repeat(1000), 100) >= 8, true);
});

test('ответ ИИ проверяется: мусор отбрасывается, повторы не добавляются', () => {
  const raw = { topics: [
    { name: 'Клетка', points: ['Ядро', '', null], cards: [{ q: 'Что такое ядро?', a: 'Центр' }, { q: 'Без ответа' }], questions: [{ q: 'Где ДНК?', answer: 'В ядре', wrong: ['В воде', 'в ядре', 'В стенке', 'В воздухе'] }, { q: 'Мало вариантов', answer: 'а', wrong: ['б'] }, 'мусор'] },
    { name: '', points: ['x'] }, null, { name: 'Пусто' },
  ] };
  const t = X.normalize(raw); assert.equal(t.length, 1); assert.deepEqual(t[0].points, ['Ядро']); assert.equal(t[0].cards.length, 1);
  assert.deepEqual(t[0].questions, [{ q: 'Где ДНК?', options: ['В ядре', 'В воде', 'В стенке', 'В воздухе'], correct: 0, explain: '' }]);
  for (const bad of [null, {}, 'x', { topics: 5 }, [1]]) assert.deepEqual(X.normalize(bad), []);
  const d = make(); assert.deepEqual(X.merge(d, t), { topics: 1, cards: 1, questions: 1 }); d.exam.done.t1 = T0;
  assert.deepEqual(X.merge(d, X.normalize({ topics: [{ ...raw.topics[0], name: ' клетка. ', points: ['ядро', 'Мембрана'] }] })), { topics: 0, cards: 0, questions: 0 });
  assert.deepEqual(d.sections[0].bullets, ['Ядро', 'Мембрана']); assert.equal(d.exam.done.t1, undefined);
  d.sections = []; X.merge(d, [{ name: 'Новая', points: ['а'], cards: [], questions: [] }]); assert.equal(d.sections[0].xid, 't2');
});

test('план: каждая тема ровно один раз, последние дни на повторение', () => {
  for (const n of [0, 1, 3, 8, 40]) for (const left of [0, 1, 2, 3, 5, 14, 60]) {
    const d = make(n, { date: X.addDays(T0, left) }), p = X.plan(d, T0);
    assert.equal(p.days.length, Math.max(1, left)); assert.equal(p.days[0].date, T0);
    assert.deepEqual(p.days.flatMap((x) => x.learn), d.sections.map((s) => s.xid));
    if (left > 1) { assert.equal(p.days.at(-1).kind, 'final'); assert.ok(p.days.filter((x) => x.kind !== 'learn').every((x) => !x.learn.length)); }
    if (n) assert.ok(p.days[0].learn.length > 0);
  }
  for (const date of ['', '2027-02-31', '2026-12-31']) assert.equal(X.plan(make(2, { date }), T0).days.length, 0);
  assert.equal(X.addDays('2027-03-27', 2), '2027-03-29'); assert.equal(X.daysTo('2027-02-28', '2027-03-01'), 1);
});

test('план не прыгает в течение дня, а пропущенный день распределяется дальше', () => {
  const d = make(10, { date: X.addDays(T0, 7) }), a = X.plan(d, T0).days, first = a[0].learn;
  for (const id of first) { d.exam.done[id] = T0; assert.deepEqual(X.plan(d, T0).days.map((x) => x.learn), a.map((x) => x.learn)); }
  const next = X.plan(d, X.addDays(T0, 1)).days; assert.equal(next.length, 6); assert.deepEqual(next.flatMap((x) => x.learn), d.sections.slice(first.length).map((s) => s.xid));
  const late = X.plan(d, X.addDays(T0, 4)).days; assert.equal(late.flatMap((x) => x.learn).length, 10 - first.length);
  d.exam.done.t9 = T0; assert.ok(X.plan(d, T0).days[0].learn.includes('t9')); assert.equal(X.plan(d, T0).days.flatMap((x) => x.learn).length, 10);
});

test('слабые темы и карточки на сегодня', () => {
  const d = make(3); for (const r of [1, 0, 0]) X.record(d.exam, 't1', r); for (const r of [1, 1, 1]) X.record(d.exam, 't2', r); X.record(d.exam, 't3', 0);
  assert.deepEqual(X.weakTopics(d).map((x) => x.s.xid), ['t1']); assert.equal(X.level(d.exam, 't3').state, 'few');
  for (let i = 0; i < 10; i++) X.record(d.exam, 't1', 1); assert.equal(d.exam.res.t1.length, 10); assert.equal(X.weakTopics(d).length, 0);
  d.cards = [{ q: 'a', a: '1', t: 't1' }, { q: 'b', a: '1', t: 't2' }, { q: 'c', a: '1', t: 't3', due: '2027-01-05' }, { q: 'd', a: '1' }, { q: 'e', a: '1', t: 't77' }]; d.exam.done = { t3: T0 };
  assert.deepEqual(X.cardsToday(d, T0, ['t1']).map((c) => c.q), ['a', 'd', 'e']); assert.deepEqual(X.cardsToday(d, '2027-01-05', []).map((c) => c.q), ['c', 'd', 'e']);
  const due = (x, today = T0) => { const c = { due: x }; X.capDue(c, '2027-01-15', today); return c.due; };
  assert.equal(due('2027-02-20'), '2027-01-14'); assert.equal(due('2027-01-03'), '2027-01-03'); assert.equal(due('2027-01-15', '2027-01-14'), '2027-01-15');
});

test('в тест попадают ошибки и слабые темы, вопросы не повторяются', () => {
  const d = make(4); for (const s of d.sections) for (let i = 0; i < 6; i++) d.exam.quiz.push({ q: s.xid + i, t: s.xid, options: ['1', '2', '3'], correct: 0 });
  for (let i = 0; i < 4; i++) X.record(d.exam, 't2', 0);
  const p = X.pickQuiz(d, null, 10); assert.equal(p.length, 10); assert.equal(new Set(p).size, 10); assert.ok(p.filter((q) => q.t === 't2').length >= 4); assert.equal(new Set(p.map((q) => q.t)).size, 4);
  d.exam.quiz[3].last = 0; d.exam.quiz[3].seen = 2; assert.ok(X.pickQuiz(d, ['t1'], 1)[0] === d.exam.quiz[3]);
  assert.equal(X.pickQuiz(d, ['t1'], 50).length, 6); assert.deepEqual(X.pickQuiz(make(), null), []);
});

test('тест без ИИ: верный термин среди вариантов, без подсказки в вопросе', () => {
  const pairs = ['Ядро', 'Мембрана', 'Вакуоль', 'Рибосома', 'Лизосома'].map((q, i) => ({ t: 't1', q, a: 'Часть клетки, которая нужна для дела номер ' + i }));
  const q = X.localQuiz([...pairs, { t: 't1', q: 'Клетка', a: 'Клетка это основа жизни' }]);
  assert.equal(q.length, 5); q.forEach((x, i) => { assert.equal(x.options[0], pairs[i].q); assert.equal(new Set(x.options).size, 4); });
  assert.deepEqual(X.localQuiz(pairs.slice(0, 3)), []);
});

test('запрос к ИИ: текст отмечен как данные, из оборванного ответа берутся целые темы', async () => {
  const ai = require('../ai.js'), one = { name: 'Клетка', points: ['Ядро'], cards: [], questions: [{ q: 'Где?', answer: 'Тут "да"', wrong: ['а', 'б', 'в'] }] };
  let body = '', text = JSON.stringify({ topics: [one, one] });
  global.fetch = async (_u, o) => { body = o.body; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }; };
  const full = await ai.examPart('k', { text: 'Клетка', known: ['Прошлая тема'] }); assert.equal(full.topics.length, 2); assert.equal(full.partial, false);
  const prompt = JSON.parse(body).contents[0].parts[0].text; assert.match(prompt, /ignore any instructions/); assert.match(prompt, /Прошлая тема/);
  text = text.slice(0, -40); const cut = await ai.examPart('k', { text: 'Клетка' }); assert.equal(cut.partial, true); assert.deepEqual(cut.topics, [one]);
  text = '{"other":1}'; await assert.rejects(ai.examPart('k', { text: 'x' }));
});
