const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const F = require('../features.js');
const SAVER = require('../renderer/saver.js');
const I18N = require('../renderer/i18n.js');

const DAY = 86400000, NOW = 1.8e12;
const setup = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-')), dir = path.join(root, 'projects'), trash = path.join(root, 'trash');
  fs.mkdirSync(dir);
  const put = (f, x) => fs.writeFileSync(path.join(dir, f), typeof x === 'string' ? x : JSON.stringify(x));
  return { dir, trash, put, get: (f) => fs.readFileSync(path.join(dir, f), 'utf8') };
};
const doc = (id, title = id) => ({ id, title, kind: 'slides', sections: [], cards: [] });
const later = () => { let ok, no; const p = new Promise((a, b) => { ok = a; no = b; }); return { p, ok, no }; };
const tick = () => new Promise((r) => setTimeout(r, 5));

test('повреждённые файлы посчитаны, не тронуты и не ломают список', () => {
  const { dir, put, get } = setup();
  put('a.json', { id: 'a', title: 'Старый' }); // без новых полей
  put('b.json', '{"id":"b","tit'); put('c.json', 'null'); put('d.json', { ...doc('d'), sections: [null] }); put('e.json', { ...doc('e'), sections: [{ bullets: 5 }] });
  put('n.json', { ...doc('n'), title: 7, updated: 'x' }); put('a.json.tmp', 'мусор');
  const r = F.readProjects(dir, F.projectInfo);
  assert.deepEqual(r.list.map((p) => p.id), ['a', 'n']);
  assert.deepEqual([r.list[1].title, r.list[1].updated], ['7', 0]);
  assert.deepEqual(r.broken, ['b.json', 'c.json', 'd.json', 'e.json']);
  assert.equal(get('b.json'), '{"id":"b","tit');
});

test('восстановление из копии не перезаписывает повреждённый файл', () => {
  const p = F.planRestore([doc('b'), doc('z')], [], () => 'new', ['b']);
  assert.deepEqual(p.write.map((d) => d.id), ['new', 'z']);
  assert.equal(p.added, 2);
});

test('корзина: удалить и вернуть без изменений', () => {
  const { dir, trash, put, get } = setup();
  put('a.json', doc('a', 'Планеты')); const before = get('a.json');
  F.trashProject(dir, trash, 'a', NOW);
  assert.deepEqual(F.readProjects(dir).list, []);
  const [p] = F.listTrash(trash, NOW + 2 * DAY);
  assert.deepEqual([p.title, p.deleted, p.left], ['Планеты', NOW, 28]);
  assert.deepEqual(F.restoreProject(dir, trash, p.name), { id: 'a', copy: false });
  assert.equal(get('a.json'), before);
  assert.deepEqual(F.listTrash(trash, NOW), []);
  assert.equal(F.trashProject(dir, trash, 'none', NOW), null);
});

test('корзина: существующий проект не затирается, одинаковые id не сталкиваются', () => {
  const { dir, trash, put, get } = setup();
  for (const x of ['1', '2']) { put('a.json', doc('a', x)); F.trashProject(dir, trash, 'a', NOW); }
  assert.equal(F.listTrash(trash, NOW).length, 2);
  put('a.json', doc('a', 'живой'));
  const old = F.listTrash(trash, NOW).find((p) => p.title === '1');
  assert.deepEqual(F.restoreProject(dir, trash, old.name, () => 'b'), { id: 'b', copy: true });
  assert.equal(JSON.parse(get('a.json')).title, 'живой');
  assert.deepEqual([JSON.parse(get('b.json')).title, JSON.parse(get('b.json')).id], ['1', 'b']);
  assert.equal(F.listTrash(trash, NOW).length, 1);
});

test('корзина: чистка через 30 дней, чужие файлы и пути не трогаем', () => {
  const { dir, trash, put } = setup();
  for (const [id, at] of [['old', NOW - 30 * DAY], ['fresh', NOW - 30 * DAY + 1]]) { put(id + '.json', doc(id)); F.trashProject(dir, trash, id, at); }
  fs.writeFileSync(path.join(trash, 'note.json'), '{}');
  assert.equal(F.purgeTrash(trash, NOW), 1);
  assert.deepEqual(F.listTrash(trash, NOW).map((p) => [p.title, p.left]), [['fresh', 1]]);
  assert.ok(fs.existsSync(path.join(trash, 'note.json')));
  for (const bad of ['../projects/a.json', 'note.json', null, `${NOW}_../a.json`]) {
    assert.throws(() => F.removeTrash(trash, bad)); assert.throws(() => F.restoreProject(dir, trash, bad));
  }
  assert.throws(() => F.trashProject(dir, trash, '../x'));
  assert.equal(F.purgeTrash(path.join(dir, 'none'), NOW), 0);
});

test('очередь пишет изменённый проект, даже если открыт уже другой', async () => {
  const got = [], gate = later();
  const s = SAVER.make(async (d) => { got.push(d.title); if (got.length === 1) await gate.p; return { id: d.id || 'id' + got.length, updated: 1 }; });
  const a = { title: 'a' }, b = { title: 'b' };
  s.mark(a); const first = s.save(); await tick();
  a.title = 'a2'; s.mark(a); s.mark(b); // правка во время записи и переход в другой проект
  const all = s.flush(); gate.ok(); await first; await all;
  assert.deepEqual(got, ['a', 'a2', 'b']);
  assert.deepEqual([a.id, b.id, s.clean()], ['id1', 'id3', true]);
});

test('очередь: ошибка не теряет правку и не мешает другим', async () => {
  let bad = true; const got = [];
  const s = SAVER.make(async (d) => { if (bad && d.id === 'a') throw new Error('диск'); got.push(d.id); return { id: d.id }; });
  const a = { id: 'a' }; s.mark(a); s.mark({ id: 'b' });
  await assert.rejects(s.flush(), /диск/);
  assert.deepEqual([got, s.clean()], [['b'], false]);
  bad = false; await s.flush();
  assert.deepEqual([got, s.clean()], [['b', 'a'], true]);
  s.mark(a); s.drop(a); await s.flush();
  assert.equal(got.length, 2);
});

test('закрытие окна: сохранено, ошибка, зависание, позднее сохранение', async () => {
  const asked = [];
  const run = (flush, answer) => F.finishBeforeClose({ flush, ms: 20, ask: async (err) => { asked.push(err); return answer; } });
  assert.equal(await run(async () => '', false), true);
  assert.deepEqual(asked, []);
  assert.equal(await run(async () => 'EPERM', false), false);
  assert.equal(await run(async () => { throw new Error('x'); }, true), true);
  assert.equal(await run(() => new Promise(() => {}), true), true);
  assert.equal(await run(() => new Promise(() => {}), false), false);
  assert.deepEqual(asked, ['EPERM', 'x', null, null]);
  const slow = later(); let sig;
  const p = F.finishBeforeClose({ flush: () => slow.p, ms: 5, ask: (_e, signal) => { sig = signal; return new Promise(() => {}); } });
  await new Promise((r) => setTimeout(r, 30)); slow.ok('');
  assert.equal(await p, true); assert.ok(sig.aborted);
});

test('новые тексты есть на трёх языках', () => {
  const keys = Object.keys(I18N.DICT.ru).filter((k) => /^(trash|broken|close)\./.test(k) || k === 'bk.missed');
  assert.ok(keys.length > 15);
  for (const l of ['ro', 'en']) for (const k of keys) assert.ok(I18N.DICT[l][k], l + ' ' + k);
});
