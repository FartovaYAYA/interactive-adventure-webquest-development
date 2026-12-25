import type { NpcId, ParticleMode } from '../game/types';
import type { ImageKey } from '../assets/images';

export type SceneId = 'lobby' | 'clockroom' | 'library' | 'garden' | 'court' | 'passage' | 'tower';
export type SuspectId = 'oriana' | 'teo' | 'myrna' | 'severin' | 'zoreslava';
export type Tone = 'kind' | 'neutral' | 'harsh';
export type PuzzleKey = 'hidden_lobby' | 'letter' | 'safe' | 'tracks' | 'signal' | 'cabinet' | 'passage';
export type EndingId = 'golden' | 'bright' | 'quiet';

export interface MState {
  v: 1;
  started: boolean;
  screen: 'start' | 'intro' | 'play' | 'finale';
  name: string;
  wish: string;
  scene: SceneId;
  found: string[];
  done: string[];
  confessed: string[];
  tones: Record<string, Tone>;
  asked: string[];
  hints: number;
  muted: boolean;
  choice?: Tone;
  startedAt: number;
  finishedAt?: number;
}

// ───────────────────────── докази та свідчення
export interface ClueDef {
  id: string;
  kind: 'clue' | 'testimony';
  title: string;
  text: string;
  icon: string;
}

export const CLUES: Record<string, ClueDef> = {
  c_invite: {
    id: 'c_invite', kind: 'clue', icon: 'page', title: 'Запрошення Ореста',
    text: '«Прийдіть до півночі. Щось не так, і я не можу довіряти нікому в цьому домі повністю. Мені потрібен погляд збоку. — О. В.»',
  },
  c_flour: {
    id: 'c_flour', kind: 'clue', icon: 'search', title: 'Борошняний відбиток',
    text: 'На паркеті біля дверей Годинникової зали — слід, ніби від долоні в борошні. Хтось із кухні заходив до зали ще до півночі.',
  },
  c_wet: {
    id: 'c_wet', kind: 'clue', icon: 'search', title: 'Мокрі сліди з саду',
    text: 'Від чорного ходу до вестибюлю тягнуться мокрі сліди великих чобіт. Хтось зайшов із саду, не обтрусивши снігу.',
  },
  c_tea: {
    id: 'c_tea', kind: 'clue', icon: 'bell', title: 'Тепла чашка',
    text: 'Чай із журавлиною ще теплий. Орест пішов недавно — і, схоже, не збирався зникати назавжди.',
  },
  c_stopped: {
    id: 'c_stopped', kind: 'clue', icon: 'clock', title: 'Зупинений годинник',
    text: 'Маятник заблоковано вручну, стрілки застигли на 23:59. Годинник не зламався — його зупинили.',
  },
  c_oil: {
    id: 'c_oil', kind: 'clue', icon: 'oil', title: 'Промаслена рукавичка',
    text: 'Під скатертиною — рукавичка в машинному маслі. Такі носить лише майстер, що доглядає механізми.',
  },
  c_cabinet: {
    id: 'c_cabinet', kind: 'clue', icon: 'gear', title: 'Дугові подряпини',
    text: 'Перед шафою-годинником на підлозі — дугоподібні сліди. Шафа відчинялася, як двері. Виходить, там потайний хід?',
  },
  c_letter: {
    id: 'c_letter', kind: 'clue', icon: 'page', title: 'Лист Ореста',
    text: 'Відновлений лист: Орест пішов до вежі, щоб опівночі вручну запалити Новорічний вогонь. Шафа-годинник слухає лише час опівночі. Ключ від вежі — у сейфі в бібліотеці, код — день і місяць, коли починається Новий рік.',
  },
  c_key: {
    id: 'c_key', kind: 'clue', icon: 'gearkey', title: 'Ключ-шестерня',
    text: 'Латунний ключ із сейфа. На ньому викарбувано одне слово: «Вежа». Підходить до бронзових дверей із замком-шестернею.',
  },
  c_tracks: {
    id: 'c_tracks', kind: 'clue', icon: 'search', title: 'Три набори слідів',
    text: 'У снігу — три набори слідів: Теодора, Оріани й Северина. Жоден не веде до вежі. Хто б не зник — із цього боку будинку він не виходив.',
  },
  c_numbers: {
    id: 'c_numbers', kind: 'clue', icon: 'page', title: 'Записка з цифрами',
    text: 'Зореслава записала мигання світла: 3 — 7 — 9 — 1. Кожна цифра — номер літери в українському алфавіті.',
  },
  c_light: {
    id: 'c_light', kind: 'clue', icon: 'lantern', title: 'Сигнал із вежі',
    text: 'Цифри 3-7-9-1 складаються в слово «ВЕЖА». Хтось подавав знак зі вежі о 23:58.',
  },
  t_oriana: {
    id: 't_oriana', kind: 'testimony', icon: 'talk', title: 'Свідчення Оріани',
    text: 'О 23:50 я заносила торт-сюрприз до зали. Орест був живий і радий. Попросив залишити його сам на хвилину.',
  },
  t_teo: {
    id: 't_teo', kind: 'testimony', icon: 'talk', title: 'Свідчення Теодора',
    text: 'О 23:57 я бачив у вежі світло, і воно рухалося. Промовчав — боявся, що засміють.',
  },
  t_myrna: {
    id: 't_myrna', kind: 'testimony', icon: 'talk', title: 'Свідчення Мирони',
    text: 'Орест сам просив сховати його лист до першого дзвону. Коли він зник, я з переляку порвала листа. Орест піти хотів сам, з власної волі.',
  },
  t_sev: {
    id: 't_sev', kind: 'testimony', icon: 'talk', title: 'Свідчення Северина',
    text: 'О 23:30 я зупинив маятник — бій був надто гучний. Шафа-годинник відчиняється, коли обидві стрілки стоять на 12:00. Так зробив ще дід Ореста.',
  },
  t_zor: {
    id: 't_zor', kind: 'testimony', icon: 'talk', title: 'Свідчення Зореслави',
    text: 'О 23:58 з тераси я бачила мигання у верхньому вікні вежі. Записала цифри, але нікому не сказала: думала, це жарт.',
  },
};
export const CLUE_IDS = Object.keys(CLUES).filter((k) => CLUES[k].kind === 'clue');
export const TESTIMONY_IDS = Object.keys(CLUES).filter((k) => CLUES[k].kind === 'testimony');

