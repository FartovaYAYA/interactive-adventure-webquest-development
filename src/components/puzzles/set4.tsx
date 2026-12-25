import { useEffect, useState } from 'react';
import { cn } from '../../utils/cn';
import { IMAGES } from '../../assets/images';
import { FIRES } from '../../game/data/fires';
import { ITEMS } from '../../game/data/items';
import { audio } from '../../game/audio';
import { useGame } from '../../game/state';
import type { DifferencesConfig, FireId, LanternsConfig, RewardConfig } from '../../game/types';
import { Icon } from '../Icons';
import { Button, FireOrb, ItemBadge } from '../ui';
import { Counter, Msg, Solved, type PuzzleProps } from './common';

// ───────────────────────── пошук відмінностей
function Glyph({ type }: { type: string }) {
  const c = '#fde7b3';
  switch (type) {
    case 'cat':
      return (
        <svg viewBox="0 0 24 24" width="34" height="34" fill={c}>
          <ellipse cx="11" cy="16" rx="7" ry="4" />
          <circle cx="17" cy="9" r="3.6" />
          <path d="M14 7l1-4 2.5 2.5M20 7l-1-4-2.5 2.5z" />
          <path d="M4 16c-2 0-3 2-2 4" stroke={c} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return <Icon name="star" size={30} className="text-ember-200" strokeWidth={1.4} />;
    case 'window':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30">
          <rect x="4" y="3" width="16" height="18" rx="1" fill="#f4bc55" stroke="#5b3514" strokeWidth="1.5" />
          <path d="M12 3v18M4 12h16" stroke="#5b3514" strokeWidth="1.5" />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round">
          <path d="M3 12c3-5 6-5 9 0 3-5 6-5 9 0" />
        </svg>
      );
    case 'snowman':
      return (
        <svg viewBox="0 0 24 24" width="30" height="30">
          <circle cx="12" cy="17" r="5.5" fill={c} />
          <circle cx="12" cy="9" r="3.8" fill={c} />
          <rect x="8" y="2" width="8" height="3" fill="#1c1205" />
          <rect x="9.5" y="4.5" width="5" height="1.5" fill="#1c1205" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width="30" height="30">
          <path d="M6 2v20" stroke="#fde7b3" strokeWidth="1.6" />
          <rect x="7" y="3" width="11" height="4" fill="#6fb3e8" />
          <rect x="7" y="7" width="11" height="4" fill="#ffd84d" />
        </svg>
      );
  }
}

