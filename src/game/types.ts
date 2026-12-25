export type LocationId =
  | 'station'
  | 'forest'
  | 'library'
  | 'city'
  | 'workshop'
  | 'observatory'
  | 'gate';

export type FireId = 'peace' | 'hope' | 'unity' | 'wisdom' | 'kindness' | 'dream' | 'rebirth';

export type ItemId =
  | 'ticket_forest'
  | 'ticket_city'
  | 'bell'
  | 'ticket_library'
  | 'star_ticket'
  | 'seed'
  | 'ticket_workshop'
  | 'bronze_key'
  | 'ticket_obs'
  | 'crowbar'
  | 'lens'
  | 'gear_key'
  | 'star_map'
  | 'sand'
  | 'wish_star';

export type NpcId = 'oriana' | 'ash' | 'teo' | 'myrna' | 'severin' | 'zoreslava';

export type PuzzleKind =
  | 'hidden'
  | 'sequence'
  | 'clock'
  | 'cipher'
  | 'maze'
  | 'match'
  | 'memory'
  | 'lock'
  | 'gears'
  | 'pipes'
  | 'constellation'
  | 'telescope'
  | 'differences'
  | 'ritual'
  | 'lanterns'
  | 'dialogue'
  | 'reward';

export type Screen = 'start' | 'scene' | 'map' | 'finale';
export type EndingId = 'golden' | 'bright' | 'dim';
export type ParticleMode = 'snow' | 'dust' | 'embers' | 'stars' | 'none';

export interface HiddenTarget { x: number; y: number; label: string; icon: string }
export interface HiddenConfig { items: HiddenTarget[] }
export interface SequenceConfig { items: { text: string; order: number }[]; hint: string }
export interface ClockConfig { h: number; m: number; riddle: string }
export interface CipherConfig { plain: string; shift: number }
export interface MatchConfig { pairs: [string, string][]; leftTitle: string; rightTitle: string }
export interface MemoryConfig { symbols: string[] }
export interface LockConfig { code: string[]; rings: string[][]; riddle: string }
export interface GearsConfig { count: number }
export interface PipesConfig { size: number }
export interface ConstellationConfig {
  stars: { x: number; y: number }[];
  order: number[];
  clue: string;
}
export interface TelescopeConfig { target: [number, number, number] }
export interface DifferencesConfig { diffs: { x: number; y: number; type: string; label: string }[] }
export interface LanternsConfig { lanterns: { x: number; y: number; word: string; order: number }[]; sentence: string }
export interface RewardConfig { text: string; title: string; locked: string }

export type TaskConfig =
  | HiddenConfig
  | SequenceConfig
  | ClockConfig
  | CipherConfig
  | MatchConfig
  | MemoryConfig
  | LockConfig
  | GearsConfig
  | PipesConfig
  | ConstellationConfig
  | TelescopeConfig
  | DifferencesConfig
  | LanternsConfig
  | RewardConfig
  | Record<string, never>;

export interface Task {
  id: string;
  loc: LocationId;
  kind: PuzzleKind;
  title: string;
  brief: string;
  x: number;
  y: number;
  icon: string;
  requiresItems?: ItemId[];
  requiresTasks?: string[];
  requiresFlags?: string[];
  minFires?: number;
  rewardItems?: ItemId[];
  rewardFires?: FireId[];
  rewardFlags?: string[];
  secret?: boolean;
  config?: TaskConfig;
}

export interface LocationDef {
  id: LocationId;
  name: string;
  subtitle: string;
  image: 'station' | 'forest' | 'library' | 'city' | 'workshop' | 'observatory' | 'gate';
  particles: ParticleMode;
  npc: NpcId;
  npcPos: { x: number; y: number };
  fire?: FireId;
  intro: string;
  mapPos: { x: number; y: number };
  mapIcon: string;
}

export interface ItemDef {
  name: string;
  desc: string;
  icon: string;
  usedIn?: string;
}

export interface FireDef {
  name: string;
  short: string;
  color: string;
  where: string;
  line: string;
  wish: string;
}

export interface GameEvent {
  id: number;
  kind: 'item' | 'fire' | 'secret' | 'info';
  text: string;
}

export interface GameState {
  version: number;
  started: boolean;
  screen: Screen;
  playerName: string;
  playerWish: string;
  current: LocationId;
  fires: FireId[];
  items: ItemId[];
  tasks: Record<string, true>;
  flags: Record<string, string>;
  secrets: string[];
  visited: LocationId[];
  muted: boolean;
  events: GameEvent[];
  eventSeq: number;
  startedAt: number;
  finishedAt?: number;
  ending?: EndingId;
  finaleSeen?: boolean;
}

export type Effect =
  | { type: 'item'; item: ItemId }
  | { type: 'fire'; fire: FireId }
  | { type: 'task'; task: string }
  | { type: 'flag'; flag: string; value: string }
  | { type: 'secret'; id: string };

export interface DlgOption {
  text: string;
  next?: string;
  effect?: Effect[];
  condition?: (s: GameState) => boolean;
  kind?: boolean;
  action?: string;
}

export interface DlgNode {
  npc: NpcId;
  speaker: string;
  text: string | ((s: GameState) => string);
  options?: DlgOption[];
  next?: string;
  effect?: Effect[];
}