// ───────────────────────── підозрювані
export interface Suspect {
  id: SuspectId;
  name: string;
  role: string;
  npc: NpcId;
  scene: SceneId;
  look: string;
  statement: string;
  after: string;
  stubborn: string;
  openers: { tone: Tone; text: string; reply: string }[];
  topics: { id: string; ask: string; answer: string; gives?: string }[];
  confront: Record<string, { reaction: string; gives: string[] }>;
}

const openers = (kind: string, neutral: string, harsh: string) => [
  { tone: 'kind' as Tone, text: 'Мені потрібна ваша допомога, а не звинувачення. Можна поговорити?', reply: kind },
  { tone: 'neutral' as Tone, text: 'Розкажіть, де ви були цього вечора.', reply: neutral },
  { tone: 'harsh' as Tone, text: 'Хтось із вас щось приховує. І я знаю, що це ви.', reply: harsh },
];

export const SUSPECTS: Record<SuspectId, Suspect> = {
  oriana: {
    id: 'oriana', name: 'Оріана', role: 'керівниця маєтку', npc: 'oriana', scene: 'lobby',
    look: 'Тримає ліхтар і ключі на поясі. Дивиться на двері Годинникової зали частіше, ніж слід.',
    statement: 'Я була на кухні до пів на дванадцяту, потім — у залі для гостей. До Годинникової зали не заходила, ключа від неї у мене навіть немає.',
    after: 'Я все сказала. Я тільки хотіла зробити Орестові приємний сюрприз…',
    stubborn: 'Ні, тут я вам нічим не допоможу. Це нічого не змінює.',
    openers: openers('Звісно. Вибачте, я сама не своя відтоді, як це сталося.', 'Гаразд. Але я вже казала це всім.', 'Як ви смієте?! Я двадцять років служу цьому дому!'),
    topics: [
      { id: 'or1', ask: 'Яким Орест був цього тижня?', answer: 'Неспокійним. Казав, що цього року «вогонь» мусить засвітитися будь-що. Я так і не зрозуміла, про що це.' },
      { id: 'or2', ask: 'Хто має ключі від Годинникової зали?', answer: 'Господар. І я… тобто тільки господар. Запасний — у мене, але я ним не користуюся.' },
    ],
    confront: {
      c_flour: { reaction: 'Борошно… Добре. Я заходила о 23:50 з тортом-сюрпризом. Орест був живий і всміхався. Попросив залишити його сам на хвилину — і я пішла. Я мовчала, бо злякалася, що подумають на мене.', gives: ['t_oriana'] },
    },
  },
  teo: {
    id: 'teo', name: 'Теодор', role: 'садівник і ліхтарник', npc: 'teo', scene: 'garden',
    look: 'Спирається на довгий ліхтарний жердин. Чоботи — у снігу по самі халяви.',
    statement: 'Я цілий вечір у саду, запалював ліхтарі. До будинку не заходив — тут снігу по коліна.',
    after: 'Тепер ви знаєте все. Прошу, знайдіть Ореста.',
    stubborn: 'Це ви про що? Я нічого такого не пам’ятаю.',
    openers: openers('Та що ви. Сідайте, наливайте чаю. Він у мене в термосі.', 'Сад, ліхтарі — де ж іще мені бути?', 'Тихіше! Не кричіть у моєму саду.'),
    topics: [
      { id: 'te1', ask: 'Чи не бачили ви чогось дивного?', answer: 'Сніг. Вітер. Ліхтарі. Нічого особливого… ну, майже.' },
      { id: 'te2', ask: 'Давно ви працюєте в маєтку?', answer: 'Тридцять років. Орест мені як брат. Тож якщо щось із ним — я собі не пробачу.' },
    ],
    confront: {
      c_wet: { reaction: 'Ну, зайшов на хвилину погрітися, не бреши собі. А коли виходив о 23:57 — глянув на вежу, а там світло! Рухається. Думав, привид. Промовчав, щоб не сміялися.', gives: ['t_teo'] },
      c_tracks: { reaction: 'Ну, зайшов на хвилину погрітися. А коли виходив о 23:57 — глянув на вежу, а там світло! Рухається. Думав, привид. Промовчав, щоб не сміялися.', gives: ['t_teo'] },
    },
  },
  myrna: {
    id: 'myrna', name: 'Мирона', role: 'секретарка й архіваторка', npc: 'myrna', scene: 'library',
    look: 'Стискає в руках записник так, ніби боїться, що його заберуть.',
    statement: 'Я весь вечір розкладала архів. Жодних листів я не бачила й не чіпала.',
    after: 'Мені дуже шкода. Я лише виконувала прохання Ореста.',
    stubborn: 'Не розумію, до чого це. Я просто бібліотекарка.',
    openers: openers('Дякую, що не кричите. Я й так ледве тримаюся.', 'Була тут, у бібліотеці. Сортувала папери.', 'Ви хочете зробити з мене винуватицю? Не вийде.'),
    topics: [
      { id: 'my1', ask: 'Чи писав Орест щось цього вечора?', answer: 'Він багато писав… але я не читаю чужих листів, це не мої правила.' },
      { id: 'my2', ask: 'Що ви робили опівночі?', answer: 'Була в Годинниковій залі. Першою кинулася до крісла… порожнього. Двері замкнені зсередини. Я думала — серце зупиниться.' },
    ],
    confront: {
      c_letter: { reaction: 'Ви склали його… Так. Орест сам попросив сховати цього листа до першого дзвону. Коли він зник, я з переляку порвала його. Але ж він збирався піти сам, з власної волі, слово честі!', gives: ['t_myrna'] },
    },
  },
  severin: {
    id: 'severin', name: 'Северин', role: 'годинникар', npc: 'severin', scene: 'clockroom',
    look: 'Крутить у руках лупу й уникає дивитися на маятник.',
    statement: 'Годинник — моє життя, але сьогодні я його не чіпав. Усе працювало, як належить.',
    after: 'Я мав сказати одразу. Тепер усе по-чесному.',
    stubborn: 'Ви про що? Я в механізмах не розумію… ой, тобто, розумію, але це не те.',
    openers: openers('О, нарешті хтось, хто не кричить. Питайте.', 'Я з обіду тут. Працюю.', 'Не тисніть на мене! Я годинникар, а не злочинець.'),
    topics: [
      { id: 'se1', ask: 'Як працює шафа-годинник?', answer: 'Шафа? Звичайна шафа. Хоча… дід Ореста любив таємниці, і в тому механізмі більше шестерень, ніж потрібно.' },
      { id: 'se2', ask: 'Чому годинник не б’є?', answer: 'Не б’є?.. Е-е… мабуть, пружина. Так, пружина.' },
    ],
    confront: {
      c_oil: { reaction: 'Добре! Це моя рукавичка. О 23:30 я зупинив маятник — бій надто гучний, а я ще підкручував. Шафа-годинник відчиняється, коли обидві стрілки стоять на 12:00 — так зробив ще дід Ореста.', gives: ['t_sev'] },
      c_stopped: { reaction: 'Добре! Це я. О 23:30 я зупинив маятник — бій надто гучний, а я ще підкручував. Шафа-годинник відчиняється, коли обидві стрілки стоять на 12:00 — так зробив ще дід Ореста.', gives: ['t_sev'] },
    },
  },
  zoreslava: {
    id: 'zoreslava', name: 'Зореслава', role: 'астрономка, гостя бала', npc: 'zoreslava', scene: 'court',
    look: 'Дивиться вгору, а не на тебе. У кишені — записник із цифрами.',
    statement: 'Я була на терасі: у цю ніч найкраще видно комету. Нічого, окрім зірок.',
    after: 'Мені слід було сказати одразу. Вибачте.',
    stubborn: 'Це цікаво, але до зірок не має стосунку.',
    openers: openers('Дякую, що питаєте м’яко. Я розкажу все, що бачила.', 'Я на терасі, спостерігала комету.', 'Ви мене допитуєте? Серед ночі? Серйозно?'),
    topics: [
      { id: 'zo1', ask: 'Чи не бачили ви чогось дивного?', answer: 'Комету. І ще лампу у вежі — блимала. Я для розваги записала мигання цифрами: аркуш у мене в кишені, візьміть.', gives: 'c_numbers' },
      { id: 'zo2', ask: 'Ви давно знайомі з Орестом?', answer: 'Двадцять років. Саме він привіз мене в цей маєток дивитися на небо.' },
    ],
    confront: {
      c_light: { reaction: 'Слово «ВЕЖА»?.. Так, о 23:58 я справді бачила це з тераси. Думала, це чийсь жарт, і мовчала. Тепер розумію: Орест кликав на допомогу.', gives: ['t_zor'] },
    },
  },
};
export const SUSPECT_LIST = Object.values(SUSPECTS);