export function DifferencesPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as DifferencesConfig;
  const img = IMAGES.city;
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState<{ x: number; y: number; id: number } | null>(null);
  const solved = found.length === cfg.diffs.length;

  const clickRight = (e: React.PointerEvent<HTMLDivElement>) => {
    if (solved) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    const hit = cfg.diffs.findIndex((d, i) => !found.includes(i) && Math.hypot((d.x - x) * 1.778, d.y - y) < 7);
    if (hit >= 0) {
      audio.sfx('pick');
      setFound((f) => [...f, hit]);
    } else {
      audio.sfx('tick');
      setMiss({ x, y, id: Date.now() });
    }
  };

  return (
    <div className="relative">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <div className="mb-1 text-center text-xs uppercase tracking-[.25em] text-ember-300/80">2021 рік</div>
          <div className="relative aspect-video overflow-hidden rounded-xl border border-ember-500/30">
            <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.9) sepia(.25)' }} draggable={false} />
            {cfg.diffs.map((d, i) => (
              <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 opacity-95 drop-shadow-[0_0_6px_rgba(253,231,179,.6)]">
                <Glyph type={d.type} />
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-center text-xs uppercase tracking-[.25em] text-ember-300/80">Сьогодні</div>
          <div
            onPointerDown={clickRight}
            className={cn('relative aspect-video cursor-crosshair overflow-hidden rounded-xl border border-ember-500/30', !solved && 'touch-none')}
          >
            <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.7) saturate(.5)' }} draggable={false} />
            {found.map((i) => {
              const d = cfg.diffs[i];
              return (
                <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%` }} className="anim-pop pointer-events-none absolute -translate-x-1/2 -translate-y-1/2">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-moss/80 bg-moss/10">
                    <Glyph type={d.type} />
                  </span>
                  <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-night-950/85 px-2 py-0.5 text-xs text-moss">
                    {d.label}
                  </span>
                </span>
              );
            })}
            {miss && (
              <span key={miss.id} style={{ left: `${miss.x}%`, top: `${miss.y}%` }} className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-parchment-dim/60 anim-fade-in" />
            )}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg>Порівняй світлини: на лівій є те, чого бракує на правій. Натискай на правій.</Msg>
        <Counter value={found.length} total={cfg.diffs.length} />
      </div>
      {solved && <Solved text="Місто згадало" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── ритуал семи вогнів
const REQUIRED: FireId[] = ['peace', 'hope', 'unity', 'wisdom', 'kindness', 'dream'];
const SEVENTH = ['Відродження', 'Багатство', 'Слава', 'Швидкість'];

export function RitualPuzzle({ onSolve, hasItem }: PuzzleProps) {
  const { state } = useGame();
  const fires = REQUIRED.filter((f) => state.fires.includes(f));
  const [sockets, setSockets] = useState<(FireId | null)[]>(() => Array<FireId | null>(6).fill(null));
  const [selected, setSelected] = useState<FireId | null>(null);
  const [lit, setLit] = useState(false);
  const [shake, setShake] = useState(false);
  const [solved, setSolved] = useState(false);
  const [msg, setMsg] = useState('Розстав вогні по колу за рухом сонця, починаючи від верхнього гнізда, — і запали.');
  const [drag, setDrag] = useState<{ id: FireId; x: number; y: number } | null>(null);
  const busy = lit || solved;

  const place = (f: FireId, slot: number) => {
    setSockets((s) => {
      const n = s.slice();
      const srcIndex = n.findIndex((x) => x === f);
      const occupant = n[slot];
      if (srcIndex !== -1) n[srcIndex] = null;
      n[slot] = f;
      if (occupant != null && occupant !== f && srcIndex !== -1) n[srcIndex] = occupant;
      return n;
    });
    setSelected(null);
    audio.sfx('pick');
  };

  const startDrag = (e: React.PointerEvent, id: FireId) => {
    if (busy) return;
    e.preventDefault();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const onMove = (ev: PointerEvent) => setDrag({ id, x: ev.clientX, y: ev.clientY });
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDrag(null);
      const moved = Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6;
      if (!moved) {
        setSelected((s) => (s === id ? null : id));
        audio.sfx('click');
        return;
      }
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      const slot = el?.closest('[data-slot]')?.getAttribute('data-slot');
      if (slot === null || slot === undefined) return;
      place(id, Number(slot));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const ignite = () => {
    if (sockets.some((s) => s === null)) {
      setMsg('Спершу розстав усі шість вогнів.');
      audio.sfx('fail');
      return;
    }
    if (sockets.every((s, i) => s === REQUIRED[i])) {
      setLit(true);
      setMsg('Шість вогнів горять. Тепер назви сьомий — той, що народжується з них.');
      audio.sfx('fire');
    } else {
      setShake(true);
      setMsg('Полум’я трепече: порядок не той. Перечитай напис.');
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const name = (n: string) => {
    if (n === SEVENTH[0]) {
      setSolved(true);
    } else {
      setShake(true);
      setMsg(`Брама бринить: «${n}» — не те ім’я. Що народжується з миру, надії, єдності, мудрості, доброти й мрії?`);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const tray = fires.filter((f) => !sockets.includes(f));
  const bonus = [hasItem('sand') ? 'Пісок віків скріплює камінь — Брама триматиметься вічно.' : '', hasItem('seed') ? 'Насіння світла проростає біля Брами.' : ''].filter(Boolean).join(' ');

  return (
    <div className={cn('relative flex flex-col gap-3', shake && 'anim-shake')}>
      <p className="font-display text-center text-base italic leading-snug text-ember-200 sm:text-lg">
        «Мир народжує надію. Надія веде до єдності. Єдність ростить мудрість. Мудрість грає доброту. Доброта береже
        мрію. А мрія, освітлена всіма, стає відродженням».
      </p>
      <div className="relative mx-auto aspect-square w-full max-w-[340px]">
        <div className="absolute inset-[12%] rounded-full border border-ember-500/35" />
        <div className="absolute inset-[30%] rounded-full border border-ember-500/20" />
        {sockets.map((f, i) => {
          const a = ((-90 + i * 60) * Math.PI) / 180;
          const x = 50 + 38 * Math.cos(a);
          const y = 50 + 38 * Math.sin(a);
          const isDragging = drag?.id === f;
          return (
            <div
              key={i}
              data-slot={i}
              onClick={(e) => {
                if (e.target instanceof HTMLElement && e.target.closest('[data-gear]')) return;
                if (selected && !busy) place(selected, i);
              }}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn('absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full', selected && !busy && 'pulse-ring text-ember-300')}
            >
              <span className={cn('absolute inset-1 rounded-full border-2 border-dashed transition', f ? 'border-ember-400/60 bg-night-900/70' : 'border-parchment-dim/40 bg-night-950/60')} />
              {f && (
                <span
                  data-gear
                  onPointerDown={(e) => startDrag(e, f)}
                  className={cn('relative flex cursor-grab touch-none select-none items-center justify-center', busy && 'pointer-events-none', isDragging && 'opacity-30', !isDragging && selected === f && 'rounded-full ring-4 ring-ember-400/60')}
                >
                  <FireOrb color={FIRES[f].color} lit size={lit ? 44 : 34} />
                  {!lit && <span className="absolute top-full mt-0.5 whitespace-nowrap text-[10px] text-parchment-dim">{FIRES[f].short}</span>}
                </span>
              )}
            </div>
          );
        })}
        <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ember-500/50 bg-night-950/70">
          {solved ? (
            <span className="anim-pop">
              <FireOrb color={FIRES.rebirth.color} lit size={60} />
            </span>
          ) : lit ? (
            <span className="anim-flicker text-ember-200">
              <Icon name="sparkle" size={36} />
            </span>
          ) : (
            <span className="text-center text-[10px] uppercase tracking-wider text-parchment-dim">сьомий</span>
          )}
        </div>
      </div>

      <div className="flex min-h-[64px] flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-ember-500/30 bg-night-900/50 p-2">
        {tray.length === 0 ? (
          <span className="text-sm text-parchment-dim">{bonus || 'Усі вогні на місці'}</span>
        ) : (
          tray.map((f) => (
            <button
              key={f}
              type="button"
              onPointerDown={(e) => startDrag(e, f)}
              className={cn('flex touch-none select-none items-center gap-1 rounded-full border px-2 py-1 text-xs transition', busy && 'opacity-70', drag?.id === f && 'opacity-30', selected === f ? 'border-ember-400 bg-ember-500/20' : 'border-ember-500/30 bg-night-900/70 hover:border-ember-400/60')}
            >
              <FireOrb color={FIRES[f].color} lit size={26} />
              {FIRES[f].short}
            </button>
          ))
        )}
      </div>

      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg tone={lit ? 'good' : 'info'}>{msg}</Msg>
        {!lit && (
          <Button icon="flame" onClick={ignite} disabled={busy}>
            Запалати
          </Button>
        )}
      </div>
      {lit && !solved && (
        <div className="grid grid-cols-2 gap-2">
          {SEVENTH.map((n) => (
            <Button key={n} variant="ghost" onClick={() => name(n)}>
              {n}
            </Button>
          ))}
        </div>
      )}
      {drag && (
        <div className="pointer-events-none fixed z-[100] opacity-95" style={{ left: drag.x - 24, top: drag.y - 24, filter: 'drop-shadow(0 0 14px rgba(233,162,59,.8))' }}>
          <FireOrb color={FIRES[drag.id].color} lit size={48} />
        </div>
      )}
      {solved && <Solved text="Вогонь відродження народився!" onDone={onSolve} doneText="Увійти до Брами" />}
    </div>
  );
}

// ───────────────────────── ліхтарі площі
export function LanternsPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as LanternsConfig;
  const [lit, setLit] = useState<number[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const [msg, setMsg] = useState('Запали ліхтарі так, щоб слова склали напис із ратуші.');
  const solved = lit.length === cfg.lanterns.length;

  const light = (order: number, idx: number) => {
    if (solved || lit.includes(order)) return;
    if (order === lit.length + 1) {
      audio.sfx('pick');
      setLit((l) => [...l, order]);
      setMsg(cfg.sentence.split(' ').slice(0, lit.length + 1).join(' ') + '…');
      if (lit.length + 1 === cfg.lanterns.length) audio.sfx('fire');
    } else {
      audio.sfx('fail');
      setBad(idx);
      setMsg(lit.length === 0 ? 'Полум’я не тримається. Почніть із першого слова напису.' : 'Це слово не йде наступним. Яким має бути продовження?');
      window.setTimeout(() => setBad(null), 500);
    }
  };

  return (
    <div className="relative">
      <div className="relative h-64 overflow-hidden rounded-xl border border-ember-500/30 sm:h-72" style={{ background: 'linear-gradient(180deg,#070d18 0%,#0c1626 60%,#13233a 100%)' }}>
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-night-950 to-transparent" />
        {cfg.lanterns.map((l, i) => {
          const isLit = lit.includes(l.order);
          return (
            <button
              key={i}
              type="button"
              onClick={() => light(l.order, i)}
              style={{ left: `${l.x}%`, top: `${l.y}%` }}
              className={cn('absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-1 outline-none', bad === i && 'anim-shake')}
              aria-label={`Ліхтар: ${l.word}`}
            >
              <span
                className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-full border transition',
                  isLit ? 'border-ember-300 bg-ember-400/20 text-ember-100 shadow-[0_0_28px_rgba(244,188,85,.8)]' : 'anim-lantern-flicker border-parchment-dim/40 bg-night-900/70 text-parchment-dim',
                )}
              >
                <Icon name="lantern" size={26} />
              </span>
              <span className={cn('rounded-full px-2 py-0.5 text-xs', isLit ? 'bg-ember-400/20 text-ember-100' : 'bg-night-950/70 text-parchment')}>{l.word}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg tone={solved ? 'good' : 'info'}>{solved ? `«${cfg.sentence}»` : msg}</Msg>
        <Counter value={lit.length} total={cfg.lanterns.length} label="Запалено" />
      </div>
      {solved && <Solved text="Площа світиться!" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── таємна кімната
export function SecretRoom({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as RewardConfig;
  useEffect(() => {
    audio.sfx('door');
  }, []);
  const items = task.rewardItems ?? [];
  return (
    <div className="anim-fade-in fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-night-950/85 p-3 backdrop-blur-sm sm:p-6">
      <img src={IMAGES.secret} alt="" className="anim-fade-in absolute inset-0 h-full w-full object-cover opacity-60" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/40 to-night-950/70" />
      <div className="panel anim-rise relative w-full max-w-xl overflow-hidden p-6 text-center sm:p-8">
        <div className="text-xs uppercase tracking-[.35em] text-skyblue">Таємне місце відкрито</div>
        <h3 className="font-display mt-2 text-3xl font-semibold text-ember-200 sm:text-4xl">{cfg.title}</h3>
        <div className="divider my-4" />
        <p className="mx-auto max-w-md text-parchment-dim leading-relaxed">{cfg.text}</p>
        {items.length > 0 && (
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {items.map((it) => (
              <div key={it} className="card flex items-center gap-3 p-2 pr-4 text-left">
                <ItemBadge item={it} size={44} />
                <div>
                  <div className="text-sm font-semibold text-parchment">{ITEMS[it].name}</div>
                  <div className="text-xs text-parchment-dim">{ITEMS[it].usedIn ? `Потрібно: ${ITEMS[it].usedIn}` : ITEM_EXTRA[it]}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        <Button className="mt-6" icon="check" onClick={onSolve}>
          Забрати знахідку
        </Button>
      </div>
    </div>
  );
}

const ITEM_EXTRA: Record<string, string> = {
  wish_star: 'Зберігає бажання',
  seed: 'Для Брами',
};
