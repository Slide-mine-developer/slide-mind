const test = require('node:test');
const assert = require('node:assert');
const { stepsOf, counter } = require('../renderer/show.js');
const D = require('../renderer/designs.js');

const steps = (d, section) => { const ops = D.compose(d, { kind: 'section', idx: 1, footer: 'Подпись', section: { heading: 'Тема', bullets: [], ...section } }); return { ops, ...stepsOf(ops.map((o) => o.g || '')) }; };
const v2 = D.LIST.filter((d) => d.v2);
const LAY = ['list', 'numbered', 'stack', 'duo', 'cols2', 'row', 'flow', 'compare', 'band', 'split', 'agenda', 'team', 'steps', 'circle'];

test('каждый пункт открывается своим нажатием во всех шаблонах и раскладках', () => {
  for (const d of v2) for (const n of [2, 3, 4, 6]) for (const layout of LAY) {
    const words = ['Альфа', 'Бета', 'Гамма', 'Дельта', 'Эпсилон', 'Дзета'].slice(0, n), r = steps(d, { layout, bullets: words.map((w) => `${w} — пояснение к слову`) });
    assert.equal(r.count, n - 1, `${d.id} ${layout} ${n}`);
    words.forEach((w, i) => { const hit = r.ops.map((o, k) => (o.k === 't' && String(o.s).startsWith(w) ? r.of[k] : -1)).filter((x) => x >= 0); assert.ok(hit.length && hit.every((x) => x === i), `${d.id} ${layout} ${n} ${w}: ${hit}`); });
    r.ops.forEach((o, k) => { if (o.role === 'title' || o.role === 'foot' || !o.g) assert.equal(r.of[k], 0); });
  }
});

test('даты идут по порядку, а цифры, график, цитата и свои элементы видны сразу', () => {
  const d = v2[0];
  assert.equal(steps(d, { bullets: ['1939 — начало', '1941 — перелом', '1945 — конец'] }).count, 2);
  const c = steps(d, { bullets: ['Раз', 'Два'], stats: [{ v: '8', l: 'планет' }, { v: '5', l: 'карликов' }], extra: [{ id: '12', t: 'text', x: 1, y: 1, w: 2, s: 'Моё' }] });
  assert.equal(c.count, 1); c.ops.forEach((o, k) => { if (/^(stat|x:)/.test(o.g || '')) assert.equal(c.of[k], 0); });
  const g = steps(d, { bullets: ['Раз', 'Два'], chart: { type: 'bar', title: 'Т', labels: ['a', 'b'], values: [1, 2] } });
  assert.equal(g.of[g.ops.findIndex((o) => o.k === 'c')], 0); assert.equal(g.count, 1);
  for (const s of [{}, { bullets: ['Одна мысль'] }, { stats: [{ v: '4 млн', l: 'масс' }] }]) assert.equal(steps(d, s).count, 0);
  assert.deepEqual(stepsOf([]), { of: [], count: 0 });
});

test('цифра набегает в том же виде и заканчивается точным текстом', () => {
  for (const [s, half] of [['70 млн', '35 млн'], ['139,8', '69,9'], ['1 500 км', '750 км'], ['1,500,000', '750,000'], ['0,125', '0,063'], ['−5°', '−3°'], ['≈ 12 000', '≈ 6 000'], ['2000 км', '1000 км'], ['8', '4'], ['45%', '23%'], ['3.5 mln', '1.8 mln']]) {
    const f = counter(s); assert.ok(f, s); assert.equal(f(1), s); assert.equal(f(0.5), half, s); assert.doesNotMatch(f(0), /NaN|undefined/);
  }
  for (const s of ['2006', '1941', '24/7', '10–15', '12.04.1961', 'много', '', null, '0', 'v1.2.3']) assert.equal(counter(s), null, String(s));
});