// ───────────────────────── сцени
export interface Spot {
  id: string;
  kind: 'examine' | 'puzzle' | 'npc' | 'door' | 'orest';
  x: number;
  y: number;
  label: string;
  icon: string;
  puzzle?: PuzzleKey;
  npc?: SuspectId;
  clue?: string;
  title?: string;
  text?: string;
  needs?: (s: MState) => boolean;
  lockedText?: string;
}

export interface SceneDef {
  id: SceneId;
  name: string;
  subtitle: string;
  image: ImageKey;
  filter: string;
  particles: ParticleMode;
  ambient: string;
  intro: string;
  spots: Spot[];
}

const has = (id: string) => (s: MState) => s.found.includes(id);

export const SCENES: Record<SceneId, SceneDef> = {
  lobby: {
    id: 'lobby', name: 'Вестибюль маєтку', subtitle: 'Сюди зійшлися всі гості', image: 'station',
    filter: 'brightness(.78) saturate(1.05) hue-rotate(-8deg)', particles: 'snow', ambient: 'station',
    intro: 'Вестибюль «Північної зорі». Годинник на стіні застиг за хвилину до півночі, а в повітрі пахне хвоєю, воском і тривогою. Оріана стоїть біля дверей зали.',
    spots: [
      { id: 'lb_clock', kind: 'examine', x: 16, y: 20, label: 'Годинник вестибюлю', icon: 'clock', title: 'Годинник вестибюлю', text: 'Стрілки застигли за хвилину до півночі — так само, як і в Годинниковій залі. Збіг? У цьому домі навряд чи щось буває просто так.' },
      { id: 'lb_board', kind: 'examine', x: 33, y: 33, label: 'Програма бала', icon: 'board', title: 'Програма новорічного бала', text: 'На табло — розклад вечора. Останній рядок: «00:00 — Спільний тост у Годинниковій залі». Олівцем хтось дописав: «Орест — тиша». Підозріло лаконічно.' },
      { id: 'pz_hidden_lobby', kind: 'puzzle', puzzle: 'hidden_lobby', x: 30, y: 78, label: 'Огляд вестибюлю', icon: 'search' },
      { id: 'sp_oriana', kind: 'npc', npc: 'oriana', x: 52, y: 62, label: 'Оріана', icon: 'talk' },
    ],
  },
  clockroom: {
    id: 'clockroom', name: 'Годинникова зала', subtitle: 'Місце, де зник господар', image: 'workshop',
    filter: 'brightness(.85) saturate(1.05)', particles: 'dust', ambient: 'workshop',
    intro: 'Сотні годинників мовчать. Крісло Ореста порожнє, двері були замкнені зсередини. Тут усе виглядає так, ніби господар лише вийшов на хвилину.',
    spots: [
      { id: 'cr_mech', kind: 'examine', x: 56, y: 30, label: 'Головний механізм', icon: 'gear', clue: 'c_stopped', title: 'Головний механізм', text: 'Маятник заблоковано вручну: хтось підклав під нього клин. Стрілки застигли на 23:59. Годинник не зламався — його зупинили.' },
      { id: 'cr_tea', kind: 'examine', x: 74, y: 70, label: 'Стіл біля лампи', icon: 'bell', clue: 'c_tea', title: 'Стіл біля лампи', text: 'На блюдці — чашка. Чай із журавлиною ще теплий. Орест пішов недавно — і, схоже, не збирався зникати назавжди.' },
      { id: 'cr_glove', kind: 'examine', x: 92, y: 84, label: 'Скатертина', icon: 'search', clue: 'c_oil', title: 'Під скатертиною', text: 'Під складками тканини — рукавичка, просякла машинним маслом. Такі носить лише майстер, що доглядає механізми.' },
      { id: 'cr_scratch', kind: 'examine', x: 30, y: 86, label: 'Підлога', icon: 'search', clue: 'c_cabinet', title: 'Подряпини на підлозі', text: 'Перед шафою-годинником на дошках — дугоподібні сліди. Шафа відчинялася, як двері. Виходить, за нею потайний хід?' },
      {
        id: 'pz_cabinet', kind: 'puzzle', puzzle: 'cabinet', x: 10, y: 40, label: 'Шафа-годинник', icon: 'clock',
        needs: (s) => (s.found.includes('t_sev') || s.found.includes('c_letter')) && s.done.includes('timeline'),
        lockedText: 'Шафа не піддається. Ти ще не знаєш, як її відкрити, і не до кінця відтворив, що відбулося цього вечора. Знайди того, хто знає механізм, і склади хроніку в нотатнику.',
      },
      { id: 'sp_severin', kind: 'npc', npc: 'severin', x: 26, y: 62, label: 'Северин', icon: 'talk' },
    ],
  },
  library: {
    id: 'library', name: 'Бібліотека маєтку', subtitle: 'Тут Орест писав свої листи', image: 'library',
    filter: 'brightness(.8) saturate(1.1) hue-rotate(6deg)', particles: 'dust', ambient: 'library',
    intro: 'Зелені лампи горять над порожніми кріслами. На столі — клаптики паперу, ніби хтось порвав лист у люті. Мирона розкладає архів так, ніби це врятує всіх.',
    spots: [
      { id: 'pz_letter', kind: 'puzzle', puzzle: 'letter', x: 30, y: 84, label: 'Клаптики листа', icon: 'page' },
      {
        id: 'pz_safe', kind: 'puzzle', puzzle: 'safe', x: 84, y: 48, label: 'Сейф у нішi', icon: 'lock',
        needs: has('c_letter'),
        lockedText: 'Сейф із кодовим замком. Код невідомий — шукай підказку в паперах Ореста.',
      },
      { id: 'li_globe', kind: 'examine', x: 40, y: 44, label: 'Вікно', icon: 'star', title: 'Вікно з видом на зорі', text: 'З вікна видно вежу маєтку: у верхньому вікні — темно. Чомусь саме звідси кожен раз хочеться підняти очі.' },
      { id: 'sp_myrna', kind: 'npc', npc: 'myrna', x: 60, y: 68, label: 'Мирона', icon: 'talk' },
    ],
  },
  garden: {
    id: 'garden', name: 'Сад бажань', subtitle: 'Тут світять ліхтарики гостей', image: 'forest',
    filter: 'brightness(.85) saturate(1.05)', particles: 'snow', ambient: 'forest',
    intro: 'Засніжений сад. На гілках висять ліхтарики з бажаннями гостей. Теодор ходить між деревами, наче вартовий, і час від часу озирається на вежу.',
    spots: [
      { id: 'pz_tracks', kind: 'puzzle', puzzle: 'tracks', x: 56, y: 84, label: 'Сліди на снігу', icon: 'search' },
      { id: 'ga_tree', kind: 'examine', x: 55, y: 40, label: 'Дерево бажань', icon: 'tree', title: 'Дерево бажань', text: 'На гілках — записки гостей. Одна свіжа: «Хай цього року все повернеться додому». Писали поспіхом, олівцем, і почерк тремтить.' },
      { id: 'sp_teo', kind: 'npc', npc: 'teo', x: 24, y: 62, label: 'Теодор', icon: 'talk' },
    ],
  },
  court: {
    id: 'court', name: 'Тераса та двір', subtitle: 'Звідси видно вежу маєтку', image: 'city',
    filter: 'brightness(.9) saturate(1.05)', particles: 'snow', ambient: 'city',
    intro: 'Двір під низьким небом, повним зірок. З цієї тераси видно вежу маєтку — високу, мовчазну, із вузькими вікнами. Зореслава не відводить від неї погляду.',
    spots: [
      {
        id: 'pz_signal', kind: 'puzzle', puzzle: 'signal', x: 66, y: 28, label: 'Вежа маєтку', icon: 'telescope',
        needs: has('c_numbers'),
        lockedText: 'Вежа мовчить. Але хтось, мабуть, бачив її вогні. Поговори з тими, хто був на терасі.',
      },
      { id: 'co_lamp', kind: 'examine', x: 24, y: 28, label: 'Ліхтар', icon: 'lantern', title: 'Ліхтар на ґанку', text: 'Теодор запалив його першим. Пломінь рівний — вітру тут майже нема, лише крижаний холод. Сніг на ґанку — без слідів, хіба з боку саду.' },
      { id: 'sp_zoreslava', kind: 'npc', npc: 'zoreslava', x: 44, y: 68, label: 'Зореслава', icon: 'talk' },
    ],
  },
  passage: {
    id: 'passage', name: 'Потайний хід', subtitle: 'Дід Ореста любив таємниці', image: 'secret',
    filter: 'brightness(.95) saturate(1.1)', particles: 'embers', ambient: 'forest',
    intro: 'За шафою-годинником — льодяна галерея з дзеркальних колон. Десь угорі скрипить вітер. Бронзові двері з замком-шестернею чекають ключа.',
    spots: [
      { id: 'pz_passage', kind: 'puzzle', puzzle: 'passage', x: 36, y: 34, label: 'Дзеркальні колони', icon: 'mirror' },
      { id: 'pa_flowers', kind: 'examine', x: 14, y: 72, label: 'Кришталеві квіти', icon: 'star', title: 'Кришталеві квіти', text: 'Квіти з криги й золота. Орест, мабуть, дбайливо доглядав їх усе життя — на пелюстках немає жодної подряпини.' },
      { id: 'pa_door', kind: 'door', x: 76, y: 40, label: 'Двері вежі', icon: 'gearkey' },
    ],
  },
  tower: {
    id: 'tower', name: 'Вежа маєтку', subtitle: 'Вогонь, що чекає на півночі', image: 'observatory',
    filter: 'brightness(.9) saturate(1.1)', particles: 'stars', ambient: 'observatory',
    intro: 'Вузька кругла кімната під склепінням. Телескоп дивиться на сад, а в кутку, біля згаслої жаровні, на розстеленому пледі сидить Орест Вечірній.',
    spots: [
      { id: 'to_scope', kind: 'examine', x: 38, y: 40, label: 'Телескоп', icon: 'telescope', title: 'Телескоп Ореста', text: 'Повернутий до саду. Звідси видно кожне вікно маєтку — і кожного гостя в ньому. Орест стежив за своїми гостями з любові, не з підозри.' },
      { id: 'to_orest', kind: 'orest', x: 56, y: 76, label: 'Орест Вечірній', icon: 'clock' },
    ],
  },
};

