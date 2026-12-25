import type { DlgNode, GameState, NpcId } from '../types';
import { TASKS, LOCATIONS } from './locations';
import { ITEMS } from './items';
import { FIRES, FIRE_ORDER } from './fires';

export const NPCS: Record<NpcId, { name: string; role: string; col: number; row: number }> = {
  oriana: { name: 'Оріана', role: 'хранителька Вокзалу часу', col: 0, row: 0 },
  ash: { name: 'Старий Ясен', role: 'дух лісу', col: 1, row: 0 },
  teo: { name: 'Теодор', role: 'ліхтарник', col: 2, row: 0 },
  myrna: { name: 'Мирона', role: 'бібліотекарка', col: 0, row: 1 },
  severin: { name: 'Северин', role: 'годинар', col: 1, row: 1 },
  zoreslava: { name: 'Зореслава', role: 'астрономка', col: 2, row: 1 },
};

const done = (s: GameState, ...ids: string[]) => ids.every((id) => !!s.tasks[id]);
const has = (s: GameState, item: keyof typeof ITEMS) => s.items.includes(item);

function left(s: GameState, loc: keyof typeof LOCATIONS): string[] {
  return TASKS.filter(
    (t) => t.loc === loc && t.kind !== 'dialogue' && !t.secret && !s.tasks[t.id],
  ).map((t) => t.title.toLowerCase());
}

function progress(s: GameState, loc: keyof typeof LOCATIONS, intro: string): string {
  const l = left(s, loc);
  if (!l.length) return intro;
  return `${intro} Ще попереду: ${l.join(', ')}.`;
}

function firesOverview(s: GameState): string {
  return FIRE_ORDER.map((f) =>
    s.fires.includes(f)
      ? `${FIRES[f].name} — світиться (${FIRES[f].where})`
      : `${FIRES[f].name} — ще темний`,
  ).join('\n');
}

function fireCount(s: GameState): number {
  return s.fires.filter((f) => f !== 'rebirth').length;
}

