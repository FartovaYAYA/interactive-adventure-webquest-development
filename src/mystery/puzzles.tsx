import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../utils/cn';
import { audio } from '../game/audio';
import { Icon } from '../components/Icons';
import { Button } from '../components/ui';
import { Solved } from '../components/puzzles/common';
import { TRACKS, SUSPECTS, type SuspectId } from './data';

const ALPHABET = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';

function shuffledNotSorted(n: number): number[] {
  const base = Array.from({ length: n }, (_, i) => i);
  for (let tries = 0; tries < 20; tries++) {
    const a = [...base];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.some((v, i) => v !== i)) return a;
  }
  return base.reverse();
}

function Note({ children, tone = 'info' }: { children: React.ReactNode; tone?: 'info' | 'bad' | 'good' }) {
  return (
    <div className={cn('min-h-[1.5rem] text-center text-sm', tone === 'bad' ? 'text-coral' : tone === 'good' ? 'text-moss' : 'text-parchment-dim')}>
      {children}
    </div>
  );
}

// ───────────────────────── пошук предметів на зображенні
export function HiddenScene({
  image,
  filter,
  items,
  found,
  onFind,
  onHint,
  onDone,
}: {
  image: string;
  filter: string;
  items: { clue: string; x: number; y: number; label: string; icon: string }[];
  found: string[];
  onFind: (clue: string) => void;
  onHint: () => void;
  onDone: () => void;
}) {
  const [hint, setHint] = useState<string | null>(null);
  const left = items.filter((i) => !found.includes(i.clue));
  const solved = left.length === 0;
  const showHint = () => {
    if (!left.length) return;
    onHint();
    audio.sfx('tick');
    setHint(left[0].clue);
    window.setTimeout(() => setHint(null), 2400);
  };
  return (
    <div className="relative">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-ember-500/30 bg-night-950">
        <img src={image} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ filter }} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950/50 via-transparent to-night-950/30" />
        {items.map((it) => {
          const isFound = found.includes(it.clue);
          return (
            <button
              key={it.clue}
              type="button"
              aria-label={isFound ? it.label : 'Прихований слід'}
              style={{ left: `${it.x}%`, top: `${it.y}%` }}
              className={cn('absolute -translate-x-1/2 -translate-y-1/2 outline-none', isFound ? 'cursor-default' : 'cursor-pointer')}
              onClick={() => {
                if (isFound) return;
                audio.sfx('pick');
                onFind(it.clue);
              }}
            >
              <span
                className={cn(
                  'relative flex items-center justify-center rounded-full transition',
                  isFound ? 'anim-pop h-11 w-11 bg-ember-400/30 text-ember-200 ring-2 ring-ember-300' : 'camo h-9 w-9 text-ember-200 hover:scale-110',
                )}
              >
                <Icon name={it.icon} size={22} />
                {hint === it.clue && <span className="pulse-ring absolute inset-0 rounded-full text-ember-300" />}
              </span>
              {isFound && (
                <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-night-950/85 px-2 py-0.5 text-xs text-ember-200">
                  {it.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-sm text-parchment-dim">
          Знайдено: <b className="tabnum text-ember-200">{items.length - left.length} / {items.length}</b>
        </span>
        <Button size="sm" variant="ghost" icon="hint" onClick={showHint} disabled={solved}>
          Підказка
        </Button>
      </div>
      {solved && <Solved text="Усі сліди знайдено" onDone={onDone} />}
    </div>
  );
}

// ───────────────────────── порядок (лист, хроніка)
export function OrderPuzzle({
  items,
  hint,
  doneText,
  onSolve,
  prefix,
}: {
  items: string[];
  hint: string;
  doneText: string;
  onSolve: () => void;
  prefix?: React.ReactNode;
}) {
  const [order, setOrder] = useState<number[]>(() => shuffledNotSorted(items.length));
  const [sel, setSel] = useState<number | null>(null);
  const [shake, setShake] = useState(false);
  const [solved, setSolved] = useState(false);
  const swap = (a: number, b: number) => {
    if (a < 0 || b < 0 || a >= order.length || b >= order.length) return;
    setOrder((o) => {
      const n = [...o];
      [n[a], n[b]] = [n[b], n[a]];
      return n;
    });
    audio.sfx('tick');
  };
  const click = (pos: number) => {
    if (solved) return;
    if (sel === null) setSel(pos);
    else if (sel === pos) setSel(null);
    else {
      swap(sel, pos);
      setSel(null);
    }
  };
  const check = () => {
    if (order.every((v, i) => v === i)) setSolved(true);
    else {
      setShake(true);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className="relative">
      {prefix}
      <p className="mb-2 text-xs uppercase tracking-[.25em] text-ember-300/80">Натисни два рядки, щоб поміняти їх місцями, або скористайся стрілками</p>
      <ol className={cn('flex flex-col gap-2', shake && 'anim-shake')}>
        {order.map((idx, pos) => (
          <li
            key={idx}
            onClick={() => click(pos)}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition',
              sel === pos ? 'border-ember-400 bg-ember-500/15 shadow-[0_0_18px_rgba(233,162,59,.35)]' : 'border-ember-500/20 bg-night-900/70 hover:border-ember-500/50',
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night-950/70 text-xs text-ember-300 tabnum">{pos + 1}</span>
            <span className="flex-1 text-sm text-parchment sm:text-base">{items[idx]}</span>
            <span className="flex flex-col gap-0.5" onClick={(e) => e.stopPropagation()}>
              <button type="button" aria-label="Вище" disabled={pos === 0} className="rounded p-0.5 text-parchment-dim hover:text-ember-300 disabled:opacity-30" onClick={() => swap(pos, pos - 1)}>
                <Icon name="arrowUp" size={16} />
              </button>
              <button type="button" aria-label="Нижче" disabled={pos === order.length - 1} className="rounded p-0.5 text-parchment-dim hover:text-ember-300 disabled:opacity-30" onClick={() => swap(pos, pos + 1)}>
                <Icon name="arrowDown" size={16} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Note>{hint}</Note>
        <Button icon="check" onClick={check} disabled={solved}>
          Перевірити
        </Button>
      </div>
      {solved && <Solved text={doneText} onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── годинник шафи
export function ClockCabinet({ onSolve }: { onSolve: () => void }) {
  const [h, setH] = useState(7);
  const [m, setM] = useState(25);
  const [wrong, setWrong] = useState(0);
  const [shake, setShake] = useState(false);
  const [solved, setSolved] = useState(false);
  const hourA = (h % 12) * 30 + m * 0.5;
  const minA = m * 6;
  const check = () => {
    if (h % 12 === 0 && m === 0) setSolved(true);
    else {
      setWrong((w) => w + 1);
      setShake(true);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className={cn('relative flex flex-col items-center gap-3', shake && 'anim-shake')}>
      <svg viewBox="0 0 260 260" width="220" height="220" aria-label="Циферблат шафи">
        <defs>
          <radialGradient id="mclock" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#f3e9d2" />
            <stop offset="1" stopColor="#b9a57a" />
          </radialGradient>
        </defs>
        <circle cx="130" cy="130" r="124" fill="#2a1a0a" stroke="#e9a23b" strokeWidth="3" />
        <circle cx="130" cy="130" r="112" fill="url(#mclock)" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * 30 * Math.PI) / 180;
          return (
            <text key={i} x={130 + Math.sin(a) * 82} y={130 - Math.cos(a) * 82 + 6} textAnchor="middle" fontSize="18" fontFamily="Georgia, serif" fill="#2a1a0a">
              {i + 1}
            </text>
          );
        })}
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i * 6 * Math.PI) / 180;
          const r1 = i % 5 === 0 ? 98 : 103;
          return <line key={i} x1={130 + Math.sin(a) * r1} y1={130 - Math.cos(a) * r1} x2={130 + Math.sin(a) * 107} y2={130 - Math.cos(a) * 107} stroke="#2a1a0a" strokeWidth={i % 5 === 0 ? 2.5 : 1} />;
        })}
        <line x1="130" y1="130" x2="130" y2="74" stroke="#1c1205" strokeWidth="7" strokeLinecap="round" transform={`rotate(${hourA} 130 130)`} />
        <line x1="130" y1="130" x2="130" y2="46" stroke="#1c1205" strokeWidth="4" strokeLinecap="round" transform={`rotate(${minA} 130 130)`} />
        <circle cx="130" cy="130" r="6" fill="#e9a23b" />
      </svg>
      <div className="w-full max-w-xs space-y-3">
        <label className="block text-sm text-parchment-dim">
          <span className="flex justify-between"><span>Годинна стрілка</span><b className="tabnum text-ember-200">{h === 0 ? 12 : h}</b></span>
          <input type="range" min={0} max={11} value={h} onChange={(e) => { setH(Number(e.target.value)); audio.sfx('tick'); }} className="slider" />
        </label>
        <label className="block text-sm text-parchment-dim">
          <span className="flex justify-between"><span>Хвилинна стрілка</span><b className="tabnum text-ember-200">{String(m).padStart(2, '0')}</b></span>
          <input type="range" min={0} max={59} value={m} onChange={(e) => { setM(Number(e.target.value)); audio.sfx('tick'); }} className="slider" />
        </label>
      </div>
      <Note tone={wrong ? 'bad' : 'info'}>{wrong ? 'Шафа не реагує. Згадай слова листа: обидві стрілки дивляться вгору.' : 'Поставте стрілки так, як вимагає механізм.'}</Note>
      <Button icon="gear" onClick={check} disabled={solved}>Повернути стрілки</Button>
      {solved && <Solved text="Шафа відчиняється!" onDone={onSolve} doneText="Зазирнути всередину" />}
    </div>
  );
}

// ───────────────────────── сейф
export function SafePuzzle({ code, onSolve }: { code: string; onSolve: () => void }) {
  const [val, setVal] = useState('');
  const [wrong, setWrong] = useState(false);
  const [solved, setSolved] = useState(false);
  const press = (d: string) => {
    if (solved || val.length >= code.length) return;
    audio.sfx('tick');
    setVal((v) => v + d);
  };
  const enter = () => {
    if (val === code) setSolved(true);
    else {
      setWrong(true);
      audio.sfx('fail');
      window.setTimeout(() => {
        setWrong(false);
        setVal('');
      }, 600);
    }
  };
  return (
    <div className="relative flex flex-col items-center gap-3">
      <p className="font-display text-center text-lg italic text-ember-200">З листа: «код — день і місяць, коли починається Новий рік» (ДДММ).</p>
      <div className={cn('flex gap-2', wrong && 'anim-shake')}>
        {Array.from({ length: code.length }, (_, i) => (
          <span key={i} className={cn('flex h-14 w-12 items-center justify-center rounded-xl border bg-night-950/70 font-display text-3xl', wrong ? 'border-coral/60 text-coral' : 'border-ember-500/40 text-ember-200')}>
            {val[i] ?? ''}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => press(d)} className="btn btn-ghost h-12 w-14 text-xl">{d}</button>
        ))}
        <button type="button" aria-label="Стерти" onClick={() => setVal((v) => v.slice(0, -1))} className="btn btn-ghost h-12 w-14"><Icon name="arrowLeft" /></button>
        <button type="button" onClick={() => press('0')} className="btn btn-ghost h-12 w-14 text-xl">0</button>
        <button type="button" aria-label="Підтвердити" onClick={enter} disabled={val.length < code.length} className="btn btn-primary h-12 w-14"><Icon name="check" /></button>
      </div>
      {solved && <Solved text="Сейф відчинено" onDone={onSolve} doneText="Взяти ключ" />}
    </div>
  );
}

// ───────────────────────── сліди
export function TracksPuzzle({ onSolve }: { onSolve: () => void }) {
  const owners: SuspectId[] = ['oriana', 'teo', 'severin'];
  const [pick, setPick] = useState<Record<string, SuspectId | undefined>>({});
  const [shake, setShake] = useState(false);
  const [solved, setSolved] = useState(false);
  const [msg, setMsg] = useState('Зістав кожен набір слідів із господарем.');
  const check = () => {
    const vals = Object.values(pick);
    if (vals.length < TRACKS.length) {
      setMsg('Спершу призначте власника кожному набору слідів.');
      audio.sfx('fail');
      return;
    }
    if (TRACKS.every((t) => pick[t.id] === t.owner)) setSolved(true);
    else {
      setShake(true);
      setMsg('Не збігається. Перечитайте опис: хто що носить і де працює?');
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className={cn('relative', shake && 'anim-shake')}>
      <div className="grid gap-3">
        {TRACKS.map((t) => (
          <div key={t.id} className="card p-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ember-500/40 font-display text-lg text-ember-200">{t.id}</span>
              <p className="text-sm leading-snug text-parchment">{t.text}</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {owners.map((o) => {
                const taken = Object.entries(pick).some(([k, v]) => v === o && k !== t.id);
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={taken || solved}
                    onClick={() => { setPick((p) => ({ ...p, [t.id]: p[t.id] === o ? undefined : o })); audio.sfx('click'); }}
                    className={cn('btn px-3 py-1.5 text-sm', pick[t.id] === o ? 'btn-primary' : 'btn-ghost')}
                  >
                    {SUSPECTS[o].name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Note>{msg}</Note>
        <Button icon="check" onClick={check} disabled={solved}>Перевірити</Button>
      </div>
      {solved && <Solved text="Сліди розпізнано" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── шифр сигналу
export function SignalPuzzle({ numbers, answer, onSolve }: { numbers: number[]; answer: string; onSolve: () => void }) {
  const [vals, setVals] = useState<string[]>(() => numbers.map(() => ''));
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const check = () => {
    if (vals.join('') === answer) setSolved(true);
    else {
      setShake(true);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className="relative flex flex-col items-center gap-4">
      <div className="flex items-center gap-2 text-ember-200">
        <span className="anim-lantern-flicker flex h-10 w-10 items-center justify-center rounded-full border border-ember-400/60 bg-ember-400/20"><Icon name="lantern" size={22} /></span>
        <span className="text-sm text-parchment-dim">Мигання у вежі о 23:58, записане Зореславою</span>
      </div>
      <div className={cn('flex gap-3', shake && 'anim-shake')}>
        {numbers.map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="font-display text-2xl text-ember-200 tabnum">{n}</span>
            <input
              ref={(el) => { refs.current[i] = el; }}
              className="input h-14 w-12 px-0 text-center font-display text-3xl uppercase"
              maxLength={1}
              value={vals[i]}
              aria-label={`Літера ${i + 1}`}
              onChange={(e) => {
                const v = e.target.value.toUpperCase().slice(-1);
                setVals((a) => a.map((x, j) => (j === i ? v : x)));
                if (v && refs.current[i + 1]) refs.current[i + 1]?.focus();
              }}
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
        {ALPHABET.split('').map((ch, i) => (
          <span key={ch} className="flex flex-col items-center rounded-md border border-ember-500/20 bg-night-900/70 px-1 py-0.5 text-xs">
            <span className="text-ember-200">{ch}</span>
            <span className="text-parchment-dim tabnum">{i + 1}</span>
          </span>
        ))}
      </div>
      <Note>Кожна цифра — номер літери в українському алфавіті (А — 1, Б — 2 …).</Note>
      <Button icon="check" onClick={check} disabled={solved}>Розшифрувати</Button>
      {solved && <Solved text="Слово розшифровано" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── послідовність вогнів
const PAD_COLORS = ['#f4bc55', '#6fb3e8', '#7fcf9a', '#e07a6a'];
export function SimonPuzzle({ onSolve }: { onSolve: () => void }) {
  const seq = useMemo(() => Array.from({ length: 5 }, () => Math.floor(Math.random() * 4)), []);
  const [phase, setPhase] = useState<'idle' | 'show' | 'input'>('idle');
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const play = () => {
    clear();
    setPhase('show');
    setPos(0);
    seq.forEach((p, i) => {
      timers.current.push(window.setTimeout(() => { setLit(p); audio.sfx('pick'); }, 500 + i * 800));
      timers.current.push(window.setTimeout(() => setLit(null), 500 + i * 800 + 520));
    });
    timers.current.push(window.setTimeout(() => setPhase('input'), 500 + seq.length * 800));
  };
  const tap = (p: number) => {
    if (phase !== 'input' || solved) return;
    setLit(p);
    window.setTimeout(() => setLit(null), 220);
    if (seq[pos] === p) {
      audio.sfx('tick');
      if (pos + 1 === seq.length) {
        setSolved(true);
      } else setPos(pos + 1);
    } else {
      audio.sfx('fail');
      setShake(true);
      setPhase('idle');
      setPos(0);
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className="relative flex flex-col items-center gap-4">
      <p className="text-center text-sm text-parchment-dim">Дзеркальні колони загоряються в певному порядку. Запам’ятай і повтори цю послідовність.</p>
      <div className={cn('grid grid-cols-2 gap-3', shake && 'anim-shake')}>
        {PAD_COLORS.map((c, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Колона ${i + 1}`}
            onClick={() => tap(i)}
            className="h-24 w-24 rounded-2xl border-2 transition sm:h-28 sm:w-28"
            style={{
              background: lit === i ? c : `${c}33`,
              borderColor: c,
              boxShadow: lit === i ? `0 0 34px ${c}` : 'none',
              transform: lit === i ? 'scale(1.06)' : 'none',
            }}
          />
        ))}
      </div>
      <div className="flex gap-1.5">
        {seq.map((_, i) => (
          <span key={i} className={cn('h-2.5 w-2.5 rounded-full', i < pos || solved ? 'bg-ember-400' : 'bg-parchment-dim/30')} />
        ))}
      </div>
      <Note>{phase === 'idle' ? 'Натисни «Показати», потім повтори.' : phase === 'show' ? 'Дивись уважно…' : 'Твоя черга!'}</Note>
      <Button icon="sparkle" onClick={play} disabled={phase === 'show' || solved}>{phase === 'idle' ? 'Показати послідовність' : 'Показати ще раз'}</Button>
      {solved && <Solved text="Хід відкрито!" onDone={onSolve} />}
    </div>
  );
}
