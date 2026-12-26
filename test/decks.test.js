const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../renderer/designs.js');
const ICONS = require('../renderer/icons.js');

const img = { src: 'data:image/png;base64,AA==', w: 4, h: 3, credit: 'x' };
const LONG = 'Электроэнергетическая инфраструктура — длинное пояснение, которое занимает несколько строк и подробно описывает, как устроено водоснабжение большого города';
const lay = ['', 'list', 'numbered', 'stack', 'duo', 'cols2', 'row', 'flow', 'statement', 'compare', 'band', 'split', 'agenda', 'team', 'quote', 'steps', 'circle', 'photoR'];

test('новые шаблоны: все фигуры в границах слайда, размеры конечны', () => {
  const v2 = D.LIST.filter((d) => d.v2);
  assert.equal(v2.length, 20);
  for (const d of v2) for (const text of ['Термин — пояснение', LONG]) for (const layout of lay) for (const n of [0, 1, 2, 3, 5, 8]) for (const image of [null, img]) {
    const custom = n === 3;
    const s = { heading: n % 2 ? LONG : 'Тема', layout, image, bullets: Array(n).fill(text), stats: n === 1 ? [{ v: '3%', l: 'доля' }] : [] };
    for (const o of D.compose(d, { kind: 'section', section: s, idx: n, footer: 'Подпись', custom })) {
      const ok = ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(o[k])) && o.w >= 0 && o.h >= 0 && o.x >= -0.01 && o.y >= -0.01 && o.x + o.w <= 10.02 && o.y + o.h <= 5.64 && (o.k !== 't' || (o.size >= 6 && o.size <= 150));
      if (!ok) assert.fail([d.id, layout, n, JSON.stringify(o)].join(' '));
    }
  }
});

test('у каждого нового шаблона есть все картинки, и на слайды ставятся только они', () => {
  const dir = path.join(__dirname, '..', 'renderer', 'art'), used = new Set();
  const views = [{ kind: 'title', title: 'Т' }, { kind: 'thanks', thanksText: 'С' }, ...['list', 'row', 'quote', 'compare'].map((layout) => ({ kind: 'section', idx: 0, section: { heading: 'Т', layout, bullets: ['Раз', 'Два', 'Три'].slice(0, { quote: 1, compare: 2 }[layout] || 3) } }))];
  for (const d of D.LIST.filter((x) => x.v2)) for (const v of views) for (const o of D.compose(d, v)) if (o.art) used.add(o.art);
  assert.equal(used.size, 20 * 5);
  for (const n of used) assert.ok(fs.statSync(path.join(dir, `${n}.jpg`)).size > 5000, n);
  assert.equal(fs.readdirSync(dir).length, used.size); // лишнего в установщик не кладём
});

test('иконки: контуры читаются, подбор по словам на трёх языках', () => {
  for (const [k, p] of Object.entries(ICONS.PATHS)) assert.match(p, /^M[\d\s.LCMZ-]+$/, k);
  for (const [text, want] of [['Вода и дожди', 'drop'], ['Команда', 'people'], ['Бюджет проекта', 'coin'], ['Планеты', 'globe'], ['План урока', 'calendar'], ['Schools', 'book'], ['Energie', 'bolt'], ['Echipa', 'people'], ['Следующий шаг', null], ['Единица', null]]) assert.equal(ICONS.find(text), want, text);
  assert.equal(ICONS.forItems([{ t: 'Аа', d: '' }, { t: 'Бб', d: '' }]), null); // нечего показать: останутся номера
  const got = ICONS.forItems([{ t: 'Вода', d: '' }, { t: 'Река', d: '' }, { t: 'Люди', d: '' }]);
  assert.equal(new Set(got).size, 3);
});

test('прежние шаблоны остались для готовых проектов, но не предлагаются', () => {
  assert.equal(D.byId('corp-sky').id, 'corp-sky');
  assert.ok(!D.offered().some((d) => d.old));
  assert.ok(D.offered('corp-sky').some((d) => d.id === 'corp-sky'));
  D.setCustom([{ id: 'c-x', name: 'Мой', base: 'swiss' }]); // своя тема на основе прежнего шаблона видна в списках
  assert.ok(D.offered().some((d) => d.id === 'c-x'));
  D.setCustom([]);
  assert.equal(D.fresh('aurora'), 'd-clear');
  assert.equal(D.fresh('ny-red'), 'd-nyred'); // новогодний остаётся новогодним
  assert.equal(D.offered().filter((d) => d.ny).length, 4);
});