export const SCENE_ORDER: SceneId[] = ['lobby', 'clockroom', 'library', 'garden', 'court', 'passage', 'tower'];

// ───────────────────────── завдання
export const LOBBY_ITEMS = [
  { clue: 'c_invite', x: 20, y: 80, label: 'Запрошення', icon: 'page' },
  { clue: 'c_flour', x: 63, y: 73, label: 'Борошняний відбиток', icon: 'search' },
  { clue: 'c_wet', x: 82, y: 80, label: 'Мокрі сліди', icon: 'search' },
];

export const LETTER_STRIPS = [
  'Дорогі гості й друзі! Якщо ви читаєте цього листа, значить, я вже пішов.',
  'Не шукайте мене в будинку: щороку на даху вежі треба вручну запалити Новорічний вогонь.',
  'Рівно опівночі, не раніше й не пізніше — так заповів мій дід.',
  'Шафа-годинник слухає лише час опівночі, коли обидві стрілки дивляться вгору.',
  'Ключ від вежі — у сейфі в бібліотеці; код — день і місяць, коли починається Новий рік (ДДММ).',
  'Якщо я не повернуся до світанку — поспішіть. І, будь ласка, не сваріться. О. В.',
];

export const TIMELINE_EVENTS = [
  'Северин зупиняє маятник годинника',
  'Оріана заносить торт — Орест живий і сам просить лишити його',
  'Орест ставить стрілки на 12:00, шафа відчиняється',
  'Теодор бачить світло, що рухається у вежі',
  'Зореслава бачить, як у вежі мигає лампа',
  'Опівночі гості знаходять порожнє крісло',
];