export const DLG: Record<string, DlgNode> = {
  // ════════════════ ОРІАНА — ВОКЗАЛ
  or_fires: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) => `Ось що відомо про сім вогнів:\n${firesOverview(s)}`,
    options: [{ text: 'Дякую. Це допомагає.', action: 'close' }],
  },
  or_introduce: {
    npc: 'oriana',
    speaker: 'Оріана',
    effect: [{ type: 'flag', flag: 'or_met', value: '1' }],
    text: 'Ти якраз вчасно, хоч час на вокзалі майже зупинився. Я — Оріана, хранителька Вокзалу часу. Напередодні Нового року згасли сім вогнів майбутнього, і жоден поїзд більше не може вирушити в 2027 рік.',
    options: [
      { text: 'Що сталося з вогнями?', next: 'or_explain' },
      { text: 'Чим я можу допомогти?', next: 'or_help' },
    ],
  },
  or_explain: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: 'Вогні не викрали. Вони розлетілися від страху: мир, надія, єдність, мудрість, доброта, мрія та відродження — кожен сховався у світі, який найбільше його потребує. Поки хоч один темний, Брама 2027 року залишиться зачиненою.',
    options: [
      { text: 'Чим я можу допомогти?', next: 'or_help' },
      { text: 'А які вогні вже знайдено?', next: 'or_fires' },
    ],
  },
  or_help: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: 'Почни з вокзалу. Табло розсипалося, годинник став, а в залі очікування хтось загубив квиток. Коли тут буде лад, каса видасть квитки до перших світів. А ще в залі чекають люди. Їхнє чекання — і є Вогонь миру.',
    options: [
      { text: 'Берусь за справу.', action: 'close' },
      { text: 'Розкажи про залу очікування.', next: 'or_waiting' },
    ],
  },
  or_waiting: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: 'Там сидять ті, хто чекає на рідних. Вогонь миру не гасне, доки хтось пам’ятає. Але забрати його можна лише з дозволу тих, хто чекає. Коли наведеш лад — повертайся.',
    options: [{ text: 'Зрозуміло.', action: 'close' }],
  },
  or_progress: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) =>
      progress(
        s,
        'station',
        'На вокзалі ще не все ладно. Годинник і табло не підкоряються, а речі в залі очікування ніхто не шукає.',
      ),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  or_choice: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: 'У залі очікування — хлопчик. Він чекає на тата, який має приїхати першим поїздом 2027 року, і просить твій квиток експедиції: хоче вийти на колії «зустрічати поїзд». По коліях — небезпечно. А без квитка експедиція не рушить далі.',
    options: [
      {
        text: 'Віддати квиток і провести хлопчика до платформи за руку.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_station', value: 'kind' }],
        next: 'or_result',
      },
      {
        text: 'Залишити квиток собі: експедиція важливіша.',
        effect: [{ type: 'flag', flag: 'choice_station', value: 'selfish' }],
        next: 'or_result',
      },
    ],
  },
  or_result: {
    npc: 'oriana',
    speaker: 'Оріана',
    effect: [
      { type: 'fire', fire: 'peace' },
      { type: 'task', task: 'st_dialogue' },
    ],
    text: (s) =>
      s.flags['choice_station'] === 'kind'
        ? 'Хлопчик усміхається і вкладає тобі в долоню теплу монетку: «Тато казав, що добрі люди завжди повертаються». Оріана киває: «Зала очікування визнала тебе. Візьми Вогонь миру. Поїзди подали сигнали — обирай маршрут».'
        : 'Хлопчик киває і відходить у темряву зали. Оріана зітхає: «Вокзал віддає вогонь кожному, хто відкриває Браму. Але пам’ятай: мир починається не з квитка».',
    options: [{ text: 'Вогонь миру повернуто.', action: 'close' }],
  },
  or_done: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) =>
      s.flags['choice_station'] === 'kind'
        ? 'Хлопчик уже зустрів тата. Вокзал знову дихає. Обирай маршрут на карті подорожі: спершу Ліс і Місто, а далі — куди виведуть квитки.'
        : 'Вокзал знову дихає. Обирай маршрут на карті подорожі: спершу Ліс і Місто, а далі — куди виведуть квитки.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      {
        text: 'Що це за дверцята під табло?',
        next: 'or_vault',
        condition: (s) => !s.tasks['st_vault'],
      },
      { text: 'До зустрічі.', action: 'close' },
    ],
  },
  or_vault: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) =>
      s.flags['vault_open']
        ? 'Годинник уже пішов — дверцята під табло відчинені. Заглянь туди.'
        : 'Камера сховища. Її замок — циферблат: годинник вокзалу має показати останню хвилину року.',
    options: [{ text: 'Дякую.', action: 'close' }],
  },
  // ── Оріана біля Брами
  or_gate_locked: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) =>
      `Брама зачинена. Щоб народився сьомий вогонь, мають повернутися шість. Зараз із тобою ${fireCount(s)} з 6. Світи чекають — карта подорожі все покаже.`,
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'Я піду далі.', action: 'openMap' },
    ],
  },
  or_gate_ready: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: 'Шість вогнів із тобою. Я ніколи не бачила, щоб хтось доніс стільки світла. Розстав вогні по колу так, як велить напис на камені, і назви сьомий — той, що народжується з інших.',
    options: [
      { text: 'Почати ритуал.', action: 'openTask:ga_ritual' },
      { text: 'Ще повернуся.', action: 'close' },
    ],
  },
  or_gate_after: {
    npc: 'oriana',
    speaker: 'Оріана',
    text: (s) =>
      s.fires.length >= 7
        ? 'Брама відкрита. Світло за нею — це не інший світ. Це наша земля, яка дочекалася. Поїзди пішли.'
        : 'Шість вогнів на місці. Залишилося назвати сьомий — і Брама відкриється.',
    options: [
      { text: 'Пережити фінал ще раз.', action: 'finale', condition: (s) => s.fires.length >= 7 },
      { text: 'Повернутися на карту.', action: 'openMap' },
    ],
  },

  // ════════════════ СТАРИЙ ЯСЕН — ЛІС
  ash_introduce: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    effect: [{ type: 'flag', flag: 'ash_met', value: '1' }],
    text: 'Тихіше… Тут сплять бажання, яких так і не сказали вголос. Я — Старий Ясен. Я пам’ятаю кожне з них, і від того коріння моє чорне від тиші.',
    options: [
      { text: 'Чому дерева тут чорні?', next: 'ash_trees' },
      { text: 'Де Вогонь мрії?', next: 'ash_fire' },
    ],
  },
  ash_trees: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    text: 'Бо мрія, якою не поділилися, не має світла. У імлі загубилися п’ять ліхтариків бажань. Знайди їх і проведи до мого коріння — а стежку ховає туман.',
    options: [{ text: 'А Вогонь мрії?', next: 'ash_fire' }],
  },
  ash_fire: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    text: 'Він спить у моєму корінні. Прокидається лише від голосу того, хто мріє не лише для себе. Приведи ліхтарики, знайди стежку, з’єднай бажання з корінням — і приходь.',
    options: [{ text: 'Я піду.', action: 'close' }],
  },
  ash_progress: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    text: (s) =>
      progress(s, 'forest', 'Туман ще не розступився, і ліхтарики ще світяться ледь-ледь.'),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  ash_choice: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    text: 'Біля мого коріння стоїть дівчинка з останнім ліхтариком. Вона хоче загадати, щоб тато повернувся з війни. Але ліхтарик виконує лише одне бажання — і тобі він потрібен, щоб розбудити Вогонь мрії.',
    options: [
      {
        text: 'Нехай загадає вона. Моя мрія почекає.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_forest', value: 'kind' }],
        next: 'ash_result',
      },
      {
        text: 'Забрати ліхтарик: експедиція важливіша за одне бажання.',
        effect: [{ type: 'flag', flag: 'choice_forest', value: 'selfish' }],
        next: 'ash_result',
      },
    ],
  },
  ash_result: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    effect: [
      { type: 'fire', fire: 'dream' },
      { type: 'item', item: 'ticket_library' },
      { type: 'task', task: 'fo_dialogue' },
    ],
    text: (s) =>
      s.flags['choice_forest'] === 'kind'
        ? 'Дівчинка заплющує очі — і ліхтарик спалахує теплим світлом. Мої гілки тремтять: «Ось вона, мрія, що світить іншим. Візьми Вогонь мрії. І квиток до Бібліотеки майбутнього — там чекає мудрість».'
        : 'Дівчинка мовчки віддає ліхтарик. Вогонь мрії спалахує, але полум’я трепече. «Він піде з тобою, — каже Ясен. — Але пам’ятай, чим за нього заплачено. Ось квиток до Бібліотеки майбутнього».',
    options: [{ text: 'Вогонь мрії повернуто.', action: 'close' }],
  },
  ash_done: {
    npc: 'ash',
    speaker: 'Старий Ясен',
    text: (s) =>
      !s.tasks['fo_glade'] && has(s, 'bell')
        ? 'Ти носиш срібло. У глибині лісу є галявина, куди я сам не сягаю: туман там слухається лише дзвону.'
        : 'Галявини дихають легше. Іди далі: мрія без мудрості — лише сон.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'Прощавай, Ясене.', action: 'close' },
    ],
  },

  // ════════════════ ТЕОДОР — МІСТО
  teo_introduce: {
    npc: 'teo',
    speaker: 'Теодор',
    effect: [{ type: 'flag', flag: 'teo_met', value: '1' }],
    text: 'Ей, обережно, сходинки! Я — Теодор, ліхтарник. Це місто темне вже рік, як. Я запалюю ліхтарі щовечора, а щоранку вони згаслі. Місто перестало вірити, що світло повернеться.',
    options: [
      { text: 'Чому ліхтарі гаснуть?', next: 'teo_why' },
      { text: 'Чим допомогти?', next: 'teo_help' },
    ],
  },
  teo_why: {
    npc: 'teo',
    speaker: 'Теодор',
    text: 'Ліхтарі тримає доброта. Коли сусід перестав приходити до сусіда — вони й згасли. Запалювати їх треба в порядку, яким читається напис на ратуші.',
    options: [{ text: 'Чим допомогти?', next: 'teo_help' }],
  },
  teo_help: {
    npc: 'teo',
    speaker: 'Теодор',
    text: 'Запали шість ліхтарів площі. Порівняй дві світлини ратуші — знайди, що зникло. І полагодь механізм у ліхтарні, бо сам я вже не дотягуюсь. Тоді місто згадає.',
    options: [{ text: 'Берусь.', action: 'close' }],
  },
  teo_progress: {
    npc: 'teo',
    speaker: 'Теодор',
    text: (s) => progress(s, 'city', 'Ліхтарі все ще гаснуть до ранку.'),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  teo_choice: {
    npc: 'teo',
    speaker: 'Теодор',
    text: 'Біля ратуші, на холоді, сидить старенька й мовчить. У тебе одне тепле пальто — єдине на всю експедицію. Попереду — гори, де Обсерваторія, і там буде ще холодніше.',
    options: [
      {
        text: 'Віддати пальто. Тепло — це і є доброта.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_city', value: 'kind' }],
        next: 'teo_result',
      },
      {
        text: 'Залишити собі. Експедиція не може замерзнути.',
        effect: [{ type: 'flag', flag: 'choice_city', value: 'selfish' }],
        next: 'teo_result',
      },
    ],
  },
  teo_result: {
    npc: 'teo',
    speaker: 'Теодор',
    effect: [
      { type: 'fire', fire: 'kindness' },
      { type: 'item', item: 'ticket_workshop' },
      { type: 'item', item: 'bronze_key' },
      { type: 'task', task: 'ci_dialogue' },
    ],
    text: (s) =>
      s.flags['choice_city'] === 'kind'
        ? 'Старенька усміхається: «Я пам’ятаю, як це місто світилося. Дякую, рідне». І — ліхтарі площі спалахують один за одним. Теодор: «Отак воно і працює. Тримай Вогонь доброти, квиток до Майстерні часу й цей бронзовий ключ — знайшов у каналізації. Він відмикає щось у Бібліотеці».'
        : 'Старенька відходить у темряву. Теодор мовчить, але віддає вогонь: «Місто дало тобі доброту. Шкода, що ти її не додав. Тримай квиток до Майстерні та бронзовий ключ із каналізації — він відмикає щось у Бібліотеці».',
    options: [{ text: 'Вогонь доброти повернуто.', action: 'close' }],
  },
  teo_done: {
    npc: 'teo',
    speaker: 'Теодор',
    text: (s) =>
      !s.tasks['ci_depot'] && has(s, 'crowbar')
        ? 'У тебе лом! Під площею є люк до старого депо — я туди не лізу: спина. А там щось блищить.'
        : 'Ліхтарі світять. Іди до Майстерні часу. Скажи Северину, що я чекаю на нього з кавою.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'До зустрічі.', action: 'close' },
    ],
  },

  // ════════════════ МИРОНА — БІБЛІОТЕКА
  my_introduce: {
    npc: 'myrna',
    speaker: 'Мирона',
    effect: [{ type: 'flag', flag: 'my_met', value: '1' }],
    text: 'Тсс. Це Бібліотека майбутнього. Тут стоять книжки, яких ще не написано, і більшість сторінок — порожні. Це не на добре.',
    options: [
      { text: 'Чому порожні?', next: 'my_why' },
      { text: 'Де Вогонь мудрості?', next: 'my_fire' },
    ],
  },
  my_why: {
    npc: 'myrna',
    speaker: 'Мирона',
    text: 'Бо майбутнє ще не вирішили. Мудрість — це уміння читати те, чого ще нема. Розшифруй послання першого бібліотекаря, віднови хроніку і відкрий кодовий замок шафи. Тоді сторінки почнуть писатися самі.',
    options: [{ text: 'Де саме шукати?', next: 'my_fire' }],
  },
  my_fire: {
    npc: 'myrna',
    speaker: 'Мирона',
    text: 'У шифрі — на столі біля вікна. Хроніка — на помості. Шафа — в глибині зали. Прочитаєш — побачиш.',
    options: [{ text: 'Берусь.', action: 'close' }],
  },
  my_progress: {
    npc: 'myrna',
    speaker: 'Мирона',
    text: (s) => progress(s, 'library', 'Сторінки все ще порожні.'),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  my_choice: {
    npc: 'myrna',
    speaker: 'Мирона',
    text: 'У шафі лежить лист, написаний у 2022-му й звернений до 2027-го. Його автор просить: «Скажіть мені, що ми дочекалися». Я тримаю перо. Можна опублікувати лист разом із відповіддю — і все місто згадає й біль, і надію. А можна залишити в шафі, щоб нікому не нагадувати.',
    options: [
      {
        text: 'Опублікувати з відповіддю: «Ми дочекалися. Ми вдома». Пам’ять — це теж мудрість.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_library', value: 'kind' }],
        next: 'my_result',
      },
      {
        text: 'Залишити в шафі. Навіщо відкривати старі рани?',
        effect: [{ type: 'flag', flag: 'choice_library', value: 'selfish' }],
        next: 'my_result',
      },
    ],
  },
  my_result: {
    npc: 'myrna',
    speaker: 'Мирона',
    effect: [{ type: 'fire', fire: 'wisdom' }, { type: 'task', task: 'li_dialogue' }],
    text: (s) =>
      s.flags['choice_library'] === 'kind'
        ? 'Я пишу відповідь на полях: «Ми дочекалися. Ми вдома». Книжки в залі самі собою заповнюються рядками. «Тримай Вогонь мудрості. А ключ-шестеря з конверта першого бібліотекаря відкриває підвал у Северина — годинаря».'
        : 'Шафа зачиняється з тихим клацом. «Мудрість не зобов’язує бути сміливою, — кажу я. — Але без сміливості вона сліпа». Все одно тримай вогонь. І ключ-шестерю з конверта: вона для підвалу Северина.',
    options: [{ text: 'Вогонь мудрості повернуто.', action: 'close' }],
  },
  my_done: {
    npc: 'myrna',
    speaker: 'Мирона',
    text: (s) =>
      !s.tasks['li_archive'] && has(s, 'bronze_key')
        ? 'Твій бронзовий ключ… Він від тих залізних дверей у глибині зали. Я туди не ходжу: там заборонений архів.'
        : 'Сторінки пишуться. Іди до Майстерні часу — там чекає Северин.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'До зустрічі.', action: 'close' },
    ],
  },

  // ════════════════ СЕВЕРИН — МАЙСТЕРНЯ
  sev_introduce: {
    npc: 'severin',
    speaker: 'Северин',
    effect: [{ type: 'flag', flag: 'sev_met', value: '1' }],
    text: 'Не чіпай шестерні! …А, ти не учень. Добре. Я Северин, годинар. Час тут розсипався на частини, і сам я його не зберу: дві руки, а треба чотири. Це, між іншим, і називається єдність.',
    options: [
      { text: 'Що сталося з часом?', next: 'sev_why' },
      { text: 'Що робити?', next: 'sev_help' },
    ],
  },
  sev_why: {
    npc: 'severin',
    speaker: 'Северин',
    text: 'Коли люди перестали робити щось разом, головна пружина встала. Треба з’єднати труби пари, поставити мій годинник і знайти інструменти серед цього хаосу. Тоді Вогонь єдності запалиться, і час піде.',
    options: [{ text: 'Що робити?', next: 'sev_help' }],
  },
  sev_help: {
    npc: 'severin',
    speaker: 'Северин',
    text: 'Котел — ліворуч. Годинник — на стіні. Інструменти — десь тут, під сотнею маятників.',
    options: [{ text: 'Берусь.', action: 'close' }],
  },
  sev_progress: {
    npc: 'severin',
    speaker: 'Северин',
    text: (s) => progress(s, 'workshop', 'Маятники все ще б’ють у різні боки.'),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  sev_choice: {
    npc: 'severin',
    speaker: 'Северин',
    text: 'Я не можу вирішити — і тому стою. Дві пружини. Одна для великого годинника, що тримає час усього міста. Інша — для будильника хлопчика з вокзалу, щоб його тато не проспав перший поїзд. Сили вистачає лише на одну. А може… якось інакше?',
    options: [
      {
        text: 'Поділити пружину навпіл: обидва годинники підуть удвічі повільніше, але підуть разом.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_workshop', value: 'kind' }],
        next: 'sev_result',
      },
      {
        text: 'Великий годинник. Місто важливіше за одного.',
        effect: [{ type: 'flag', flag: 'choice_workshop', value: 'selfish' }],
        next: 'sev_result',
      },
    ],
  },
  sev_result: {
    npc: 'severin',
    speaker: 'Северин',
    effect: [
      { type: 'fire', fire: 'unity' },
      { type: 'item', item: 'ticket_obs' },
      { type: 'task', task: 'ws_dialogue' },
    ],
    text: (s) =>
      s.flags['choice_workshop'] === 'kind'
        ? 'Северин усміхається вперше за вечір: «От це — єдність. Не коли всі роблять одне, а коли ніхто не вирішує за всіх». Шестерні з’їжджаються, і Вогонь єдності спалахує. «Тримай квиток до Обсерваторії мрій. Передай Зореславі, що я чекаю на її зірку».'
        : 'Великий годинник іде. Будильник мовчить. Северин киває: «Місто піде. Але єдність — це коли можна подивитись у очі тому, за кого вирішив». Він віддає вогонь і квиток до Обсерваторії мрій.',
    options: [{ text: 'Вогонь єдності повернуто.', action: 'close' }],
  },
  sev_done: {
    npc: 'severin',
    speaker: 'Северин',
    text: (s) =>
      !s.tasks['ws_cellar'] && has(s, 'gear_key')
        ? 'Ключ-шестеря! Це ж мій старий замок — під сходами, в долівці. Там підвал забутих годинників.'
        : 'Час іде. Іди в гори — Зореслава чекає. І передай їй: я все ще дивлюся на те саме небо.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'До зустрічі.', action: 'close' },
    ],
  },

  // ════════════════ ЗОРЕСЛАВА — ОБСЕРВАТОРІЯ
  zor_introduce: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    effect: [{ type: 'flag', flag: 'zor_met', value: '1' }],
    text: 'Тссс. Дивись угору. Небо над Україною цієї ночі — найтемніше за сто років. Не через хмари. Через те, що ніхто не дивиться вгору. Я — Зореслава, і я тут одна вже давно.',
    options: [
      { text: 'Як повернути зорі?', next: 'zor_how' },
      { text: 'Тут дуже холодно.', next: 'zor_cold' },
    ],
  },
  zor_how: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    text: 'З’єднай сузір’я Ковша — від кінця ручки до ковша. Настроїть телескоп за координатами надії — важелі на пульті. І відкрий дзеркала: вони ховають пари сузір’їв. Вогонь надії — за хмарою, яку треба просто перестати помічати.',
    options: [{ text: 'Берусь.', action: 'close' }],
  },
  zor_cold: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    text: 'Звикла. Кажуть, у підземному депо під Містом лишилася моя телескопна лінза. Без неї купол над люком не відкриється — а там я бачила зірку, якої нема на картах.',
    options: [{ text: 'Як повернути зорі?', next: 'zor_how' }],
  },
  zor_progress: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    text: (s) => progress(s, 'observatory', 'Небо все ще темне.'),
    options: [
      { text: 'Я піду.', action: 'close' },
      { text: 'Які вогні ще темні?', next: 'or_fires' },
    ],
  },
  zor_choice: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    text: 'Телескоп показує два об’єкти. Далеку галактику — відкриття, що прославить мене в підручниках назавжди. І малу комету, яка сьогодні вночі розсиплеться над містом, і її побачать усі діти. Купол відкривається лише для одного з них.',
    options: [
      {
        text: 'На комету. Надія має бути спільною.',
        kind: true,
        effect: [{ type: 'flag', flag: 'choice_observatory', value: 'kind' }],
        next: 'zor_result',
      },
      {
        text: 'На галактику. Наука важливіша за свято.',
        effect: [{ type: 'flag', flag: 'choice_observatory', value: 'selfish' }],
        next: 'zor_result',
      },
    ],
  },
  zor_result: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    effect: [{ type: 'fire', fire: 'hope' }, { type: 'task', task: 'ob_dialogue' }],
    text: (s) =>
      s.flags['choice_observatory'] === 'kind'
        ? 'Купол повертається. Комета розсипається на тисячі іскор над містом, і десь унизу чути, як кричать від радості діти. Зореслава усміхається: «Ось і Вогонь надії. Він завжди був там, де дивляться разом».'
        : 'Галактика в окулярі — прекрасна й мовчазна. Зореслава довго дивиться, потім віддає вогонь: «Надія — це коли є кому показати. Запам’ятай це».',
    options: [{ text: 'Вогонь надії повернуто.', action: 'close' }],
  },
  zor_done: {
    npc: 'zoreslava',
    speaker: 'Зореслава',
    text: (s) =>
      !s.tasks['ob_dome'] && has(s, 'lens')
        ? 'Моя лінза! Став її в телескоп — і люк над куполом відкриється. Там зірка, якої нема на картах.'
        : 'Іди до Брами. Ми дивимось на одне небо.',
    options: [
      { text: 'Які вогні ще темні?', next: 'or_fires' },
      { text: 'До зустрічі.', action: 'close' },
    ],
  },
};

