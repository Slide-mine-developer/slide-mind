// Рисует фон «стеклянных» окон (обновление, ошибки, установка): npx electron build/setup-ui/make-bg.js
// Берёт картинки шаблонов из renderer/art, размывает их и сохраняет:
//   renderer/assets/glass-bg.jpg  фон окна программы (renderer/glass.css)
//   build/setup-ui/bg.png         то же с готовой карточкой, логотипом и названием для установщика (SetupUI.cs)
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const at = (...p) => path.join(__dirname, '..', '..', ...p);
const TILES = ['lines', 'campus', 'teal', 'nynight', 'lattice', 'orbit', 'clear', 'nyred', 'poster', 'flute', 'nylights', 'school', 'nyfrost', 'duet', 'dunes', 'retro'];

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'sm-bg-')));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 760, height: 512, useContentSize: true, frame: false, show: false, webPreferences: { offscreen: { deviceScaleFactor: 2 } } });
  let last; w.webContents.on('paint', (_e, _r, img) => { last = img; });
  const js = (code) => w.webContents.executeJavaScript(code);
  const shot = async () => {
    await new Promise((r) => setTimeout(r, 900));
    const s = last.getSize();
    if (s.width !== 1520 || s.height !== 1024) throw new Error('size ' + JSON.stringify(s));
    return last;
  };

  const page = path.join(app.getPath('userData'), 'bg.html');
  fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;height:512px;overflow:hidden;background:#19191b;position:relative}
    div{position:absolute;left:50%;top:50%;width:1180px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;transform:translate(-50%,-50%) rotate(-7deg);filter:blur(6px) saturate(1.25)}
    img{width:100%;display:block;border-radius:10px}
    body::after{content:"";position:absolute;inset:0;background:rgba(18,18,20,.3)}</style>
    <div>${TILES.map((t) => `<img src="${pathToFileURL(at('renderer', 'art', t + '-cover.jpg'))}">`).join('')}</div>`);
  await w.loadFile(page);
  await js('Promise.all([...document.images].map((i) => i.decode())).then(() => 1)');
  fs.writeFileSync(at('renderer', 'assets', 'glass-bg.jpg'), (await shot()).toJPEG(88));

  // карточку снимаем с настоящего окна программы, чтобы оба вида совпадали
  await w.loadFile(at('renderer', 'glass.html'));
  await js(`document.getElementById('title').textContent = 'Slide-Mind'; document.getElementById('sub').textContent = '\\u00a0';
    for (const e of document.querySelectorAll('footer, #points, #detail, .winbtns')) e.style.visibility = 'hidden';
    document.fonts.load('600 25px Unbounded').then(() => 1)`);
  fs.writeFileSync(at('build', 'setup-ui', 'bg.png'), (await shot()).toPNG());
  console.log('bg ok'); app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
