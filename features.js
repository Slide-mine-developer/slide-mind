// Чистая логика без Electron: чтение .pptx и разбор резервной копии (проверяется обычным Node).
const path = require('path').posix;

// ---------- Маленький разбор XML: теги, атрибуты и текст ----------
const unesc = (s) => s.replace(/&(#x?[0-9a-fA-F]+|lt|gt|quot|apos|amp);/g, (m, e) => {
  if (e[0] !== '#') return { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[e];
  const n = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
function parseXml(xml) {
  const root = { tag: '', attrs: {}, kids: [] }, stack = [root];
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/)?([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/)?>|([^<]+)/g;
  let m;
  while ((m = re.exec(xml))) {
    const top = stack[stack.length - 1];
    if (m[1] != null) top.kids.push(m[1]);
    else if (m[6] != null) top.kids.push(unesc(m[6]));
    else if (m[3]) {
      if (m[2]) { if (stack.length > 1) stack.pop(); continue; }
      const attrs = {};
      for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[a[1]] = unesc(a[2] != null ? a[2] : a[3]);
      const node = { tag: m[3], attrs, kids: [] };
      top.kids.push(node);
      if (!m[5]) stack.push(node);
    }
  }
  return root;
}
function findAll(node, tag, out = []) {
  for (const k of node.kids) {
    if (typeof k === 'string') continue;
    if (k.tag === tag) out.push(k); else findAll(k, tag, out);
  }
  return out;
}
const find = (node, tag) => (node ? findAll(node, tag)[0] : undefined);

// Абзацы текста внутри узла
function paragraphs(node) {
  return findAll(node, 'a:p').map((p) => {
    let s = '';
    const walk = (n) => {
      for (const k of n.kids) {
        if (typeof k === 'string') continue;
        if (k.tag === 'a:t') s += k.kids.join('');
        else if (k.tag === 'a:br' || k.tag === 'a:tab') s += ' ';
        else walk(k);
      }
    };
    walk(p);
    return s.replace(/\s+/g, ' ').trim();
  }).filter(Boolean);
}

const IMG_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif' };
const THANKS = /^(спасибо|благодарю|mulțumesc|multumesc|vă mulțumesc|thank you|thanks)/i;
const MAX_SLIDES = 80, MAX_IMG = 6e6, MAX_ALL_IMG = 40e6, MAX_XML = 8e6;

async function parsePptx(buf, JSZip) {
  const zip = await JSZip.loadAsync(buf);
  const readXml = async (name) => {
    const f = zip.file(name);
    if (!f) return null;
    const s = await f.async('string');
    return s.length > MAX_XML ? null : parseXml(s);
  };
  const rels = async (part) => {
    const x = await readXml(path.join(path.dirname(part), '_rels', path.basename(part) + '.rels'));
    const map = {};
    for (const r of x ? findAll(x, 'Relationship') : []) {
      if (r.attrs.TargetMode === 'External') continue;
      const t = r.attrs.Target || '';
      map[r.attrs.Id] = { type: (r.attrs.Type || '').split('/').pop(), target: t.startsWith('/') ? t.slice(1) : path.normalize(path.join(path.dirname(part), t)) };
    }
    return map;
  };
  const main = 'ppt/presentation.xml';
  const pres = await readXml(main);
  if (!pres) throw new Error('bad pptx');
  const presRels = await rels(main);
  const parts = findAll(pres, 'p:sldId').map((s) => presRels[s.attrs['r:id']]).filter(Boolean).map((r) => r.target);
  const sz = find(pres, 'p:sldSz');
  const slideH = (sz && Number(sz.attrs.cy)) || 5143500;
  let imgBytes = 0, skippedPics = 0;
  const slides = [];
  for (const part of parts.slice(0, MAX_SLIDES)) {
    const x = await readXml(part);
    if (!x) continue;
    const r = await rels(part);
    const shapes = findAll(x, 'p:sp').map((sp) => {
      const ph = find(sp, 'p:ph');
      const size = Math.max(0, ...findAll(sp, 'a:rPr').map((n) => Number(n.attrs.sz) || 0));
      const off = find(find(sp, 'p:spPr'), 'a:off');
      return { type: ph ? ph.attrs.type || 'body' : '', size, x: off ? Number(off.attrs.x) || 0 : 0, y: off ? Number(off.attrs.y) || 0 : 0, lines: paragraphs(sp) };
    }).filter((s) => s.lines.length && !['sldNum', 'dt', 'ftr'].includes(s.type));
    let head = shapes.find((s) => s.type === 'title' || s.type === 'ctrTitle');
    // Без «настоящего» заголовка берём короткий текст с самым крупным шрифтом
    const guessed = !head;
    if (guessed) {
      // сначала ищем в верхней четверти слайда: крупные цифры в середине заголовком не считаются
      const short = shapes.filter((s) => s.lines.join(' ').length <= 140);
      const top = short.filter((s) => s.y < slideH * 0.25);
      head = (top.length ? top : short).sort((a, b) => b.size - a.size || a.y - b.y)[0];
    }
    let body = shapes.filter((s) => s !== head).sort((a, b) => a.y - b.y || a.x - b.x).flatMap((s) => s.lines);
    // в файлах без «настоящих» заголовков номера кружков и «VS» — украшения, а не текст
    if (guessed) body = body.filter((l) => !/^(\d|0\d|VS|[“”"«»])$/.test(l));
    for (const tbl of findAll(x, 'a:tbl')) {
      for (const tr of findAll(tbl, 'a:tr')) {
        const cells = findAll(tr, 'a:tc').map((c) => paragraphs(c).join(' ')).filter(Boolean);
        if (cells.length) body.push(cells.join(' — '));
      }
    }
    // Самая тяжёлая картинка слайда (мелкие значки и фоны-узоры обычно легче)
    let image = null;
    const pics = findAll(x, 'p:pic').map((p) => find(p, 'a:blip')).filter(Boolean).map((b) => r[b.attrs['r:embed']]).filter(Boolean);
    for (const pic of pics) {
      const mime = IMG_MIME[path.extname(pic.target).toLowerCase()];
      const f = zip.file(pic.target);
      if (!mime || !f) { skippedPics++; continue; }
      const data = await f.async('nodebuffer');
      if (data.length > MAX_IMG || imgBytes + data.length > MAX_ALL_IMG) { skippedPics++; continue; }
      if (data.length < 8000 || (image && data.length <= image.bytes)) continue;
      image = { bytes: data.length, src: `data:${mime};base64,${data.toString('base64')}` };
    }
    if (image) imgBytes += image.bytes;
    let notes = '';
    const note = Object.values(r).find((v) => v.type === 'notesSlide');
    if (note) {
      const n = await readXml(note.target);
      if (n) notes = findAll(n, 'p:sp').filter((sp) => (find(sp, 'p:ph') || { attrs: {} }).attrs.type === 'body').flatMap(paragraphs).join('\n');
    }
    slides.push({ heading: (head ? head.lines.join(' ') : '').slice(0, 200), bullets: body.slice(0, 40).map((s) => s.slice(0, 500)), notes: notes.slice(0, 3000), image: image ? image.src : null });
  }
  if (!slides.length) throw new Error('empty pptx');

  // Первый слайд — титульный, прощальный «спасибо» в конце заменяем своим
  const first = slides.shift();
  let thanks = false;
  const last = slides[slides.length - 1];
  if (last && THANKS.test(last.heading || last.bullets[0] || '') && last.bullets.join(' ').length < 160) { slides.pop(); thanks = true; }
  return {
    title: first.heading || first.bullets[0] || '', subtitle: (first.heading ? first.bullets : first.bullets.slice(1)).join(' · ').slice(0, 160),
    cover: first.image, sections: slides, thanks, skippedPics, cut: parts.length > MAX_SLIDES,
  };
}

// ---------- Резервная копия ----------
const KINDS = ['notes', 'slides', 'cards'];
const goodDoc = (d) => !!d && KINDS.includes(d.kind) && Array.isArray(d.sections || []) && Array.isArray(d.cards || []);
const same = (a, b) => JSON.stringify({ ...a, id: 0, updated: 0 }) === JSON.stringify({ ...b, id: 0, updated: 0 });

// Ничего не затираем: тот же проект пропускаем, изменённый с тем же id кладём рядом под новым id.
function planRestore(incoming, existing, newId) {
  const write = [];
  let added = 0, copies = 0, skipped = 0, bad = 0;
  const taken = new Map(existing.map((d) => [d.id, d]));
  for (const d of Array.isArray(incoming) ? incoming : []) {
    if (!goodDoc(d)) { bad++; continue; }
    const doc = { ...d, sections: d.sections || [], cards: d.cards || [] };
    if ([...taken.values()].some((e) => same(e, doc))) { skipped++; continue; }
    if (!/^[\w-]{1,64}$/.test(String(doc.id || '')) || taken.has(doc.id)) { if (taken.has(doc.id)) copies++; else added++; doc.id = newId(); } else added++;
    taken.set(doc.id, doc);
    write.push(doc);
  }
  return { write, added, copies, skipped, bad };
}

// Запись через временный файл: при сбое старый файл остаётся целым
function writeAtomic(file, data) {
  const fs = require('fs');
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeFileSync(fd, data); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, file);
}

module.exports = { writeAtomic, parsePptx, parseXml, findAll, planRestore };
