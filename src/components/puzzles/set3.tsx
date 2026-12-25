import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { audio } from '../../game/audio';
import type { ConstellationConfig, GearsConfig, PipesConfig, TelescopeConfig } from '../../game/types';
import { Icon } from '../Icons';
import { Button } from '../ui';
import { Counter, Msg, Solved, type PuzzleProps } from './common';

// ───────────────────────── шестерні (перетягування)
const SIZES = [44, 36, 29, 23, 19];

function GearSvg({ r, spinning, reverse }: { r: number; spinning?: boolean; reverse?: boolean }) {
  const teeth = Math.max(8, Math.round(r / 4));
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i * Math.PI) / teeth;
    const rr = i % 2 === 0 ? r : r * 0.8;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  const size = r * 2 + 10;
  return (
    <svg
      viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
      width={size}
      height={size}
      className={spinning ? (reverse ? 'anim-spin-rev' : 'anim-spin') : ''}
      style={{ animationDuration: `${(r / 10).toFixed(2)}s` }}
      aria-hidden="true"
    >
      <polygon points={pts.join(' ')} fill="#cf9a3f" stroke="#7a5a1e" strokeWidth="2" strokeLinejoin="round" />
      <circle r={r * 0.62} fill="none" stroke="#7a5a1e" strokeWidth="2" opacity=".55" />
      <circle r={r * 0.26} fill="#13233a" stroke="#7a5a1e" strokeWidth="2" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={Math.cos(a) * r * 0.3}
            y1={Math.sin(a) * r * 0.3}
            x2={Math.cos(a) * r * 0.58}
            y2={Math.sin(a) * r * 0.58}
            stroke="#7a5a1e"
            strokeWidth="3"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

export function GearsPuzzle({ task, onSolve }: PuzzleProps) {
  const count = (task.config as GearsConfig).count;
  const sizes = SIZES.slice(0, count);
  const pegX = (i: number) => 24 + i * (54 / Math.max(1, count - 1));
  const [placed, setPlaced] = useState<(number | null)[]>(() => Array<number | null>(count).fill(null));
  const [selected, setSelected] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ id: number; x: number; y: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [shake, setShake] = useState(false);
  const [solved, setSolved] = useState(false);
  const [msg, setMsg] = useState('Перетягни шестерні на вали — або натисни шестерню, а потім вал.');
  const startDrag = (e: React.PointerEvent, id: number) => {
    if (running || solved) return;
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
      const slot = el?.closest('[data-peg]')?.getAttribute('data-peg');
      if (slot === null || slot === undefined) return;
      place(id, Number(slot));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const place = (gear: number, peg: number) => {
    setPlaced((p) => {
      const n = p.slice();
      const src = n.findIndex((x) => x === gear);
      const occupant = n[peg];
      if (src !== -1) n[src] = null;
      n[peg] = gear;
      if (occupant !== undefined && occupant !== null && occupant !== gear) {
        if (src !== -1) n[src] = occupant;
      }
      return n;
    });
    setSelected(null);
    audio.sfx('pick');
  };

  const run = () => {
    if (placed.some((g) => g === null)) {
      setMsg('Спершу розстав усі шестерні.');
      audio.sfx('fail');
      return;
    }
    if (placed.every((g, i) => g === i)) {
      setRunning(true);
      audio.sfx('open');
      window.setTimeout(() => setSolved(true), 1500);
    } else {
      setShake(true);
      setMsg('Шестерні не зчіплюються: більша має стояти ближче до двигуна.');
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const inTray = sizes.map((_, i) => i).filter((i) => !placed.includes(i));
  const busy = running || solved;

  return (
    <div className={cn('relative', shake && 'anim-shake')}>
      <div className="relative h-52 overflow-hidden rounded-xl border border-ember-500/30 bg-gradient-to-b from-night-800 to-night-950">
        <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 bg-gradient-to-b from-[#5b3514] to-[#2d1a0a]" />
        <div className="absolute left-2 top-1/2 -translate-y-1/2">
          <GearSvg r={30} spinning={running} />
        </div>
        <div className="absolute left-3 top-3 flex items-center gap-1 text-[11px] uppercase tracking-wider text-ember-300">
          <Icon name="flame" size={14} /> двигун
        </div>
        {sizes.map((_, peg) => {
          const g = placed[peg];
          const isDragging = drag?.id === g;
          return (
            <div
              key={peg}
              data-peg={peg}
              onClick={(e) => {
                if (e.target instanceof HTMLElement && e.target.closest('[data-gear]')) return;
                if (selected !== null && !busy) place(selected, peg);
              }}
              style={{ left: `${pegX(peg)}%`, top: '50%' }}
              className={cn(
                'absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full',
                selected !== null && !busy && 'pulse-ring text-ember-300',
              )}
            >
              <span className="absolute inset-0 rounded-full border-2 border-dashed border-ember-300/40" />
              {g !== null && (
                <span
                  data-gear
                  onPointerDown={(e) => startDrag(e, g)}
                  className={cn(
                    'relative cursor-grab touch-none select-none transition',
                    busy && 'pointer-events-none',
                    isDragging && 'opacity-30',
                    !isDragging && selected === g && 'ring-4 ring-ember-400/60 rounded-full',
                  )}
                >
                  <GearSvg r={sizes[g]} spinning={running} reverse={peg % 2 === 1} />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex min-h-[96px] flex-wrap items-center justify-center gap-3 rounded-xl border border-dashed border-ember-500/30 bg-night-900/50 p-3">
        {inTray.length === 0 && <span className="text-sm text-parchment-dim">Усі шестерні на валах</span>}
        {inTray.map((g) => (
          <span
            key={g}
            role="button"
            tabIndex={0}
            onPointerDown={(e) => startDrag(e, g)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (busy) return;
                setSelected((s) => (s === g ? null : g));
                audio.sfx('click');
              }
            }}
            className={cn(
              'cursor-grab touch-none select-none rounded-full outline-none transition active:cursor-grabbing',
              busy && 'opacity-70',
              drag?.id === g && 'opacity-30',
              selected === g && 'ring-4 ring-ember-400/60',
            )}
          >
            <GearSvg r={sizes[g]} />
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg tone={running ? 'good' : 'info'}>{running ? 'Механізм працює!' : msg}</Msg>
        <Button icon="gear" onClick={run} disabled={busy}>
          Запустити механізм
        </Button>
      </div>

      {drag && (
        <div
          className="pointer-events-none fixed z-[100] opacity-95"
          style={{ left: drag.x - sizes[drag.id] - 5, top: drag.y - sizes[drag.id] - 5, filter: 'drop-shadow(0 0 14px rgba(233,162,59,.7))' }}
        >
          <GearSvg r={sizes[drag.id]} />
        </div>
      )}
      {solved && <Solved text="Механізм запущено" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── труби
const PATH: [number, number][] = [
  [0, 0], [0, 1], [1, 1], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [3, 3], [3, 2], [4, 2], [4, 3], [4, 4],
];
const N = 1, E = 2, S = 4, Wd = 8;
const OPP: Record<number, number> = { [N]: S, [S]: N, [E]: Wd, [Wd]: E };
const rot = (m: number) => ((m << 1) | (m >> 3)) & 15;

function buildPipes() {
  const masks = new Map<string, number>();
  const key = (x: number, y: number) => `${x},${y}`;
  PATH.forEach(([x, y], i) => {
    let m = masks.get(key(x, y)) ?? 0;
    const add = (nx: number, ny: number, bit: number) => {
      if (nx === PATH[i - 1]?.[0] && ny === PATH[i - 1]?.[1]) m |= bit;
    };
    if (i > 0) {
      add(x, y - 1, N);
      add(x + 1, y, E);
      add(x, y + 1, S);
      add(x - 1, y, Wd);
    }
    masks.set(key(x, y), m);
  });
  for (let i = 0; i < PATH.length - 1; i++) {
    const [x, y] = PATH[i];
    const [nx, ny] = PATH[i + 1];
    const bit = ny < y ? N : nx > x ? E : ny > y ? S : Wd;
    masks.set(key(x, y), (masks.get(key(x, y)) ?? 0) | bit);
  }
  const decoys = [N | E, N | S, E | Wd, S | E];
  const tiles = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ mask: 0, rot: 0 })));
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++) {
      const m = masks.get(key(x, y));
      tiles[y][x].mask = m ?? decoys[Math.floor(Math.random() * decoys.length)];
      tiles[y][x].rot = m !== undefined ? 1 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 4);
    }
  return tiles;
}

function poweredSet(tiles: { mask: number; rot: number }[][]) {
  const cur = (x: number, y: number) => {
    let m = tiles[y][x].mask;
    for (let i = 0; i < tiles[y][x].rot; i++) m = rot(m);
    return m;
  };
  const seen = new Set<string>();
  const q: [number, number][] = [[0, 0]];
  seen.add('0,0');
  while (q.length) {
    const [x, y] = q.shift()!;
    const m = cur(x, y);
    const dirs: [number, number, number][] = [[0, -1, N], [1, 0, E], [0, 1, S], [-1, 0, Wd]];
    for (const [dx, dy, bit] of dirs) {
      if (!(m & bit)) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= 5 || ny >= 5 || seen.has(`${nx},${ny}`)) continue;
      if (!(cur(nx, ny) & OPP[bit])) continue;
      seen.add(`${nx},${ny}`);
      q.push([nx, ny]);
    }
  }
  return seen;
}

export function PipesPuzzle({ task, onSolve }: PuzzleProps) {
  const size = (task.config as PipesConfig).size;
  const [tiles, setTiles] = useState(() => {
    let t = buildPipes();
    for (let k = 0; k < 10 && poweredSet(t).has(`${size - 1},${size - 1}`); k++) t = buildPipes();
    return t;
  });
  const [solved, setSolved] = useState(false);
  const powered = poweredSet(tiles);

  useEffect(() => {
    if (solved) return;
    if (powered.has(`${size - 1},${size - 1}`)) {
      audio.sfx('open');
      window.setTimeout(() => setSolved(true), 350);
    }
  }, [powered, size, solved]);

  const turn = (x: number, y: number) => {
    if (solved) return;
    audio.sfx('tick');
    setTiles((ts) => ts.map((row, yy) => row.map((t, xx) => (xx === x && yy === y ? { ...t, rot: (t.rot + 1) % 4 } : t))));
  };

  return (
    <div className="relative">
      <div className="grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {tiles.map((row, y) =>
          row.map((t, x) => {
            let m = t.mask;
            for (let i = 0; i < t.rot; i++) m = rot(m);
            const on = powered.has(`${x},${y}`);
            const isStart = x === 0 && y === 0;
            const isEnd = x === size - 1 && y === size - 1;
            const dirs: [number, number, number][] = [[0, -1, N], [1, 0, E], [0, 1, S], [-1, 0, Wd]];
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                onClick={() => turn(x, y)}
                aria-label="Повернути трубу"
                className="aspect-square cursor-pointer rounded-lg border border-night-700/60 bg-night-900/70 transition hover:border-ember-500/50 active:scale-95"
              >
                <svg viewBox="0 0 40 40" className="h-full w-full">
                  {dirs.map(([dx, dy, bit]) =>
                    m & bit ? (
                      <line
                        key={bit}
                        x1="20"
                        y1="20"
                        x2={20 + dx * 20}
                        y2={20 + dy * 20}
                        stroke={on ? '#f4bc55' : '#6b5a3a'}
                        strokeWidth="9"
                        strokeLinecap="butt"
                        style={on ? { filter: 'drop-shadow(0 0 4px rgba(244,188,85,.9))' } : undefined}
                      />
                    ) : null,
                  )}
                  <circle cx="20" cy="20" r="7" fill={on ? '#f4bc55' : '#6b5a3a'} />
                  {isStart && <circle cx="20" cy="20" r="4" fill="#ff9d8a" />}
                  {isEnd && <circle cx="20" cy="20" r="4" fill={on ? '#fff6dc' : '#2a4a6e'} />}
                </svg>
              </button>
            );
          }),
        )}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Msg>Натискай на труби, щоб повернути їх. Пару подає котел (лівий верхній кут) до годинника (правий нижній).</Msg>
      </div>
      {solved && <Solved text="Пара дійшла до механізму" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── сузір'я
export function ConstellationPuzzle({ task, onSolve, hasItem }: PuzzleProps) {
  const cfg = task.config as ConstellationConfig;
  const [step, setStep] = useState(0);
  const [lines, setLines] = useState<[number, number][]>([]);
  const [flash, setFlash] = useState(false);
  const [solved, setSolved] = useState(false);
  const [closing, setClosing] = useState(false);
  const withMap = hasItem('star_map');
  const decoys = useMemo(() => {
    let s = 11;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const out: { x: number; y: number; r: number }[] = [];
    while (out.length < 34) {
      const x = rnd() * 580 + 10;
      const y = rnd() * 320 + 10;
      if (cfg.stars.some((st) => Math.hypot(st.x - x, st.y - y) < 40)) continue;
      out.push({ x, y, r: 1 + rnd() * 1.6 });
    }
    return out;
  }, [cfg]);

  const clickStar = (i: number) => {
    if (solved || closing) return;
    if (cfg.order[step] === i) {
      audio.sfx('pick');
      const prev = step > 0 ? cfg.order[step - 1] : null;
      if (prev !== null) setLines((l) => [...l, [prev, i]]);
      const ns = step + 1;
      setStep(ns);
      if (ns === cfg.stars.length) {
        setClosing(true);
        window.setTimeout(() => {
          setLines((l) => [...l, [i, cfg.order[3]]]);
          audio.sfx('fire');
          window.setTimeout(() => setSolved(true), 900);
        }, 500);
      }
    } else {
      audio.sfx('fail');
      setFlash(true);
      setStep(0);
      setLines([]);
      window.setTimeout(() => setFlash(false), 500);
    }
  };

  return (
    <div className="relative">
      <svg
        viewBox="0 0 600 340"
        className={cn('w-full rounded-xl border', flash ? 'anim-shake border-coral/60' : 'border-ember-500/30')}
        style={{ background: 'radial-gradient(ellipse at 60% 40%, #13233a 0%, #070d18 75%)' }}
      >
        {decoys.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#eaf3ff" opacity=".6" className="anim-twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
        ))}
        {lines.map(([a, b], i) => (
          <line key={i} x1={cfg.stars[a].x} y1={cfg.stars[a].y} x2={cfg.stars[b].x} y2={cfg.stars[b].y} stroke="#f4bc55" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 5px rgba(244,188,85,.9))' }} />
        ))}
        {cfg.stars.map((st, i) => {
          const k = cfg.order.indexOf(i);
          const lit = k < step && step > 0 && k !== -1;
          return (
            <g key={i}>
              <circle cx={st.x} cy={st.y} r={lit ? 11 : 8} fill="#fff6dc" opacity={lit ? 0.35 : 0.12} />
              <circle cx={st.x} cy={st.y} r={lit ? 6 : 4.5} fill="#fff6dc" style={{ filter: 'drop-shadow(0 0 6px #f8cf7d)' }} />
              {lit && <circle cx={st.x} cy={st.y} r="10" fill="none" stroke="#f4bc55" strokeWidth="1.5" />}
              {withMap && k >= 0 && (
                <text x={st.x + 12} y={st.y - 10} fontSize="14" fill="#9fe3ff" fontFamily="Manrope, sans-serif">
                  {k + 1}
                </text>
              )}
              <circle cx={st.x} cy={st.y} r="18" fill="transparent" className="cursor-pointer" onClick={() => clickStar(i)} />
            </g>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg>{withMap ? 'Карта сузір’їв показує порядок зірок.' : cfg.clue}</Msg>
        <Counter value={step} total={cfg.stars.length} label="Зірок" />
      </div>
      {solved && <Solved text="Ківш з'єднано!" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── телескоп
export function TelescopePuzzle({ task, onSolve }: PuzzleProps) {
  const t = (task.config as TelescopeConfig).target;
  const [vals, setVals] = useState<[number, number, number]>([20, 70, 40]);
  const [warm, setWarm] = useState<[number, number, number]>([0, 0, 0]);
  const [solved, setSolved] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const diff = (vals[0] - t[0] + vals[1] - t[1] + vals[2] - t[2]) / 3;
  const signal = Math.max(0, Math.min(100, 100 - (Math.abs(vals[0] - t[0]) + Math.abs(vals[1] - t[1]) + Math.abs(vals[2] - t[2])) / 3 * 2.4));
  const labels = ['Азимут', 'Висота', 'Фокус'];
  void diff;

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const S = 260;
    c.width = S;
    c.height = S;
    const g = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#16294a');
    g.addColorStop(1, '#05090f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
    ctx.clip();
    const ox = (vals[0] - t[0]) * 1.6;
    const oy = (vals[1] - t[1]) * 1.6;
    const blur = Math.max(0, (100 - signal) / 9);
    try {
      ctx.filter = `blur(${blur.toFixed(1)}px)`;
    } catch {
      /* старі браузери */
    }
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 110; i++) {
      const x = rnd() * S + ox;
      const y = rnd() * S + oy;
      ctx.globalAlpha = 0.45 + rnd() * 0.55;
      ctx.fillStyle = '#eaf3ff';
      ctx.beginPath();
      ctx.arc(x, y, rnd() * 1.6 + 0.4, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (signal > 55) {
      const a = (signal - 55) / 45;
      const fx = S / 2 + ox;
      const fy = S / 2 + oy;
      const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, 34);
      fg.addColorStop(0, `rgba(255,246,220,${a})`);
      fg.addColorStop(0.4, `rgba(233,162,59,${a * 0.8})`);
      fg.addColorStop(1, 'rgba(233,162,59,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, 34, 0, 6.283);
      ctx.fill();
    }
    try {
      ctx.filter = 'blur(8px)';
    } catch {
      /* ignore */
    }
    const ca = Math.max(0, 1 - signal / 88) * 0.95;
    for (let i = 0; i < 5; i++) {
      const cx = S * (0.15 + i * 0.18);
      const cy = S * (0.3 + (i % 2) * 0.35);
      const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 90);
      cg.addColorStop(0, `rgba(96,116,150,${ca})`);
      cg.addColorStop(1, 'rgba(96,116,150,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, 6.283);
      ctx.fill();
    }
    try {
      ctx.filter = 'none';
    } catch {
      /* ignore */
    }
    ctx.restore();
    ctx.strokeStyle = '#e9a23b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 3, 0, 6.283);
    ctx.stroke();
  }, [vals, signal, t]);

  useEffect(() => {
    if (solved) return;
    if (vals.every((v, i) => Math.abs(v - t[i]) <= 2)) {
      audio.sfx('fire');
      window.setTimeout(() => setSolved(true), 700);
    }
  }, [vals, t, solved]);

  const word = signal > 95 ? 'чіткий' : signal > 70 ? 'сильний' : signal > 40 ? 'помітний' : 'слабкий';

  return (
    <div className="relative flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-center">
      <canvas ref={ref} width={260} height={260} className="shrink-0 rounded-full" style={{ maxWidth: 260 }} />
      <div className="w-full max-w-xs flex-1">
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs uppercase tracking-[.2em] text-parchment-dim">
            <span>Сигнал</span>
            <span className="text-ember-200">{word}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-night-950">
            <div className="h-full rounded-full transition-all" style={{ width: `${signal}%`, background: 'linear-gradient(90deg,#6fb3e8,#f4bc55)' }} />
          </div>
        </div>
        {labels.map((lb, i) => (
          <label key={lb} className="mb-3 block">
            <div className="flex justify-between text-sm text-parchment-dim">
              <span>
                {lb}
                {warm[i] !== 0 && (
                  <span className={cn('ml-2 text-xs font-semibold', warm[i] > 0 ? 'text-moss' : 'text-coral')}>
                    {warm[i] > 0 ? 'тепліше' : 'холодніше'}
                  </span>
                )}
              </span>
              <span className="tabnum text-ember-200">{vals[i]}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={vals[i]}
              onChange={(e) => {
                const nv = Number(e.target.value);
                const closer = Math.abs(nv - t[i]) < Math.abs(vals[i] - t[i]);
                setWarm((w) => w.map((x, j) => (j === i ? (closer ? 1 : -1) : x)) as [number, number, number]);
                setVals((v) => v.map((x, j) => (j === i ? nv : x)) as [number, number, number]);
              }}
              className="slider"
            />
          </label>
        ))}
        <Msg>Крути важелі, доки хмара не зникне і вогонь не стане чітким.</Msg>
      </div>
      {solved && <Solved text="Вогонь надії видно!" onDone={onSolve} />}
    </div>
  );
}
