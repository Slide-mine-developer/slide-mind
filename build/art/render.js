/* Рисует картинки шаблонов: electron build/art/render.js <папка> [draft|final] [сцена,сцена] [вид,вид]
 * draft: быстрые маленькие картинки для просмотра, final: полный размер. */
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('force_high_performance_gpu');
process.on('uncaughtException', (e) => { console.log('ERR', e.stack); app.exit(3); });
process.on('unhandledRejection', (e) => { console.log('REJ', (e && e.stack) || e); app.exit(4); });
const [OUT, MODE = 'draft', ONLY = '', VIEWS = ''] = process.argv.slice(process.argv.findIndex((a) => /render\.js$/.test(a)) + 1);
app.setPath('userData', path.join(app.getPath('temp'), 'sm-art-' + process.pid));
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const w = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { backgroundThrottling: false } });
  await w.loadFile(path.join(__dirname, 'blank.html'));
  const js = (c) => w.webContents.executeJavaScript(c);
  await js(fs.readFileSync(path.join(__dirname, 'tracer.js'), 'utf8') + '\n;globalThis.TR = makeTracer(); TR.gpu').then((g) => console.log(g));
  const S = require('./scenes.js');
  const q = MODE === 'final' ? { scale: 1, spp: 400, sec: 24, batch: 6, jpeg: 0.88 } : { scale: 0.4, spp: 120, sec: 4, batch: 12, jpeg: 0.9 };
  for (const [id, s] of Object.entries(S)) {
    if (ONLY && ONLY !== 'all' && !ONLY.split(',').includes(id)) continue;
    for (const [name, v] of Object.entries(s.views)) {
      if (VIEWS && !VIEWS.split(',').includes(name)) continue;
      if (MODE === 'final' && fs.existsSync(path.join(OUT, `${id}-${name}.jpg`))) continue; // удалите файл, чтобы нарисовать заново
      try {
        const r = await js(`TR.render(${JSON.stringify(id)}, ${JSON.stringify(s.glsl)}, ${JSON.stringify({ ...s.all, ...v })}, ${JSON.stringify(q)})`);
        fs.writeFileSync(path.join(OUT, `${id}-${name}.jpg`), Buffer.from(r.url.split(',')[1], 'base64'));
        console.log(id, name, 'spp', r.spp, 'sec', r.sec.toFixed(1), r.err ? 'GLERR ' + r.err : '');
      } catch (e) { console.log('FAIL', id, name, String(e.message || e).slice(0, 600)); break; }
    }
  }
  app.exit(0);
});
