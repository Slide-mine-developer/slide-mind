/* Рисование фонов презентаций на canvas: градиент, размытые пятна света, сетка.
 * Можно подложить свою картинку: она размывается и затемняется (как фото-фон в образце). */

const Paint = (() => {
  const cache = new Map();

  function loadImage(src) {
    return new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function gradientFor(ctx, w, h, angleDeg) {
    const a = ((angleDeg - 90) * Math.PI) / 180;
    const cx = w / 2, cy = h / 2;
    const len = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
    const dx = (Math.cos(a) * len) / 2, dy = (Math.sin(a) * len) / 2;
    return ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  }

  // Мелкое зерно поверх градиента (как «плёночная» фактура в образцах)
  function grain(ctx, w, h) {
    const gw = Math.min(w, 600), gh = Math.max(1, Math.round(gw * h / w));
    const t = document.createElement('canvas'); t.width = gw; t.height = gh;
    const tc = t.getContext('2d'); const im = tc.createImageData(gw, gh);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() * 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 26;
    }
    tc.putImageData(im, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'overlay';
    ctx.drawImage(t, 0, 0, w, h); ctx.restore();
  }

  function paintBase(ctx, w, h, D) {
    const bg = D.bg;
    const g = gradientFor(ctx, w, h, bg.angle || 135);
    bg.base.forEach((c, i) => g.addColorStop(bg.base.length === 1 ? 0 : i / (bg.base.length - 1), DESIGNS.css(c)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (const [x, y, r, col, alpha] of bg.blobs || []) {
      const R = r * Math.max(w, h);
      const rg = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
      rg.addColorStop(0, DESIGNS.css(col, alpha));
      rg.addColorStop(1, DESIGNS.css(col, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }

    if (bg.grain) grain(ctx, w, h);

    if (bg.pattern === 'grid') {
      ctx.strokeStyle = DESIGNS.css(bg.patternColor || 'AFC3E3', 0.55);
      ctx.lineWidth = Math.max(1, w / 1600);
      const step = w / 40;
      ctx.beginPath();
      for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    }
  }

  function paintCustom(ctx, w, h, D, img) {
    // «cover»: картинка заполняет кадр, слегка увеличена, чтобы убрать края размытия
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * 1.06;
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.filter = `blur(${Math.max(2, Math.round(w / 480))}px)`;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.filter = 'none';
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (D.dark) { g.addColorStop(0, 'rgba(8,10,24,.38)'); g.addColorStop(1, 'rgba(8,10,24,.62)'); }
    else { g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,.40)'); }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }


  // ---------- Декор: круги, дуги, точки, зигзаги, наклейки-картинки ----------
  const HEXC = /^[0-9A-Fa-f]{6}$/;
  const num = (v, def, lo, hi) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : def);

  function tone(D, c) {
    if (HEXC.test(String(c))) return String(c);
    if (c === 'B') return D.c.accent2 || D.c.accent;
    if (c === 'T') return D.c.title;
    if (c === 'P') return D.bg.base[0];
    if (c === 'Q') return D.bg.base[D.bg.base.length - 1];
    return D.c.accent;
  }

  // На обычных слайдах декор не должен лежать под заголовком: такие фигуры переносим вниз
  function avoidTitle(s, w, h) {
    const sy = num(s.y, 0.5, -2, 3), sx = num(s.x, 0.5, -2, 3), r = num(s.s, 0.06, 0, 3) * (w / h);
    const reach = s.t === 'zig' || s.t === 'lines' ? num(s.w, 0.3, 0, 3) : 0;
    const hitX = sx + reach > 0.06 && sx - r < 0.94, hitY = sy + r > 0.03 && sy - r < 0.3;
    return hitX && hitY && sy < 0.45 ? { ...s, y: 1 - sy, r: s.r != null ? (Number(s.r) + 180) % 360 : s.r } : s;
  }

  // Фоновые поверхности: размытое пятно, сплошная/градиентная заливка, скруглённая панель
  function paintSurface(ctx, w, h, D, s) {
    const col = tone(D, s.c), a = num(s.a, 1, 0, 1);
    ctx.save();
    if (s.t === 'blob') {
      const R = num(s.s, 0.3, 0, 3) * w, x = num(s.x, 0.5, -2, 3) * w, y = num(s.y, 0.5, -2, 3) * h;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, DESIGNS.css(col, a)); g.addColorStop(0.55, DESIGNS.css(col, a * 0.45)); g.addColorStop(1, DESIGNS.css(col, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else if (s.t === 'fill') {
      if (s.c2) {
        const g = ctx.createRadialGradient(w * 0.5, h * 0.1, 0, w * 0.5, h * 0.5, w * 0.8);
        g.addColorStop(0, DESIGNS.css(tone(D, s.c2), a)); g.addColorStop(1, DESIGNS.css(col, a)); ctx.fillStyle = g;
      } else ctx.fillStyle = DESIGNS.css(col, a);
      ctx.fillRect(0, 0, w, h);
      if (s.c2) grain(ctx, w, h);
    } else {
      const ins = num(s.inset, 0.04, 0, 0.3) * w, rad = num(s.rad, 0.03, 0, 0.3) * w;
      ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = w * 0.02; ctx.shadowOffsetY = w * 0.004;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ins, ins, w - 2 * ins, h - 2 * ins, rad); else ctx.rect(ins, ins, w - 2 * ins, h - 2 * ins);
      ctx.fillStyle = DESIGNS.css(col, a); ctx.fill();
    }
    ctx.restore();
  }

  // Завиток-петля вдоль линии (стиль «Сцена»)
  function drawSwirl(ctx, w, s) {
    const len = num(s.w, 0.3, 0, 3) * w, loops = Math.round(num(s.n, 3, 1, 12)), R = num(s.amp, 0.025, 0.002, 0.3) * w;
    ctx.lineWidth = Math.max(1.5, num(s.lw, 0.003, 0.001, 0.05) * w);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const steps = loops * 60;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * loops * Math.PI * 2;
      const px = (len * i) / steps + R * Math.sin(t) * 1.3 - R * 0.0;
      const py = -R * Math.cos(t) + R * 0.9 * Math.sin(i / steps * Math.PI);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }

  // Глянцевая лента «хром»: узловая петля с металлическим градиентом и бликом
  function drawChrome(ctx, w, s) {
    const R = num(s.s, 0.15, 0.01, 2) * w, tint = HEXC.test(String(s.tint || '')) ? String(s.tint) : null;
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = (i / 200) * Math.PI * 2;
        const px = R * (Math.cos(t) + 0.45 * Math.cos(3 * t)), py = R * 0.62 * (Math.sin(t) - 0.35 * Math.sin(2 * t));
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
    };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const passes = [
      [R * 0.22, '#07080b'], [R * 0.19, '#232a37'], [R * 0.14, tint ? DESIGNS.css(tint, 0.7) : '#667189'],
      [R * 0.085, '#b9c4d8'], [R * 0.03, '#f4f7fc'],
    ];
    for (const [lw, c] of passes) {
      ctx.lineWidth = lw; ctx.strokeStyle = c;
      const k = lw / (R * 0.22);
      ctx.save(); ctx.translate(-R * 0.02 * (1 - k), -R * 0.03 * (1 - k)); path(); ctx.stroke(); ctx.restore();
    }
    ctx.lineWidth = R * 0.012; ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.save(); ctx.translate(-R * 0.05, -R * 0.07); ctx.setLineDash([R * 0.5, R * 0.9]); path(); ctx.stroke(); ctx.restore();
  }

  // ---------- Фото-подобные фоны без внешних картинок: небо с облаками, сеть-«молекулы», мозаика треугольников ----------
  function rng(seed) { let s = (Math.round(seed) * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  function skyPaint(ctx, x, y, w, h, o, D) {
    const nh = Math.max(18, Math.round(h / 10)), nw = Math.max(24, Math.round(w / 10));
    const t = document.createElement('canvas'); t.width = nw; t.height = nh;
    const tc = t.getContext('2d'), im = tc.createImageData(nw, nh), r = rng(o.seed || 3);
    const G = new Float32Array(64 * 64); for (let i = 0; i < G.length; i++) G[i] = r();
    const sm = (v) => v * v * (3 - 2 * v), g = (a, b) => G[(b & 63) * 64 + (a & 63)];
    const noise = (u, v) => {
      const ix = Math.floor(u), iy = Math.floor(v), fx = sm(u - ix), fy = sm(v - iy);
      const a = g(ix, iy) + (g(ix + 1, iy) - g(ix, iy)) * fx, b = g(ix, iy + 1) + (g(ix + 1, iy + 1) - g(ix, iy + 1)) * fx;
      return a + (b - a) * fy;
    };
    const hex = (c) => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
    const c1 = hex(tone(D, o.c || '2E63A6')), c2 = hex(tone(D, o.c2 || 'F2F6FB')), sc = num(o.sc, 2.4, 0.5, 12);
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
      let v = 0, amp = 0.55, f = sc, sum = 0;
      for (let k = 0; k < 4; k++) { v += amp * noise((i / nh) * f + k * 7.3, (j / nh) * f + k * 3.1); sum += amp; amp *= 0.5; f *= 2; }
      v /= sum;
      let c = Math.max(0, Math.min(1, (v - 0.40) / 0.30)); c = c * c * (3 - 2 * c);
      c = Math.min(1, c * (0.55 + 0.6 * (j / nh)) + 0.0);
      const k = (j * nw + i) * 4;
      im.data[k] = c1[0] + (c2[0] - c1[0]) * c; im.data[k + 1] = c1[1] + (c2[1] - c1[1]) * c; im.data[k + 2] = c1[2] + (c2[2] - c1[2]) * c; im.data[k + 3] = 255;
    }
    tc.putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(t, x, y, w, h);
  }

  function meshPaint(ctx, x, y, w, h, o, D) {
    const c1 = tone(D, o.c || '2F78C4'), c2 = tone(D, o.c2 || 'CFE6F7'), r = rng(o.seed || 4);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, DESIGNS.css(c1)); g.addColorStop(1, DESIGNS.css(c2));
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const S = Math.max(w, h);
    for (let i = 0; i < 7; i++) {
      const bx = x + r() * w, by = y + r() * h, br = S * (0.08 + r() * 0.16);
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(255,255,255,.30)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
    }
    const n = Math.round(num(o.n, 40, 6, 200)), pts = [];
    for (let i = 0; i < n; i++) pts.push([x + r() * w, y + r() * h]);
    const thr = Math.sqrt((w * h) / n) * 1.85, u = Math.max(1, S / 1000);
    ctx.lineWidth = u * 1.1;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d < thr) { ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - d / thr) + 0.08})`; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); }
    }
    for (const [px, py] of pts) {
      const pr = u * (2.2 + r() * 3.2), gl = ctx.createRadialGradient(px, py, 0, px, py, pr * 3);
      gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.fillRect(px - pr * 3, py - pr * 3, pr * 6, pr * 6);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Мозаика из треугольников (как на синем небе в образце): плотнее у выбранного края
  function facetPaint(ctx, x, y, w, h, o, D) {
    const r = rng(o.seed || 9), cs = num(o.cell, 0.05, 0.01, 0.4) * Math.max(w, h) * (w > h ? 1 : 1);
    const cols = (Array.isArray(o.cols) && o.cols.length ? o.cols : ['FFFFFF', 'DCE6F2', '4A7FC1']).map((c) => tone(D, c));
    const nx = Math.ceil(w / cs), ny = Math.ceil(h / cs), dir = o.dens || 'br';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const fx = nx > 1 ? i / (nx - 1) : 0, fy = ny > 1 ? j / (ny - 1) : 0;
      const gr = dir === 'br' ? (fx + fy) / 2 : dir === 'bl' ? ((1 - fx) + fy) / 2 : dir === 'tr' ? (fx + (1 - fy)) / 2 : dir === 'tl' ? ((1 - fx) + (1 - fy)) / 2
        : dir === 'r' ? fx : dir === 'l' ? 1 - fx : dir === 'b' ? fy : dir === 't' ? 1 - fy : 0.6;
      if (r() > Math.pow(gr, 1.7) * 1.05) continue;
      const cx = x + i * cs, cy = y + j * cs, k = Math.floor(r() * 4), col = cols[Math.floor(r() * cols.length)];
      const P = [[cx, cy], [cx + cs, cy], [cx + cs, cy + cs], [cx, cy + cs]];
      const tri = [[P[0], P[1], P[2]], [P[1], P[2], P[3]], [P[2], P[3], P[0]], [P[3], P[0], P[1]]][k];
      ctx.fillStyle = DESIGNS.css(col, 0.55 + r() * 0.4);
      ctx.beginPath(); ctx.moveTo(tri[0][0], tri[0][1]); ctx.lineTo(tri[1][0], tri[1][1]); ctx.lineTo(tri[2][0], tri[2][1]); ctx.closePath(); ctx.fill();
    }
  }

  // Горные хребты слоями с дымкой: дальние светлые, ближние тёмные
  function peaksPaint(ctx, x, y, w, h, o, D) {
    const c1 = tone(D, o.c || '12324F'), c2 = tone(D, o.c2 || 'FFFFFF'), r = rng(o.seed || 5);
    const mix = (k) => [0, 2, 4].map((i) => Math.round(parseInt(c2.slice(i, i + 2), 16) * (1 - k) + parseInt(c1.slice(i, i + 2), 16) * k));
    const rgb = (v, al = 1) => `rgba(${v[0]},${v[1]},${v[2]},${al})`;
    const sky = ctx.createLinearGradient(0, y, 0, y + h * 0.7);
    sky.addColorStop(0, rgb(mix(0))); sky.addColorStop(1, rgb(mix(0.14)));
    ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
    for (let L = 0; L < 4; L++) {
      // Ломаная «хребта»: несколько опорных точек и всё более мелкие изломы между ними
      let pts = Array.from({ length: 4 }, () => r() - 0.5), rough = 0.55;
      for (let k = 0; k < 6; k++) {
        const next = [];
        for (let i = 0; i < pts.length - 1; i++) next.push(pts[i], (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * rough);
        next.push(pts[pts.length - 1]);
        pts = next; rough *= 0.54;
      }
      const base = y + h * (0.36 + L * 0.17), amp = h * (0.34 - L * 0.05);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      pts.forEach((v, i) => ctx.lineTo(x + (w * i) / (pts.length - 1), base + v * amp));
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fillStyle = rgb(mix(0.3 + L * 0.23));
      ctx.fill();
      // дымка у подножия, чтобы слои разделялись
      const fog = ctx.createLinearGradient(0, base, 0, base + h * 0.2);
      fog.addColorStop(0, rgb(mix(0), 0)); fog.addColorStop(1, rgb(mix(0), L < 3 ? 0.34 : 0));
      ctx.fillStyle = fog; ctx.fillRect(x, base, w, h * 0.2);
    }
  }

  // Область (прямоугольник или круг) с «фото-подобной» заливкой
  function paintArea(ctx, w, h, D, s, hero) {
    const circle = s.shape === 'circle';
    let x, y, aw, ah;
    if (circle) { const R = num(s.s, 0.14, 0.01, 2) * w; x = num(s.x, 0.5, -2, 3) * w - R; y = num(s.y, 0.5, -2, 3) * h - R; aw = ah = 2 * R; }
    else { x = num(s.x, 0, -2, 3) * w; y = num(s.y, 0, -2, 3) * h; aw = num(s.w, 1, 0, 3) * w; ah = num(s.h, 0.2, 0, 3) * h; }
    ctx.save();
    ctx.globalAlpha = num(s.a, 1, 0, 1);
    ctx.beginPath(); if (circle) ctx.arc(x + aw / 2, y + ah / 2, aw / 2, 0, Math.PI * 2); else ctx.rect(x, y, aw, ah);
    ctx.clip();
    if (hero && ['sky', 'mesh', 'peaks'].includes(s.k)) {
      // Своё фото вместо нарисованного узора: «cover» по области
      const k = Math.max(aw / hero.naturalWidth, ah / hero.naturalHeight), dw = hero.naturalWidth * k, dh = hero.naturalHeight * k;
      ctx.drawImage(hero, x + (aw - dw) / 2, y + (ah - dh) / 2, dw, dh);
    } else if (s.k === 'sky') skyPaint(ctx, x, y, aw, ah, s, D);
    else if (s.k === 'mesh') meshPaint(ctx, x, y, aw, ah, s, D);
    else if (s.k === 'facets') facetPaint(ctx, x, y, aw, ah, s, D);
    else if (s.k === 'peaks') peaksPaint(ctx, x, y, aw, ah, s, D);
    else { ctx.fillStyle = DESIGNS.css(tone(D, s.c), 1); ctx.fillRect(x, y, aw, ah); }
    ctx.restore();
  }

  // ---------- Новогодний декор: ёлки, сугробы, игрушки, гирлянда ----------
  const TAU = Math.PI * 2;
  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, DESIGNS.css(color, a)); g.addColorStop(1, DESIGNS.css(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  function snowflake(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.lineWidth = Math.max(0.6, r * 0.11); ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      ctx.moveTo(0, 0); ctx.lineTo(0, -r);
      for (const [at, len] of [[0.45, 0.32], [0.72, 0.22]]) {
        ctx.moveTo(-r * len, -r * (at + len * 0.8)); ctx.lineTo(0, -r * at); ctx.lineTo(r * len, -r * (at + len * 0.8));
      }
    }
    ctx.stroke(); ctx.restore();
  }

  // Мягкий снег разного размера; узорные снежинки только по краям, чтобы не мешать тексту
  function flurry(ctx, w, h, s) {
    const r = rng(s.seed || 5), color = s.c || 'FFFFFF', a = s.a == null ? 1 : s.a;
    for (let i = 0; i < (s.n || 90); i++) {
      const x = r() * w, y = r() * h, size = w * (0.0012 + r() * r() * 0.0036);
      glow(ctx, x, y, size * 1.8, color, a * (0.35 + r() * 0.65));
    }
    ctx.strokeStyle = DESIGNS.css(color, a * 0.6);
    for (let i = 0; i < (s.big || 0); i++) {
      const side = i % 2, x = w * (side ? 0.72 + r() * 0.26 : 0.02 + r() * 0.26), y = h * (0.05 + r() * 0.6);
      snowflake(ctx, x, y, w * (0.008 + r() * 0.012), r());
    }
  }

  // Пушистая ель: ярусы с провисающими ветками, сверху вниз шире
  function fir(ctx, w, h, s) {
    const x = s.x * w, base = s.y * h, H = s.s * w, half = H * 0.34, tiers = 6;
    ctx.fillStyle = DESIGNS.css(s.trunk || '4A3426');
    ctx.fillRect(x - H * 0.035, base - H * 0.1, H * 0.07, H * 0.12);
    for (let i = 0; i < tiers; i++) {
      const k = i / tiers;
      const top = base - H * (0.42 + k * 0.62), bottom = base - H * (0.07 + k * 0.74), wd = half * (1 - k * 0.72);
      const g = ctx.createLinearGradient(x - wd, 0, x + wd, 0);
      g.addColorStop(0, DESIGNS.css(s.c2)); g.addColorStop(0.5, DESIGNS.css(s.c2)); g.addColorStop(0.52, DESIGNS.css(s.c)); g.addColorStop(1, DESIGNS.css(s.c));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + wd * 0.3, bottom - (bottom - top) * 0.3, x + wd, bottom);
      const n = 5;
      for (let j = 1; j <= n; j++) {
        const px = x + wd - (2 * wd * j) / n, mx = px + wd / n;
        ctx.quadraticCurveTo(mx, bottom - H * 0.055, px, bottom + (j === n ? 0 : H * 0.012));
      }
      ctx.quadraticCurveTo(x - wd * 0.3, bottom - (bottom - top) * 0.3, x, top);
      ctx.fill();
      if (s.snow) {
        ctx.fillStyle = DESIGNS.css(s.snow, 0.92);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.quadraticCurveTo(x + wd * 0.16, top + (bottom - top) * 0.34, x + wd * 0.44, top + (bottom - top) * 0.54);
        ctx.quadraticCurveTo(x + wd * 0.2, top + (bottom - top) * 0.42, x + wd * 0.06, top + (bottom - top) * 0.52);
        ctx.quadraticCurveTo(x - wd * 0.12, top + (bottom - top) * 0.36, x - wd * 0.42, top + (bottom - top) * 0.55);
        ctx.quadraticCurveTo(x - wd * 0.16, top + (bottom - top) * 0.34, x, top);
        ctx.fill();
      }
    }
  }

  // Плавный холм снега: pts — высоты (доли h), равномерно по ширине
  function hill(ctx, w, h, s) {
    const p = s.pts.map((y, i) => [(w * i) / (s.pts.length - 1), y * h]);
    const top = Math.min(...p.map((q) => q[1]));
    const g = ctx.createLinearGradient(0, top, 0, h);
    g.addColorStop(0, DESIGNS.css(s.c)); g.addColorStop(1, DESIGNS.css(s.c2 || s.c));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, h + 2); ctx.lineTo(0, p[0][1]);
    for (let i = 0; i < p.length - 1; i++) {
      const mx = (p[i][0] + p[i + 1][0]) / 2;
      ctx.bezierCurveTo(mx, p[i][1], mx, p[i + 1][1], p[i + 1][0], p[i + 1][1]);
    }
    ctx.lineTo(w, h + 2); ctx.closePath(); ctx.fill();
  }

  function moon(ctx, w, h, s) {
    const x = s.x * w, y = s.y * h, r = s.s * w;
    glow(ctx, x, y, r * 4.5, 'FFE9A8', 0.28);
    ctx.fillStyle = '#FFEDB5';
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI * 0.42, Math.PI * 0.72, false);
    ctx.bezierCurveTo(x + r * 0.15, y + r * 0.72, x + r * 0.72, y - r * 0.05, x + r * Math.cos(-Math.PI * 0.42), y + r * Math.sin(-Math.PI * 0.42));
    ctx.fill();
  }

  // Ёлочный шар на нитке: объём, блик, золотая кайма и крышечка
  function bauble(ctx, w, h, s) {
    const x = s.x * w, y = s.y * h, r = s.s * w;
    ctx.strokeStyle = 'rgba(240,205,130,.85)'; ctx.lineWidth = Math.max(1, w * 0.0011);
    ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x, y - r * 1.32); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - r * 1.3, r * 0.11, 0, TAU); ctx.stroke();
    const cap = ctx.createLinearGradient(x - r * 0.3, 0, x + r * 0.3, 0);
    cap.addColorStop(0, '#9A742C'); cap.addColorStop(0.45, '#FFE9A8'); cap.addColorStop(1, '#A87F30');
    ctx.fillStyle = cap; ctx.fillRect(x - r * 0.26, y - r * 1.2, r * 0.52, r * 0.3);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = r * 0.45; ctx.shadowOffsetY = r * 0.2;
    const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.4, r * 0.05, x, y, r * 1.05);
    g.addColorStop(0, DESIGNS.css(s.c2)); g.addColorStop(0.42, DESIGNS.css(s.c)); g.addColorStop(1, DESIGNS.css(s.c3));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(255,236,180,.75)'; ctx.lineWidth = r * 0.06;
    for (const dy of [-0.14, 0.22]) {
      ctx.beginPath(); ctx.moveTo(x - r, y + r * (dy - 0.12));
      ctx.quadraticCurveTo(x, y + r * (dy + 0.3), x + r, y + r * (dy - 0.12)); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.48, r * 0.22, r * 0.12, -0.6, 0, TAU); ctx.fill();
  }

  // Еловая ветка из угла: изогнутый стебель, боковые веточки и хвоя
  function sprig(ctx, w, h, s) {
    const r = rng(s.seed || 11), L = s.s * w;
    const needles = (x0, y0, cx, cy, x1, y1, len) => {
      const steps = Math.max(12, Math.round(Math.hypot(x1 - x0, y1 - y0) / (w * 0.0035)));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        const px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1;
        const a = Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx));
        for (const side of [-1, 1]) {
          const na = a + side * (0.7 + r() * 0.35), nl = len * (1 - t * 0.45) * (0.75 + r() * 0.5);
          ctx.strokeStyle = DESIGNS.css(r() < 0.5 ? '1F6B4A' : r() < 0.5 ? '2E8A60' : '17553B');
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); ctx.stroke();
        }
      }
      ctx.strokeStyle = '#5A3E28';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
    };
    ctx.save();
    ctx.translate(s.x * w, s.y * h); ctx.rotate(((s.r || 0) * Math.PI) / 180);
    ctx.lineWidth = Math.max(1, L * 0.012); ctx.lineCap = 'round';
    for (const [t, side] of [[0.18, 1], [0.34, -1], [0.52, 1], [0.68, -1]]) {
      const sx = L * t, sy = -L * 0.14 * t * (1 - t) * 2;
      needles(sx, sy, sx + L * 0.14, sy + side * L * 0.1, sx + L * (0.3 - t * 0.12), sy + side * L * (0.24 - t * 0.12), L * 0.075);
    }
    needles(0, 0, L * 0.5, -L * 0.14, L, L * 0.02, L * 0.09);
    ctx.restore();
  }

  // Гирлянда: провод с провисами и лампочки-капли со свечением
  function lights(ctx, w, h, s) {
    const colors = ['FF5A5F', 'FFD34D', '54C7FF', '63E68B', 'FF86D0'];
    const x0 = (s.x0 == null ? -0.02 : s.x0) * w, x1 = (s.x1 == null ? 1.02 : s.x1) * w;
    const n = s.swags || 4, step = (x1 - x0) / n, y = s.y * h, sag = s.sag * h, size = (s.size || 0.012) * w;
    ctx.strokeStyle = 'rgba(8,22,16,.95)'; ctx.lineWidth = Math.max(1, size * 0.22);
    ctx.beginPath(); ctx.moveTo(x0, y);
    for (let i = 0; i < n; i++) ctx.quadraticCurveTo(x0 + step * (i + 0.5), y + sag * 2, x0 + step * (i + 1), y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(233,199,123,.45)'; ctx.lineWidth = Math.max(0.5, size * 0.07); ctx.stroke();
    let k = s.shift || 0;
    for (let i = 0; i < n; i++) for (const t of [0.14, 0.38, 0.62, 0.86]) {
      const px = x0 + step * (i + t), py = y + sag * 4 * t * (1 - t), c = colors[k % colors.length];
      const tilt = Math.atan((sag * 4 * (1 - 2 * t)) / step) * 0.8 + (k % 2 ? 0.14 : -0.14);
      k++;
      ctx.save(); ctx.translate(px, py); ctx.rotate(tilt);
      glow(ctx, 0, size * 1.25, size * 2.6, c, 0.45);
      ctx.fillStyle = '#20382C'; ctx.fillRect(-size * 0.28, -size * 0.05, size * 0.56, size * 0.55);
      const g = ctx.createRadialGradient(-size * 0.18, size * 0.95, size * 0.05, 0, size * 1.25, size);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, DESIGNS.css(c)); g.addColorStop(1, DESIGNS.css(c, 0.85));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-size * 0.3, size * 0.45);
      ctx.bezierCurveTo(-size * 0.85, size * 1.1, -size * 0.45, size * 2.05, 0, size * 2.15);
      ctx.bezierCurveTo(size * 0.45, size * 2.05, size * 0.85, size * 1.1, size * 0.3, size * 0.45);
      ctx.fill(); ctx.restore();
    }
  }

  const WINTER = { flurry, fir, hill, moon, bauble, sprig, lights };

  async function paintDeco(ctx, w, h, D, shapes, kind, hero) {
    for (let s of (shapes || []).slice(0, 60)) {
      if (s.t === 'path') {
        ctx.save(); ctx.scale(w / 1000, w / 1000);
        let paint = DESIGNS.css(tone(D, s.c));
        if (s.c2 && s.g) {
          const g = s.g.length === 4 ? ctx.createLinearGradient(...s.g) : ctx.createRadialGradient(s.g[0], s.g[1], 0, s.g[0], s.g[1], s.g[2]);
          g.addColorStop(0, paint); g.addColorStop(1, DESIGNS.css(tone(D, s.c2))); paint = g;
        }
        ctx.globalAlpha = num(s.a, 1, 0, 1);
        const p2 = new Path2D(String(s.d));
        if (s.lw) { ctx.lineWidth = num(s.lw, 1, 0.1, 60); if (s.round) ctx.lineCap = 'round'; ctx.strokeStyle = paint; ctx.stroke(p2); } else { ctx.fillStyle = paint; ctx.fill(p2); }
        ctx.restore(); continue;
      }
      if (s.t === 'winter') { ctx.save(); WINTER[s.k]?.(ctx, w, h, s); ctx.restore(); continue; }
      if (kind === 'content' && !['blob', 'panel', 'fill', 'area'].includes(s.t)) s = avoidTitle(s, w, h);
      if (s.t === 'area') { paintArea(ctx, w, h, D, s, hero); continue; }
      if (s.t === 'panel' || s.t === 'fill' || s.t === 'blob') { paintSurface(ctx, w, h, D, s); continue; }
      const col = DESIGNS.css(tone(D, s.c), num(s.a, 1, 0, 1));
      const x = num(s.x, 0.5, -2, 3) * w, y = num(s.y, 0.5, -2, 3) * h, r = num(s.s, 0.1, 0, 3) * w;
      const rot = (num(s.r, 0, -360, 360) * Math.PI) / 180;
      ctx.save();
      ctx.fillStyle = col; ctx.strokeStyle = col;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      switch (s.t) {
        case 'circle': ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); break;
        case 'ring': ctx.lineWidth = Math.max(1, num(s.lw, 0.008, 0.001, 0.1) * w); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); break;
        case 'half': ctx.arc(0, 0, r, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); break;
        case 'quarter': ctx.moveTo(0, 0); ctx.arc(0, 0, r, 0, Math.PI / 2); ctx.closePath(); ctx.fill(); break;
        case 'tri': ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, r * 0.6); ctx.lineTo(-r * 0.9, r * 0.6); ctx.closePath(); ctx.fill(); break;
        case 'rect': {
          const rw = num(s.w, 0.1, 0, 3) * w, rh = num(s.h, 0.1, 0, 3) * w, rad = num(s.rad, 0, 0, 1) * Math.min(rw, rh);
          if (s.sh) { ctx.shadowColor = 'rgba(10,20,40,.28)'; ctx.shadowBlur = num(s.sh, 0.02, 0, 0.2) * w; ctx.shadowOffsetY = w * 0.006; }
          if (ctx.roundRect) ctx.roundRect(-rw / 2, -rh / 2, rw, rh, rad); else ctx.rect(-rw / 2, -rh / 2, rw, rh);
          ctx.fill(); break;
        }
        case 'dots': {
          const gap = num(s.gap, 0.02, 0.004, 0.3) * w, cols = Math.round(num(s.cols, 4, 1, 30)), rows = Math.round(num(s.rows, 3, 1, 30));
          for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { ctx.beginPath(); ctx.arc(i * gap, j * gap, r, 0, Math.PI * 2); ctx.fill(); }
          break;
        }
        case 'lines': {
          const bw = num(s.w, 0.12, 0, 3) * w, bh = num(s.h, 0.12, 0, 3) * w, n = Math.round(num(s.n, 5, 1, 40));
          ctx.lineWidth = Math.max(1, num(s.lw, 0.004, 0.001, 0.05) * w);
          for (let i = 0; i < n; i++) { const yy = n === 1 ? 0 : (bh * i) / (n - 1); ctx.moveTo(0, yy); ctx.lineTo(bw, yy); }
          ctx.stroke(); break;
        }
        case 'zig': {
          const zw = num(s.w, 0.3, 0, 3) * w, n = Math.round(num(s.n, 12, 2, 80)), amp = num(s.amp, 0.012, 0, 0.2) * w;
          ctx.lineWidth = Math.max(1, num(s.lw, 0.003, 0.001, 0.05) * w);
          for (let i = 0; i <= n; i++) { const px = (zw * i) / n, py = i % 2 ? -amp : amp; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
          ctx.stroke(); break;
        }
        case 'swirl': drawSwirl(ctx, w, s); break;
        case 'wave': {
          const ww = num(s.w, 0.5, 0, 3) * w, n = Math.round(num(s.n, 4, 1, 20)), amp = num(s.amp, 0.015, 0, 0.2) * w, gap = num(s.gap, 0.02, 0.003, 0.3) * w, cyc = num(s.cyc, 3, 0.5, 20);
          ctx.lineWidth = Math.max(1, num(s.lw, 0.003, 0.001, 0.05) * w);
          for (let k = 0; k < n; k++) {
            ctx.moveTo(0, k * gap);
            for (let i = 1; i <= 80; i++) ctx.lineTo((ww * i) / 80, k * gap + amp * Math.sin((i / 80) * cyc * Math.PI * 2 + k * 0.6));
          }
          ctx.stroke(); break;
        }
        case 'stars': {
          let seed = Math.round(num(s.seed, 7, 1, 9999)) * 9301 % 233280;
          const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
          const rw = num(s.w, 1, 0, 3) * w, rh = num(s.h, 0.56, 0, 3) * w, n = Math.round(num(s.n, 60, 1, 400));
          for (let i = 0; i < n; i++) {
            ctx.globalAlpha = 0.25 + rnd() * 0.75; ctx.beginPath();
            ctx.arc(rnd() * rw, rnd() * rh, r * (0.4 + rnd() * 0.9), 0, Math.PI * 2); ctx.fill();
          }
          break;
        }
        case 'chrome': ctx.globalAlpha = num(s.a, 1, 0, 1); drawChrome(ctx, w, s); break;
        case 'img': {
          const im = typeof s.src === 'string' && s.src.startsWith('data:image/') ? await loadImage(s.src) : null;
          if (im) {
            const iw = num(s.w, 0.2, 0, 3) * w, ih = s.h != null ? num(s.h, 0.2, 0, 3) * w : (iw * im.naturalHeight) / im.naturalWidth;
            ctx.globalAlpha = num(s.a, 1, 0, 1);
            ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih);
          }
          break;
        }
        default: break;
      }
      ctx.restore();
    }
  }

  /** Возвращает dataURL (jpeg). custom = { src } или null. */
  async function background(designId, w, h, custom, kind = 'content', idx = 0, quality = 0.86, heroSrc = null) {
    const Dd = DESIGNS.byId(designId);
    const shapes = custom ? [] : DESIGNS.decoFor(Dd, kind, idx);
    const dkey = shapes.length ? `${kind}${Dd.deco && Dd.deco.content ? Math.abs(idx) % Dd.deco.content.length : 0}` : '';
    const key = `${designId}|${w}x${h}|${dkey}|${custom ? custom.src.length + custom.src.slice(-40) : ''}|${heroSrc ? heroSrc.length + heroSrc.slice(-40) : ''}`;
    if (cache.has(key)) return cache.get(key);
    const D = DESIGNS.byId(designId);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const img = custom ? await loadImage(custom.src) : null;
    if (img) paintCustom(ctx, w, h, D, img); else { paintBase(ctx, w, h, D); await paintDeco(ctx, w, h, D, shapes, kind, heroSrc ? await loadImage(heroSrc) : null); }
    const url = cv.toDataURL('image/jpeg', quality);
    if (cache.size > 40) cache.clear();
    cache.set(key, url);
    return url;
  }

  /** Обрезка картинки «cover» под рамку w x h (пропорции) -> dataURL jpeg. */
  async function crop(src, w, h, px = 1400) {
    const img = await loadImage(src);
    if (!img) return null;
    const cw = w >= h ? px : Math.round(px * w / h), ch = Math.round(cw * h / w);
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    cv.getContext('2d').drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    return cv.toDataURL('image/jpeg', 0.86);
  }

  return { background, crop };
})();