export const TRACKS = [
  { id: 'A', text: 'Глибокі важкі чоботи з підковою. Їх носить той, хто цілий день працює надворі й тримає ліхтарі.', owner: 'teo' as SuspectId },
  { id: 'B', text: 'Маленькі акуратні сліди з білими цятками борошна. Їх залишила людина з кухні та з ключами.', owner: 'oriana' as SuspectId },
  { id: 'C', text: 'Гладка підошва й темні плями. Такі слідів лишає майстер, що доглядає масляні механізми.', owner: 'severin' as SuspectId },
];

// ───────────────────────── підказки та фінали
export function nextStep(s: MState): { scene: SceneId; text: string } {
  const f = (id: string) => s.found.includes(id);
  const d = (id: string) => s.done.includes(id);
  if (!['c_invite', 'c_flour', 'c_wet'].every(f)) return { scene: 'lobby', text: 'Уважно огляньте вестибюль: тут лишилися сліди.' };
  const unopened = SUSPECT_LIST.find((x) => !s.tones[x.id]);
  if (unopened) return { scene: unopened.scene, text: `Поговоріть із гостем: ${unopened.name}.` };
  if (!['c_tea', 'c_stopped', 'c_oil', 'c_cabinet'].every(f)) return { scene: 'clockroom', text: 'Огляньте Годинникову залу: стіл, механізм, підлогу й скатертину.' };
  if (!f('c_letter')) return { scene: 'library', text: 'У бібліотеці на столі лежать клаптики листа — складіть їх у правильному порядку.' };
  if (!f('c_tracks')) return { scene: 'garden', text: 'У саду на снігу є сліди. Хто їх залишив?' };
  if (!f('c_numbers')) return { scene: 'court', text: 'Запитайте Зореславу, чи не бачила вона чогось дивного.' };
  if (!f('c_light')) return { scene: 'court', text: 'Розшифруйте записку Зореслави біля вежі маєтку.' };
  const un = SUSPECT_LIST.find((x) => !s.confessed.includes(x.id));
  if (un) return { scene: un.scene, text: `Покажіть докази: ${un.name} щось приховує. Скористайтеся кнопкою «Пред’явити доказ».` };
  if (!d('timeline')) return { scene: s.scene, text: 'Відкрийте нотатник і відтворіть хронологію вечора.' };
  if (!f('c_key')) return { scene: 'library', text: 'Підберіть код до сейфа в бібліотеці (ДДММ — коли починається Новий рік).' };
  if (!d('cabinet')) return { scene: 'clockroom', text: 'Поставте стрілки шафи-годинника на 12:00.' };
  if (!d('passage')) return { scene: 'passage', text: 'Повторіть послідовність вогнів на дзеркальних колонах.' };
  if (!d('door')) return { scene: 'passage', text: 'Відчиніть бронзові двері ключем-шестернею.' };
  return { scene: 'tower', text: 'Орест чекає у вежі. Поговоріть із ним.' };
}

