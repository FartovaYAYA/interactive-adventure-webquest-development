import { useEffect, useState } from 'react';
import { cn } from '../utils/cn';
import { objectiveText, taskStatus, useGame, type TaskStatus } from '../game/state';
import { LOCATIONS, TASKS } from '../game/data/locations';
import { NPCS } from '../game/data/dialogues';
import { IMAGES } from '../assets/images';
import type { LocationId, NpcId, Task } from '../game/types';
import { Icon } from './Icons';
import { Particles } from './Particles';
import { FiresHud, IconButton, NpcPortrait } from './ui';

export type InvTab = 'items' | 'fires' | 'journal';

interface Props {
  onOpenTask: (t: Task) => void;
  onTalk: (npc: NpcId) => void;
  onOpenMap: () => void;
  onOpenInventory: (tab: InvTab) => void;
  onOpenMenu: () => void;
  onToggleMute: () => void;
  onTravel: (loc: LocationId) => void;
}

function Hotspot({
  x,
  y,
  icon,
  label,
  status,
  secret,
  onClick,
}: {
  x: number;
  y: number;
  icon: string;
  label: string;
  status: TaskStatus;
  secret?: boolean;
  onClick: () => void;
}) {
  const isDone = status === 'done';
  const isLocked = status === 'locked';
  const tone =
    isDone
      ? 'text-moss border-moss/40'
      : isLocked
        ? 'text-parchment-dim/80 border-parchment-dim/40'
        : secret
          ? 'text-skyblue border-skyblue/60'
          : 'text-ember-300 border-ember-400/60';
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ left: `${x}%`, top: `${y}%` }}
      className="group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center outline-none"
      aria-label={label}
    >
      <span
        className={cn(
          'relative flex items-center justify-center rounded-full border bg-night-900/70 backdrop-blur transition duration-200 group-hover:scale-110 group-active:scale-95',
          isDone ? 'h-9 w-9 opacity-80' : 'h-12 w-12 sm:h-14 sm:w-14',
          !isDone && !isLocked && 'pulse-ring shadow-[0_0_24px_rgba(233,162,59,.35)]',
          isLocked && 'border-dashed',
          tone,
        )}
      >
        <Icon name={isLocked ? 'lock' : isDone ? 'check' : icon} size={isDone ? 18 : 24} />
      </span>
      <span
        className={cn(
          'mt-1 whitespace-nowrap rounded-full bg-night-950/70 px-2 py-0.5 text-xs text-shadow-sm transition',
          isDone ? 'text-parchment-dim/70' : 'text-parchment',
        )}
      >
        {isLocked && secret ? '???' : label}
      </span>
    </button>
  );
}

function NpcHotspot({ npc, x, y, onClick }: { npc: NpcId; x: number; y: number; onClick: () => void }) {
  const n = NPCS[npc];
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ left: `${x}%`, top: `${y}%` }}
      className="group absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center outline-none"
      aria-label={`Говорити: ${n.name}`}
    >
      <span className="anim-float relative block aspect-[2/3] w-12 overflow-hidden rounded-lg border-2 border-ember-400/80 shadow-xl ring-2 ring-night-950/60 transition group-hover:scale-105 sm:w-16">
        <NpcPortrait npc={npc} className="h-full w-full" />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-950/95 to-transparent p-1 text-center text-[10px] font-semibold text-ember-200 text-shadow sm:text-[11px]">
          {n.name}
        </span>
        <span className="pulse-ring absolute -right-1 -top-1 h-3 w-3 rounded-full bg-ember-400 text-ember-400" />
      </span>
      <span className="mt-1 rounded-full bg-night-950/70 px-2 py-0.5 text-[11px] uppercase tracking-wider text-ember-200 opacity-90 transition group-hover:opacity-100">
        Говорити
      </span>
    </button>
  );
}

export function SceneScreen(p: Props) {
  const { state } = useGame();
  const loc = LOCATIONS[state.current];
  const img = IMAGES[loc.image];
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    setIntro(true);
    const t = window.setTimeout(() => setIntro(false), 16000);
    return () => window.clearTimeout(t);
  }, [state.current]);

  const tasks = TASKS.filter((t) => t.loc === loc.id && t.kind !== 'dialogue');
  const objective = objectiveText(state, loc.id);

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-night-950">
      <img
        key={loc.id}
        src={img}
        alt=""
        draggable={false}
        className="anim-fade-in absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-night-950/60 via-transparent to-night-950/85" />
      <div className="vignette absolute inset-0" />
      <Particles mode={loc.particles} />

      {/* HUD */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-[.3em] text-ember-300/90 text-shadow-sm">
            Локація
          </div>
          <h2 className="font-display truncate text-2xl font-semibold leading-tight text-parchment text-shadow sm:text-3xl">
            {loc.name}
          </h2>
          <div className="hidden text-sm text-parchment-dim text-shadow-sm sm:block">{loc.subtitle}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => p.onOpenInventory('fires')}
            className="panel-soft hidden cursor-pointer items-center px-2.5 py-1.5 transition hover:border-ember-400/60 sm:flex"
            aria-label="Вогні"
          >
            <FiresHud fires={state.fires} size={22} />
          </button>
          <IconButton icon="map" label="Карта подорожі" onClick={p.onOpenMap} />
          <IconButton icon="bag" label="Інвентар" onClick={() => p.onOpenInventory('items')} />
          <IconButton icon={state.muted ? 'mute' : 'sound'} label="Звук" onClick={p.onToggleMute} />
          <IconButton icon="menu" label="Меню" onClick={p.onOpenMenu} />
        </div>
      </header>

      {/* Активні точки */}
      {tasks.map((t) => (
        <Hotspot
          key={t.id}
          x={t.x}
          y={t.y}
          icon={t.icon}
          label={t.title}
          status={taskStatus(state, t)}
          secret={t.secret}
          onClick={() => p.onOpenTask(t)}
        />
      ))}
      <NpcHotspot npc={loc.npc} x={loc.npcPos.x} y={loc.npcPos.y} onClick={() => p.onTalk(loc.npc)} />

      <Hotspot x={92} y={86} icon="map" label="Карта" status="available" onClick={p.onOpenMap} />
      {loc.id !== 'station' && (
        <Hotspot
          x={8}
          y={86}
          icon="train"
          label="На вокзал"
          status="available"
          onClick={() => p.onTravel('station')}
        />
      )}

      {/* Вступний підпис */}
      {intro && (
        <div
          className="panel-soft anim-rise absolute inset-x-3 bottom-24 z-20 cursor-pointer p-4 sm:inset-x-auto sm:bottom-28 sm:left-6 sm:max-w-md"
          onClick={() => setIntro(false)}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="font-display text-xl font-semibold text-ember-200">{loc.name}</div>
            <button
              type="button"
              className="text-xs uppercase tracking-widest text-ember-300/90 hover:text-ember-200"
              onClick={() => setIntro(false)}
            >
              Далі
            </button>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-parchment-dim">{loc.intro}</p>
        </div>
      )}

      {/* Поточна ціль */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center p-3 sm:p-4">
        <div className="panel-soft pointer-events-auto flex max-w-[min(92vw,640px)] items-center gap-3 px-4 py-2">
          <Icon name="sparkle" size={18} className="text-ember-300" />
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">Ціль</div>
            <div className="truncate text-sm text-parchment sm:text-base">{objective}</div>
          </div>
        </div>
      </footer>
    </div>
  );
}


