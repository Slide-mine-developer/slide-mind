/* Живой показ: пункты появляются по одному, график растёт, крупная цифра набегает.
 * Анимация только добавляется поверх готового слайда: если её отключить или прервать, слайд остаётся правильным. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SHOW = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  /* Шаги по именам блоков слайда. Пункт называется «раскладка+число:номер», например stack3:1.
   * Первый пункт виден сразу, остальные открываются нажатием. Заголовок, фото, цифры, график и свои элементы видны всегда */
  function stepsOf(names) {
    const at = names.map((g) => { const m = /^(x|stat\d+):/.test(g || '') ? null : /^[a-z]\w*:(\d+)$/i.exec(g || ''); return m ? Number(m[1]) : -1; });
    const order = [...new Set(at.filter((i) => i >= 0))].sort((a, b) => a - b);
    return { of: at.map((i) => (i < 0 ? 0 : order.indexOf(i))), count: Math.max(0, order.length - 1) };
  }

  /* Набегающее число: «70 млн» → функция от 0 до 1. null, если считать нечего: годы, диапазоны, «24/7» */
  function counter(text) {
    const s = String(text || ''), found = s.match(/\d+(?:[\s\u00a0\u202f.,]\d+)*/g);
    if (!found || found.length !== 1) return null;
    const raw = found[0], from = s.indexOf(raw), tail = s.slice(from + raw.length).trim();
    if (/^(1\d|20)\d\d$/.test(raw) && !/^[%\p{L}]/u.test(tail)) return null; // просто год
    const parts = raw.split(/[\s\u00a0\u202f.,]/), seps = raw.match(/[\s\u00a0\u202f.,]/g) || [];
    // «1 500», «1,500,000»: разделители тысяч; иначе последний разделитель отделяет дробь
    const last = seps[seps.length - 1], groups = (list) => list.slice(1).every((p) => p.length === 3) && list[0].length <= 3;
    const whole = seps.length > 0 && parts[0] !== '0' && groups(parts) && seps.every((c) => c === last);
    const frac = !seps.length || whole ? 0 : parts[parts.length - 1].length;
    if (frac && !/[.,]/.test(last)) return null;
    const ints = frac ? parts.slice(0, -1) : parts, group = seps.length > (frac ? 1 : 0) ? seps[0] : '';
    if (ints.length > 1 && !groups(ints)) return null; // дата или номер версии
    const value = Number(ints.join('') + (frac ? '.' + parts[parts.length - 1] : ''));
    if (!Number.isFinite(value) || !value) return null;
    return (p) => {
      if (p >= 1) return s;
      let [a, b] = (value * Math.max(0, p)).toFixed(frac).split('.');
      if (group) a = a.replace(/\B(?=(\d{3})+$)/g, group);
      return s.slice(0, from) + a + (b ? last + b : '') + s.slice(from + raw.length);
    };
  }

  const EASE = 'cubic-bezier(.2, .8, .2, 1)';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = (el, frame, duration, delay = 0) => el.animate([frame, {}], { duration, delay, easing: EASE, fill: 'backwards' });

  function countUp(box, delay = 0) {
    const el = box.firstElementChild || box, f = counter(el.textContent); if (!f) return false;
    const t0 = performance.now() + delay, full = f(1); el.textContent = f(0);
    // конечный текст ставит таймер: он сработает, даже если окно свёрнуто и кадры не рисуются
    const step = (now) => { const p = (now - t0) / 1100; if (p >= 1 || !el.isConnected) { el.textContent = full; return; } el.textContent = f(1 - (1 - Math.max(0, p)) ** 3); requestAnimationFrame(step); };
    requestAnimationFrame(step); setTimeout(() => { el.textContent = full; }, delay + 1200);
    return true;
  }

  let masks = 0;
  function growChart(svg, delay = 0) {
    const all = (s) => [...svg.querySelectorAll(s)], bars = all('.g-bar'), vals = all('.g-val');
    const gap = Math.min(110, 700 / Math.max(1, vals.length));
    bars.forEach((e, i) => { e.style.transformBox = 'fill-box'; e.style.transformOrigin = e.classList.contains('neg') ? 'top' : 'bottom'; from(e, { transform: 'scaleY(0)' }, 800, delay + i * gap); });
    all('.g-line').forEach((e) => { e.setAttribute('pathLength', 1); e.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 1300, delay, easing: 'ease-in-out', fill: 'backwards' }); });
    const line = all('.g-line').length, n = Math.max(1, vals.length - 1);
    all('.g-dot').forEach((e, i) => { e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; from(e, { transform: 'scale(0)' }, 350, delay + (1150 * i) / n); });
    const arcs = all('.g-arc');
    if (arcs.length && svg.dataset.ring) {
      const [cx, cy, R, r] = svg.dataset.ring.split(',').map(Number), ns = svg.namespaceURI, make = (tag, o) => { const e = document.createElementNS(ns, tag); for (const k in o) e.setAttribute(k, o[k]); return e; };
      const id = 'ring' + ++masks, mask = make('mask', { id, maskUnits: 'userSpaceOnUse', x: cx - R - 2, y: cy - R - 2, width: R * 2 + 4, height: R * 2 + 4 });
      const c = make('circle', { cx, cy, r: (R + r) / 2, fill: 'none', stroke: '#fff', 'stroke-width': R - r + 3, pathLength: 1, transform: `rotate(-90 ${cx} ${cy})` }), g = make('g', { mask: `url(#${id})` });
      mask.append(c); arcs[0].before(mask, g); g.append(...arcs);
      const a = c.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 1200, delay, easing: 'ease-in-out', fill: 'backwards' });
      const done = () => { g.removeAttribute('mask'); mask.remove(); }; a.onfinish = done; setTimeout(done, delay + 1400);
    }
    vals.forEach((e, i) => from(e, { opacity: 0 }, 350, delay + (line || arcs.length ? (1150 * i) / n : i * gap + 550)));
  }

  /* Управляет одним слайдом. full: сразу показать всё, без анимации (возврат назад, живой показ выключен) */
  function live(slide, { full = false } = {}) {
    const kids = [...slide.children], names = kids.map((e) => e.getAttribute('data-g') || ''), { of, count } = stepsOf(names), quiet = calm();
    let at = full ? count : 0;
    const paint = () => kids.forEach((e, i) => e.classList.toggle('p-hide', of[i] > at));
    const rise = (k, delay = 0) => { if (!quiet) kids.forEach((e, i) => { if (of[i] === k && /:\d+$/.test(names[i]) && !/^(x|stat\d+):/.test(names[i])) from(e, { opacity: 0, translate: '0 1.8cqw' }, 480, delay); }); };
    paint();
    if (!full && !quiet) {
      if (count) rise(0, 200);
      slide.querySelectorAll('svg').forEach((e) => { if (e.querySelector('.g-bar, .g-line, .g-arc')) growChart(e, 300); });
      const seen = new Set(); // в блоке цифры первый текст — само число, второй — подпись
      kids.forEach((e, i) => { if (/^(num$|stat\d+:)/.test(names[i]) && e.classList.contains('tx') && !seen.has(names[i])) { seen.add(names[i]); if (!countUp(e, 250)) from(e, { opacity: 0 }, 500, 250); } });
    }
    return {
      count, get at() { return at; },
      next() { if (at >= count) return false; at++; paint(); rise(at); return true; },
      back() { if (at <= 0) return false; at--; paint(); return true; },
    };
  }

  return { stepsOf, counter, live };
});
