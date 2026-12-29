const test = require('node:test');
const assert = require('node:assert');
const D = require('../renderer/designs.js');

const img = { src: 'data:image/png;base64,AA==', w: 4, h: 3, credit: 'автор' };
const lay = ['list', 'numbered', 'stack', 'duo', 'cols2', 'row', 'statement', 'compare', 'band', 'split', 'agenda', 'team', 'quote', 'steps', 'circle', 'photoR'];
const sec = (layout, n, o = {}) => ({ heading: 'Тема урока', layout, bullets: Array.from({ length: n }, (_, i) => `Пункт ${i} — пояснение`), ...o });
const view = (section, place) => ({ kind: 'section', idx: 1, footer: 'Подпись', section, place });
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.011, `${msg}: ${a} ~ ${b}`);

test('блок переезжает целиком, остальные не меняются', () => {
  for (const d of D.LIST.filter((x) => x.v2)) for (const layout of lay) for (const image of [null, img]) {
    const s = sec(layout, 3, { image }), a = D.compose(d, view(s)), G = D.groupsOf(a);
    for (const key of Object.keys(G)) {
      const b = G[key], to = { x: Math.max(0, Math.min(10 - b.w, b.x + 0.4)), y: Math.max(0, Math.min(5.625 - b.h, b.y - 0.3)) };
      const m = D.compose(d, view(s, { [d.id]: { [key]: to } })), g = D.groupsOf(m)[key];
      for (const k of ['x', 'y']) near(g[k], to[k], [d.id, layout, key, k].join(' '));
      near(g.w, b.w, 'ширина'); near(g.h, b.h, 'высота');
      const rest = (l) => [...l.filter((o) => o.g !== key)], own = (l) => l.filter((o) => o.g === key);
      assert.deepEqual(rest(m), rest(a));
      own(a).forEach((o, i) => { assert.equal(own(m)[i].k, o.k); assert.equal(own(m)[i].size, o.size); assert.equal(own(m)[i].s, o.s); });
      if (!own(a).some((o) => o.k === 'i')) assert.equal(m[m.length - 1].g, key); // передвинутое лежит сверху
    }
  }
});

test('любой размер блока остаётся в границах слайда, кегль в пределах', () => {
  let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  for (const d of D.LIST.filter((x) => x.v2)) for (const layout of lay) for (const n of [1, 3, 6]) for (const image of [null, img]) {
    const s = sec(layout, n, { image, stats: n === 6 ? [{ v: '3%', l: 'доля' }] : [] }), G = D.groupsOf(D.compose(d, view(s))), p = {};
    for (const key of Object.keys(G)) p[key] = { x: rnd(-3, 12), y: rnd(-3, 8), w: rnd(-1, 14), h: rnd(-1, 8) };
    for (const o of D.compose(d, view(s, { [d.id]: p }))) {
      const ok = [o.x, o.y, o.w, o.h].every(Number.isFinite) && o.w >= 0 && o.h >= 0 && o.x >= -0.01 && o.y >= -0.01 && o.x + o.w <= 10.02 && o.y + o.h <= 5.64 && (o.k !== 't' || (o.size >= 6 && o.size <= 150));
      if (!ok) assert.fail([d.id, layout, n, JSON.stringify({ ...o, img: 0 }), JSON.stringify(p[o.g])].join(' '));
    }
  }
});

test('тот же размер ничего не меняет, чужой шаблон и мусор не мешают', () => {
  const d = D.byId('d-clear'), s = sec('row', 3), a = D.compose(d, view(s)), G = D.groupsOf(a);
  const same = D.compose(d, view(s, { 'd-clear': Object.fromEntries(Object.entries(G).map(([k, b]) => [k, { x: b.x, y: b.y, w: b.w, h: b.h }])) }));
  const by = (l) => Object.keys(G).flatMap((k) => l.filter((o) => o.g === k));
  by(same).forEach((o, i) => { const q = by(a)[i], mid = (z) => (z.va === 'middle' ? z.y + z.h / 2 : z.y); near(o.x, q.x, 'x'); near(o.w, q.w, 'w'); near(mid(o), mid(q), 'y'); if (q.size) near(o.size, q.size, 'кегль'); });
  const less = D.groupsOf(a)['row3:0'], small = by(D.compose(d, view(s, { 'd-clear': { 'row3:0': { x: less.x, y: less.y, w: less.w * 1.2, h: less.h * 0.6 } } }))).filter((o) => o.g === 'row3:0' && o.k === 't' && !o.u);
  assert.ok(small[0].size > small[1].size); // заголовок карточки остаётся крупнее пояснения
  for (const place of [{ 'd-nyred': { title: { x: 3, y: 3 } } }, { 'd-clear': { nope: { x: 1, y: 1 }, title: null, foot: { x: 'a', y: {} } } }, { 'd-clear': 'x' }, []]) assert.deepEqual(D.compose(d, view(s, place)), a);
});

test('заголовок читается и на полосе шаблона, и под ней', () => {
  for (const d of D.LIST.filter((x) => x.v2)) {
    const at = (y) => D.compose(d, view(sec('compare', 2), { [d.id]: { title: { x: 1, y } } })).find((o) => o.role === 'title').c;
    assert.equal(at(0.1), d.strip); assert.equal(at(3.5), d.k.ink);
  }
});

test('PowerPoint получает блок на том же месте, что и предпросмотр', async () => {
  const os = require('node:os'), path = require('node:path'), fs = require('node:fs');
  const { exportDoc } = require('../generators.js'), JSZip = require('jszip');
  const s = sec('row', 3); s.place = { 'd-clear': { title: { x: 2, y: 4.2 }, 'row3:1': { x: 1, y: 1, w: 3, h: 2 } } };
  const doc = { kind: 'slides', title: 'Т', design: 'd-clear', sections: [s], cards: [], thanks: false, place: { title: { 'd-clear': { title: { x: 3, y: 2.5 } } } } };
  const f = path.join(os.tmpdir(), `sm-arrange-${process.pid}.pptx`);
  try {
    await exportDoc(doc, 'pptx', f, { labels: {}, lang: 'ru' });
    const zip = await JSZip.loadAsync(fs.readFileSync(f)), off = (x, y) => `<a:off x="${Math.round(x * 914400)}" y="${Math.round(y * 914400)}"/>`;
    assert.ok((await zip.file('ppt/slides/slide1.xml').async('string')).includes(off(3, 2.5)));
    const x2 = await zip.file('ppt/slides/slide2.xml').async('string');
    assert.ok(x2.includes(off(2, 4.2)) && x2.includes(off(1, 1)));
  } finally { fs.rmSync(f, { force: true }); }
});
