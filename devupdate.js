/* Быстрое обновление для разработчика: сравнивает папку проекта с установленной программой
 * и собирает новый app.asar без установщика. Библиотеки (node_modules) берутся из старого архива.
 * Нужен и программе (показать кнопку), и build/quick-update.js (обновить). */
const path = require('path'), crypto = require('crypto');
// внутри Electron обычный fs считает .asar папкой, а нам нужен сам файл
const fs = (() => { try { return require('original-fs'); } catch { return require('fs'); } })();

const BLOCK = 4194304;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// Файлы программы: те же, что попадают в установщик (build.files в package.json)
function appFiles(project) {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(project, dir), { withFileTypes: true })) {
      if (/^(\.|thumbs\.db$|desktop\.ini$)/i.test(e.name)) continue;
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(p); else if (e.isFile()) out.push(p);
    }
  };
  for (const p of readJson(path.join(project, 'package.json')).build.files) {
    if (p.endsWith('/**/*')) walk(p.slice(0, -5)); else out.push(p);
  }
  return out.sort();
}

// electron-builder кладёт в программу package.json без настроек сборки
function packageJson(project) {
  const { scripts, devDependencies, build, ...rest } = readJson(path.join(project, 'package.json'));
  return rest;
}

// Архив: 8 байт с размером заголовка, заголовок JSON, дальше содержимое файлов подряд
function openAsar(file) {
  const fd = fs.openSync(file, 'r');
  const read = (pos, size) => {
    const b = Buffer.alloc(size);
    for (let n = 0; n < size;) { const k = fs.readSync(fd, b, n, size - n, pos + n); if (!k) throw new Error('app.asar обрывается'); n += k; }
    return b;
  };
  try {
    const size = read(0, 8).readUInt32LE(4), head = read(8, size);
    const { files } = JSON.parse(head.toString('utf8', 8, 8 + head.readUInt32LE(4)));
    return { files, read: (e) => read(8 + size + Number(e.offset), e.size), close: () => fs.closeSync(fd) };
  } catch (e) { fs.closeSync(fd); throw e; }
}
function flat(files, dir = '', out = new Map()) {
  for (const [k, v] of Object.entries(files)) if (v.files) flat(v.files, dir + k + '/', out); else out.set(dir + k, v);
  return out;
}

// Что изменилось. stop: 'deps' или 'electron', если одной заменой файлов не обойтись. key: отпечаток, чтобы не спрашивать дважды об одном
function compare(project, asarFile, electron) {
  const a = openAsar(asarFile);
  try {
    const { node_modules: libs, ...own } = a.files, old = flat(own), lib = flat((libs && libs.files) || {});
    const pkg = packageJson(project), was = JSON.parse(a.read(old.get('package.json')));
    const changed = [], marks = [];
    const add = (p, mark) => { changed.push(p); marks.push(p + mark); };
    if (JSON.stringify(pkg) !== JSON.stringify(was)) add('package.json', JSON.stringify(pkg));
    old.delete('package.json');
    for (const p of appFiles(project)) {
      const h = sha(fs.readFileSync(path.join(project, p))), e = old.get(p);
      if (!e || e.integrity.hash !== h) add(p, h);
      old.delete(p);
    }
    for (const p of old.keys()) add(p, '-');
    const version = (read) => { try { return JSON.parse(read()).version; } catch { return ''; } };
    const deps = pkg.dependencies || {};
    const sameDeps = JSON.stringify(deps) === JSON.stringify(was.dependencies || {}) && Object.keys(deps).every((n) =>
      version(() => fs.readFileSync(path.join(project, 'node_modules', n, 'package.json'), 'utf8')) === version(() => a.read(lib.get(n + '/package.json'))));
    const next = version(() => fs.readFileSync(path.join(project, 'node_modules/electron/package.json'), 'utf8'));
    const stop = !sameDeps ? 'deps' : electron && next !== electron ? 'electron' : '';
    return { changed, stop, version: pkg.version, from: was.version, key: sha(marks.join('\n')) };
  } finally { a.close(); }
}

// Недописанный код не ставим: программа с ним не откроется
function checkSyntax(name, code) {
  if (name.endsWith('.js')) try { require('vm').compileFunction(code.toString('utf8'), [], { filename: name }); }
  catch (e) { throw new Error(`Ошибка в ${String(e.stack).split('\n')[0]}: ${e.message}`); }
}

function pack(project, asarFile, out) {
  const a = openAsar(asarFile), root = { files: {} }, body = [];
  let offset = 0;
  const put = (e, get) => { e.offset = String(offset); offset += e.size; body.push(get); };
  try {
    const keep = (files) => Object.fromEntries(Object.entries(files).map(([k, v]) => {
      if (v.files) return [k, { ...v, files: keep(v.files) }];
      const e = { ...v };
      if (v.offset != null) put(e, () => a.read(v)); // у ссылок и распакованных файлов содержимого в архиве нет
      return [k, e];
    }));
    if (a.files.node_modules) root.files.node_modules = { ...a.files.node_modules, files: keep(a.files.node_modules.files) };
    const own = [['package.json', Buffer.from(JSON.stringify(packageJson(project), null, 2))],
      ...appFiles(project).map((p) => [p, fs.readFileSync(path.join(project, p))])];
    for (const [p, data] of own) {
      checkSyntax(p, data);
      const dirs = p.split('/'), name = dirs.pop(), blocks = [];
      for (let i = 0; i === 0 || i < data.length; i += BLOCK) blocks.push(sha(data.subarray(i, i + BLOCK)));
      const e = { size: data.length, integrity: { algorithm: 'SHA256', hash: sha(data), blockSize: BLOCK, blocks } };
      put(e, () => data);
      dirs.reduce((d, x) => (d.files[x] ||= { files: {} }), root).files[name] = e;
    }
    const json = Buffer.from(JSON.stringify(root)), pad = (4 - (json.length % 4)) % 4;
    const head = Buffer.alloc(16 + json.length + pad);
    [4, 8 + json.length + pad, 4 + json.length + pad, json.length].forEach((n, i) => head.writeUInt32LE(n, i * 4));
    json.copy(head, 16);
    const fd = fs.openSync(out, 'w');
    try { fs.writeFileSync(fd, head); for (const get of body) fs.writeFileSync(fd, get()); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  } finally { a.close(); }
}

module.exports = { appFiles, compare, pack };