export function dialogueStart(npc: NpcId, loc: keyof typeof LOCATIONS, s: GameState): string {
  const atGate = loc === 'gate';
  const choice = (key: string) => s.flags[`choice_${key}`];
  const result = (key: string) => `or_${key}_result`;

  switch (npc) {
    case 'oriana':
      if (atGate) {
        if (s.tasks['ga_ritual']) return 'or_gate_after';
        if (s.fires.length >= 6) return 'or_gate_ready';
        return 'or_gate_locked';
      }
      if (!s.flags['or_met']) return 'or_introduce';
      if (!s.tasks['st_dialogue']) {
        if (choice('station')) return 'or_result';
        if (done(s, 'st_hidden', 'st_sequence')) return 'or_choice';
        return 'or_progress';
      }
      return 'or_done';
    case 'ash':
      if (!s.flags['ash_met']) return 'ash_introduce';
      if (!s.tasks['fo_dialogue']) {
        if (choice('forest')) return 'ash_result';
        if (done(s, 'fo_hidden', 'fo_maze', 'fo_match')) return 'ash_choice';
        return 'ash_progress';
      }
      return 'ash_done';
    case 'teo':
      if (!s.flags['teo_met']) return 'teo_introduce';
      if (!s.tasks['ci_dialogue']) {
        if (choice('city')) return 'teo_result';
        if (done(s, 'ci_lanterns', 'ci_diff', 'ci_gears')) return 'teo_choice';
        return 'teo_progress';
      }
      return 'teo_done';
    case 'myrna':
      if (!s.flags['my_met']) return 'my_introduce';
      if (!s.tasks['li_dialogue']) {
        if (choice('library')) return 'my_result';
        if (done(s, 'li_cipher', 'li_sequence', 'li_lock')) return 'my_choice';
        return 'my_progress';
      }
      return 'my_done';
    case 'severin':
      if (!s.flags['sev_met']) return 'sev_introduce';
      if (!s.tasks['ws_dialogue']) {
        if (choice('workshop')) return 'sev_result';
        if (done(s, 'ws_pipes', 'ws_clock', 'ws_hidden')) return 'sev_choice';
        return 'sev_progress';
      }
      return 'sev_done';
    case 'zoreslava':
      if (!s.flags['zor_met']) return 'zor_introduce';
      if (!s.tasks['ob_dialogue']) {
        if (choice('observatory')) return 'zor_result';
        if (done(s, 'ob_const', 'ob_telescope', 'ob_memory')) return 'zor_choice';
        return 'zor_progress';
      }
      return 'zor_done';
    default:
      return result('station');
  }
}
