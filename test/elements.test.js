const test = require('node:test');
const assert = require('node:assert');
const D = require('../renderer/designs.js');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const all = [
  { id: 't1', t: 'text', x: 1, y: 2, w: 3, s: 'Своя надпись', size: 24, b: true, al: 'center' },
  ...['rect', 'round', 'oval', 'line', 'arrow', 'triangle', 'star'].map((sh, i) => ({ id: 's' + i, t: 'shape', sh, x: 1 + i, y: 3, w: 1.2, h: sh === 'line' ? 0.04 : 1, c: i ? 'acc' : 'FF8800' })),
  { id: 'i1', t: 'icon', ic: 'star', x: 5, y: 1, w: 0.9, h: 0.9 },
  { id: 'p1', t: 'img', x: 6, y: 2, w: 2, h: 1.5, img: { src: PNG, w: 40, h: 30, credit: 'Автор фото' } },
];
const view = (extra) => ({ kind: 'section', idx: 1, footer: 'Подпись', section: { heading: 'Тема', layout: 'row', bullets: ['Раз', 'Два', 'Три'], extra } });
const v2 = D.LIST.filter((d) => d.v2);
const mine = (ops) => ops.filter((o) => o.g && o.g.startsWith('x:'));

test('свои элементы рисуются во всех новых шаблонах и не меняют остальной слайд', () => {
  for (const d of v2) {
    const a = D.compose(d, view()), b = D.compose(d, view(all));
    assert.equal(new Set(mine(b).map((o) => o.g)).size, all.length, d.id);
    assert.deepEqual([...b.filter((o) => !mine([o]).length)], [...a]);
    for (const kind of ['title', 'thanks']) assert.equal(new Set(mine(D.compose(d, { kind, title: 'Т', thanksText: 'С', extra: all })).map((o) => o.g)).size, all.length);
    for (const o of mine(b)) { assert.match(o.c || '000000', /^[0-9A-F]{6}$/); assert.ok(o.x >= 0 && o.y >= 0 && o.x + o.w <= 10.001 && o.y + o.h <= 5.626, JSON.stringify(o)); }
  }
});

test('цвет палитры меняется с шаблоном, свой цвет нет; элемент можно убрать под текст', () => {
  const at = (id, c, back) => D.compose(D.byId(id), view([{ id: 'a', t: 'shape', sh: 'rect', x: 1, y: 3, w: 1, h: 1, c, back }]));
  assert.notEqual(mine(at('d-clear', 'acc'))[0].c, mine(at('d-nyred', 'acc'))[0].c);
  assert.equal(mine(at('d-nyred', 'FF8800'))[0].c, 'FF8800');
  const low = at('d-clear', 'acc', true), i = low.findIndex((o) => o.g === 'x:a');
  assert.ok(i > low.findIndex((o) => o.art) && i < low.findIndex((o) => o.g === 'title')); // над фоном, но под заголовком
  assert.equal(at('d-clear', 'acc').at(-1).g, 'x:a');
});

test('мусор в файле проекта не ломает слайд', () => {
  const a = D.compose(D.byId('d-clear'), view());
  for (const bad of ['x', {}, [null, 5, {}, { id: '<b>', t: 'text', s: 'x' }, { id: 'a', t: 'icon', ic: 'constructor2' }, { id: 'b', t: 'img', img: { src: 'http://x/y.png' } }, { id: 'c', t: 'text', s: '  ' }, { id: 'd', t: 'zzz' }]]) assert.deepEqual([...D.compose(D.byId('d-clear'), view(bad))], [...a]);
  for (const o of mine(D.compose(D.byId('d-clear'), view([{ id: 'a', t: 'text', s: 'Оченьдлинноеслово'.repeat(9), x: 'q', y: NaN, w: -4, size: 9999, c: 'red' }, { id: 'b', t: 'shape', sh: 'нет', x: 99, y: -9, w: 99, h: 1e9 }])))) assert.ok([o.x, o.y, o.w, o.h].every(Number.isFinite) && o.x + o.w <= 10.001 && o.y + o.h <= 5.626, JSON.stringify(o));
});

test('PowerPoint получает свои элементы на тех же местах', async () => {
  const os = require('node:os'), path = require('node:path'), fs = require('node:fs');
  const { exportDoc } = require('../generators.js'), JSZip = require('jszip');
  const doc = { kind: 'slides', title: 'Т', design: 'd-clear', cards: [], sections: [{ heading: 'Тема', bullets: ['Раз', 'Два', 'Три'], extra: all }], extra: { title: [all[0]], thanks: [all[8]] } };
  const f = path.join(os.tmpdir(), `sm-elements-${process.pid}.pptx`);
  try {
    await exportDoc(doc, 'pptx', f, { labels: { thanks: 'Спасибо' }, lang: 'ru' });
    const zip = await JSZip.loadAsync(fs.readFileSync(f)), xml = (n) => zip.file(`ppt/slides/slide${n}.xml`).async('string'), off = (e) => `<a:off x="${Math.round(e.x * 914400)}" y="${Math.round(e.y * 914400)}"/>`;
    const [x1, x2, x3] = await Promise.all([1, 2, 3].map(xml));
    assert.ok(x1.includes('Своя надпись') && x3.includes(off(all[8])));
    for (const e of all) assert.ok(x2.includes(off(e)), e.id);
    assert.ok(x2.includes('Своя надпись') && x2.includes('Автор фото') && x2.includes('FF8800') && x2.includes('prst="ellipse"'));
    assert.doesNotMatch(x1 + x2 + x3, /NaN|undefined/);
  } finally { fs.rmSync(f, { force: true }); }
});
