import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { Effect, EndingId, GameEvent, GameState, LocationId, Screen, Task } from './types';
import { TASKS, LOCATIONS, LOCATION_ORDER } from './data/locations';
import { ITEMS } from './data/items';
import { FIRES } from './data/fires';

export const SAVE_KEY = 'ekspedytsiia-2027-save-v1';
export const MUTE_KEY = 'ekspedytsiia-2027-muted';

export const initialState: GameState = {
  version: 1,
  started: false,
  screen: 'start',
  playerName: '',
  playerWish: '',
  current: 'station',
  fires: [],
  items: [],
  tasks: {},
  flags: {},
  secrets: [],
  visited: [],
  muted: false,
  events: [],
  eventSeq: 0,
  startedAt: 0,
};

export type Action =
  | { type: 'NEW_GAME'; name: string; wish: string }
  | { type: 'CONTINUE' }
  | { type: 'TRAVEL'; loc: LocationId }
  | { type: 'SCREEN'; screen: Screen }
  | { type: 'COMPLETE_TASK'; task: Task }
  | { type: 'EFFECTS'; effects: Effect[] }
  | { type: 'MUTE'; muted: boolean }
  | { type: 'FINISH'; ending: EndingId }
  | { type: 'RESET' };

function uniq<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr : [...arr, v];
}

function withEvent(s: GameState, kind: GameEvent['kind'], text: string): GameState {
  const id = s.eventSeq + 1;
  return { ...s, eventSeq: id, events: [...s.events, { id, kind, text }].slice(-12) };
}

export function applyEffects(s: GameState, effects: Effect[] | undefined): GameState {
  if (!effects || effects.length === 0) return s;
  let n = s;
  for (const e of effects) {
    switch (e.type) {
      case 'item':
        if (!n.items.includes(e.item)) {
          n = { ...n, items: uniq(n.items, e.item) };
          n = withEvent(n, 'item', `Знайдено: ${ITEMS[e.item].name}`);
        }
        break;
      case 'fire':
        if (!n.fires.includes(e.fire)) {
          n = { ...n, fires: uniq(n.fires, e.fire) };
          n = withEvent(n, 'fire', `${FIRES[e.fire].name} повернуто`);
        }
        break;
      case 'task': {
        const task = TASKS.find((t) => t.id === e.task);
        if (task && !n.tasks[task.id]) n = completeTask(n, task);
        break;
      }
      case 'flag':
        if (n.flags[e.flag] !== e.value) n = { ...n, flags: { ...n.flags, [e.flag]: e.value } };
        break;
      case 'secret':
        if (!n.secrets.includes(e.id)) n = { ...n, secrets: uniq(n.secrets, e.id) };
        break;
    }
  }
  return n;
}

function completeTask(s: GameState, task: Task): GameState {
  let n: GameState = { ...s, tasks: { ...s.tasks, [task.id]: true } };
  const rewards: Effect[] = [
    ...(task.rewardItems ?? []).map((item) => ({ type: 'item' as const, item })),
    ...(task.rewardFires ?? []).map((fire) => ({ type: 'fire' as const, fire })),
    ...(task.rewardFlags ?? []).map((flag) => ({ type: 'flag' as const, flag, value: '1' })),
  ];
  n = applyEffects(n, rewards);
  let rewarded = rewards.length > 0;
  if (task.secret && !n.secrets.includes(task.id)) {
    n = { ...n, secrets: [...n.secrets, task.id] };
    n = withEvent(n, 'secret', `Таємне місце відкрито: ${task.title}`);
    rewarded = true;
  }
  if (!rewarded) n = withEvent(n, 'info', `Завдання виконано: ${task.title}`);
  return n;
}

function reducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'NEW_GAME':
      return {
        ...initialState,
        muted: s.muted,
        started: true,
        screen: 'scene',
        playerName: a.name.trim(),
        playerWish: a.wish.trim(),
        current: 'station',
        visited: ['station'],
        startedAt: Date.now(),
      };
    case 'CONTINUE':
      return { ...s, started: true, screen: 'scene' };
    case 'TRAVEL':
      return {
        ...s,
        screen: 'scene',
        current: a.loc,
        visited: s.visited.includes(a.loc) ? s.visited : [...s.visited, a.loc],
      };
    case 'SCREEN':
      return { ...s, screen: a.screen };
    case 'COMPLETE_TASK':
      return s.tasks[a.task.id] ? s : completeTask(s, a.task);
    case 'EFFECTS':
      return applyEffects(s, a.effects);
    case 'MUTE':
      return { ...s, muted: a.muted };
    case 'FINISH':
      return { ...s, ending: a.ending, finishedAt: s.finishedAt ?? Date.now(), finaleSeen: true };
    case 'RESET':
      return { ...initialState, muted: s.muted };
    default:
      return s;
  }
}

function loadState(): GameState {
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...initialState, muted };
    const p: Partial<GameState> = JSON.parse(raw);
    if (!p || typeof p !== 'object' || !Array.isArray(p.fires) || !Array.isArray(p.items)) {
      return { ...initialState, muted };
    }
    const merged: GameState = {
      ...initialState,
      ...p,
      screen: 'start',
      muted,
      visited: Array.isArray(p.visited) ? p.visited : [],
      secrets: Array.isArray(p.secrets) ? p.secrets : [],
      tasks: p.tasks && typeof p.tasks === 'object' ? p.tasks : {},
      flags: p.flags && typeof p.flags === 'object' ? p.flags : {},
      events: [],
    };
    if (!LOCATIONS[merged.current]) merged.current = 'station';
    return merged;
  } catch {
    return { ...initialState, muted };
  }
}

