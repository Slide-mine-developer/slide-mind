// Шаблоны по предметам: название и заготовка разделов на трёх языках + подсказка для ИИ.
// sections[lang] = [[заголовок, [пункты...]], ...]
const SUBJECTS = [
  { id: 'none', emoji: '✨', hint: '',
    name: { ru: 'Без шаблона', ro: 'Fără șablon', en: 'No template' },
    sections: {
      ru: [['Введение', []]], ro: [['Introducere', []]], en: [['Introduction', []]],
    } },

  // ---- Сценарии презентаций: готовая структура слайдов (третий элемент — макет слайда) ----
  { id: 'essay', emoji: '📝', kind: 'slides', hint: 'A school or university essay presentation: relevance, goal, main points with facts, conclusions and sources.',
    name: { ru: 'Реферат', ro: 'Referat', en: 'Essay' },
    sections: {
      ru: [['План выступления', ['Актуальность темы', 'Основная часть', 'Примеры и факты', 'Выводы'], 'agenda'], ['Актуальность и цель', ['Почему тема важна', 'Цель работы', 'Задачи']],
        ['История вопроса', ['Год — событие', 'Год — событие', 'Год — событие']], ['Главные положения', ['Тезис — пояснение', 'Тезис — пояснение', 'Тезис — пояснение']],
        ['Примеры и факты', ['Факт — источник']], ['Выводы', ['Главный вывод', 'Что получилось']], ['Источники', ['Автор. Название', 'Автор. Название']]],
      ro: [['Planul prezentării', ['Actualitatea temei', 'Partea principală', 'Exemple și fapte', 'Concluzii'], 'agenda'], ['Actualitate și scop', ['De ce este importantă tema', 'Scopul lucrării', 'Obiective']],
        ['Istoricul problemei', ['An — eveniment', 'An — eveniment', 'An — eveniment']], ['Idei principale', ['Teză — explicație', 'Teză — explicație', 'Teză — explicație']],
        ['Exemple și fapte', ['Fapt — sursă']], ['Concluzii', ['Concluzia principală', 'Ce am obținut']], ['Surse', ['Autor. Titlu', 'Autor. Titlu']]],
      en: [['Outline', ['Why the topic matters', 'Main part', 'Examples and facts', 'Conclusions'], 'agenda'], ['Relevance and goal', ['Why the topic matters', 'Goal of the work', 'Tasks']],
        ['Background', ['Year — event', 'Year — event', 'Year — event']], ['Main points', ['Thesis — explanation', 'Thesis — explanation', 'Thesis — explanation']],
        ['Examples and facts', ['Fact — source']], ['Conclusions', ['Main conclusion', 'What came out']], ['Sources', ['Author. Title', 'Author. Title']]],
    } },

  { id: 'thesis', emoji: '🎓', kind: 'slides', hint: 'A thesis or diploma defence: topic and relevance, goal and tasks, methods and stages of work, results with numbers, practical value, conclusions.',
    name: { ru: 'Защита диплома', ro: 'Susținerea tezei', en: 'Thesis defence' },
    sections: {
      ru: [['План доклада', ['Тема и актуальность', 'Цель и задачи', 'Ход работы', 'Результаты'], 'agenda'], ['Тема и актуальность', ['Проблема исследования', 'Почему это важно сейчас']],
        ['Цель и задачи', ['Цель — что хотим получить', 'Задача 1', 'Задача 2', 'Задача 3']], ['Ход работы', ['Анализ — что изучили', 'Проектирование — что придумали', 'Реализация — что сделали', 'Проверка — как тестировали'], 'steps'],
        ['Главный результат', []], ['Результаты', ['Результат — показатель', 'Результат — показатель', 'Результат — показатель']],
        ['Практическая значимость', ['Где можно применить', 'Кому это полезно']], ['Выводы', ['Цель достигнута', 'Что дальше']]],
      ro: [['Planul expunerii', ['Tema și actualitatea', 'Scop și obiective', 'Etapele lucrării', 'Rezultate'], 'agenda'], ['Tema și actualitatea', ['Problema cercetării', 'De ce e important acum']],
        ['Scop și obiective', ['Scop — ce vrem să obținem', 'Obiectiv 1', 'Obiectiv 2', 'Obiectiv 3']], ['Etapele lucrării', ['Analiză — ce am studiat', 'Proiectare — ce am conceput', 'Realizare — ce am făcut', 'Verificare — cum am testat'], 'steps'],
        ['Rezultatul principal', []], ['Rezultate', ['Rezultat — indicator', 'Rezultat — indicator', 'Rezultat — indicator']],
        ['Importanța practică', ['Unde se poate aplica', 'Cui este util']], ['Concluzii', ['Scopul atins', 'Ce urmează']]],
      en: [['Talk outline', ['Topic and relevance', 'Goal and tasks', 'Stages of work', 'Results'], 'agenda'], ['Topic and relevance', ['Research problem', 'Why it matters now']],
        ['Goal and tasks', ['Goal — what we want to get', 'Task 1', 'Task 2', 'Task 3']], ['Stages of work', ['Analysis — what we studied', 'Design — what we devised', 'Build — what we made', 'Testing — how we checked'], 'steps'],
        ['Key result', []], ['Results', ['Result — metric', 'Result — metric', 'Result — metric']],
        ['Practical value', ['Where it can be applied', 'Who benefits']], ['Conclusions', ['Goal achieved', 'What next']]],
    } },

  { id: 'pitch', emoji: '🚀', kind: 'slides', hint: 'An investor pitch: problem, solution, how it works, market size with real figures, business model, team, the ask. Only reliable numbers.',
    name: { ru: 'Питч для инвестора', ro: 'Pitch pentru investitor', en: 'Investor pitch' },
    sections: {
      ru: [['Проблема', ['Кому больно', 'Сколько это стоит им сейчас']], ['Решение', ['Что мы предлагаем', 'Чем это лучше привычного']],
        ['Как это работает', ['Шаг 1 — пользователь приходит', 'Шаг 2 — получает результат', 'Шаг 3 — возвращается'], 'steps'], ['Рынок', []],
        ['Бизнес-модель', ['Кто платит — за что', 'Сколько — как часто']], ['Команда', ['Имя Фамилия — роль', 'Имя Фамилия — роль', 'Имя Фамилия — роль'], 'team'],
        ['Что просим', ['Сумма — на что пойдёт', 'Срок — чего достигнем']]],
      ro: [['Problema', ['Cui îi doare', 'Cât îi costă acum']], ['Soluția', ['Ce oferim', 'Cu ce e mai bună']],
        ['Cum funcționează', ['Pasul 1 — utilizatorul vine', 'Pasul 2 — primește rezultatul', 'Pasul 3 — revine'], 'steps'], ['Piața', []],
        ['Modelul de business', ['Cine plătește — pentru ce', 'Cât — cât de des']], ['Echipa', ['Nume Prenume — rol', 'Nume Prenume — rol', 'Nume Prenume — rol'], 'team'],
        ['Ce cerem', ['Suma — pentru ce', 'Termen — ce atingem']]],
      en: [['Problem', ['Who it hurts', 'What it costs them today']], ['Solution', ['What we offer', 'Why it beats the usual way']],
        ['How it works', ['Step 1 — the user arrives', 'Step 2 — gets the result', 'Step 3 — comes back'], 'steps'], ['Market', []],
        ['Business model', ['Who pays — for what', 'How much — how often']], ['Team', ['First Last — role', 'First Last — role', 'First Last — role'], 'team'],
        ['The ask', ['Amount — what it funds', 'Timeline — what we reach']]],
    } },

  { id: 'lesson', emoji: '🧑‍🏫', kind: 'slides', hint: 'A school lesson: lesson plan, review of the previous topic, new material with an example, practice tasks, the main idea, homework.',
    name: { ru: 'Урок', ro: 'Lecție', en: 'Lesson' },
    sections: {
      ru: [['План урока', ['Повторение', 'Новая тема', 'Закрепление', 'Домашнее задание'], 'agenda'], ['Повторяем пройденное', ['Что мы уже знаем', 'Вопрос для разминки']],
        ['Новая тема', ['Главное понятие — определение', 'Как это устроено', 'Где встречается']], ['Пример', ['Условие', 'Решение', 'Ответ']],
        ['Закрепляем', ['Задание 1', 'Задание 2', 'Задание 3']], ['Главная мысль урока', ['Одна мысль, которую нужно запомнить — Автор'], 'quote'], ['Домашнее задание', ['Что сделать', 'К какому сроку']]],
      ro: [['Planul lecției', ['Recapitulare', 'Tema nouă', 'Consolidare', 'Tema pentru acasă'], 'agenda'], ['Repetăm ce am învățat', ['Ce știm deja', 'Întrebare de încălzire']],
        ['Tema nouă', ['Noțiunea principală — definiție', 'Cum este alcătuit', 'Unde se întâlnește']], ['Exemplu', ['Enunț', 'Rezolvare', 'Răspuns']],
        ['Consolidăm', ['Exercițiul 1', 'Exercițiul 2', 'Exercițiul 3']], ['Ideea principală a lecției', ['O idee de reținut — Autor'], 'quote'], ['Tema pentru acasă', ['Ce trebuie făcut', 'Până când']]],
      en: [['Lesson plan', ['Review', 'New topic', 'Practice', 'Homework'], 'agenda'], ['Review', ['What we already know', 'Warm-up question']],
        ['New topic', ['Key concept — definition', 'How it works', 'Where it appears']], ['Example', ['Problem', 'Solution', 'Answer']],
        ['Practice', ['Task 1', 'Task 2', 'Task 3']], ['Main idea of the lesson', ['One idea to remember — Author'], 'quote'], ['Homework', ['What to do', 'Due date']]],
    } },

  { id: 'history', emoji: '🏛️', hint: 'Dates, key people, causes, course of events and results.',
    name: { ru: 'История', ro: 'Istorie', en: 'History' },
    sections: {
      ru: [['Предпосылки и причины', ['Что предшествовало событию', 'Главные причины']], ['Ключевые даты', ['Дата — событие']],
        ['Участники и личности', ['Имя — роль']], ['Ход событий', ['Этап 1', 'Этап 2']], ['Итоги и значение', ['Результаты', 'Влияние на дальнейшую историю']]],
      ro: [['Premise și cauze', ['Ce a precedat evenimentul', 'Cauzele principale']], ['Date importante', ['Data — eveniment']],
        ['Participanți și personalități', ['Nume — rol']], ['Desfășurarea evenimentelor', ['Etapa 1', 'Etapa 2']], ['Rezultate și importanță', ['Rezultate', 'Influența asupra istoriei']]],
      en: [['Background and causes', ['What came before', 'Main causes']], ['Key dates', ['Date — event']],
        ['People involved', ['Name — role']], ['Course of events', ['Stage 1', 'Stage 2']], ['Results and importance', ['Outcomes', 'Effect on later history']]],
    } },

  { id: 'biology', emoji: '🧬', hint: 'Definitions of terms, structure, functions, examples of organisms.',
    name: { ru: 'Биология', ro: 'Biologie', en: 'Biology' },
    sections: {
      ru: [['Основные понятия', ['Термин — определение']], ['Строение', ['Часть — функция']], ['Процессы и функции', ['Как это работает']],
        ['Примеры', ['Пример организма или явления']], ['Значение в природе и жизни человека', []]],
      ro: [['Noțiuni de bază', ['Termen — definiție']], ['Structură', ['Parte — funcție']], ['Procese și funcții', ['Cum funcționează']],
        ['Exemple', ['Exemplu de organism sau fenomen']], ['Importanța în natură și pentru om', []]],
      en: [['Key concepts', ['Term — definition']], ['Structure', ['Part — function']], ['Processes and functions', ['How it works']],
        ['Examples', ['Example organism or phenomenon']], ['Role in nature and human life', []]],
    } },

  { id: 'literature', emoji: '📖', hint: 'Author, era, plot, characters, theme and idea, literary devices.',
    name: { ru: 'Литература', ro: 'Literatură', en: 'Literature' },
    sections: {
      ru: [['Автор и эпоха', ['Годы жизни', 'Главные произведения']], ['Сюжет', ['Завязка', 'Кульминация', 'Развязка']],
        ['Главные герои', ['Герой — характер']], ['Тема и идея', []], ['Художественные приёмы', ['Приём — пример']]],
      ro: [['Autorul și epoca', ['Anii vieții', 'Operele principale']], ['Subiectul', ['Expozițiunea', 'Punctul culminant', 'Deznodământul']],
        ['Personaje principale', ['Personaj — trăsături']], ['Tema și ideea', []], ['Mijloace artistice', ['Mijloc — exemplu']]],
      en: [['Author and era', ['Years of life', 'Main works']], ['Plot', ['Setup', 'Climax', 'Resolution']],
        ['Main characters', ['Character — traits']], ['Theme and idea', []], ['Literary devices', ['Device — example']]],
    } },

  { id: 'math', emoji: '📐', hint: 'Formulas, definitions, theorems and short solved examples.',
    name: { ru: 'Математика', ro: 'Matematică', en: 'Mathematics' },
    sections: {
      ru: [['Определения', ['Понятие — определение']], ['Формулы и правила', []], ['Теоремы', []], ['Пример решения', ['Условие', 'Решение по шагам']]],
      ro: [['Definiții', ['Noțiune — definiție']], ['Formule și reguli', []], ['Teoreme', []], ['Exemplu de rezolvare', ['Enunț', 'Rezolvare pe pași']]],
      en: [['Definitions', ['Concept — definition']], ['Formulas and rules', []], ['Theorems', []], ['Worked example', ['Problem', 'Step-by-step solution']]],
    } },

  { id: 'physics', emoji: '⚛️', hint: 'Phenomena, laws, formulas with units, everyday examples.',
    name: { ru: 'Физика', ro: 'Fizică', en: 'Physics' },
    sections: {
      ru: [['Физическое явление', ['Что это и когда происходит']], ['Законы и формулы', ['Формула — что обозначает']], ['Единицы измерения', ['Величина — единица']],
        ['Примеры из жизни', []], ['Типовая задача', ['Условие', 'Решение']]],
      ro: [['Fenomenul fizic', ['Ce este și când apare']], ['Legi și formule', ['Formulă — ce înseamnă']], ['Unități de măsură', ['Mărime — unitate']],
        ['Exemple din viață', []], ['Problemă tipică', ['Enunț', 'Rezolvare']]],
      en: [['Physical phenomenon', ['What it is and when it happens']], ['Laws and formulas', ['Formula — meaning']], ['Units of measurement', ['Quantity — unit']],
        ['Everyday examples', []], ['Typical problem', ['Problem', 'Solution']]],
    } },

  { id: 'chemistry', emoji: '🧪', hint: 'Substances, formulas, properties, reactions with equations, uses.',
    name: { ru: 'Химия', ro: 'Chimie', en: 'Chemistry' },
    sections: {
      ru: [['Вещества и формулы', ['Название — формула']], ['Свойства', ['Физические', 'Химические']], ['Реакции', ['Уравнение реакции']], ['Применение', []]],
      ro: [['Substanțe și formule', ['Denumire — formulă']], ['Proprietăți', ['Fizice', 'Chimice']], ['Reacții', ['Ecuația reacției']], ['Utilizări', []]],
      en: [['Substances and formulas', ['Name — formula']], ['Properties', ['Physical', 'Chemical']], ['Reactions', ['Reaction equation']], ['Uses', []]],
    } },

  { id: 'geography', emoji: '🌍', hint: 'Location, climate, relief, population, economy, interesting facts.',
    name: { ru: 'География', ro: 'Geografie', en: 'Geography' },
    sections: {
      ru: [['Географическое положение', []], ['Рельеф и климат', []], ['Население', []], ['Хозяйство и ресурсы', []], ['Интересные факты', []]],
      ro: [['Poziția geografică', []], ['Relief și climă', []], ['Populația', []], ['Economie și resurse', []], ['Fapte interesante', []]],
      en: [['Geographic location', []], ['Relief and climate', []], ['Population', []], ['Economy and resources', []], ['Interesting facts', []]],
    } },

  { id: 'english', emoji: '🇬🇧', hint: 'Words with translation, a grammar rule, example sentences.',
    name: { ru: 'Английский язык', ro: 'Limba engleză', en: 'English' },
    sections: {
      ru: [['Vocabulary', ['word — перевод']], ['Grammar rule', ['Правило', 'Формула']], ['Examples', ['Example sentence']], ['Common mistakes', []]],
      ro: [['Vocabulary', ['word — traducere']], ['Grammar rule', ['Regula', 'Formula']], ['Examples', ['Example sentence']], ['Common mistakes', []]],
      en: [['Vocabulary', ['word — translation']], ['Grammar rule', ['Rule', 'Formula']], ['Examples', ['Example sentence']], ['Common mistakes', []]],
    } },

  { id: 'it', emoji: '💻', hint: 'Concepts, how it works, algorithms, short code or diagram examples.',
    name: { ru: 'Информатика', ro: 'Informatică', en: 'Computer science' },
    sections: {
      ru: [['Основные понятия', ['Термин — определение']], ['Как это работает', []], ['Алгоритм или пример', ['Шаг 1', 'Шаг 2']], ['Где применяется', []]],
      ro: [['Noțiuni de bază', ['Termen — definiție']], ['Cum funcționează', []], ['Algoritm sau exemplu', ['Pasul 1', 'Pasul 2']], ['Unde se folosește', []]],
      en: [['Key concepts', ['Term — definition']], ['How it works', []], ['Algorithm or example', ['Step 1', 'Step 2']], ['Where it is used', []]],
    } },

  { id: 'business', emoji: '💼', hint: 'Goals, situation, key points, numbers, conclusions and next steps for a business audience.', group: 'life',
    name: { ru: 'Бизнес-презентация', ro: 'Prezentare de afaceri', en: 'Business presentation' },
    sections: {
      ru: [['Цель и контекст', ['Зачем эта презентация']], ['Текущая ситуация', []], ['Ключевые идеи', ['Идея — выгода']], ['Цифры и результаты', []], ['Выводы и следующие шаги', ['Шаг — срок']]],
      ro: [['Scop și context', ['De ce această prezentare']], ['Situația actuală', []], ['Idei cheie', ['Idee — beneficiu']], ['Cifre și rezultate', []], ['Concluzii și pașii următori', ['Pas — termen']]],
      en: [['Goal and context', ['Why this presentation']], ['Current situation', []], ['Key ideas', ['Idea — benefit']], ['Numbers and results', []], ['Conclusions and next steps', ['Step — deadline']]],
    } },

  { id: 'startup', emoji: '🚀', hint: 'Startup pitch: problem, solution, market, business model, traction, team and the ask.', group: 'life',
    name: { ru: 'Питч стартапа', ro: 'Pitch de startup', en: 'Startup pitch' },
    sections: {
      ru: [['Проблема', []], ['Решение', []], ['Рынок', ['Размер рынка']], ['Бизнес-модель', ['Как зарабатываем']], ['Команда', ['Имя — роль']], ['Что нужно от инвесторов', []]],
      ro: [['Problema', []], ['Soluția', []], ['Piața', ['Dimensiunea pieței']], ['Modelul de afaceri', ['Cum câștigăm']], ['Echipa', ['Nume — rol']], ['Ce cerem de la investitori', []]],
      en: [['Problem', []], ['Solution', []], ['Market', ['Market size']], ['Business model', ['How we earn']], ['Team', ['Name — role']], ['The ask', []]],
    } },

  { id: 'marketing', emoji: '📣', hint: 'Target audience, positioning, channels, campaign plan, budget and metrics.', group: 'life',
    name: { ru: 'Маркетинг', ro: 'Marketing', en: 'Marketing' },
    sections: {
      ru: [['Целевая аудитория', ['Сегмент — потребность']], ['Позиционирование', []], ['Каналы продвижения', ['Канал — задача']], ['План кампании', ['Этап — срок']], ['Бюджет и метрики', ['Метрика — цель']]],
      ro: [['Publicul țintă', ['Segment — nevoie']], ['Poziționare', []], ['Canale de promovare', ['Canal — scop']], ['Planul campaniei', ['Etapă — termen']], ['Buget și indicatori', ['Indicator — țintă']]],
      en: [['Target audience', ['Segment — need']], ['Positioning', []], ['Channels', ['Channel — purpose']], ['Campaign plan', ['Stage — deadline']], ['Budget and metrics', ['Metric — target']]],
    } },

  { id: 'report', emoji: '📊', hint: 'Project report: goal, what was done, results with numbers, problems and plans.', group: 'life',
    name: { ru: 'Отчёт о проекте', ro: 'Raport de proiect', en: 'Project report' },
    sections: {
      ru: [['Цель проекта', []], ['Что сделано', ['Задача — результат']], ['Результаты в цифрах', []], ['Проблемы и риски', []], ['Планы', ['Задача — срок']]],
      ro: [['Scopul proiectului', []], ['Ce s-a făcut', ['Sarcină — rezultat']], ['Rezultate în cifre', []], ['Probleme și riscuri', []], ['Planuri', ['Sarcină — termen']]],
      en: [['Project goal', []], ['What was done', ['Task — result']], ['Results in numbers', []], ['Problems and risks', []], ['Plans', ['Task — deadline']]],
    } },

  { id: 'travel', emoji: '✈️', hint: 'Destination highlights, what to see, food, getting around, budget and practical tips.', group: 'life',
    name: { ru: 'Путешествие', ro: 'Călătorie', en: 'Travel' },
    sections: {
      ru: [['О месте', []], ['Что посмотреть', ['Место — чем интересно']], ['Еда и кухня', []], ['Как добраться и передвигаться', []], ['Бюджет и советы', []]],
      ro: [['Despre destinație', []], ['Ce poți vedea', ['Loc — de ce merită']], ['Mâncare și bucătărie', []], ['Cum ajungi și te deplasezi', []], ['Buget și sfaturi', []]],
      en: [['About the place', []], ['What to see', ['Place — why it is worth it']], ['Food and cuisine', []], ['Getting there and around', []], ['Budget and tips', []]],
    } },

  { id: 'health', emoji: '🥗', hint: 'Health and fitness: basics, benefits, a simple plan, common mistakes and safety notes.', group: 'life',
    name: { ru: 'Здоровье и спорт', ro: 'Sănătate și sport', en: 'Health and fitness' },
    sections: {
      ru: [['Основы', ['Термин — объяснение']], ['Польза', []], ['Простой план', ['День — действие']], ['Частые ошибки', []], ['Важно помнить', []]],
      ro: [['Noțiuni de bază', ['Termen — explicație']], ['Beneficii', []], ['Un plan simplu', ['Zi — acțiune']], ['Greșeli frecvente', []], ['De reținut', []]],
      en: [['Basics', ['Term — explanation']], ['Benefits', []], ['A simple plan', ['Day — action']], ['Common mistakes', []], ['Worth remembering', []]],
    } },

  { id: 'hobby', emoji: '🎨', hint: 'A hobby, interest or personal story: what it is, how it started, favorite things, how to begin.', group: 'life',
    name: { ru: 'Хобби и личное', ro: 'Hobby și personal', en: 'Hobby and personal' },
    sections: {
      ru: [['Что это', []], ['Как всё началось', []], ['Что мне нравится', []], ['Мои достижения', []], ['Как начать', []]],
      ro: [['Ce este', []], ['Cum a început', []], ['Ce îmi place', []], ['Realizările mele', []], ['Cum să începi', []]],
      en: [['What it is', []], ['How it started', []], ['What I like', []], ['My achievements', []], ['How to start', []]],
    } },

  { id: 'event', emoji: '🎉', hint: 'Event or speech: idea, program, schedule, who does what, logistics.', group: 'life',
    name: { ru: 'Мероприятие', ro: 'Eveniment', en: 'Event' },
    sections: {
      ru: [['Идея и цель', []], ['Программа', ['Время — что происходит']], ['Кто за что отвечает', ['Имя — задача']], ['Место и подготовка', []], ['Итоги и благодарности', []]],
      ro: [['Ideea și scopul', []], ['Program', ['Ora — ce se întâmplă']], ['Cine ce face', ['Nume — sarcină']], ['Locul și pregătirea', []], ['Rezultate și mulțumiri', []]],
      en: [['Idea and goal', []], ['Program', ['Time — what happens']], ['Who does what', ['Name — task']], ['Venue and preparation', []], ['Results and thanks', []]],
    } },
];

// Для запроса к ИИ уровень передаётся словами (ИИ понимает любой язык).
const LEVELS_AI = ['school grades 5-9', 'school grades 10-11', 'university', 'general adult audience, clear and practical, no school-style explanations'];
