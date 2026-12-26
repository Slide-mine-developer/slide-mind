/* Иконки для карточек новых шаблонов: контуры в сетке 24 x 24 (только M, L, C, Z), чтобы и предпросмотр,
 * и PowerPoint рисовали их одинаково и перекрашивали. Подбираются по словам в тексте пункта (ru, ro, en). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ICONS = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  const n = (v) => Math.round(v * 100) / 100;
  const oval = (x, y, a, b) => { const k = 0.5523, p = (...v) => v.map(n).join(' '); return `M${p(x - a, y)}C${p(x - a, y - b * k, x - a * k, y - b, x, y - b)}C${p(x + a * k, y - b, x + a, y - b * k, x + a, y)}C${p(x + a, y + b * k, x + a * k, y + b, x, y + b)}C${p(x - a * k, y + b, x - a, y + b * k, x - a, y)}Z`; };
  const c = (x, y, r) => oval(x, y, r, r);
  const box = (x, y, w, h, r = 1.6) => { const k = r * 0.45, p = (...v) => v.map(n).join(' '); return `M${p(x + r, y)}L${p(x + w - r, y)}C${p(x + w - k, y, x + w, y + k, x + w, y + r)}L${p(x + w, y + h - r)}C${p(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h)}L${p(x + r, y + h)}C${p(x + k, y + h, x, y + h - k, x, y + h - r)}L${p(x, y + r)}C${p(x, y + k, x + k, y, x + r, y)}Z`; };
  const l = (...p) => 'M' + Array.from({ length: p.length / 2 }, (_, i) => `${n(p[i * 2])} ${n(p[i * 2 + 1])}`).join('L');
  const rays = (x, y, a, b, k, o = 0) => Array.from({ length: k }, (_, i) => { const t = o + (i * Math.PI * 2) / k; return l(x + Math.cos(t) * a, y + Math.sin(t) * a, x + Math.cos(t) * b, y + Math.sin(t) * b); }).join('');
  const star = (x, y, a, b, k) => l(...Array.from({ length: k * 2 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / k, r = i % 2 ? b : a; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }).flat()) + 'Z';

  const PATHS = {
    people: c(9, 7.8, 3.6) + 'M2.5 20C2.5 15.6 5.3 14 9 14C12.7 14 15.5 15.6 15.5 20M16 4.4C18 4.9 19.2 6.2 19.2 7.9C19.2 9.6 18 10.9 16 11.4M18 14.4C20.4 15.2 21.6 17 21.6 20',
    chart: l(3.5, 20.5, 20.5, 20.5) + box(5, 12, 3.4, 5.6, 0.8) + box(10.4, 4, 3.4, 13.6, 0.8) + box(15.8, 8.5, 3.4, 9.1, 0.8),
    calendar: box(3.5, 5, 17, 15.5, 2.4) + l(3.5, 10, 20.5, 10) + l(8, 2.8, 8, 7) + l(16, 2.8, 16, 7) + l(8, 14, 8.2, 14) + l(12, 14, 12.2, 14) + l(16, 14, 16.2, 14) + l(8, 17, 8.2, 17) + l(12, 17, 12.2, 17),
    clock: c(12, 12, 9) + l(12, 6.8, 12, 12, 15.6, 14.2),
    drop: 'M12 2.8C12 2.8 5 10 5 14.4C5 18.4 8 21.2 12 21.2C16 21.2 19 18.4 19 14.4C19 10 12 2.8 12 2.8ZM8.6 14.6C8.7 16.4 9.9 17.7 11.6 17.9',
    leaf: 'M5.6 17.6C3.4 9.4 9.6 4.4 20.4 4C20.8 14.8 14.6 20.6 7 18.2M4 21.2C5.4 15.8 9 12 14.4 9.4',
    sun: c(12, 12, 4) + rays(12, 12, 7, 9.4, 8),
    snow: rays(12, 12, 0, 9.4, 6, Math.PI / 6) + l(9.6, 4.4, 12, 6.8, 14.4, 4.4) + l(9.6, 19.6, 12, 17.2, 14.4, 19.6),
    globe: c(12, 12, 9) + oval(12, 12, 4, 9) + l(3, 12, 21, 12),
    star: star(12, 12.6, 9.6, 4.1, 5),
    rocket: 'M12 2.6C15.8 5.4 17 9 16.6 14.6L7.4 14.6C7 9 8.2 5.4 12 2.6ZM7.3 11L4 14.6L4.4 18.2L7.6 16M16.7 11L20 14.6L19.6 18.2L16.4 16M10 18L12 21.4L14 18' + c(12, 9, 1.8),
    bulb: 'M8.6 16C6.6 14.6 5.4 12.5 5.4 10C5.4 6.2 8.3 3.2 12 3.2C15.7 3.2 18.6 6.2 18.6 10C18.6 12.5 17.4 14.6 15.4 16L15.4 17.6L8.6 17.6ZM9.6 20.8L14.4 20.8',
    book: 'M12 6.4C10 4.8 6.8 4.2 3 4.4L3 18.6C6.8 18.4 10 19 12 20.6C14 19 17.2 18.4 21 18.6L21 4.4C17.2 4.2 14 4.8 12 6.4ZM12 6.4L12 20.6',
    pencil: 'M4 20L5.2 15L16.2 4C17.2 3 18.6 3 19.6 4L20 4.4C21 5.4 21 6.8 20 7.8L9 18.8ZM14.2 6L18 9.8',
    gear: c(12, 12, 3.2) + c(12, 12, 6.6) + rays(12, 12, 6.6, 9.6, 8),
    shield: 'M12 2.8L19.6 5.6L19.6 11.4C19.6 16.2 16.4 19.6 12 21.4C7.6 19.6 4.4 16.2 4.4 11.4L4.4 5.6ZM8.6 12L11 14.4L15.6 9.6',
    heart: 'M12 20.6C5.6 15.8 3 12.4 3 8.8C3 5.8 5.2 3.8 7.8 3.8C9.6 3.8 11.2 4.8 12 6.4C12.8 4.8 14.4 3.8 16.2 3.8C18.8 3.8 21 5.8 21 8.8C21 12.4 18.4 15.8 12 20.6Z',
    coin: c(12, 12, 9) + 'M15 8.6C14.4 7.6 13.4 7.2 12 7.2C10.2 7.2 9 8.2 9 9.6C9 13 15.2 11 15.2 14.4C15.2 15.8 13.8 16.8 12 16.8C10.4 16.8 9.2 16.2 8.7 15.2M12 5.4L12 18.6',
    bag: 'M5 8L19 8L20.2 20.6L3.8 20.6ZM8.4 10.6L8.4 7C8.4 4.8 10 3.2 12 3.2C14 3.2 15.6 4.8 15.6 7L15.6 10.6',
    building: l(3, 20.8, 21, 20.8) + box(5, 3.4, 8.6, 17.4, 1) + l(13.6, 9.4, 19, 9.4, 19, 20.8) + l(8, 7.4, 10.6, 7.4) + l(8, 11.2, 10.6, 11.2) + l(8, 15, 10.6, 15),
    factory: 'M3 20.8L3 10L8.6 13.4L8.6 10L14.2 13.4L14.2 3.6L18.4 3.6L20.6 20.8ZM7 17L9 17M12 17L14 17',
    car: 'M3 16.4L3 12.6L5.4 11.6L7.4 6.6L16.6 6.6L18.8 11.6L21 12.6L21 16.4ZM5.4 11.6L18.8 11.6' + c(7.4, 16.8, 2.1) + c(16.6, 16.8, 2.1),
    bolt: 'M13.4 2.6L4.8 13.6L11 13.6L10 21.4L19.2 10.2L12.8 10.2Z',
    target: c(12, 12, 9) + c(12, 12, 5) + c(12, 12, 1.2),
    flag: 'M5 21.4L5 3.4C9 1.8 12 6 19.4 4L19.4 13.6C12 15.6 9 11.4 5 13',
    check: c(12, 12, 9) + l(7.8, 12.4, 10.8, 15.2, 16.4, 9),
    search: c(10.6, 10.6, 7) + l(15.8, 15.8, 21, 21),
    flask: 'M9 3L15 3M10 3L10 9.2L4.6 18.4C3.8 19.8 4.8 21.2 6.2 21.2L17.8 21.2C19.2 21.2 20.2 19.8 19.4 18.4L14 9.2L14 3M7 15L17 15',
    atom: c(12, 12, 1.5) + oval(12, 12, 9.6, 3.8) + 'M16.8 3.7C18.6 4.7 17.9 9.2 15.3 13.9C12.6 18.5 9 21.3 7.2 20.3C5.4 19.3 6.1 14.8 8.7 10.1C11.4 5.5 15 2.7 16.8 3.7ZM7.2 3.7C9 2.7 12.6 5.5 15.3 10.1C17.9 14.8 18.6 19.3 16.8 20.3C15 21.3 11.4 18.5 8.7 13.9C6.1 9.2 5.4 4.7 7.2 3.7Z',
    chat: 'M4.6 4.4L19.4 4.4C20.4 4.4 21 5 21 6L21 15C21 16 20.4 16.6 19.4 16.6L12 16.6L7 21L7 16.6L4.6 16.6C3.6 16.6 3 16 3 15L3 6C3 5 3.6 4.4 4.6 4.4ZM7.6 8.8L16.4 8.8M7.6 12.2L13.4 12.2',
    music: c(6.8, 17.6, 2.8) + c(17.2, 15.6, 2.8) + l(9.6, 17.6, 9.6, 5.6, 20, 3.4, 20, 15.6),
    picture: box(3, 4, 18, 16, 2.2) + c(8.4, 9.2, 1.7) + l(3.6, 17.6, 9.2, 13, 12.4, 15.6, 16.2, 11.4, 20.6, 15.6),
    camera: 'M4.4 7L7.6 7L9.2 4.6L14.8 4.6L16.4 7L19.6 7C20.4 7 21 7.6 21 8.4L21 18.2C21 19 20.4 19.6 19.6 19.6L4.4 19.6C3.6 19.6 3 19 3 18.2L3 8.4C3 7.6 3.6 7 4.4 7Z' + c(12, 13, 3.8),
    pin: 'M12 21.4C7.4 16.6 5 13 5 9.8C5 5.8 8.1 2.8 12 2.8C15.9 2.8 19 5.8 19 9.8C19 13 16.6 16.6 12 21.4Z' + c(12, 9.8, 2.5),
    cup: 'M7 3.6L17 3.6L17 9.4C17 12.6 14.8 14.8 12 14.8C9.2 14.8 7 12.6 7 9.4ZM7 5.4L3.6 5.4C3.6 9 5 10.8 7.4 11M17 5.4L20.4 5.4C20.4 9 19 10.8 16.6 11M12 14.8L12 18.4M8 20.8C8 19.2 9.6 18.4 12 18.4C14.4 18.4 16 19.2 16 20.8Z',
    laptop: box(4.6, 4.6, 14.8, 10.8, 1.6) + l(2.4, 19, 21.6, 19),
    phone: box(7, 2.6, 10, 18.8, 2.2) + l(10.8, 18.2, 13.2, 18.2),
    scale: l(12, 3.4, 12, 20.6) + l(8, 20.6, 16, 20.6) + l(4.6, 6.4, 19.4, 6.4) + 'M5.6 6.4L2.8 13.4C3.6 15.4 7.6 15.4 8.4 13.4ZM18.4 6.4L15.6 13.4C16.4 15.4 20.4 15.4 21.2 13.4Z',
    crown: 'M3.6 7L7.8 11L12 4.4L16.2 11L20.4 7L18.8 17L5.2 17ZM5.2 20.4L18.8 20.4',
    column: 'M3.4 8.4L12 3.2L20.6 8.4ZM3.4 20.6L20.6 20.6M6 11.4L6 17.8M10 11.4L10 17.8M14 11.4L14 17.8M18 11.4L18 17.8',
    paw: oval(6, 11, 1.8, 2.4) + oval(10, 6.6, 1.8, 2.5) + oval(14.4, 6.6, 1.8, 2.5) + oval(18.4, 11, 1.8, 2.4) + 'M12.2 12.4C15 12.4 17.4 15.6 17 18C16.6 20.4 14.2 19.6 12.2 19.6C10.2 19.6 7.8 20.4 7.4 18C7 15.6 9.4 12.4 12.2 12.4Z',
    food: 'M12 7.4C10 5.6 4.6 6 4.6 12C4.6 17 7.8 21 10 21C11 21 11.4 20.4 12 20.4C12.6 20.4 13 21 14 21C16.2 21 19.4 17 19.4 12C19.4 6 14 5.6 12 7.4ZM12 7.4C12 5.2 13 3.6 15 2.8',
    layers: 'M12 3L21 7.8L12 12.6L3 7.8ZM3 12.2L12 17L21 12.2M3 16.4L12 21.2L21 16.4',
    spark: 'M12 2.8C12.8 8.6 15.4 11.2 21.2 12C15.4 12.8 12.8 15.4 12 21.2C11.2 15.4 8.6 12.8 2.8 12C8.6 11.2 11.2 8.6 12 2.8Z',
  };

  // Начала слов. Порядок важен: более точные совпадения стоят раньше
  const WORDS = [
    ['globe', 'планет|земл|мир(?:$|а|е|ов)|стран|географ|глобал|world|planet|earth|countr|global|geogr|lume|pământ|țar[aăi]|planet'],
    ['people', 'люд|команд|ученик|учител|населен|обществ|семь|друз|партн[её]р|сотрудн|клиент|human|people|team|student|teacher|famil|friend|partner|client|customer|oamen|echip|elev|profesor|popula|famili|prieten|parten'],
    ['calendar', 'план|распис|дата|даты|календар|месяц|недел|год(?:$|а|ы)|plan(?:$|s|n|u)|schedul|month|week|calendar|orar|lun[aăi]|săptăm'],
    ['clock', 'врем|срок|час(?:$|а|ы|ов)|минут|скорост|быстр|time|deadline|hour|minut|speed|fast|timp|termen|or[aăe]$|vitez|rapid'],
    ['chart', 'данн|статист|рост|показат|измер|замер|мерит|анализ|расч[её]т|график|тенденц|data|growth|statist|measur|analy|metric|trend|date(?:$|le)|creșter|analiz|măsur|grafic'],
    ['snow', 'холод|л[её]д(?:$|ник|ян)|зим|снег|мороз|арктик|антаркт|cold|ice(?:$|b)|winter|snow|frost|frig|ghea|iarn|zăpad'],
    ['drop', 'вод[аеуоынн]|дожд|рек[аиу]|мор[еяс]|океан|влаг|озер|дельт|паводок|water|rain|river|sea(?:$|s)|ocean|lake|ap[aăe](?:$|i)|ploai|râu|mare(?:$|a)|lac(?:$|u)|ocean'],
    ['leaf', 'лес(?:$|а|н|о)|дерев|раст[еи]н|природ|эколог|сад(?:$|ы|о)|зел[её]н|сельск|урож|forest|tree|plant(?:$|s)|natur|ecolog|garden|green|pădur|copac|plant[ăe]|grădin|verde'],
    ['sun', 'солн|тепл|жар[аы]|климат|погод|лет(?:о|н)|температ|sun|heat|climat|weather|summer|temperat|soar|căldur|vrem|var[aă]$'],
    ['rocket', 'ракет|космо|запуск|старт|пол[её]т|зонд|ровер|rocket|space|launch|start|flight|probe|rover|rachet|cosmos|lansar|zbor|spați'],
    ['bulb', 'иде[яийю]|решен|инновац|изобр|творч|мысл|idea|solution|innovat|invent|creativ|think|idee|soluți|inova|invenț|gând'],
    ['flask', 'хим|опыт|эксперимент|лаборат|наук|научн|chem|experiment|scien|laborat|chimi|știin|laborator'],
    ['atom', 'физик|атом|частиц|молекул|квант|ядр|phys|atom|particl|molecul|quantum|nucle|fizic|particul'],
    ['book', 'книг|учеб|образован|знани|литерат|чита|чтен|урок|школ|роман|учить|book|educat|learn|knowledg|read|school|lesson|literat|carte|cărț|educaț|învăț|școal|lecți|citi|cunoaș'],
    ['pencil', 'пис[аьм]|текст|эссе|сочинен|реферат|заметк|writ|text|essay|note(?:$|s)|scri|eseu|noti'],
    ['shield', 'защит|безопас|охран|оборон|над[её]жн|secur|safe|protect|defen[cs]|reliab|protec|sigur|apăr'],
    ['heart', 'здоров|любов|серд|чувств|медиц|врач|забот|health|love|heart|feel|medic|care(?:$|s)|sănăt|iubir|inim|îngrij'],
    ['coin', 'ден[её]г|деньг|бюджет|цен[аыу]|эконом|финанс|стоим|расход|доход|прибыл|инвест|money|budget|pric|econom|financ|cost|profit|income|invest|bani|buget|preț|venit|chelt'],
    ['bag', 'покуп|товар|рынок|рынк|магаз|продаж|продукт|бренд|market|product|sale|sell|shop|brand|piaț|produs|vânz|magazin'],
    ['factory', 'завод|промышл|производ|фабрик|индустр|factor[yi]|industr|manufact|produce|fabric|producț'],
    ['building', 'город|здан|дом(?:$|а|ов)|архитект|строит|офис|компани|city|cities|build|house|home|architect|office|compan|oraș|clădir|cas[aăe](?:$|i)|arhitect|constru|compani'],
    ['car', 'машин[аыу]|транспорт|дорог|автомоб|car(?:$|s)|transport|road|vehicle|mașin|drum'],
    ['bolt', 'энерг|электр|мощн|сил[аы]|energ|electr|power|force|puter|forț'],
    ['target', 'цел[ьи]|задач|миссия|goal|target|aim|mission|objectiv|scop|obiectiv|misiun|sarcin'],
    ['flag', 'побед|итог|вывод|результ|революц|войн|битв|финал|отч[её]т|victor|result|conclu|revolut|war(?:$|s)|battle|final|report|rezultat|concluz|război|bătăli|raport'],
    ['check', 'провер|тест|выполн|готов|контрол|check|test|verif|done|control|verific|gata'],
    ['search', 'исслед|поиск|изуч|наблюд|открыт|research|search|explor|observ|discover|study|cercet|căut|descoper|studi'],
    ['column', 'истор|древн|антич|рим(?:$|а|с)|грец|культур|музе|histor|ancient|antiqu|rom[ea](?:$|n)|greek|cultur|museum|istor|antic|muze'],
    ['crown', 'корол|импер|цар[ьея]|власт|князь|лидер|king|empire|emper|ruler|leader|rege|imperi|lider|domn'],
    ['scale', 'закон|прав[оа](?:$|в)|суд(?:$|е)|справедл|равн|баланс|сравн|law(?:$|s)|right(?:$|s)|justice|equal|balanc|compar|leg[ei](?:$|a)|drept|egal|echilib'],
    ['chat', 'общен|реч[ьи]|язык|диалог|разговор|вопрос|обсужд|отзыв|communic|speech|languag|dialog|talk|question|discuss|feedback|comunic|limb[aăi]|întreb|discuț'],
    ['music', 'музык|песн|звук|ритм|концерт|music|song|sound|rhythm|concert|muzic|cântec|sunet|ritm'],
    ['camera', 'фильм|кино|фото|видео|камер|film|movie|photo|video|camera|foto'],
    ['picture', 'искусств|картин|худож|рисун|дизайн|цвет(?:$|а|о)|art(?:$|s|i)|paint|pictur|design|colou?r|desen|pictor|culoar'],
    ['pin', 'мест[оа]|карт[аы](?:$|х)|маршрут|путеш|туризм|регион|place|map(?:$|s)|route|travel|touris|region|loc(?:$|u|a)|hart|călăt|turism|regiun'],
    ['cup', 'спорт|игр[аы]|соревн|прем|награ|чемпион|sport|game|prize|award|champion|competi|joc|premi|campion'],
    ['laptop', 'компьют|интернет|програм|цифр|сайт|технолог|искусственн|робот|comput|internet|softw|digital|websit|technolog|robot|artificial|calculat|tehnolog|aplicaț'],
    ['phone', 'телефон|связ|приложен|звон|phone|mobile|app(?:$|s)|call(?:$|s)|telefon|mobil'],
    ['gear', 'процесс|механизм|систем|работ|настр|инструмент|метод|чинит|ремонт|process|mechan|system|work|tool|method|repair|proces|mecan|sistem|lucr|munc|instrument|metod'],
    ['paw', 'живот|звер|птиц|рыб|собак|кошк|вид[ыо][вм]?(?:$)|animal|bird|fish|dog|cat(?:$|s)|species|păsăr|peșt|câin|pisic|speci'],
    ['food', 'еда|еды|пищ|питан|фрукт|овощ|food|nutri|fruit|vegetab|diet|aliment|mânc|fruct|legum'],
    ['layers', 'этап|сло[йия]|част[ьи]|структур|уровен|основ|stage|layer|part(?:$|s)|structur|level|foundation|etap|strat|părț|nivel|baz[aăe]'],
    ['star', 'звезд|успех|лучш|качеств|преимущ|star(?:$|s)|success|best|quality|advantag|benefit|stea|stel|succes|calitat|avantaj'],
  ].map(([k, w]) => [k, new RegExp(`(?:^|[^\\p{L}])(?:${w})`, 'iu')]);

  // Иконка по первому подходящему слову: сначала в заголовке пункта, потом в пояснении
  function find(text) {
    let best = null, at = Infinity;
    for (const [k, re] of WORDS) for (const word of [String(text || '')]) {
      let i = Infinity, base = 0;
      for (const w of word.split(/\s+/)) { if (re.test(w)) { i = base; break; } base++; }
      if (i < at) { at = i; best = k; }
    }
    return best;
  }
  /** Иконки для пунктов [{t, d}] или null, если подходящих мало: тогда показываем номера. */
  function forItems(items) {
    const got = items.map((i) => find(i.t) || find(i.d)), ok = got.filter(Boolean).length;
    if (!ok || ok < items.length * 0.6) return null;
    const used = new Set(), spare = ['spark', 'star', 'layers', 'flag', 'target'];
    return got.map((k) => { if (!k || used.has(k)) k = spare.find((s) => !used.has(s)) || 'spark'; used.add(k); return k; });
  }
  return { PATHS, find, forItems };
});
