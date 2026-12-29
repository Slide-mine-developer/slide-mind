const test = require('node:test');
const assert = require('node:assert');
const K = require('../renderer/deckops.js');

const img = { src: 'data:image/png;base64,AA', w: 4, h: 3 };
const deck = () => ({
  title: 'Планеты', subtitle: '', kind: 'slides', design: 'd-clear', sections: [
    { heading: 'A', bullets: ['a1', 'a2'], notes: 'заметка', stats: [{ v: '8', l: 'планет' }], chart: null, image: img, factsOk: true, place: { 'd-clear': { title: { x: 1, y: 1 } } }, extra: [{ id: 'e' }] },
    { heading: 'B', bullets: ['b1'], notes: '', image: null },
    { heading: 'C', bullets: ['c1'], notes: '', image: null },
    { heading: 'D', bullets: ['d1'], notes: '', image: null },
  ],
});
const ctx = { designs: ['d-clear', 'd-nyred'], layouts: () => ['row', 'list'] };
const run = (d, raw, c = {}) => { const n = K.normalize(d, raw, { ...ctx, ...c }); return { ...n, r: K.build(d, n.ops) }; };
const heads = (r) => r.sections.map((s) => s.heading).join('');

test('правка меняет только названные поля и не трогает исходный проект', () => {
  const d = deck(), was = JSON.stringify(d);
  const { r, ops } = run(d, [{ op: 'edit', slide: 2, bullets: ['• новый', '', 'второй'], notes: '', stats: [], chart: null }]);
  assert.equal(JSON.stringify(d), was);
  assert.deepEqual(Object.keys(ops[0].patch), ['bullets']); // пустые поля не удаляют заметки и цифры
  const s = r.sections[0];
  assert.deepEqual(s.bullets, ['новый', 'второй']);
  assert.ok(s.image === img && s.notes === 'заметка' && s.place === d.sections[0].place && s.extra === d.sections[0].extra && s.stats.length === 1);
  assert.equal(s.factsOk, undefined); assert.equal(r.facts, true);
  assert.equal(r.sections[1], d.sections[1]);
  assert.deepEqual(run(d, [{ op: 'edit', slide: 2, remove: ['notes', 'stats', 'photo'] }]).ops[0].patch, { notes: '', stats: [], image: null });
});

test('номера слайдов считаются по исходной презентации', () => {
  const d = deck();
  assert.equal(heads(run(d, [{ op: 'move', slide: 5, after: 1 }]).r), 'DABC');
  assert.equal(heads(run(d, [{ op: 'add', after: 2, heading: '1' }, { op: 'add', after: 2, heading: '2' }, { op: 'delete', slide: 3 }]).r), 'A12CD');
  assert.equal(heads(run(d, [{ op: 'add', after: 1, heading: '0' }, { op: 'add', after: 99, heading: '9' }]).r), '0ABCD9');
  assert.equal(heads(run(d, [{ op: 'delete', slide: 3 }, { op: 'add', after: 3, heading: '3' }, { op: 'edit', slide: 3, heading: 'X' }, { op: 'edit', slide: 4, heading: 'Y' }]).r), 'A3YD');
  assert.equal(heads(run(d, [{ op: 'move', slide: 2, after: 5 }, { op: 'move', slide: 3, after: 2 }]).r), 'CDAB');
  const all = K.normalize(d, [{ op: 'delete', slide: 2 }, { op: 'add', after: 5, heading: 'E' }], ctx).ops; // можно принять только часть правок
  assert.equal(heads(K.build(d, all.slice(1))), 'ABCDE');
});

