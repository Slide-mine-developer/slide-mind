/* Правки презентации по просьбе: ИИ присылает список операций, здесь они проверяются и применяются.
 * Номера слайдов такие же, как в редакторе: 1 — титул, 2 и дальше — разделы. Исходный проект не меняется. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DECKOPS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const str = (x, n) => (typeof x === 'string' || typeof x === 'number' ? String(x).trim().slice(0, n) : '');
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

  function cleanStats(a) {
    if (!Array.isArray(a)) return [];
    return a.map((x) => ({ v: String(x?.value ?? x?.v ?? '').slice(0, 24), l: String(x?.label ?? x?.l ?? '').slice(0, 40) }))
      .filter((x) => x.v).slice(0, 3);
  }
  function cleanChart(c) {
    if (!c || !Array.isArray(c.labels) || !Array.isArray(c.values)) return null;
    const n = Math.min(c.labels.length, c.values.length, 8);
    const labels = c.labels.slice(0, n).map((x) => String(x).slice(0, 20));
    const values = c.values.slice(0, n).map(Number);
    if (n < 2 || values.some((v) => !Number.isFinite(v))) return null;
    const type = ['bar', 'line', 'doughnut'].includes(c.type) ? c.type : 'bar';
    return { type, title: String(c.title || '').slice(0, 60), labels, values };
  }
  const cleanBullets = (b) => (Array.isArray(b) ? b : typeof b === 'string' ? b.split('\n') : [])
    .map((x) => str(x, 400).replace(/^[•*-]\s+/, '').replace(/\s*\n\s*/g, ' ')).filter(Boolean).slice(0, 12);

  // Что отправить ИИ: только текст, без картинок
  const brief = (doc) => ({
    title: doc.title || '', subtitle: doc.subtitle || '', kind: doc.kind, design: doc.design, thanks: doc.thanks !== false,
    sections: doc.sections.map((s) => ({ heading: s.heading || '', bullets: s.bullets || [], notes: s.notes || '', stats: s.stats || [], chart: s.chart || null, layout: s.layout || '', photo: !!s.image, sources: !!s.sources })),
  });

  // Описание презентации не длиннее limit. Если не помещается, сначала убираем заметки, потом текст дальних слайдов.
  // cut: слайды, текст которых ИИ не видел целиком. Менять их текст нельзя, иначе он пропадёт
  function outline(b, limit, current = 1) {
    const line = (s, i, mode) => {
      const o = { slide: i + 2, heading: s.heading };
      if (mode === 2) return JSON.stringify({ ...o, cut: true });
      o.bullets = s.bullets;
      if (s.stats.length) o.stats = s.stats.map((x) => ({ value: x.v, label: x.l }));
      if (s.chart) o.chart = s.chart;
      if (s.layout) o.layout = s.layout;
      if (s.photo) o.photo = true;
      if (s.sources) o.sources = true;
      if (s.notes) { if (mode) o.hasNotes = true; else o.notes = s.notes; }
      return JSON.stringify(o);
    };
    const head = JSON.stringify({ slide: 1, cover: true, title: b.title, subtitle: b.subtitle, design: b.design });
    const last = b.thanks ? JSON.stringify({ slide: b.sections.length + 2, closing: true }) : '';
    const modes = b.sections.map(() => 0);
    const text = () => [head, ...b.sections.map((s, i) => line(s, i, modes[i])), last].filter(Boolean).join('\n');
    // сначала страдают слайды, которые дальше всего от открытого
    const far = b.sections.map((_, i) => i).sort((x, y) => Math.abs(y + 2 - current) - Math.abs(x + 2 - current));
    let out = text();
    for (const m of [1, 2]) for (const i of far) { if (out.length <= limit) break; modes[i] = m; out = text(); }
    return { text: out, cut: modes.map((m, i) => (m === 2 ? i + 2 : 0)).filter(Boolean) };
  }

  /* Проверка операций. ctx: { designs: [id], cut: [n], layouts: (section) => [names] }
   * Возвращает { ops, skipped }: только то, что действительно что-то меняет */
  function normalize(doc, raw, ctx = {}) {
    const list = [], total = doc.sections.length, cut = ctx.cut || [];
    let skipped = 0;
    const num = (x) => { const n = Number(x); return Number.isInteger(n) ? n : NaN; };
    const isSec = (n) => n >= 2 && n <= total + 1;
    const title = {};
    for (const o of (Array.isArray(raw) ? raw : []).slice(0, 200)) {
      if (!o || typeof o !== 'object') { skipped++; continue; }
      const op = String(o.op || '').toLowerCase(), n = num(o.slide);
      if (op === 'title' || (op === 'edit' && n === 1)) {
        const a = str(o.title ?? o.heading, 200).replace(/\s*\n\s*/g, ' '), b = str(o.subtitle, 200).replace(/\s*\n\s*/g, ' ');
        if (a && a !== doc.title) title.title = a;
        if (b && b !== (doc.subtitle || '')) title.subtitle = b;
      } else if (op === 'edit') {
        if (!isSec(n)) { skipped++; continue; }
        const s = doc.sections[n - 2], patch = {}, put = (k, v) => { if (!same(v, s[k])) patch[k] = v; };
        const drop = (Array.isArray(o.remove) ? o.remove : []).map(String), hid = cut.includes(n);
        if (hid && (o.bullets || o.notes)) skipped++;
        const head = str(o.heading, 200).replace(/\s*\n\s*/g, ' '), bl = cleanBullets(o.bullets), notes = str(o.notes, 2500);
        if (head) put('heading', head);
        // пустые поля ИИ часто присылает просто так, поэтому удаление только через remove
        if (!hid && bl.length) put('bullets', bl); else if (!hid && drop.includes('bullets') && (s.bullets || []).length) patch.bullets = [];
        if (!hid && notes) put('notes', notes); else if (!hid && drop.includes('notes') && s.notes) patch.notes = '';
        const st = cleanStats(o.stats), ch = cleanChart(o.chart);
        if (st.length) put('stats', st); else if (drop.includes('stats') && (s.stats || []).length) patch.stats = [];
        if (ch) put('chart', ch); else if (drop.includes('chart') && s.chart) patch.chart = null;
        const img = str(o.image, 80);
        if (img) patch.imageQuery = img; else if (drop.includes('photo') && s.image) patch.image = null;
        const lay = str(o.layout, 20);
        if (lay === 'auto' ? s.layout : lay && lay !== s.layout && ctx.layouts && ctx.layouts({ ...s, ...patch }).includes(lay)) patch.layout = lay === 'auto' ? '' : lay;
        if (!Object.keys(patch).length) continue;
        const prev = list.find((x) => x.op === 'edit' && x.n === n);
        if (prev) Object.assign(prev.patch, patch); else list.push({ op: 'edit', n, patch });
      } else if (op === 'add') {
        const heading = str(o.heading, 200).replace(/\s*\n\s*/g, ' '), bullets = cleanBullets(o.bullets), stats = cleanStats(o.stats), chart = cleanChart(o.chart);
        if (!heading && !bullets.length) { skipped++; continue; }
        const at = num(o.after);
        list.push({ op: 'add', after: Number.isNaN(at) ? total + 1 : Math.max(1, Math.min(total + 1, at)), section: { heading, bullets, notes: str(o.notes, 2500), imageQuery: str(o.image, 80), stats, chart, image: null } });
      } else if (op === 'delete') {
        if (!isSec(n)) { skipped++; continue; }
        if (!list.some((x) => x.op === 'delete' && x.n === n)) list.push({ op: 'delete', n });
      } else if (op === 'move') {
        const at = num(o.after);
        if (!isSec(n) || Number.isNaN(at) || at === n) { skipped++; continue; }
        list.push({ op: 'move', n, after: Math.max(1, Math.min(total + 1, at)) });
      } else if (op === 'design') {
        const id = str(o.id, 80);
        if (!(ctx.designs || []).includes(id)) { skipped++; continue; }
        const i = list.findIndex((x) => x.op === 'design'); if (i >= 0) list.splice(i, 1);
        if (id !== doc.design) list.push({ op: 'design', id });
      } else skipped++;
    }
    if (Object.keys(title).length) list.unshift({ op: 'title', ...title });
    // удаляемый слайд незачем править и переставлять
    const gone = new Set(list.filter((x) => x.op === 'delete').map((x) => x.n));
    let ops = list.filter((x) => !(gone.has(x.n) && x.op !== 'delete'));
    const moves = ops.filter((x) => x.op === 'move');
    if (moves.length && build(doc, moves).sections.every((s, i) => s === doc.sections[i])) ops = ops.filter((x) => x.op !== 'move');
    return { ops, skipped };
  }

  // Новое состояние презентации. photos: разделы, для которых надо найти картинку
  function build(doc, ops) {
    const items = doc.sections.map((s, i) => ({ n: i + 2, s })), photos = [], out = { title: doc.title, subtitle: doc.subtitle, design: doc.design };
    const end = (n) => { let i = items.findIndex((x) => x.n === n); if (n <= 1) i = -1; else if (i < 0) i = items.length - 1; while (items[i + 1] && items[i + 1].after === n) i++; return i + 1; };
    for (const o of ops.filter((x) => x.op === 'move')) {
      const i = items.findIndex((x) => x.n === o.n); if (i < 0) continue;
      const [it] = items.splice(i, 1); items.splice(end(o.after), 0, it);
    }
    for (const o of ops) {
      if (o.op === 'title') { if (o.title) out.title = o.title; if (o.subtitle) out.subtitle = o.subtitle; }
      else if (o.op === 'design') out.design = o.id;
      else if (o.op === 'edit') {
        const it = items.find((x) => x.n === o.n); if (!it) continue;
        it.s = { ...it.s, ...o.patch };
        if (['heading', 'bullets', 'stats', 'chart'].some((k) => k in o.patch)) delete it.s.factsOk; // новые числа надо проверить заново
        if (o.patch.imageQuery) photos.push(it.s);
      } else if (o.op === 'add') {
        const s = { ...o.section }; items.splice(end(o.after), 0, { n: 0, after: o.after, s });
        if (s.imageQuery) photos.push(s);
      }
    }
    const gone = new Set(ops.filter((x) => x.op === 'delete').map((x) => x.n));
    out.sections = items.filter((x) => !gone.has(x.n)).map((x) => x.s);
    out.photos = photos;
    out.facts = ops.some((o) => o.op === 'add' || (o.op === 'edit' && ['heading', 'bullets', 'stats', 'chart'].some((k) => k in o.patch)));
    return out;
  }

  // Ответ оборвался на полуслове: берём из списка key объекты, которые успели прийти целиком
  function listOf(text, key) {
    const m = new RegExp(`"${key}"\\s*:\\s*\\[`).exec(text), found = [];
    if (m) {
      let depth = 0, from = -1, quoted = false;
      for (let i = m.index + m[0].length; i < text.length; i++) {
        const c = text[i];
        if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; continue; }
        if (c === '"') quoted = true;
        else if (c === '{') { if (!depth++) from = i; }
        else if (c === '}') { if (!--depth) { try { found.push(JSON.parse(text.slice(from, i + 1))); } catch { /* пропускаем */ } } }
        else if (c === ']' && !depth) break;
      }
    }
    return found;
  }
  function salvage(text) {
    const r = /"reply"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(text), ops = listOf(text, 'ops');
    let reply = '';
    try { reply = r ? JSON.parse(r[1]) : ''; } catch { /* без пояснения */ }
    return ops.length ? { reply, ops, partial: true } : null;
  }

  return { brief, outline, normalize, build, salvage, listOf, cleanStats, cleanChart };
});
