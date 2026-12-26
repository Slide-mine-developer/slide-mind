// Новогоднее обновление: снег, готовые презентации, открытка.

(() => {
  const TEXT = {
    ru: {
      'ny.title': 'Новый год', 'ny.snow': 'Снег', 'ny.results': 'Итоги года', 'ny.plans': 'Планы на новый год', 'ny.traditions': 'Новогодние традиции',
      'ny.card': 'Открытка…', 'cat.f.ny': 'Новогодние', 'ny.cardTitle': 'Новогодняя открытка', 'ny.greet': 'Поздравление', 'ny.msg': 'Пожелание', 'ny.sign': 'Подпись',
      'ny.greetDef': 'С Новым годом!', 'ny.msgDef': 'Пусть новый год принесёт радость, здоровье и удачу', 'ny.save': 'Сохранить картинкой', 'ny.file': 'Открытка',
    },
    ro: {
      'ny.title': 'Anul Nou', 'ny.snow': 'Zăpadă', 'ny.results': 'Bilanțul anului', 'ny.plans': 'Planuri pentru noul an', 'ny.traditions': 'Tradiții de Anul Nou',
      'ny.card': 'Felicitare…', 'cat.f.ny': 'De Anul Nou', 'ny.cardTitle': 'Felicitare de Anul Nou', 'ny.greet': 'Urare', 'ny.msg': 'Mesaj', 'ny.sign': 'Semnătura',
      'ny.greetDef': 'La mulți ani!', 'ny.msgDef': 'Anul nou să vă aducă bucurie, sănătate și noroc', 'ny.save': 'Salvează ca imagine', 'ny.file': 'Felicitare',
    },
    en: {
      'ny.title': 'New Year', 'ny.snow': 'Snow', 'ny.results': 'Year in review', 'ny.plans': 'New Year plans', 'ny.traditions': 'New Year traditions',
      'ny.card': 'Greeting card…', 'cat.f.ny': 'New Year', 'ny.cardTitle': 'New Year card', 'ny.greet': 'Greeting', 'ny.msg': 'Message', 'ny.sign': 'Signature',
      'ny.greetDef': 'Happy New Year!', 'ny.msgDef': 'May the new year bring you joy, health and luck', 'ny.save': 'Save as picture', 'ny.file': 'Card',
    },
  };
  for (const lang of Object.keys(TEXT)) Object.assign(I18N.DICT[lang], TEXT[lang]);
  applyI18n(); // настройки могли примениться раньше, чем загрузился этот файл

  // Праздничный сезон: с 1 декабря по 14 января
  const now = new Date();
  const season = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 14);
  $('nyBlock').classList.toggle('hidden', !season);

  // ---------- Снег ----------
  let canvas = null, frame = 0, flakes = [], last = 0;
  const flake = (anyY) => ({
    x: Math.random() * window.innerWidth, y: anyY ? Math.random() * window.innerHeight : -8,
    r: 1 + Math.random() * 2.4, v: 12 + Math.random() * 20, p: Math.random() * 6.28,
  });
  function draw(time) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (time - last) / 1000 || 0);
    last = time;
    const w = window.innerWidth, hh = window.innerHeight, ctx = canvas.getContext('2d');
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    ctx.clearRect(0, 0, w, hh);
    // снег только на главном экране: в редакторе он мешал бы смотреть на слайд
    if ($('view-hub').classList.contains('hidden') || document.querySelector('.present, .png-stage')) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = dark ? 'rgba(232,221,208,.4)' : 'rgba(150,120,95,.3)';
    flakes.forEach((f, i) => {
      f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 14 * dt;
      if (f.y > hh + 8) flakes[i] = flake(false);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.29); ctx.fill();
    });
  }
  function setSnow(on) {
    $('snowBtn').setAttribute('aria-pressed', String(on));
    cancelAnimationFrame(frame);
    canvas?.remove();
    canvas = null;
    if (!on) return;
    canvas = h('canvas', { class: 'snow-canvas', 'aria-hidden': 'true' });
    document.body.append(canvas);
    flakes = Array.from({ length: 40 }, () => flake(true));
    frame = requestAnimationFrame(draw);
  }
  let saved = null;
  try { saved = localStorage.getItem('sm-snow'); } catch { /* ok */ }
  // если в системе отключены анимации, снег сам не включается
  setSnow(saved ? saved === '1' : season && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('snowBtn').addEventListener('click', () => {
    const on = !canvas;
    try { localStorage.setItem('sm-snow', on ? '1' : '0'); } catch { /* ok */ }
    setSnow(on);
  });

  // ---------- Готовые презентации ----------
  const DECKS = {
    results: {
      design: 'd-nynight',
      ru: { title: 'Итоги года', sub: 'Что получилось и что дальше', secs: [
        { heading: 'Год в трёх словах', bullets: ['Учёба', 'Друзья', 'Открытия'], notes: 'Замените слова на свои.' },
        { heading: 'Главные достижения', bullets: ['Достижение 1 — чем вы гордитесь', 'Достижение 2 — что далось труднее всего', 'Достижение 3 — что удивило'] },
        { heading: 'Чему я научился', bullets: ['Новый навык', 'Полезная привычка', 'Важный урок'] },
        { heading: 'Спасибо', bullets: ['Семье — за поддержку', 'Друзьям — за хорошее настроение'] },
      ] },
      ro: { title: 'Bilanțul anului', sub: 'Ce a reușit și ce urmează', secs: [
        { heading: 'Anul în trei cuvinte', bullets: ['Studii', 'Prieteni', 'Descoperiri'], notes: 'Înlocuiește cuvintele cu ale tale.' },
        { heading: 'Realizări principale', bullets: ['Realizarea 1 — de ce ești mândru', 'Realizarea 2 — ce a fost cel mai greu', 'Realizarea 3 — ce te-a surprins'] },
        { heading: 'Ce am învățat', bullets: ['O abilitate nouă', 'Un obicei util', 'O lecție importantă'] },
        { heading: 'Mulțumiri', bullets: ['Familiei — pentru sprijin', 'Prietenilor — pentru buna dispoziție'] },
      ] },
      en: { title: 'Year in review', sub: 'What worked and what comes next', secs: [
        { heading: 'The year in three words', bullets: ['Study', 'Friends', 'Discoveries'], notes: 'Replace these with your own words.' },
        { heading: 'Main achievements', bullets: ['Achievement 1 — what you are proud of', 'Achievement 2 — what was hardest', 'Achievement 3 — what surprised you'] },
        { heading: 'What I learned', bullets: ['A new skill', 'A useful habit', 'An important lesson'] },
        { heading: 'Thank you', bullets: ['Family — for the support', 'Friends — for the good mood'] },
      ] },
    },
    plans: {
      design: 'd-nyfrost',
      ru: { title: 'Планы на новый год', sub: 'Цели и первые шаги', secs: [
        { heading: 'Мои цели', bullets: ['Учёба — подтянуть один предмет', 'Здоровье — больше гулять', 'Хобби — попробовать новое'] },
        { heading: 'План по сезонам', layout: 'steps', bullets: ['Зима — выбрать цели', 'Весна — начать', 'Лето — продолжить', 'Осень — подвести итог'] },
        { heading: 'Первый шаг в январе', bullets: ['Выбрать одну цель и сделать небольшое дело уже на этой неделе'] },
      ] },
      ro: { title: 'Planuri pentru noul an', sub: 'Obiective și primii pași', secs: [
        { heading: 'Obiectivele mele', bullets: ['Studii — să îmbunătățesc o materie', 'Sănătate — mai multe plimbări', 'Hobby — să încerc ceva nou'] },
        { heading: 'Plan pe anotimpuri', layout: 'steps', bullets: ['Iarna — aleg obiectivele', 'Primăvara — încep', 'Vara — continui', 'Toamna — fac bilanțul'] },
        { heading: 'Primul pas în ianuarie', bullets: ['Aleg un obiectiv și fac un pas mic chiar săptămâna aceasta'] },
      ] },
      en: { title: 'New Year plans', sub: 'Goals and first steps', secs: [
        { heading: 'My goals', bullets: ['Study — improve one subject', 'Health — walk more', 'Hobby — try something new'] },
        { heading: 'Plan by season', layout: 'steps', bullets: ['Winter — choose goals', 'Spring — start', 'Summer — keep going', 'Autumn — review'] },
        { heading: 'First step in January', bullets: ['Pick one goal and do one small thing this week'] },
      ] },
    },
    traditions: {
      design: 'd-nyred',
      ru: { title: 'Новогодние традиции', sub: 'Как встречают праздник в разных странах', secs: [
        { heading: 'Испания', bullets: ['В полночь съедают 12 виноградин — по одной на каждый удар часов'] },
        { heading: 'Япония', bullets: ['Едят длинную лапшу тосикоси-соба — пожелание долгой жизни', 'В храмах бьют в колокол 108 раз'] },
        { heading: 'Шотландия', bullets: ['Хогманай — так называют канун Нового года', 'Первый гость после полуночи приносит в дом удачу'] },
        { heading: 'Молдова и Румыния', bullets: ['Плугушор — колядка с пожеланием урожая 31 декабря', 'Сорковой дети поздравляют 1 января'] },
      ] },
      ro: { title: 'Tradiții de Anul Nou', sub: 'Cum se sărbătorește în diferite țări', secs: [
        { heading: 'Spania', bullets: ['La miezul nopții se mănâncă 12 boabe de struguri, câte una la fiecare bătaie a ceasului'] },
        { heading: 'Japonia', bullets: ['Se mănâncă tăiței lungi toshikoshi soba, o urare de viață lungă', 'În temple clopotul bate de 108 ori'] },
        { heading: 'Scoția', bullets: ['Hogmanay este numele ajunului de Anul Nou', 'Primul oaspete după miezul nopții aduce noroc în casă'] },
        { heading: 'Moldova și România', bullets: ['Plugușorul urează o recoltă bogată pe 31 decembrie', 'Cu Sorcova copiii urează pe 1 ianuarie'] },
      ] },
      en: { title: 'New Year traditions', sub: 'How different countries celebrate', secs: [
        { heading: 'Spain', bullets: ['At midnight people eat 12 grapes, one for each stroke of the clock'] },
        { heading: 'Japan', bullets: ['Long toshikoshi soba noodles stand for a long life', 'Temple bells are rung 108 times'] },
        { heading: 'Scotland', bullets: ['New Year’s Eve is called Hogmanay', 'The first guest after midnight brings luck to the home'] },
        { heading: 'Moldova and Romania', bullets: ['The Plugușorul carol on 31 December wishes for a good harvest', 'Children greet people with the Sorcova on 1 January'] },
      ] },
    },
  };

  async function openDeck(id) {
    const set = DECKS[id], D = set[S.lang] || set.en;
    doc = makeDoc('slides', 'none', D.title, set.design);
    doc.subtitle = D.sub;
    doc.thanks = true;
    doc.sections = D.secs.map((x) => JSON.parse(JSON.stringify({ image: null, ...x })));
    await saveNow();
    openEditor('material');
  }
  document.querySelectorAll('[data-ny]').forEach((b) => b.addEventListener('click', () => openDeck(b.dataset.ny)));

  // ---------- Открытка ----------
  async function savePng(slide, designId) {
    let stage = null;
    try {
      const dir = await window.api.pngPick(t('ny.file'));
      if (!dir) return;
      const box = h('div', { class: 'png-box' }, slide);
      stage = h('div', { class: 'png-stage' }, box);
      document.body.append(stage);
      document.documentElement.style.overflow = 'hidden';
      box.style.width = Math.floor(Math.min(window.innerWidth, window.innerHeight * 16 / 9)) + 'px';
      await setSlideBg(slide, designId, null, 1920, 1080, 'title', 0);
      const bg = slide.style.backgroundImage.slice(5, -2);
      await Object.assign(new Image(), { src: bg }).decode().catch(() => {});
      await Promise.all([...slide.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 200));
      const b = slide.getBoundingClientRect();
      await window.api.pngShot({ rect: { x: b.x, y: b.y, width: b.width, height: b.height }, index: 1 });
      toast(t('toast.exported') + dir);
    } catch (e) { fail(e, t('toast.saveFail')); }
    finally { stage?.remove(); document.documentElement.style.overflow = ''; }
  }

  function openCard() {
    let design = 'd-nynight';
    const greet = h('input', { maxlength: 40, value: t('ny.greetDef') });
    const msg = h('input', { maxlength: 120, value: t('ny.msgDef') });
    const sign = h('input', { maxlength: 40 });
    const prev = h('div', { class: 'thumb-wrap' });
    const chips = h('div', { class: 'chips' });
    const make = () => buildSlide(design, { kind: 'title', title: greet.value, subtitle: msg.value, footer: sign.value });
    const preview = () => {
      const slide = make();
      prev.replaceChildren(slide);
      setSlideBg(slide, design, null, 960, 540, 'title');
      chips.replaceChildren(...DESIGNS.LIST.filter((d) => d.ny && !d.old).map((d) => h('button', {
        type: 'button', class: 'chip' + (d.id === design ? ' on' : ''),
        onclick: () => { design = d.id; preview(); },
      }, designName(d).split(': ')[1] || designName(d))));
    };
    for (const input of [greet, msg, sign]) input.addEventListener('input', preview);
    const dlg = h('dialog', { class: 'ny-dlg' },
      h('h2', {}, t('ny.cardTitle')), chips, prev,
      h('label', {}, h('span', {}, t('ny.greet')), greet),
      h('label', {}, h('span', {}, t('ny.msg')), msg),
      h('label', {}, h('span', {}, t('ny.sign')), sign),
      h('div', { class: 'dialog-actions' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, t('common.close')),
        h('button', { class: 'btn primary', type: 'button', onclick: async () => {
          const slide = make();
          dlg.close(); // окно поверх всего, иначе оно попадёт на снимок
          await savePng(slide, design);
        } }, t('ny.save'))));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    preview();
  }
  $('nyCardBtn').addEventListener('click', openCard);
})();