interface GameCtx {
  state: GameState;
  dispatch: Dispatch<Action>;
}

const Ctx = createContext<GameCtx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      if (state.started) localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, events: [] }));
      else localStorage.removeItem(SAVE_KEY);
      localStorage.setItem(MUTE_KEY, state.muted ? '1' : '0');
    } catch {
      /* сховище недоступне — гра працює без збереження */
    }
  }, [state]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGame(): GameCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('GameProvider відсутній');
  return c;
}

// ───────────────────────────── селектори
export type TaskStatus = 'done' | 'locked' | 'available';

export function taskStatus(s: GameState, t: Task): TaskStatus {
  if (s.tasks[t.id]) return 'done';
  if ((t.minFires ?? 0) > s.fires.length) return 'locked';
  if (t.requiresTasks && !t.requiresTasks.every((id) => s.tasks[id])) return 'locked';
  if (t.requiresFlags && !t.requiresFlags.every((f) => s.flags[f])) return 'locked';
  if (t.requiresItems && !t.requiresItems.every((i) => s.items.includes(i))) return 'locked';
  return 'available';
}

export function canTravel(s: GameState, loc: LocationId): boolean {
  if (loc === 'station' || loc === 'gate') return true;
  if (s.visited.includes(loc)) return true;
  switch (loc) {
    case 'forest':
      return s.items.includes('ticket_forest');
    case 'city':
      return s.items.includes('ticket_city');
    case 'library':
      return s.items.includes('ticket_library');
    case 'workshop':
      return s.items.includes('ticket_workshop');
    case 'observatory':
      return s.items.includes('ticket_obs') || s.items.includes('star_ticket');
    default:
      return false;
  }
}

export const CHOICE_KEYS = ['station', 'forest', 'city', 'library', 'workshop', 'observatory'];

export function kindnessCount(s: GameState): number {
  return CHOICE_KEYS.filter((k) => s.flags[`choice_${k}`] === 'kind').length;
}

export const SECRET_TASKS = TASKS.filter((t) => t.secret);

export function computeEnding(s: GameState): EndingId {
  const k = kindnessCount(s);
  if (k === CHOICE_KEYS.length && s.secrets.length >= 4) return 'golden';
  if (k >= 3) return 'bright';
  return 'dim';
}

export const ENDINGS: Record<EndingId, { title: string; rank: string; text: string }> = {
  golden: {
    title: 'Золотий схід',
    rank: 'Зоряний провідник 2027 року',
    text: 'Кожен твій вибір був вибором на користь людей. І знайдено місця, яких не видно з дороги. Тому над Брамою сходить не просто світанок — золотий. Таким буде 2027 рік для тих, хто світить іншим.',
  },
  bright: {
    title: 'Світле майбутнє',
    rank: 'Хранитель семи вогнів',
    text: 'Не всі шляхи були легкими, і не всі двері відчинилися. Але вогні горять, і Брама відкрита. Світанок 2027 року — твій. А ще залишилися місця, яких не видно з дороги: вони чекають.',
  },
  dim: {
    title: 'Тиха брама',
    rank: 'Подорожній, що знайшов дорогу',
    text: 'Брама відкрилася, бо вогні повернулися. Але деякі з них тримаються лише на пам’яті. Експедицію можна почати заново й зробити інакший вибір — Брама пам’ятає все.',
  },
};

export const NPC_NAMES: Record<string, string> = {
  oriana: 'Оріаною',
  ash: 'Старим Ясенем',
  teo: 'Теодором',
  myrna: 'Мироною',
  severin: 'Северином',
  zoreslava: 'Зореславою',
};

export function objectiveText(s: GameState, loc: LocationId): string {
  if (loc === 'gate') {
    if (s.tasks['ga_ritual']) return 'Браму відкрито. Поговори з Оріаною, щоб пережити фінал ще раз.';
    if (s.fires.length >= 6) return 'Шість вогнів із тобою. Підійди до Брами й проведи ритуал.';
    return `Брама чекає на шість вогнів. Зібрано: ${s.fires.length} з 6.`;
  }
  const def = LOCATIONS[loc];
  const locTasks = TASKS.filter((t) => t.loc === loc && t.kind !== 'dialogue');
  const avail = locTasks.find((t) => !t.secret && taskStatus(s, t) === 'available');
  if (avail) return avail.title;
  if (def.fire && !s.fires.includes(def.fire)) return `Поговори з ${NPC_NAMES[def.npc]}`;
  const secretLeft = locTasks.filter((t) => t.secret && !s.tasks[t.id]);
  if (secretLeft.length) return 'Усе зроблено, але це місце ховає ще щось…';
  return 'Тут усе зроблено. Час відкрити карту подорожі.';
}

/** Підказка для карти: куди варто рушати наступним */
export function suggestNext(s: GameState): LocationId | null {
  for (const loc of LOCATION_ORDER) {
    if (loc === 'gate' || loc === s.current) continue;
    if (!canTravel(s, loc)) continue;
    const fire = LOCATIONS[loc].fire;
    if (fire && !s.fires.includes(fire)) return loc;
  }
  if (s.fires.length >= 6 && !s.tasks['ga_ritual']) return 'gate';
  return null;
}
