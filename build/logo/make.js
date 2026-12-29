// Рисует логотип Slide-Mind во всех размерах: npx electron build/logo/make.js
// Рисунок задан здесь, остальные файлы логотипа руками не правим.
const { app, BrowserWindow } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), at = (...p) => path.join(ROOT, ...p);

const spark = (r) => { const q = r * 0.15, m = 256; return `M${m} ${m - r}Q${m + q} ${m - q} ${m + r} ${m}Q${m + q} ${m + q} ${m} ${m + r}Q${m - q} ${m + q} ${m - r} ${m}Q${m - q} ${m - q} ${m} ${m - r}Z`; };
// k: во сколько раз крупнее рисунок; rim: толщина светлого ободка (виден на тёмной панели задач); tiny: без искры, она в 16–24 точках превращается в пятно
const svg = ({ k = 1, rim = 5, tiny = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B2624"/><stop offset="1" stop-color="#121113"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#g)"/><rect x="${rim / 2}" y="${rim / 2}" width="${512 - rim}" height="${512 - rim}" rx="${116 - rim / 2}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="${rim}"/><g transform="translate(256 256) scale(${k}) translate(-256 -256)"><rect x="88" y="104" width="244" height="216" rx="52" fill="#E0A077"/><rect x="180" y="192" width="244" height="216" rx="52" fill="#FFF6EC"/><path d="M232 192H332V268a52 52 0 0 1-52 52H180V244a52 52 0 0 1 52-52Z" fill="#B8622F"/>${tiny ? '' : `<path d="${spark(k > 1 ? 58 : 52)}" fill="#FFF6EC"/>`}</g></svg>`;
const forSize = (n) => svg(n <= 24 ? { k: 1.22, rim: 512 / n, tiny: true } : n <= 48 ? { k: 1.12, rim: 512 / n } : {});

// ICO из PNG: такие значки понимает Windows начиная с Vista
function ico(list) {
  const head = Buffer.alloc(6 + 16 * list.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4);
  let off = head.length;
  list.forEach(([n, b], i) => { const p = 6 + 16 * i; head[p] = head[p + 1] = n % 256; head.writeUInt16LE(1, p + 4); head.writeUInt16LE(32, p + 6); head.writeUInt32LE(b.length, p + 8); head.writeUInt32LE(off, p + 12); off += b.length; });
  return Buffer.concat([head, ...list.map((x) => x[1])]);
}

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'sm-logo-')));
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,<meta charset=utf-8>');
  const draw = async (cw, ch, body) => Buffer.from((await w.webContents.executeJavaScript(`(async()=>{const c=document.createElement('canvas');c.width=${cw};c.height=${ch};const g=c.getContext('2d');g.imageSmoothingQuality='high';const pic=async(u)=>{const i=new Image();i.src=u;await i.decode();return i};${body};return c.toDataURL('image/png')})()`)).split(',')[1], 'base64');
  const uri = (s) => JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'));
  const icon = (n, cw = n, ch = n) => draw(cw, ch, `g.drawImage(await pic(${uri(forSize(n))}),${(cw - n) / 2},${(ch - n) / 2},${n},${n})`);
  const save = (b, ...files) => files.forEach((f) => fs.writeFileSync(f, b));

  save(svg(), at('build', 'logo', 'logo.svg'));
  save(await icon(512), at('build', 'icon.png'), at('renderer', 'assets', 'logo.png'));
  save(await icon(128), at('renderer', 'assets', 'logo-128.png'));
  const sizes = []; for (const n of [16, 20, 24, 32, 40, 48, 64, 128, 256]) sizes.push([n, await icon(n)]);
  save(ico(sizes), at('build', 'icon.ico'), at('renderer', 'assets', 'icon.ico'));
  const store = (f) => at('build', 'appx', f);
  save(await icon(150), store('Square150x150Logo.png')); save(await icon(44), store('Square44x44Logo.png')); save(await icon(50), store('StoreLogo.png')); save(await icon(150, 310, 150), store('Wide310x150Logo.png'));

  // Фон окна установщика: место логотипа закрашиваем соседними точками и рисуем поверх
  const bg = at('build', 'setup-ui', 'bg.png'), old = JSON.stringify('data:image/png;base64,' + fs.readFileSync(bg).toString('base64'));
  save(await draw(1520, 1024, `g.drawImage(await pic(${old}),0,0);
    const x0=178,x1=318,y0=186,hh=140,d=g.getImageData(x0,y0,x1-x0+1,hh),wd=x1-x0+1;
    for(let y=0;y<hh;y++)for(let x=1;x<wd-1;x++)for(let c=0;c<3;c++){const a=d.data[(y*wd)*4+c],b=d.data[(y*wd+wd-1)*4+c];d.data[(y*wd+x)*4+c]=Math.round(a+(b-a)*x/(wd-1))}
    g.putImageData(d,x0,y0);g.drawImage(await pic(${uri(svg())}),184,192,128,128)`), bg);
  console.log('logo ok'); app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
