// Готовит картинки шаблонов для программы: electron build/art/pack.js <папка render.js> <папка renderer/art>
// Под текстом слева фон плавно подтягивается к ровному цвету, чтобы буквы читались на любой картинке.
const { app, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');
const [SRC, OUT] = process.argv.slice(-2);

// картинка: [цвет, сила, до какой доли ширины полная сила, где сходит на нет]
const BACK = {
  'clear-cover': ['1B48CC', 0.6, 0.38, 0.62], 'clear-loud': ['1B48CC', 0.8, 0.42, 0.66], 'clear-end': ['1B48CC', 0.92, 0.44, 0.64],
  'poster-cover': ['F0571F', 0.95, 0.36, 0.5], 'poster-end': ['F0571F', 0.95, 0.4, 0.54],
  'dunes-cover': ['EDB98C', 0.5, 0.25, 0.6], 'dunes-loud': ['EDB98C', 0.5, 0.35, 0.65], 'dunes-end': ['EDB98C', 0.45, 0.3, 0.6],
  'teal-loud': ['075A52', 0.9, 0.42, 0.58], 'bento-loud': ['15151A', 0.95, 0.44, 0.6], 'flute-loud': ['060B3A', 0.95, 0.46, 0.6],
  'school-loud': ['1D4FB4', 0.9, 0.42, 0.62], 'gazette-cover': ['F8F7F4', 0.96, 0.43, 0.55],
  'retro-cover': ['FDF0D5', 0.85, 0.4, 0.52], 'retro-loud': ['124F4B', 0.92, 0.44, 0.6], 'botanic-loud': ['174D22', 0.6, 0.42, 0.6],
  'nynight-cover': ['0D1846', 0.5, 0.1, 0.68], 'nynight-loud': ['0D1846', 0.5, 0.3, 0.74], 'nynight-end': ['0D1846', 0.62, 0.22, 0.78],
  'nyred-cover': ['A01420', 0.6, 0.3, 0.45], 'nyred-end': ['A01420', 0.6, 0.36, 0.48], 'nyfrost-loud': ['1550A6', 0.7, 0.5, 0.66],
};

app.whenReady().then(() => {
  fs.mkdirSync(OUT, { recursive: true });
  let sum = 0;
  for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.jpg'))) {
    const back = BACK[f.slice(0, -4)];
    let data = fs.readFileSync(path.join(SRC, f));
    if (back) {
      const im = nativeImage.createFromBuffer(data), { width: w, height: h } = im.getSize(), px = im.toBitmap();
      const [hex, power, from, to] = back, rgb = [4, 2, 0].map((i) => parseInt(hex.slice(i, i + 2), 16)); // порядок BGR
      for (let x = 0; x < w * to; x++) {
        const t = Math.min(1, Math.max(0, (x / w - from) / (to - from))), a = power * (1 - t * t * (3 - 2 * t));
        for (let y = 0; y < h; y++) for (let c = 0, i = (y * w + x) * 4; c < 3; c++) px[i + c] += (rgb[c] - px[i + c]) * a;
      }
      data = nativeImage.createFromBitmap(px, { width: w, height: h }).toJPEG(90);
    }
    fs.writeFileSync(path.join(OUT, f), data); sum += data.length;
  }
  console.log('packed', fs.readdirSync(OUT).length, (sum / 1048576).toFixed(1) + ' MB');
  app.exit(0);
});
