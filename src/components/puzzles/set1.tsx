import { useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { IMAGES } from '../../assets/images';
import { LOCATIONS } from '../../game/data/locations';
import { audio } from '../../game/audio';
import type { CipherConfig, ClockConfig, HiddenConfig, SequenceConfig } from '../../game/types';
import { Icon } from '../Icons';
import { Button } from '../ui';
import { Counter, Msg, Solved, shuffle, type PuzzleProps } from './common';

const ALPHA = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';

// ───────────────────────── пошук прихованих предметів
export function HiddenObjects({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as HiddenConfig;
  const img = IMAGES[LOCATIONS[task.loc].image];
  const [found, setFound] = useState<number[]>([]);
  const [hint, setHint] = useState<number | null>(null);
  const hints = useRef(2);
  const solved = found.length === cfg.items.length;

  const useHint = () => {
    if (hints.current <= 0 || solved) return;
    const next = cfg.items.findIndex((_, i) => !found.includes(i));
    if (next < 0) return;
    hints.current -= 1;
    setHint(next);
    audio.sfx('tick');
    window.setTimeout(() => setHint(null), 2400);
  };

  return (
    <div className="relative">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-ember-500/30 bg-night-950">
        <img
          src={img}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: 'brightness(.72) saturate(.85)' }}
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950/50 via-transparent to-night-950/30" />
        {cfg.items.map((it, i) => {
          const isFound = found.includes(i);
          const isHint = hint === i;
          return (
            <button
              key={i}
              type="button"
              aria-label={isFound ? it.label : 'Прихований предмет'}
              style={{ left: `${it.x}%`, top: `${it.y}%` }}
              className={cn('absolute -translate-x-1/2 -translate-y-1/2 outline-none', isFound ? 'cursor-default' : 'cursor-pointer')}
              onClick={() => {
                if (isFound) return;
                audio.sfx('pick');
                setFound((f) => [...f, i]);
              }}
            >
              <span
                className={cn(
                  'relative flex items-center justify-center rounded-full transition',
                  isFound
                    ? 'anim-pop h-11 w-11 bg-ember-400/30 text-ember-100 ring-2 ring-ember-300'
                    : 'camo h-9 w-9 text-ember-100 hover:scale-110',
                )}
              >
                <Icon name={it.icon} size={22} />
                {isHint && <span className="pulse-ring absolute inset-0 rounded-full text-ember-300" />}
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
        <Counter value={found.length} total={cfg.items.length} />
        <Button size="sm" variant="ghost" icon="hint" onClick={useHint} disabled={hints.current <= 0}>
          Підказка ({hints.current})
        </Button>
      </div>
      {solved && <Solved onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── відновлення послідовності
export function SequencePuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as SequenceConfig;
  const isCorrect = (o: number[]) => o.every((idx, pos) => cfg.items[idx].order === pos + 1);
  const [order, setOrder] = useState<number[]>(() => {
    let o = shuffle(cfg.items.map((_, i) => i));
    for (let k = 0; k < 12 && isCorrect(o); k++) o = shuffle(o);
    return o;
  });
  const [sel, setSel] = useState<number | null>(null);
  const [shake, setShake] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [solved, setSolved] = useState(false);

  const swap = (a: number, b: number) => {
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
    if (isCorrect(order)) setSolved(true);
    else {
      setShake(true);
      setAttempts((a) => a + 1);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="relative">
      <p className="mb-2 text-xs uppercase tracking-[.25em] text-ember-300/80">
        Натисни два рядки, щоб поміняти їх місцями, або стрілки
      </p>
      <ol className={cn('flex flex-col gap-2', shake && 'anim-shake')}>
        {order.map((idx, pos) => (
          <li
            key={idx}
            onClick={() => click(pos)}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition',
              sel === pos
                ? 'border-ember-400 bg-ember-500/15 shadow-[0_0_18px_rgba(233,162,59,.35)]'
                : 'border-ember-500/20 bg-night-900/70 hover:border-ember-500/50',
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night-950/70 text-xs text-ember-300 tabnum">
              {pos + 1}
            </span>
            <span className="flex-1 text-parchment">{cfg.items[idx].text}</span>
            <span className="flex flex-col gap-0.5" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                aria-label="Вище"
                disabled={pos === 0}
                className="rounded p-0.5 text-parchment-dim hover:text-ember-300 disabled:opacity-30"
                onClick={() => swap(pos, pos - 1)}
              >
                <Icon name="arrowUp" size={16} />
              </button>
              <button
                type="button"
                aria-label="Нижче"
                disabled={pos === order.length - 1}
                className="rounded p-0.5 text-parchment-dim hover:text-ember-300 disabled:opacity-30"
                onClick={() => swap(pos, pos + 1)}
              >
                <Icon name="arrowDown" size={16} />
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg tone={attempts ? 'info' : 'info'}>{cfg.hint}</Msg>
        <Button icon="check" onClick={check} disabled={solved}>
          Перевірити
        </Button>
      </div>
      {solved && <Solved onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── годинник
export function ClockPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as ClockConfig;
  const [total, setTotal] = useState(0);
  const [pm, setPm] = useState(false);
  const [solved, setSolved] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [shake, setShake] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const h = Math.floor(total / 60) % 12;
  const m = total % 60;
  const hourAngle = h * 30 + m * 0.5;
  const minAngle = m * 6;

  const setFromPointer = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    let ang = (Math.atan2(y, x) * 180) / Math.PI + 90;
    if (ang < 0) ang += 360;
    const mm = Math.round(ang / 6) % 60;
    setTotal(h * 60 + mm);
  };

  const check = () => {
    const hour12 = h === 0 ? 12 : h;
    const hh = pm ? (hour12 === 12 ? 12 : hour12 + 12) : hour12 === 12 ? 0 : hour12;
    if (hh === cfg.h && m === cfg.m) setSolved(true);
    else {
      setWrong((w) => w + 1);
      setShake(true);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const display = `${String(h === 0 ? 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  return (
    <div className={cn('relative flex flex-col items-center gap-3', shake && 'anim-shake')}>
      <svg
        ref={svgRef}
        viewBox="0 0 260 260"
        width="240"
        height="240"
        className="touch-none select-none"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as Element).setPointerCapture(e.pointerId);
          setFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && setFromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <defs>
          <radialGradient id="clockface" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#f3e9d2" />
            <stop offset="1" stopColor="#b9a57a" />
          </radialGradient>
        </defs>
        <circle cx="130" cy="130" r="124" fill="#2a1a0a" stroke="#e9a23b" strokeWidth="3" />
        <circle cx="130" cy="130" r="112" fill="url(#clockface)" />
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i * 6 * Math.PI) / 180;
          const r1 = i % 5 === 0 ? 95 : 102;
          return (
            <line
              key={i}
              x1={130 + Math.sin(a) * r1}
              y1={130 - Math.cos(a) * r1}
              x2={130 + Math.sin(a) * 106}
              y2={130 - Math.cos(a) * 106}
              stroke="#2a1a0a"
              strokeWidth={i % 5 === 0 ? 2.5 : 1}
            />
          );
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * 30 * Math.PI) / 180;
          return (
            <text
              key={i}
              x={130 + Math.sin(a) * 80}
              y={130 - Math.cos(a) * 80 + 6}
              textAnchor="middle"
              fontSize="17"
              fontFamily="Georgia, serif"
              fill="#2a1a0a"
            >
              {i + 1}
            </text>
          );
        })}
        <line x1="130" y1="130" x2="130" y2="72" stroke="#1c1205" strokeWidth="7" strokeLinecap="round" transform={`rotate(${hourAngle} 130 130)`} />
        <line x1="130" y1="130" x2="130" y2="48" stroke="#1c1205" strokeWidth="4" strokeLinecap="round" transform={`rotate(${minAngle} 130 130)`} />
        <circle cx="130" cy="130" r="6" fill="#e9a23b" />
      </svg>

      <div className="flex items-center gap-3">
        <span className="font-display text-4xl text-ember-200 tabnum">{display}</span>
        <button
          type="button"
          onClick={() => {
            audio.sfx('tick');
            setPm((p) => !p);
          }}
          className={cn('btn px-3 py-1.5 text-sm', pm ? 'btn-primary' : 'btn-ghost')}
        >
          {pm ? 'після полудня' : 'до полудня'}
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => setTotal((t) => (t + 720 - 60) % 720)}>−1 год</Button>
        <Button variant="ghost" size="sm" onClick={() => setTotal((t) => (t + 60) % 720)}>+1 год</Button>
        <Button variant="ghost" size="sm" onClick={() => setTotal((t) => (t + 720 - 1) % 720)}>−1 хв</Button>
        <Button variant="ghost" size="sm" onClick={() => setTotal((t) => (t + 1) % 720)}>+1 хв</Button>
      </div>
      <Msg>{wrong >= 1 ? `Підказка: ${cfg.riddle}` : 'Тягни хвилинну стрілку по циферблату. Години — кнопками.'}</Msg>
      <Button icon="check" onClick={check} disabled={solved}>
        Встановити час
      </Button>
      {solved && <Solved text="Час пішов!" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── дешифрування
function shiftText(text: string, k: number) {
  const n = ALPHA.length;
  return Array.from(text)
    .map((ch) => {
      const i = ALPHA.indexOf(ch);
      return i < 0 ? ch : ALPHA[(((i + k) % n) + n) % n];
    })
    .join('');
}

export function CipherPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as CipherConfig;
  const cipher = shiftText(cfg.plain, cfg.shift);
  const [k, setK] = useState(1);
  const decoded = shiftText(cipher, -k);
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);

  const check = () => {
    if (k === cfg.shift) setSolved(true);
    else {
      setShake(true);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const Tiles = ({ text, dim }: { text: string; dim?: boolean }) => (
    <div className="flex flex-wrap justify-center gap-1">
      {Array.from(text).map((ch, i) =>
        ch === ' ' ? (
          <span key={i} className="w-3" />
        ) : (
          <span
            key={i}
            className={cn(
              'flex h-8 w-7 items-center justify-center rounded-md border text-lg font-semibold sm:h-9 sm:w-8',
              dim ? 'border-parchment-dim/25 bg-night-900/60 text-parchment-dim/70' : 'border-ember-500/40 bg-night-900/80 text-ember-200',
              /[,.]/.test(ch) && 'border-transparent',
            )}
          >
            {ch}
          </span>
        ),
      )}
    </div>
  );

  return (
    <div className={cn('relative flex flex-col gap-4', shake && 'anim-shake')}>
      <div>
        <div className="mb-1 text-xs uppercase tracking-[.25em] text-parchment-dim/70">Зашифроване послання</div>
        <Tiles text={cipher} dim />
      </div>
      <div>
        <div className="mb-1 text-xs uppercase tracking-[.25em] text-ember-300/80">Твій зсув: {k}</div>
        <div key={k} className="anim-fade-in">
          <Tiles text={decoded} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Icon name="arrowLeft" size={16} className="text-parchment-dim" />
        <input
          type="range"
          min={1}
          max={ALPHA.length - 1}
          value={k}
          onChange={(e) => setK(Number(e.target.value))}
          className="slider"
          aria-label="Зсув алфавіту"
        />
        <Icon name="arrowRight" size={16} className="text-parchment-dim" />
      </div>
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg>Підказка: перше слово — «СВІТЛО». Літери зміщено вперед на кілька позицій.</Msg>
        <Button icon="check" onClick={check} disabled={solved}>
          Перевірити
        </Button>
      </div>
      {solved && <Solved text="Послання розшифровано" onDone={onSolve} />}
    </div>
  );
}
