const test = require('node:test');
const assert = require('node:assert');
const D = require('../renderer/designs.js');

const img = { src: 'data:image/png;base64,AA==', w: 4, h: 3, credit: 'x' };
const LONG = 'Электроэнергетическая инфраструктура — длинное пояснение, которое занимает несколько строк и подробно описывает, как устроено водоснабжение большого города';
const lay = ['', 'list', 'numbered', 'stack', 'duo', 'cols2', 'row', 'flow', 'statement', 'compare', 'band', 'split', 'agenda', 'team', 'quote', 'steps', 'circle', 'photoR'];

test('новые шаблоны: все фигуры в границах слайда, размеры конечны', () => {
  const v2 = D.LIST.filter((d) => d.v2);
  assert.equal(v2.length, 16);
  for (const d of v2) for (const text of ['Термин — пояснение', LONG]) for (const layout of lay) for (const n of [0, 1, 2, 3, 5, 8]) for (const image of [null, img]) {
    const custom = n === 3;
    const s = { heading: n % 2 ? LONG : 'Тема', layout, image, bullets: Array(n).fill(text), stats: n === 1 ? [{ v: '3%', l: 'доля' }] : [] };
    for (const o of D.compose(d, { kind: 'section', section: s, idx: n, footer: 'Подпись', custom })) {
      const ok = ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(o[k])) && o.w >= 0 && o.h >= 0 && o.x >= -0.01 && o.y >= -0.01 && o.x + o.w <= 10.02 && o.y + o.h <= 5.64 && (o.k !== 't' || (o.size >= 6 && o.size <= 150));
      if (!ok) assert.fail([d.id, layout, n, JSON.stringify(o)].join(' '));
    }
  }
});

test('прежние шаблоны остались для готовых проектов, но не предлагаются', () => {
  assert.equal(D.byId('corp-sky').id, 'corp-sky');
  assert.ok(!D.offered().some((d) => d.old));
  assert.ok(D.offered('corp-sky').some((d) => d.id === 'corp-sky'));
  D.setCustom([{ id: 'c-x', name: 'Мой', base: 'swiss' }]); // своя тема на основе прежнего шаблона видна в списках
  assert.ok(D.offered().some((d) => d.id === 'c-x'));
  D.setCustom([]);
  assert.equal(D.fresh('aurora'), 'd-clear');
  assert.equal(D.fresh('ny-red'), 'ny-red');
});