test('мусор от ИИ не проходит', () => {
  const d = deck();
  const bad = [null, 5, 'x', {}, { op: 'edit', slide: 77, heading: 'x' }, { op: 'delete', slide: 1 }, { op: 'delete', slide: 6 }, { op: 'move', slide: 2 }, { op: 'design', id: '../x' }, { op: 'add', after: 2 }, { op: 'format', path: 'C:' }, { op: 'edit', slide: 2.5, heading: 'x' }];
  const n = run(d, bad); assert.deepEqual(n.ops, []); assert.equal(n.skipped, bad.length); assert.deepEqual(n.r.sections, d.sections);
  for (const x of [undefined, null, 'ops', { op: 'edit' }]) assert.deepEqual(K.normalize(d, x, ctx).ops, []);
  assert.deepEqual(run(d, [{ op: 'edit', slide: 2, heading: 'A' }, { op: 'design', id: 'd-clear' }, { op: 'move', slide: 3, after: 2 }, { op: 'title', title: 'Планеты' }]).ops, []); // ничего не меняют
  assert.deepEqual(run(d, [{ op: 'edit', slide: 2, chart: { type: 'pie', labels: ['a', 'b'], values: [1, 'x'] }, layout: 'zzz' }]).ops, []);
  assert.equal(run(d, [{ op: 'edit', slide: 2, layout: 'row' }]).ops[0].patch.layout, 'row');
  assert.deepEqual(run(d, [{ op: 'edit', slide: 1, heading: 'Новое', subtitle: 'Под' }, { op: 'design', id: 'd-nyred' }]).ops, [{ op: 'title', title: 'Новое', subtitle: 'Под' }, { op: 'design', id: 'd-nyred' }]);
});

test('длинная презентация: слайд, который ИИ не видел целиком, не переписывается', () => {
  const d = { ...deck(), sections: Array.from({ length: 30 }, (_, i) => ({ heading: 'Тема ' + i, bullets: ['пункт '.repeat(20)], notes: 'слово '.repeat(80), image: img })) };
  const o = K.outline(K.brief(d), 4000, 5);
  assert.ok(o.text.length <= 4000 && o.cut.length && !o.cut.includes(5) && !o.text.includes('base64'), String(o.text.length));
  for (const l of o.text.split('\n')) JSON.parse(l);
  const n = K.normalize(d, [{ op: 'edit', slide: o.cut[0], bullets: ['x'], heading: 'H' }], { ...ctx, cut: o.cut });
  assert.deepEqual(n.ops[0].patch, { heading: 'H' }); assert.equal(n.skipped, 1);
  assert.deepEqual(K.outline(K.brief(deck()), 9000, 1).cut, []);
});

test('запрос к ИИ: текст без картинок, оборванный ответ не теряется', async () => {
  const { assistDeck } = require('../ai.js'), real = global.fetch; let sent = '', answer = '';
  global.fetch = async (_u, o) => { sent = o.body; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: answer }] } }] }) }; };
  const ask = () => assistDeck('k', { request: 'сделай короче', deck: K.brief(deck()), current: 3, designs: [{ id: 'd-clear', name: 'Clear' }], history: [{ role: 'user', text: 'привет' }, { role: 'ai', text: 'вот', state: 'waiting', ops: [{ op: 'delete', slide: 2 }] }], uiLang: 'ru', provider: 'gemini', model: 'auto' });
  try {
    answer = '{"reply":"Готово","ops":[{"op":"delete","slide":3}]}';
    assert.deepEqual(await ask(), { reply: 'Готово', ops: [{ op: 'delete', slide: 3 }], cut: [], partial: false });
    assert.ok(sent.includes('сделай короче') && sent.includes('Планеты') && sent.includes('NOT applied yet') && !sent.includes('base64'));
    answer = '```json\n{"reply":"Скобка } и \\"кавычка\\"","ops":[{"op":"edit","slide":2,"bullets":["a } b"]},{"op":"edit","slide":3,"bul';
    const r = await ask(); assert.equal(r.partial, true); assert.equal(r.ops.length, 1); assert.equal(r.reply, 'Скобка } и "кавычка"');
    answer = '{"reply":"Просто ответ"}'; assert.deepEqual((await ask()).ops, []);
    for (const x of ['извините', '{}', '{"reply":"обрыв']) { answer = x; await assert.rejects(ask, /формат/); }
  } finally { global.fetch = real; }
});