export function endingOf(s: MState): EndingId {
  const clues = s.found.filter((id) => CLUES[id]?.kind === 'clue').length;
  const kind = Object.values(s.tones).filter((t) => t === 'kind').length;
  if (s.confessed.length === 5 && clues >= 11 && kind >= 3 && s.choice === 'kind' && s.hints <= 3) return 'golden';
  if (s.confessed.length >= 3) return 'bright';
  return 'quiet';
}

export const ENDINGS: Record<EndingId, { title: string; rank: string; text: string }> = {
  golden: {
    title: 'Золота опівніч',
    rank: 'Майстер-детектив Новорічної ночі',
    text: 'Ти розплутав усі нитки: кожен гість розповів правду, жодного звинувачення не було даремним, а Новорічний вогонь запалили всі разом. Таку ніч не забудуть ні в маєтку, ні за його межами.',
  },
  bright: {
    title: 'Світла опівніч',
    rank: 'Детектив-хранитель вогню',
    text: 'Орест знайдений, вогонь горить. Не всі таємниці розкрито, не всі слова сказані, але головне зроблено: той, хто зник, повернувся до своїх. А решту можна розплутати й наступного року.',
  },
  quiet: {
    title: 'Тиха опівніч',
    rank: 'Детектив, що знайшов дорогу',
    text: 'Ти знайшов Ореста, хоч і мало хто розповів тобі правду. Вогонь горить, але в маєтку ще багато нез’ясованого. Можна почати розслідування заново — й зробити інакше.',
  },
};
