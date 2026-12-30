const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const D = require('../devupdate.js');
const asar = require('@electron/asar');

// Маленький проект и «установленная» программа, собранная обычным упаковщиком
async function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-')), dir = path.join(root, 'project'), src = path.join(root, 'src'), old = path.join(root, 'app.asar');
  const put = (base, f, x) => { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.writeFileSync(path.join(base, f), typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)); };
  const pkg = { name: 'slide-mind', version: '1.0.0', main: 'main.js', dependencies: { lib: '^1.0.0' } };
  put(dir, 'package.json', { ...pkg, scripts: { a: 'b' }, devDependencies: { x: '1' }, build: { files: ['main.js', 'renderer/**/*'] } });
  put(src, 'package.json', pkg);
  for (const b of [dir, src]) {
    put(b, 'main.js', 'const a = 1; // привет'); put(b, 'renderer/a.js', 'let b;'); put(b, 'renderer/art/x.jpg', Buffer.from([1, 2, 3])); put(b, 'renderer/old.js', '');
    put(b, 'node_modules/lib/package.json', { name: 'lib', version: '1.0.0' }); put(b, 'node_modules/lib/i.js', 'module.exports = 7;');
  }
  put(dir, 'node_modules/electron/package.json', { version: '45.0.0' }); put(dir, 'secret.txt', 'не для программы');
  await asar.createPackage(src, old);
  return { dir, old, out: path.join(root, 'new.asar'), put: (f, x) => put(dir, f, x) };
}

test('быстрое обновление: без изменений молчит, изменения находит и собирает рабочий архив', async () => {
  const { dir, old, out, put } = await setup();
  assert.deepEqual(D.compare(dir, old, '45.0.0').changed, []);
  put('main.js', 'const a = 2; // привет'); put('renderer/new.js', 'let c;'); fs.rmSync(path.join(dir, 'renderer/old.js'));
  put('renderer/art/big.jpg', Buffer.alloc(5e6, 7));
  const d = D.compare(dir, old, '45.0.0');
  assert.deepEqual([d.changed, d.stop], [['main.js', 'renderer/art/big.jpg', 'renderer/new.js', 'renderer/old.js'], '']);
  D.pack(dir, old, out);
  assert.deepEqual(D.compare(dir, out, '45.0.0').changed, []);
  const get = (f) => asar.extractFile(out, path.normalize(f)).toString(); // читает обычный упаковщик, не наш код
  assert.equal(get('main.js'), 'const a = 2; // привет');
  assert.equal(get('node_modules/lib/i.js'), 'module.exports = 7;');
  assert.equal(get('renderer/art/big.jpg').length, 5e6);
  assert.deepEqual(Object.keys(JSON.parse(get('package.json'))), ['name', 'version', 'main', 'dependencies']);
  const list = asar.listPackage(out).join(' ');
  assert.ok(!/old\.js|secret|electron/.test(list), list);
});

test('быстрое обновление: новые библиотеки, другой Electron и недописанный код', async () => {
  const { dir, old, out, put } = await setup();
  assert.equal(D.compare(dir, old, '44.0.0').stop, 'electron');
  put('node_modules/lib/package.json', { name: 'lib', version: '1.1.0' });
  assert.equal(D.compare(dir, old, '45.0.0').stop, 'deps');
  put('main.js', 'const a = {;');
  assert.throws(() => D.pack(dir, old, out), /main\.js/);
  assert.equal(fs.existsSync(out), false);
});

test('devupdate.js попадает в установщик', () => {
  const files = D.appFiles(path.join(__dirname, '..'));
  for (const f of ['devupdate.js', 'main.js', 'renderer/index.html']) assert.ok(files.includes(f), f);
});
