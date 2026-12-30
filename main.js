const { app, BrowserWindow, Menu, ipcMain, dialog, safeStorage, shell, globalShortcut, net, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { exportDoc } = require('./generators');
const { examPart, assistDeck, translateQuery, generateWithAI, generateCards, rewriteSection, generateQuiz, generateNotes, generateDefense, MODELS, GROQ_MODELS } = require('./ai');
const { parsePptx, planRestore, writeAtomic, validId, readProjects, projectInfo, trashProject, purgeTrash, listTrash, restoreProject, removeTrash, finishBeforeClose } = require('./features.js');
const { openGlass, patchGlass, closeGlass, glassOpen } = require('./glass.js');
const { closePresenter, watchScreens } = require('./presenter.js');
const DESIGNS = require('./renderer/designs.js');
const I18N = require('./renderer/i18n.js');

// ---------- Настройки ----------
const LANGS = ['ru', 'ro', 'en'];
const ACCENTS = ['violet', 'blue', 'teal', 'green', 'orange', 'pink'];

// Перенос данных из папки со старым внутренним именем (проекты, настройки, ключ), чтобы ничего не потерялось
(function migrateOldData() {
  try {
    const cur = app.getPath('userData');
    if (fs.existsSync(path.join(cur, 'projects')) || fs.existsSync(path.join(cur, 'settings.json'))) return;
    const base = path.dirname(cur);
    for (const name of ['study-helper', 'Study Helper', 'Slide-Mind', 'slide-mind']) {
      const old = path.join(base, name);
      if (old !== cur && (fs.existsSync(path.join(old, 'projects')) || fs.existsSync(path.join(old, 'settings.json')))) {
        fs.mkdirSync(cur, { recursive: true });
        for (const f of ['projects', 'settings.json', 'api-key.bin']) {
          if (fs.existsSync(path.join(old, f))) fs.cpSync(path.join(old, f), path.join(cur, f), { recursive: true });
        }
        return;
      }
    }
  } catch { /* не критично */ }
})();

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

function defaults() {
  const loc = String(app.getLocale() || '').slice(0, 2);
  return {
    lang: LANGS.includes(loc) ? loc : 'ru', appTheme: 'auto', accent: 'violet', aiLang: 'auto', model: 'auto',
    level: 0, defaultDesign: DESIGNS.fresh(), footer: '', thanks: true, live: true, provider: 'gemini', groqModel: 'auto', orModel: 'openrouter/free', customUrl: '', customModel: '', customDesigns: [], transition: 'fade',
  };
}

const HEX6 = /^[0-9A-Fa-f]{6}$/;
function cleanCustom(list) {
  const out = [];
  for (const x of Array.isArray(list) ? list : []) {
    if (!x || !/^c-[\w-]{1,24}$/.test(String(x.id))) continue;
    const fonts = {
      fHead: DESIGNS.fontOk(x.fHead) ? x.fHead : '', fBody: DESIGNS.fontOk(x.fBody) ? x.fBody : '',
    };
    // «Мой шаблон»: готовый шаблон + выбранные шрифты
    if (x.base) {
      if (!DESIGNS.LIST.some((d) => d.id === x.base && !d.custom)) continue;
      out.push({ id: String(x.id), name: String(x.name || '').slice(0, 30) || 'Моя тема', base: String(x.base), ...fonts });
      if (out.length >= 12) break;
      continue;
    }
    if (!HEX6.test(String(x.bg1)) || !HEX6.test(String(x.accent))) continue;
    out.push({
      ...fonts,
      id: String(x.id), name: String(x.name || '').slice(0, 30) || 'Моя тема', bg1: String(x.bg1).toUpperCase(),
      bg2: HEX6.test(String(x.bg2)) ? String(x.bg2).toUpperCase() : String(x.bg1).toUpperCase(),
      accent: String(x.accent).toUpperCase(), head: x.head === 'Onest' ? 'Onest' : 'Unbounded',
    });
    if (out.length >= 12) break;
  }
  DESIGNS.setCustom(out);
  return out;
}

function sanitize(s, base) {
  const o = { ...base, ...(s || {}) };
  return {
    lang: LANGS.includes(o.lang) ? o.lang : base.lang,
    appTheme: ['auto', 'light', 'dark'].includes(o.appTheme) ? o.appTheme : 'auto',
    accent: ACCENTS.includes(o.accent) ? o.accent : 'violet',
    aiLang: o.aiLang === 'auto' || LANGS.includes(o.aiLang) ? o.aiLang : 'auto',
    model: o.model === 'auto' || MODELS.some((m) => m.id === o.model) ? o.model : 'auto',
    level: [0, 1, 2, 3].includes(Number(o.level)) ? Number(o.level) : 0,
    defaultDesign: DESIGNS.fresh(o.defaultDesign),
    footer: String(o.footer || '').slice(0, 80),
    thanks: o.thanks !== false,
    live: o.live !== false,
    customUrl: /^(https:\/\/|http:\/\/localhost)[^\s]{3,200}$/.test(String(o.customUrl || '')) ? String(o.customUrl) : '',
    customModel: /^[\w.\-:\/]{1,80}$/.test(String(o.customModel || '')) ? String(o.customModel) : '',
    provider: ['gemini', 'groq', 'openrouter', 'custom'].includes(o.provider) ? o.provider : 'gemini',
    orModel: /^[\w.\-:\/]{3,80}$/.test(String(o.orModel || '')) ? String(o.orModel) : 'openrouter/free',
    customDesigns: cleanCustom(o.customDesigns),
    transition: ['none', 'fade', 'slide', 'zoom'].includes(o.transition) ? o.transition : 'fade',
    groqModel: o.groqModel === 'auto' || GROQ_MODELS.some((x) => x.id === o.groqModel) ? o.groqModel : 'auto',
  };
}

function loadSettings() {
  const base = defaults();
  try { return sanitize(JSON.parse(fs.readFileSync(settingsFile(), 'utf8')), base); }
  catch { return base; }
}

const T = (key, vars) => I18N.t(loadSettings().lang, key, vars);

ipcMain.handle('settings:get', () => ({ ...loadSettings(), models: MODELS, groqModels: GROQ_MODELS }));
ipcMain.handle('settings:set', (_e, s) => {
  writeAtomic(settingsFile(), JSON.stringify(sanitize(s, loadSettings())));
  return true;
});

// ---------- Окна «Открыть» и «Сохранить» ----------
// Electron 43+ всегда открывает «Загрузки», поэтому последнюю папку помним сами
const lastDirFile = () => path.join(app.getPath('userData'), 'last-dir.txt');
function lastDir() {
  try {
    const d = fs.readFileSync(lastDirFile(), 'utf8');
    if (fs.statSync(d).isDirectory()) return d;
  } catch { /* первый запуск или папку удалили */ }
  return app.getPath('documents');
}
function rememberDir(d) {
  try { fs.writeFileSync(lastDirFile(), d); } catch { /* не критично */ }
}
async function askOpen(win, opts) {
  const r = await dialog.showOpenDialog(win, { defaultPath: lastDir(), ...opts });
  if (!r.canceled && r.filePaths[0]) rememberDir(opts.properties.includes('openDirectory') ? r.filePaths[0] : path.dirname(r.filePaths[0]));
  return r;
}
async function askSave(win, opts) {
  const r = await dialog.showSaveDialog(win, { ...opts, defaultPath: path.join(lastDir(), opts.defaultPath) });
  if (!r.canceled && r.filePath) rememberDir(path.dirname(r.filePath));
  return r;
}

// ---------- Ключ ИИ ----------
const keyFile = (prov) => path.join(app.getPath('userData'), prov === 'pixabay' ? 'api-key-pixabay.bin' : prov === 'pexels' ? 'api-key-pexels.bin' : prov === 'groq' ? 'api-key-groq.bin' : prov === 'openrouter' ? 'api-key-openrouter.bin' : prov === 'custom' ? 'api-key-custom.bin' : 'api-key.bin');

// Асинхронный safeStorage (синхронный убирают в Electron 46). Ключи, сохранённые старыми версиями, он тоже читает
async function loadKey(prov = loadSettings().provider) {
  try {
    const file = keyFile(prov);
    const buf = fs.readFileSync(file);
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return buf.toString('utf8');
    const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(buf);
    if (shouldReEncrypt) {
      try {
        const data = await safeStorage.encryptStringAsync(result);
        // пока шифровали, пользователь мог сохранить новый ключ: его не затираем
        if (fs.readFileSync(file).equals(buf)) writeAtomic(file, data);
      } catch { /* не критично: старая запись пока читается */ }
    }
    return result;
  } catch {
    return null;
  }
}

async function saveKey(key, prov = 'gemini') {
  const data = (await safeStorage.isAsyncEncryptionAvailable()) ? await safeStorage.encryptStringAsync(key) : Buffer.from(key, 'utf8');
  writeAtomic(keyFile(prov), data);
}

async function aiParams(params) {
  const st = loadSettings();
  const key = await loadKey(st.provider);
  if (!key) throw new Error(T('m.noKey'));
  return [key, { ...params, baseUrl: st.customUrl, provider: st.provider, model: st.provider === 'groq' ? st.groqModel : st.provider === 'openrouter' ? st.orModel : st.provider === 'custom' ? st.customModel : st.model, aiLang: st.aiLang, uiLang: st.lang }];
}

ipcMain.handle('key:has', async () => !!(await loadKey()));
ipcMain.handle('key:hasImg', async (_e, prov) => ['pixabay', 'pexels'].includes(prov) && !!(await loadKey(prov)));
ipcMain.handle('key:save', async (_e, key, prov) => { await saveKey(String(key).trim(), ['groq', 'openrouter', 'custom', 'pixabay', 'pexels'].includes(prov) ? prov : 'gemini'); return true; });
// Проверка ключа Gemini: запрос списка моделей (бесплатный, не тратит лимит генерации)
ipcMain.handle('key:test', async (_e, key) => {
  const k = String(key || '').trim();
  if (!k) return { ok: false, status: 0 };
  try {
    const r = await net.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': k }, signal: AbortSignal.timeout(10000) });
    return { ok: r.ok, status: r.status };
  } catch {
    return { ok: false, status: -1 };
  }
});
ipcMain.handle('clip:read', async () => (await clipboard.readText()).trim().slice(0, 400));
ipcMain.handle('ai:generate', async (_e, params) => generateWithAI(...(await aiParams(params))));
ipcMain.handle('ai:cards', async (_e, params) => generateCards(...(await aiParams(params))));
ipcMain.handle('ai:rewrite', async (_e, params) => rewriteSection(...(await aiParams(params))));
ipcMain.handle('ai:assist', async (_e, params) => assistDeck(...(await aiParams(params))));
ipcMain.handle('ai:exam', async (_e, params) => examPart(...(await aiParams(params))));
ipcMain.handle('ai:quiz', async (_e, params) => generateQuiz(...(await aiParams(params))));
ipcMain.handle('ai:notes', async (_e, params) => generateNotes(...(await aiParams(params))));
ipcMain.handle('ai:defense', async (_e, params) => generateDefense(...(await aiParams(params))));

// Список моделей «своего» сервиса (OpenAI-совместимый /models)
ipcMain.handle('ai:models', async (_e, p) => {
  const st = loadSettings();
  const base = String((p && p.url) || st.customUrl || '').replace(/\/+$/, '');
  if (!/^(https:\/\/|http:\/\/localhost)/.test(base)) throw new Error('url');
  const key = String((p && p.key) || '').trim() || (await loadKey('custom'));
  if (!key) throw new Error(T('m.noKey'));
  const r = await net.fetch(base + '/models', { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`API ${r.status}`);
  const data = await r.json();
  return (Array.isArray(data.data) ? data.data : []).map((x) => String(x.id)).filter(Boolean).slice(0, 500);
});

// ---------- Журнал ошибок и отчёт для разработчика ----------
const logFile = () => path.join(app.getPath('userData'), 'log.txt');
function addLog(line) {
  try {
    const f = logFile();
    let old = '';
    try { old = fs.readFileSync(f, 'utf8'); } catch { /* нет файла */ }
    const lines = (old + `${new Date().toISOString()} ${String(line).slice(0, 600)}\n`).split('\n');
    fs.writeFileSync(f, lines.slice(-120).join('\n'));
  } catch { /* не критично */ }
}
process.on('uncaughtException', (e) => addLog('main: ' + (e && e.stack || e)));
ipcMain.handle('log:add', (_e, line) => { addLog('ui: ' + line); return true; });
async function copyDiag(extra) {
  const st = loadSettings();
  let tail = '';
  try { tail = fs.readFileSync(logFile(), 'utf8').split('\n').slice(-40).join('\n'); } catch { /* пусто */ }
  const text = [
    `Slide-Mind ${app.getVersion()}`,
    `Windows/OS: ${process.platform} ${process.getSystemVersion ? process.getSystemVersion() : ''} (${process.arch})`,
    `Electron ${process.versions.electron}, Chrome ${process.versions.chrome}`,
    `Language: ${st.lang}, AI: ${st.provider}`,
    ...(extra ? [`Error: ${extra}`] : []),
    '--- log ---', tail,
  ].join('\n');
  await clipboard.writeText(text);
  return { version: app.getVersion(), os: `${process.platform} ${process.getSystemVersion ? process.getSystemVersion() : ''} (${process.arch})` };
}
ipcMain.handle('app:diag', () => copyDiag());

// Ошибка в «стеклянном» окне. false: окно занято обновлением, интерфейс покажет обычную подсказку
let glassBusy = false;
function showError(text, parent, buttons, handler) {
  if (glassBusy) return false;
  const base = [{ id: 'ok', label: T('gl.ok'), primary: !buttons }, { id: 'copy', label: T('gl.copy') }];
  openGlass({ mode: 'error', lang: loadSettings().lang, title: T('gl.errTitle'), sub: T('gl.errSub'), detail: text, buttons: [...(buttons || []), ...base] }, async (id) => {
    if (id === 'ok') return closeGlass();
    if (id === 'copy') {
      try { await copyDiag(text); } catch { return; }
      return patchGlass({ buttons: [...(buttons || []), base[0], { id: 'copy', label: T('gl.copied') }] });
    }
    if (handler) handler(id);
  }, parent);
  return true;
}
ipcMain.handle('ui:error', (e, text) => showError(String(text || '').slice(0, 1500), BrowserWindow.fromWebContents(e.sender)));

// ---------- Свой файл как источник текста (.txt, .md, .docx, .pdf) ----------
// exam: для подготовки к экзамену берём файл почти целиком и читаем ещё .pptx
ipcMain.handle('file:readText', async (e, o) => {
  const exam = !!(o && o.exam), max = exam ? 400000 : 40000;
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, {
    title: 'Slide-Mind',
    properties: ['openFile'],
    filters: [{ name: 'Text', extensions: ['txt', 'md', 'docx', 'pdf', ...(exam ? ['pptx'] : [])] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  let text = '';
  if (exam && fs.statSync(file).size > 150e6) throw new Error('big');
  if (exam && /\.pptx$/i.test(file)) {
    const p = await parsePptx(fs.readFileSync(file), require('jszip'));
    text = [p.title, ...p.sections.map((s) => [s.heading, ...s.bullets, s.notes].filter(Boolean).join('\n'))].join('\n\n');
  } else if (/\.pdf$/i.test(file)) {
    let parse;
    try { parse = require('pdf-parse/lib/pdf-parse.js'); } catch { throw new Error('PDFDEP'); }
    text = (await parse(fs.readFileSync(file))).text || '';
  } else if (/\.docx$/i.test(file)) {
    const JSZip = require('jszip');
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    const xml = await zip.file('word/document.xml').async('string');
    text = xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  } else {
    text = fs.readFileSync(file, 'utf8');
  }
  text = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return { name: path.basename(file), text: text.slice(0, max), cut: text.length > max };
});

// ---------- Экспорт и импорт проекта (.slidemind) ----------

// ---------- Каталог шаблонов: пользовательские пакеты .smtemplate ----------
const SHAPES = ['circle', 'ring', 'half', 'quarter', 'tri', 'rect', 'dots', 'lines', 'zig', 'img'];
const NUMF = ['x', 'y', 's', 'w', 'h', 'a', 'r', 'lw', 'gap', 'cols', 'rows', 'n', 'amp', 'rad'];
function cleanShapes(arr, budget) {
  const out = [];
  for (const s of Array.isArray(arr) ? arr.slice(0, 40) : []) {
    if (!s || !SHAPES.includes(s.t)) continue;
    const o = { t: s.t };
    for (const k of NUMF) if (Number.isFinite(Number(s[k])) && s[k] !== null && s[k] !== '') o[k] = Number(s[k]);
    o.c = HEX6.test(String(s.c)) ? String(s.c).toUpperCase() : ['A', 'B', 'T', 'P', 'Q'].includes(s.c) ? s.c : 'A';
    if (s.t === 'img') {
      const src = String(s.src || '');
      if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src) || src.length > 700000 || budget.left < src.length) continue;
      budget.left -= src.length; o.src = src;
    }
    out.push(o);
  }
  return out;
}
function cleanPack(x, budget) {
  if (!x || !HEX6.test(String(x.bg1)) || !HEX6.test(String(x.accent))) return null;
  const d = x.deco || {};
  const deco = {
    title: cleanShapes(d.title, budget), thanks: cleanShapes(d.thanks, budget),
    content: (Array.isArray(d.content) ? d.content.slice(0, 4) : []).map((v) => cleanShapes(v, budget)),
  };
  return {
    id: /^c-t[\w-]{1,22}$/.test(String(x.id)) ? String(x.id) : 'c-t' + crypto.randomBytes(5).toString('hex'),
    name: String(x.name || 'Шаблон').slice(0, 30), author: String(x.author || '').slice(0, 40),
    bg1: String(x.bg1).toUpperCase(), bg2: HEX6.test(String(x.bg2)) ? String(x.bg2).toUpperCase() : String(x.bg1).toUpperCase(),
    accent: String(x.accent).toUpperCase(), accent2: HEX6.test(String(x.accent2)) ? String(x.accent2).toUpperCase() : String(x.accent).toUpperCase(),
    head: x.head === 'Onest' ? 'Onest' : 'Unbounded', deco,
  };
}
const tplFile = () => path.join(app.getPath('userData'), 'templates.json');
function loadTemplates() {
  try {
    const raw = JSON.parse(fs.readFileSync(tplFile(), 'utf8'));
    const budget = { left: 8e6 };
    return (Array.isArray(raw) ? raw : []).slice(0, 60).map((x) => cleanPack(x, budget)).filter(Boolean);
  } catch { return []; }
}
const saveTemplates = (l) => writeAtomic(tplFile(), JSON.stringify(l));
ipcMain.handle('tpl:list', () => loadTemplates());
ipcMain.handle('tpl:import', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Slide-Mind', extensions: ['smtemplate', 'json'] }] });
  if (r.canceled) return { list: loadTemplates(), added: 0, skipped: 0 };
  const list = loadTemplates();
  let added = 0, skipped = 0;
  for (const f of r.filePaths.slice(0, 30)) {
    try {
      if (fs.statSync(f).size > 6e6) { skipped++; continue; }
      const data = JSON.parse(fs.readFileSync(f, 'utf8'));
      const items = Array.isArray(data) ? data : Array.isArray(data.templates) ? data.templates : [data.template || data];
      for (const it of items.slice(0, 30)) {
        const p = cleanPack({ ...it, id: '' }, { left: 3e6 });
        if (p && list.length < 60) { list.push(p); added++; } else skipped++;
      }
    } catch { skipped++; }
  }
  saveTemplates(list);
  return { list, added, skipped };
});
ipcMain.handle('tpl:delete', (e, id) => { const l = loadTemplates().filter((x) => x.id !== id); saveTemplates(l); return l; });
ipcMain.handle('tpl:export', async (e, id) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const p = loadTemplates().find((x) => x.id === id);
  if (!p) return null;
  const r = await askSave(win, { defaultPath: (p.name.replace(/[\\/:*?"<>|]/g, '') || 'template') + '.smtemplate', filters: [{ name: 'Slide-Mind', extensions: ['smtemplate'] }] });
  if (r.canceled || !r.filePath) return null;
  const { id: _i, ...rest } = p;
  fs.writeFileSync(r.filePath, JSON.stringify({ app: 'Slide-Mind', v: 1, template: rest }, null, 1));
  return r.filePath;
});

ipcMain.handle('proj:exportFile', async (e, doc) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const safe = String(doc.title || 'Slide-Mind').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 60) || 'Slide-Mind';
  const r = await askSave(win, {
    defaultPath: safe + '.slidemind',
    filters: [{ name: 'Slide-Mind', extensions: ['slidemind'] }],
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, JSON.stringify({ app: 'Slide-Mind', v: 1, doc }));
  return r.filePath;
});

ipcMain.handle('proj:importFile', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, {
    properties: ['openFile'],
    filters: [{ name: 'Slide-Mind', extensions: ['slidemind', 'json'] }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const data = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  const doc = data && data.doc ? data.doc : data;
  if (!doc || !['notes', 'slides', 'cards'].includes(doc.kind) || !Array.isArray(doc.sections || [])) throw new Error('bad file');
  doc.id = crypto.randomUUID();
  doc.cards = Array.isArray(doc.cards) ? doc.cards : [];
  doc.sections = Array.isArray(doc.sections) ? doc.sections : [];
  doc.updated = Date.now();
  writeAtomic(projectPath(doc.id), JSON.stringify(doc));
  return doc.id;
});

// ---------- Проекты (JSON-файлы в папке данных приложения) ----------
const projectsDir = () => {
  const d = path.join(app.getPath('userData'), 'projects');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const projectPath = (id) => {
  if (!validId(id)) throw new Error('Invalid project id');
  return path.join(projectsDir(), id + '.json');
};

ipcMain.handle('proj:list', () => {
  const { list, broken } = readProjects(projectsDir(), projectInfo);
  return { list: list.sort((a, b) => b.updated - a.updated), broken: broken.length };
});

ipcMain.handle('proj:load', (_e, id) => JSON.parse(fs.readFileSync(projectPath(id), 'utf8')));

ipcMain.handle('proj:save', (_e, doc) => {
  if (!validId(doc.id)) doc.id = crypto.randomUUID();
  doc.updated = Date.now();
  writeAtomic(projectPath(doc.id), JSON.stringify(doc));
  return { id: doc.id, updated: doc.updated };
});

// Удалённые проекты лежат в отдельной папке: список, поиск и резервная копия её не видят
const trashDir = () => path.join(app.getPath('userData'), 'trash');
ipcMain.handle('proj:delete', (_e, id) => {
  trashProject(projectsDir(), trashDir(), id);
  return true;
});
ipcMain.handle('trash:list', () => { purgeTrash(trashDir()); return listTrash(trashDir()); });
ipcMain.handle('trash:restore', (_e, name) => restoreProject(projectsDir(), trashDir(), name, () => crypto.randomUUID()));
ipcMain.handle('trash:remove', (_e, name) => { removeTrash(trashDir(), name); return true; });

ipcMain.handle('app:openProjects', () => shell.openPath(projectsDir()));

// ---------- Сохранение текста (список для Anki) ----------
ipcMain.handle('file:saveText', async (e, p) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const safe = String((p && p.name) || 'Slide-Mind').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 60) || 'Slide-Mind';
  const r = await askSave(win, { defaultPath: safe + '.txt', filters: [{ name: 'TXT', extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, String((p && p.text) || ''), 'utf8');
  return r.filePath;
});

// ---------- Резервная копия всех проектов ----------
const allProjects = () => readProjects(projectsDir());
ipcMain.handle('backup:export', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const day = new Date().toISOString().slice(0, 10);
  const r = await askSave(win, { defaultPath: `Slide-Mind-backup-${day}.smbackup`, filters: [{ name: 'Slide-Mind', extensions: ['smbackup'] }] });
  if (r.canceled || !r.filePath) return null;
  const { list: projects, broken } = allProjects();
  fs.writeFileSync(r.filePath, JSON.stringify({ app: 'Slide-Mind', backup: 1, projects, customDesigns: loadSettings().customDesigns, templates: loadTemplates() }));
  return { path: r.filePath, n: projects.length, broken: broken.length };
});
ipcMain.handle('backup:import', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, { properties: ['openFile'], filters: [{ name: 'Slide-Mind', extensions: ['smbackup'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const data = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  if (!data || data.app !== 'Slide-Mind' || !data.backup || !Array.isArray(data.projects)) throw new Error('bad file');
  const disk = allProjects();
  const plan = planRestore(data.projects, disk.list, () => crypto.randomUUID(), disk.broken.map((f) => f.slice(0, -5)));
  for (const d of plan.write) writeAtomic(projectPath(d.id), JSON.stringify(d));
  // Свои темы и шаблоны добавляем к имеющимся, не заменяя
  const st = loadSettings();
  const have = new Set(st.customDesigns.map((x) => x.id));
  const themes = cleanCustom([...st.customDesigns, ...(Array.isArray(data.customDesigns) ? data.customDesigns : []).filter((x) => x && !have.has(x.id))]);
  writeAtomic(settingsFile(), JSON.stringify({ ...st, customDesigns: themes }));
  const tpls = loadTemplates();
  const ids = new Set(tpls.map((x) => x.id));
  const budget = { left: 8e6 };
  for (const t of Array.isArray(data.templates) ? data.templates.slice(0, 60) : []) {
    const p = cleanPack(t, budget);
    if (p && !ids.has(p.id) && tpls.length < 60) tpls.push(p);
  }
  saveTemplates(tpls);
  return { added: plan.added, copies: plan.copies, skipped: plan.skipped, bad: plan.bad, customDesigns: themes, templates: tpls };
});

// ---------- Открыть PowerPoint (.pptx) ----------
ipcMain.handle('pptx:import', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, { properties: ['openFile'], filters: [{ name: 'PowerPoint', extensions: ['pptx'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  if (fs.statSync(file).size > 150e6) throw new Error('big');
  const res = await parsePptx(fs.readFileSync(file), require('jszip'));
  return { ...res, fileName: path.basename(file).replace(/\.pptx$/i, '') };
});

// ---------- Слайды картинками (PNG) ----------
// Папку выбирает пользователь и хранит только main-процесс; окно показывает слайд, main его снимает.
let pngDir = null;
ipcMain.handle('png:pick', async (e, title) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await askOpen(win, { properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const safe = String(title || 'Slide-Mind').replace(/[\\/:*?"<>|.]/g, '').trim().slice(0, 60) || 'Slide-Mind';
  let dir = path.join(r.filePaths[0], safe + ' PNG');
  for (let n = 2; fs.existsSync(dir); n++) dir = path.join(r.filePaths[0], `${safe} PNG ${n}`);
  fs.mkdirSync(dir);
  pngDir = dir;
  return dir;
});
ipcMain.handle('png:shot', async (e, { rect, index }) => {
  if (!pngDir) throw new Error('no folder');
  const n = Math.max(1, Math.min(999, Math.round(Number(index)) || 1));
  const box = { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) };
  if (!(box.width > 100 && box.height > 50)) throw new Error('rect');
  let img = await e.sender.capturePage(box);
  if (img.isEmpty()) throw new Error('capture');
  img = img.resize({ width: 1920, height: 1080, quality: 'best' });
  fs.writeFileSync(path.join(pngDir, `${String(n).padStart(2, '0')}.png`), img.toPNG());
  return true;
});

// ---------- Картинки ----------
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif' };

ipcMain.handle('img:pick', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await askOpen(win, {
    title: T('m.pickTitle'),
    properties: ['openFile'],
    filters: [{ name: T('m.pickFilter'), extensions: ['png', 'jpg', 'jpeg', 'gif'] }],
  });
  if (canceled || !filePaths[0]) return null;
  const file = filePaths[0];
  if (fs.statSync(file).size > 8 * 1024 * 1024) throw new Error(T('m.fileBig'));
  const mime = MIME[path.extname(file).toLowerCase()] || 'image/png';
  return { src: `data:${mime};base64,${fs.readFileSync(file).toString('base64')}` };
});

// Поиск по Wikimedia Commons: бесплатно, ключ не нужен.
const UA = { 'User-Agent': 'Slide-Mind/1.0 (desktop app for notes and presentations)' };

async function commonsPages(q) {
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: q, gsrnamespace: '6', gsrlimit: '14',
    prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiurlwidth: '640', format: 'json',
  });
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(T('m.wikiFail'));
  const j = await r.json();
  return Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
}

// Запрос на любом языке -> английское название статьи Википедии (Commons лучше ищет по-английски)
async function englishTitle(q) {
  for (const lang of ['ro', 'ru', 'en']) {
    try {
      const url = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
        action: 'query', generator: 'search', gsrsearch: q, gsrlimit: '1',
        prop: 'langlinks', lllang: 'en', format: 'json',
      });
      const r = await fetch(url, { headers: UA });
      if (!r.ok) continue;
      const j = await r.json();
      const p = Object.values(j.query?.pages || {})[0];
      if (!p) continue;
      const en = p.langlinks?.[0]?.['*'];
      if (en) return en;
      if (lang === 'en') return p.title;
    } catch { /* следующий язык */ }
  }
  return null;
}

// Насколько страница Commons относится к теме: сколько обязательных слов встретилось в названии/описании/категориях
function relevance(p, must) {
  if (!must || !must.length) return 1;
  const md = p.imageinfo?.[0]?.extmetadata || {};
  const hay = [p.title, md.ImageDescription?.value, md.ObjectName?.value, md.Categories?.value, md.Artist?.value]
    .filter(Boolean).join(' ').replace(/<[^>]+>/g, ' ').toLowerCase();
  return must.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
}

// схемы, карты, логотипы, рисунки: на слайдах выглядят плохо, нужны именно фотографии
const BAD_IMG = /diagram|chart|graph|\bmap\b|scheme|schematic|logo|icon|infographic|poster|screenshot|drawing|painting|watercolou?r|illustration|sketch|stamp|coat of arms|flag|banner|cartoon|comic|clipart|table|\.svg/i;
// Перевод поискового запроса на английский: по-английски картинок находится заметно больше
const trCache = new Map();
async function toEnglish(q) {
  const text = String(q || '').trim();
  if (!text || !/[^\u0000-\u007f]/.test(text)) return text; // уже по-английски
  if (trCache.has(text)) return trCache.get(text);
  let out = text, done = false;
  // 1) через ИИ, если ключ есть: понимает имена и контекст; ждём не дольше 8 с
  try {
    const st = loadSettings(), key = await loadKey(st.provider);
    if (key) {
      const [k, p] = await aiParams({ text });
      const q = await Promise.race([translateQuery(k, p), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))]);
      if (q) { out = q; done = true; }
    }
  } catch { /* упало: запасной перевод ниже */ }
  if (!done) try {
    const r = await fetch('https://api.mymemory.translated.net/get?' + new URLSearchParams({ q: text.slice(0, 200), langpair: /[\u0400-\u04ff]/.test(text) ? 'ru|en' : 'ro|en' }), { headers: UA, signal: AbortSignal.timeout(5000) });
    if (r.ok) {
      const j = await r.json();
      const t = String((j.responseData && j.responseData.translatedText) || '').trim();
      if (t && !/MYMEMORY|QUERY LENGTH|INVALID/i.test(t) && t.length < 240) out = t.replace(/[.!?]+$/, '');
    }
  } catch { /* без интернета или лимит: ищем как есть */ }
  trCache.set(text, out);
  return out;
}
// Ищет по английскому переводу; если пусто — по исходному тексту
async function searchBoth(q, run) {
  const en = await toEnglish(q);
  let res = [];
  if (en && en !== q) { try { res = await run(en, true); } catch { res = []; } }
  if (!res.length) res = await run(q, false);
  return res;
}

async function searchImages(query, limit = 6, must = null) {
  const q = String(query || '').trim();
  if (!q) return [];
  let pages = await commonsPages(q);
  if (!pages.length) {
    const en = await englishTitle(q);
    if (en && en.toLowerCase() !== q.toLowerCase()) pages = await commonsPages(en);
  }
  if (!pages.length) {
    const words = q.split(/\s+/).filter((w) => w.length > 3).sort((x, y) => y.length - x.length);
    for (const w of words.slice(0, 2)) {
      pages = await commonsPages(w);
      if (pages.length) break;
    }
  }

  const items = pages
    .map((p) => ({ p, ii: p.imageinfo?.[0], rel: relevance(p, must) }))
    .filter(({ p, ii, rel }) => ii?.thumburl && /^image\/(jpeg|png)$/.test(ii.mime) && !BAD_IMG.test(p.title) && (!must || !must.length || rel > 0))
    .sort((x, y) => (y.rel + (y.ii.mime === 'image/jpeg' ? 1 : 0)) - (x.rel + (x.ii.mime === 'image/jpeg' ? 1 : 0)))
    .slice(0, Math.max(limit + 2, 8));

  const results = await Promise.allSettled(items.map(async ({ p, ii }) => {
    const res = await fetch(ii.thumburl, { headers: UA });
    if (!res.ok) throw new Error('thumb');
    const buf = Buffer.from(await res.arrayBuffer());
    const mime = (res.headers.get('content-type') || 'image/jpeg').split(';')[0];
    if (!/^image\/(jpeg|png|gif)$/.test(mime)) throw new Error('format');
    const license = ii.extmetadata?.LicenseShortName?.value || '';
    return {
      src: `data:${mime};base64,${buf.toString('base64')}`,
      w: ii.thumbwidth, h: ii.thumbheight,
      title: p.title.replace(/^File:/, ''),
      credit: `Wikimedia Commons${license ? ' · ' + license : ''}`,
    };
  }));
  return results.filter((x) => x.status === 'fulfilled').map((x) => x.value).slice(0, limit);
}


// ---------- Другие источники картинок ----------
async function toDataUrl(url, extra) {
  const res = await fetch(url, { headers: { ...UA, ...(extra || {}) }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error('thumb');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 3e6) throw new Error('big');
  const mime = (res.headers.get('content-type') || 'image/jpeg').split(';')[0];
  if (!/^image\/(jpeg|png|gif)$/.test(mime)) throw new Error('format');
  return `data:${mime};base64,${buf.toString('base64')}`;
}
const settle = async (items, fn, limit) => (await Promise.allSettled(items.map(fn))).filter((x) => x.status === 'fulfilled' && x.value).map((x) => x.value).slice(0, limit);
const jget = async (url, headers) => {
  const r = await fetch(url, { headers: { ...UA, ...(headers || {}) }, signal: AbortSignal.timeout(15000) });
  if (r.status === 401 || r.status === 403) throw new Error(T('m.imgKey'));
  if (r.status === 429) throw new Error(T('m.imgLimit'));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

async function searchOpenverse(q, limit) {
  const j = await jget('https://api.openverse.org/v1/images/?' + new URLSearchParams({ q, page_size: '12', mature: 'false', license_type: 'commercial' }));
  const rows = (j.results || []).filter((x) => x.thumbnail || x.url);
  return settle(rows, async (x) => {
    const src = await toDataUrl(x.thumbnail || x.url);
    const w = x.width || 640, h = x.height || 400;
    const k = Math.min(1, 640 / w);
    return { src, w: Math.round(w * k), h: Math.round(h * k), title: String(x.title || 'image').slice(0, 80), credit: `Openverse · ${x.creator || '?'} · ${String(x.license || '').toUpperCase()} ${x.license_version || ''}`.trim() };
  }, limit);
}

async function searchWikipedia(q, limit) {
  for (const lang of ['ru', 'ro', 'en']) {
    const j = await jget(`https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
      action: 'query', generator: 'search', gsrsearch: q, gsrlimit: '12', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '800', format: 'json',
    })).catch(() => null);
    const rows = Object.values((j && j.query && j.query.pages) || {}).filter((p) => p.thumbnail).sort((a, b) => a.index - b.index);
    if (!rows.length) continue;
    return settle(rows, async (p) => ({
      src: await toDataUrl(p.thumbnail.source), w: p.thumbnail.width, h: p.thumbnail.height, title: p.title, credit: `Wikipedia (${lang}) · ${p.title}`,
    }), limit);
  }
  return [];
}

async function searchPixabay(q, limit) {
  const key = await loadKey('pixabay');
  if (!key) throw new Error(T('m.imgKey'));
  const j = await jget('https://pixabay.com/api/?' + new URLSearchParams({ key, q, image_type: 'photo', per_page: '12', safesearch: 'true' }));
  return settle(j.hits || [], async (x) => ({
    src: await toDataUrl(x.webformatURL), w: x.webformatWidth, h: x.webformatHeight, title: String(x.tags || 'image').slice(0, 80), credit: `Pixabay · ${x.user || ''}`,
  }), limit);
}

async function searchPexels(q, limit) {
  const key = await loadKey('pexels');
  if (!key) throw new Error(T('m.imgKey'));
  const j = await jget('https://api.pexels.com/v1/search?' + new URLSearchParams({ query: q, per_page: '12' }), { Authorization: key });
  return settle(j.photos || [], async (x) => {
    const w = 940, h = Math.round((940 * x.height) / x.width);
    return { src: await toDataUrl(x.src.large), w, h, title: String(x.alt || 'photo').slice(0, 80), credit: `Pexels · ${x.photographer || ''}` };
  }, limit);
}

const SOURCES = { openverse: searchOpenverse, wikipedia: searchWikipedia, pixabay: searchPixabay, pexels: searchPexels };
ipcMain.handle('img:search', (_e, query, source) => {
  const q = String(query || '').trim();
  if (!q) return [];
  return searchBoth(q, (qq) => (SOURCES[source] ? SOURCES[source](qq, 8) : searchImages(qq, 6)));
});


// Автоподбор: для каждой записи [запрос1, запрос2, ...] берём первую подходящую по пропорциям картинку
ipcMain.handle('img:auto', async (_e, list) => {
  const out = new Array(list.length).fill(null);
  const used = new Set(); // уже взятые картинки: не повторяем одну и ту же на разных слайдах
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next++;
      const entry = list[i];
      const queries = Array.isArray(entry) ? entry : (entry?.q || []);
      const must = Array.isArray(entry) ? null : (entry?.must || null);
      for (const q of queries) {
        try {
          let found = [];
          const en = await toEnglish(q);
          const tr = en !== q;
          // Если задан ключ Pexels/Pixabay — берём оттуда (фото заметно лучше), иначе общие источники
          for (const prov of ['pexels', 'pixabay']) {
            if (found.length || !(await loadKey(prov))) continue;
            try { found = await SOURCES[prov](en, 6); } catch { found = []; }
          }
          if (!found.length) found = await searchImages(en, 5, tr ? null : must);
          if (!found.length && tr) found = await searchImages(q, 5, must);
          const fresh = found.filter((f) => !used.has(f.title));
          const good = fresh.find((f) => f.w / f.h >= 1.1 && f.w / f.h <= 2.4 && f.w >= 400) || fresh.find((f) => f.w >= 400);
          if (good) { used.add(good.title); out[i] = good; break; }
        } catch { /* пробуем следующий запрос */ }
      }
      if (!out[i] && queries[0]) {
        try {
          const g = (await searchOpenverse(queries[0], 6)).find((f) => f.w >= 400 && !used.has(f.title)) || null;
          if (g) used.add(g.title);
          out[i] = g;
        } catch { /* нет */ }
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
});

// ---------- Экспорт ----------
ipcMain.handle('doc:export', async (e, { doc, format, opts }) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const ext = format === 'handout' ? 'pdf' : format.replace('cards-', '');
  const suffix = format.startsWith('cards-') ? ` (${(opts && opts.labels && opts.labels.cardsWord) || 'cards'})` : '';
  const safeName = ((doc.title || 'document') + suffix).replace(/[\\/:*?"<>|]/g, '_');
  const { canceled, filePath } = await askSave(win, {
    defaultPath: `${safeName}.${ext}`,
    filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
  });
  if (canceled || !filePath) return null;
  await exportDoc(doc, format, filePath, { ...(opts || {}), customDesigns: [...loadSettings().customDesigns, ...loadTemplates()] });
  return filePath;
});

// ---------- Досохранение перед закрытием ----------
const SAVE_WAIT = 8000; // дольше не ждём: окно могло зависнуть
const flushWaits = new Map();
let flushId = 0;
ipcMain.on('app:flushed', (e, id, err) => {
  const w = flushWaits.get(id);
  if (w && w.wc === e.sender) w.done(String(err || '').slice(0, 500));
});
function askFlush(win) {
  const wc = win.webContents, id = ++flushId;
  return new Promise((ok) => {
    const done = (err) => { flushWaits.delete(id); wc.off('render-process-gone', gone); ok(err); };
    const gone = () => done(''); // окно упало: сохранять уже нечего
    flushWaits.set(id, { wc, done });
    wc.on('render-process-gone', gone);
    wc.send('app:flush', id);
  });
}
async function askClose(win, err, signal) {
  const r = await dialog.showMessageBox(win, {
    type: 'warning', title: 'Slide-Mind', message: T('close.title'), detail: err ? `${T('close.fail')}\n\n${err}` : T('close.slow'),
    buttons: [T('close.stay'), T('close.anyway')], defaultId: 0, cancelId: 0, noLink: true, signal,
  });
  return r.response === 1;
}
// true: всё сохранено или пользователь решил закрыть без сохранения
const closing = new WeakMap();
function saveBeforeClose(win) {
  if (win.isDestroyed() || !win.pageReady || win.webContents.isCrashed()) return Promise.resolve(true);
  if (!closing.has(win)) {
    closing.set(win, finishBeforeClose({ flush: () => askFlush(win), ask: (err, signal) => askClose(win, err, signal), ms: SAVE_WAIT })
      .finally(() => closing.delete(win)));
  }
  return closing.get(win);
}

// ---------- Окно ----------
let mainWin = null;
function createWindow() {
  const win = mainWin = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 660,
    title: T('app.name'),
    icon: path.join(__dirname, 'renderer', 'assets', process.platform === 'win32' ? 'icon.ico' : 'logo.png'),
    autoHideMenuBar: true,
    show: false,
    backgroundColor: '#f3ebde',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { if (mainWin === win) mainWin = null; closePresenter(); });
  win.webContents.on('did-finish-load', () => { win.pageReady = true; });
  win.on('close', (e) => {
    if (!win.pageReady || win.webContents.isCrashed()) return;
    e.preventDefault();
    // destroy, а не close: зависшее окно на close не ответит
    saveBeforeClose(win).then((ok) => { if (ok && !win.isDestroyed()) win.destroy(); });
  });
  // Интерфейс упал: предлагаем открыть его заново (последнее сохранение проекта на диске)
  win.webContents.on('render-process-gone', (_e, d) => {
    closePresenter();
    win.pageReady = false;
    if (d.reason === 'clean-exit' || win.isDestroyed()) return;
    addLog('renderer gone: ' + d.reason);
    showError(T('gl.crash'), win, [{ id: 'reload', label: T('gl.reload'), primary: true }], () => { closeGlass(); if (!win.isDestroyed()) win.reload(); });
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// Установщик создаёт ярлыки со стандартной иконкой Electron — заменяем её на логотип Slide-Mind
function fixShortcuts() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  try {
    const marker = path.join(app.getPath('userData'), 'shortcuts.json');
    let last = '';
    try { last = JSON.parse(fs.readFileSync(marker, 'utf8')).exe; } catch { /* первый запуск */ }
    if (last === process.execPath) return;
    const links = [
      path.join(app.getPath('desktop'), 'Slide-Mind.lnk'),
      path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Slide-Mind.lnk'),
    ];
    for (const l of links) {
      if (!fs.existsSync(l)) continue;
      shell.writeShortcutLink(l, 'replace', {
        target: process.execPath, cwd: path.dirname(process.execPath),
        icon: path.join(process.resourcesPath, 'icon.ico'), iconIndex: 0,
        appUserModelId: 'com.slidemind.app', description: 'Slide-Mind',
      });
    }
    fs.writeFileSync(marker, JSON.stringify({ exe: process.execPath }));
  } catch { /* не критично */ }
}


// ===== Обновления: проверяем последний релиз на GitHub, скачиваем установщик и запускаем его =====
const REPO = 'Slide-mine-developer/slide-mind';
const verNum = (v) => String(v).replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0);
function isNewer(a, b) {
  const x = verNum(a), y = verNum(b);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}
// Первые пункты из описания релиза: показываем их, пока качается обновление
const releaseNotes = (body) => String(body || '').split('\n').filter((l) => /^\s*[-*] /.test(l))
  .map((l) => l.replace(/^\s*[-*] /, '').replace(/[*`]/g, '').trim()).filter(Boolean).slice(0, 3);
let updateInfo = null;
ipcMain.handle('update:check', async () => {
  try {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Slide-Mind/1.0' } });
    if (!r.ok) return null;
    const rel = await r.json();
    const asset = (rel.assets || []).find((a) => /^Slide-Mind(-Setup)?\.exe$/i.test(a.name));
    if (!asset || !isNewer(rel.tag_name, app.getVersion())) return null;
    if (!asset.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) return null;
    if (!/^sha256:[0-9a-f]{64}$/i.test(String(asset.digest))) return null;
    updateInfo = { version: String(rel.tag_name).replace(/^v/i, ''), url: asset.browser_download_url, sha256: asset.digest.slice(7).toLowerCase(), size: asset.size || 0, notes: releaseNotes(rel.body) };
    return { version: updateInfo.version };
  } catch { return null; }
});
ipcMain.handle('update:install', (e) => {
  if (!updateInfo || glassBusy) return false;
  runUpdate(updateInfo, BrowserWindow.fromWebContents(e.sender));
  return true;
});

async function runUpdate(info, parent) {
  glassBusy = true;
  const ctl = new AbortController();
  let cancelled = false, stall = null;
  const lang = loadSettings().lang;
  const mb = (n) => Math.round(n / 1048576);
  openGlass({
    mode: 'progress', lang, title: `Slide-Mind ${info.version}`, sub: T('gl.updSub'), status: T('upd.loading'), progress: 0, buttons: [],
    points: lang === 'ru' && info.notes.length ? info.notes : [T('gl.p1'), T('gl.p2'), T('gl.p3')],
  }, () => { cancelled = true; ctl.abort(); }, parent);
  // нет данных 30 секунд: считаем, что связь пропала
  const alive = () => { clearTimeout(stall); stall = setTimeout(() => ctl.abort(), 30000); };
  try {
    alive();
    const r = await net.fetch(info.url, { signal: ctl.signal });
    if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
    const total = info.size || Number(r.headers.get('content-length')) || 0;
    const hash = crypto.createHash('sha256'), parts = [], reader = r.body.getReader();
    let got = 0, last = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      parts.push(value); hash.update(value); got += value.length;
      if (Date.now() - last > 120) {
        last = Date.now();
        patchGlass({ progress: total ? got / total : 0, status: total ? T('gl.loaded', { n: mb(got), m: mb(total) }) : T('upd.loading') });
      }
    }
    clearTimeout(stall);
    if (hash.digest('hex') !== info.sha256) throw new Error('sha256');
    patchGlass({ progress: 1, status: T('gl.starting') });
    const file = path.join(app.getPath('temp'), 'Slide-Mind-update.exe');
    await fs.promises.writeFile(file, Buffer.concat(parts));
    if (cancelled) return;
    // Установщик сам закрывает программу, поэтому сохраняем до его запуска
    if (parent && !(await saveBeforeClose(parent))) { cancelled = true; closeGlass(); return; }
    if (cancelled) return;
    const child = require('child_process').spawn(file, [], { detached: true, stdio: 'ignore' });
    await new Promise((ok, no) => { child.once('spawn', ok); child.once('error', no); });
    child.unref();
    setTimeout(() => { glassBusy = false; app.quit(); }, 500); // если пользователь решит остаться, окна ошибок снова работают
  } catch (e) {
    glassBusy = false;
    if (cancelled || !glassOpen()) return;
    addLog('update: ' + (e && e.message || e));
    showError(T('gl.updFail'), parent, [{ id: 'retry', label: T('gl.retry'), primary: true }], () => runUpdate(info, parent));
  } finally {
    clearTimeout(stall);
    if (cancelled) glassBusy = false;
  }
}

// ===== Обновление из папки проекта (только у разработчика) =====
// Папку записывает quick-update.bat при первом запуске; у остальных dev.json нет, и кнопка не появляется
let devLast = { sig: '', res: null };
function devProject() {
  if (!app.isPackaged) return '';
  try {
    const { project } = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'dev.json'), 'utf8'));
    const ok = path.isAbsolute(project) && fs.existsSync(path.join(project, 'quick-update.bat'))
      && JSON.parse(fs.readFileSync(path.join(project, 'package.json'), 'utf8')).name === app.getName();
    return ok ? project : '';
  } catch { return ''; }
}
ipcMain.handle('dev:check', () => {
  const project = devProject(); if (!project) return null;
  try {
    const { appFiles, compare } = require('./devupdate.js');
    // содержимое сравниваем, только если в папке что-то поменялось
    const sig = ['package.json', ...appFiles(project)].map((p) => { const s = fs.statSync(path.join(project, p)); return p + s.size + ':' + s.mtimeMs; }).join('|');
    if (sig !== devLast.sig) {
      const d = compare(project, app.getAppPath(), process.versions.electron);
      devLast = { sig, res: d.changed.length ? { n: d.changed.length, key: d.key } : null };
    }
    return devLast.res;
  } catch (e) { addLog('dev: ' + (e && e.message || e)); return null; }
});
ipcMain.handle('dev:update', async () => {
  const project = devProject(); if (!project) return false;
  process.env.SLIDE_MIND_EXE = process.execPath; process.env.SLIDE_MIND_DATA = app.getPath('userData');
  const err = await shell.openPath(path.join(project, 'quick-update.bat')); // он сам закроет программу, она сохранит проект
  if (err) throw new Error(err);
  return true;
});

app.setAppUserModelId('com.slidemind.app');
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('app:openUrl', (_e, url) => {
  if (/^https:\/\/(aistudio\.google\.com|console\.groq\.com|openrouter\.ai|pixabay\.com|www\.pexels\.com|slide-mind\.slidemind\.workers\.dev)\//.test(String(url)) || /^https:\/\/github\.com\/Slide-mine-developer\/slide-mind\/issues/.test(String(url))) return shell.openExternal(url);
  return false;
});

// Стандартное меню без «Перезагрузить»: Ctrl+R стирал последнюю правку. Копирование, масштаб и остальное как было
function setMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'editMenu' },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }] },
    { role: 'windowMenu' },
  ]));
}

app.whenReady().then(() => {
  setMenu();
  watchScreens();
  createWindow();
  setTimeout(fixShortcuts, 3000);
  setTimeout(() => { try { purgeTrash(trashDir()); } catch { /* не критично */ } }, 3000);
  // Горячая клавиша: Ctrl+Alt+S показывает окно Slide-Mind из любого места
  try {
    globalShortcut.register('CommandOrControl+Alt+S', () => {
      const w = mainWin;
      if (!w) return createWindow();
      if (w.isMinimized()) w.restore();
      w.show(); w.focus();
    });
  } catch { /* сочетание занято другой программой */ }
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
