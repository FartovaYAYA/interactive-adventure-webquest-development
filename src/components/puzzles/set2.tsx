import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { audio } from '../../game/audio';
import type { LockConfig, MatchConfig, MemoryConfig } from '../../game/types';
import { Icon } from '../Icons';
import { Button } from '../ui';
import { Counter, Msg, Solved, shuffle, type PuzzleProps } from './common';

// ───────────────────────── лабіринт
const N_CELLS = 7;
const W = N_CELLS * 2 + 1;
const CELL = 26;
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function genMaze() {
  const g = Array.from({ length: W }, () => Array<number>(W).fill(1));
  const visited = Array.from({ length: N_CELLS }, () => Array<boolean>(N_CELLS).fill(false));
  const stack: [number, number][] = [[0, 0]];
  visited[0][0] = true;
  g[1][1] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const opts: [number, number][] = DIRS.map(([dx, dy]) => [cx + dx, cy + dy] as [number, number]).filter(
      ([x, y]) => x >= 0 && y >= 0 && x < N_CELLS && y < N_CELLS && !visited[y][x],
    );
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [nx, ny] = opts[Math.floor(Math.random() * opts.length)];
    visited[ny][nx] = true;
    g[2 * cy + 1 + (ny - cy)][2 * cx + 1 + (nx - cx)] = 0;
    g[2 * ny + 1][2 * nx + 1] = 0;
    stack.push([nx, ny]);
  }
  const dist = Array.from({ length: W }, () => Array<number>(W).fill(-1));
  const parent = Array.from({ length: W }, () => Array<number>(W).fill(-1));
  const q: [number, number][] = [[1, 1]];
  dist[1][1] = 0;
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= W || g[ny][nx] === 1 || dist[ny][nx] >= 0) continue;
      dist[ny][nx] = dist[y][x] + 1;
      parent[ny][nx] = y * W + x;
      q.push([nx, ny]);
    }
  }
  let exit: [number, number] = [1, 1];
  let best = -1;
  for (let y = 0; y < W; y += 2)
    for (let x = 0; x < W; x += 2)
      if (dist[y][x] > best) {
        best = dist[y][x];
        exit = [x, y];
      }
  const path: [number, number][] = [];
  let cur: [number, number] = exit;
  while (!(cur[0] === 1 && cur[1] === 1)) {
    path.push(cur);
    const p = parent[cur[1]][cur[0]];
    cur = [p % W, Math.floor(p / W)];
  }
  path.push([1, 1]);
  path.reverse();
  const key = path[Math.floor(path.length * 0.5)];
  return { grid: g, exit, key };
}

export function MazePuzzle({ onSolve }: PuzzleProps) {
  const maze = useMemo(genMaze, []);
  const [pos, setPos] = useState<[number, number]>([1, 1]);
  const [hasKey, setHasKey] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => new Set(['1,1']));
  const [msg, setMsg] = useState('Знайди ключ-листок, потім — вихід.');
  const [solved, setSolved] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ pos, hasKey, seen });
  live.current = { pos, hasKey, seen };

  const move = useCallback(
    (dx: number, dy: number) => {
      if (solved) return;
      const { pos: [x, y], hasKey: hk } = live.current;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= W || maze.grid[ny][nx] === 1) {
        audio.sfx('tick');
        return;
      }
      setPos([nx, ny]);
      audio.sfx('step');
      setSeen((s) => {
        const n = new Set(s);
        n.add(`${nx},${ny}`);
        return n;
      });
      const nowKey = hk || (nx === maze.key[0] && ny === maze.key[1]);
      if (!hk && nowKey) {
        setHasKey(true);
        setMsg('Ключ-листок знайдено! Тепер — до виходу.');
        audio.sfx('pick');
      }
      if (nx === maze.exit[0] && ny === maze.exit[1]) {
        if (nowKey) setSolved(true);
        else setMsg('Вихід зачинений. Спершу знайди ключ-листок.');
      }
    },
    [maze, solved],
  );

  useEffect(() => {
    const map: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      KeyW: [0, -1],
      KeyS: [0, 1],
      KeyA: [-1, 0],
      KeyD: [1, 0],
    };
    const h = (e: KeyboardEvent) => {
      const d = map[e.code];
      if (!d) return;
      e.preventDefault();
      move(d[0], d[1]);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [move]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const draw = (now: number) => {
      const { pos: [px, py], hasKey: hk, seen: sn } = live.current;
      ctx.fillStyle = '#05090f';
      ctx.fillRect(0, 0, c.width, c.height);
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          const d = Math.hypot(x - px, y - py);
          const a = d <= 2.9 ? Math.max(0.15, 1 - d / 3.6) : sn.has(`${x},${y}`) ? 0.2 : 0;
          if (a <= 0) continue;
          ctx.globalAlpha = a;
          const X = x * CELL;
          const Y = y * CELL;
          if (maze.grid[y][x] === 1) {
            ctx.fillStyle = '#1e3147';
            ctx.fillRect(X, Y, CELL, CELL);
            ctx.fillStyle = '#2a4562';
            ctx.fillRect(X, Y, CELL, 3);
          } else {
            ctx.fillStyle = '#0d1826';
            ctx.fillRect(X, Y, CELL, CELL);
            if (x === maze.exit[0] && y === maze.exit[1]) {
              ctx.fillStyle = hk ? '#6fb3e8' : '#2d4a66';
              ctx.fillRect(X + 4, Y + 4, CELL - 8, CELL - 8);
            }
            if (!hk && x === maze.key[0] && y === maze.key[1]) {
              ctx.fillStyle = '#7fcf9a';
              ctx.beginPath();
              ctx.ellipse(X + CELL / 2, Y + CELL / 2, 7, 4, -0.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      ctx.globalAlpha = 1;
      const cx = px * CELL + CELL / 2;
      const cy = py * CELL + CELL / 2;
      const pulse = 1 + 0.08 * Math.sin(now / 280);
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, CELL * 2.6 * pulse);
      glow.addColorStop(0, 'rgba(244,188,85,.55)');
      glow.addColorStop(1, 'rgba(244,188,85,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#f4bc55';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [maze]);

  const tapCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const scale = r.width / (W * CELL);
    const x = Math.floor((e.clientX - r.left) / (CELL * scale));
    const y = Math.floor((e.clientY - r.top) / (CELL * scale));
    const { pos } = live.current;
    const dx = x - pos[0];
    const dy = y - pos[1];
    if (Math.abs(dx) + Math.abs(dy) === 1) move(dx, dy);
  };

  return (
    <div className="relative flex flex-col items-center gap-3">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <canvas
          ref={ref}
          width={W * CELL}
          height={W * CELL}
          onPointerDown={tapCell}
          className="max-w-full rounded-xl border border-ember-500/30"
          style={{ touchAction: 'none', maxHeight: '52dvh' }}
        />
        <div className="grid grid-cols-3 gap-1">
          <span />
          <button type="button" aria-label="Вгору" className="btn btn-ghost h-11 w-11" onClick={() => move(0, -1)}>
            <Icon name="arrowUp" />
          </button>
          <span />
          <button type="button" aria-label="Ліворуч" className="btn btn-ghost h-11 w-11" onClick={() => move(-1, 0)}>
            <Icon name="arrowLeft" />
          </button>
          <span className="flex items-center justify-center text-ember-300">
            <Icon name="flame" />
          </span>
          <button type="button" aria-label="Праворуч" className="btn btn-ghost h-11 w-11" onClick={() => move(1, 0)}>
            <Icon name="arrowRight" />
          </button>
          <span />
          <button type="button" aria-label="Вниз" className="btn btn-ghost h-11 w-11" onClick={() => move(0, 1)}>
            <Icon name="arrowDown" />
          </button>
          <span />
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <Msg tone={hasKey ? 'good' : 'info'}>{msg}</Msg>
        <span className="text-xs text-parchment-dim/70">WASD / стрілки або кнопки</span>
      </div>
      {solved && <Solved text="Стежка знайдена!" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── встановлення відповідностей
export function MatchPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as MatchConfig;
  const left = useMemo(() => shuffle(cfg.pairs.map((_, i) => i)), [cfg]);
  const right = useMemo(() => shuffle(cfg.pairs.map((_, i) => i)), [cfg]);
  const [sel, setSel] = useState<number | null>(null);
  const [links, setLinks] = useState<{ l: number; r: number }[]>([]);
  const [bad, setBad] = useState<number | null>(null);
  const ROW = 56;
  const solved = links.length === cfg.pairs.length;

  const pickRight = (pairIdx: number, rowPos: number) => {
    if (sel === null || links.some((x) => x.r === pairIdx)) return;
    if (pairIdx === sel) {
      audio.sfx('pick');
      setLinks((l) => [...l, { l: sel, r: pairIdx }]);
      setSel(null);
    } else {
      audio.sfx('fail');
      setBad(rowPos);
      window.setTimeout(() => setBad(null), 500);
    }
  };

  return (
    <div className="relative">
      <div className="mb-2 grid grid-cols-[1fr_56px_1fr] text-center text-xs uppercase tracking-[.25em]">
        <span className="text-ember-300/80">{cfg.leftTitle}</span>
        <span />
        <span className="text-ember-300/80">{cfg.rightTitle}</span>
      </div>
      <div className="grid grid-cols-[1fr_56px_1fr]" style={{ gridTemplateRows: `repeat(${cfg.pairs.length}, ${ROW}px)` }}>
        <div className="flex flex-col">
          {left.map((pairIdx) => {
            const linked = links.find((x) => x.l === pairIdx);
            return (
              <button
                key={pairIdx}
                type="button"
                onClick={() => {
                  if (linked) return;
                  audio.sfx('click');
                  setSel(sel === pairIdx ? null : pairIdx);
                }}
                style={{ height: ROW }}
                className={cn(
                  'm-1 rounded-xl border px-3 text-left text-sm transition',
                  linked
                    ? 'border-moss/50 bg-moss/10 text-parchment'
                    : sel === pairIdx
                      ? 'border-ember-400 bg-ember-500/15 text-parchment shadow-[0_0_18px_rgba(233,162,59,.35)]'
                      : 'border-ember-500/20 bg-night-900/70 text-parchment hover:border-ember-500/50',
                )}
              >
                {cfg.pairs[pairIdx][0]}
              </button>
            );
          })}
        </div>
        <svg width="56" height={ROW * cfg.pairs.length} className="pointer-events-none overflow-visible">
          {left.map((pairIdx, rowPos) => {
            const link = links.find((x) => x.l === pairIdx);
            if (!link) return null;
            const rp = right.indexOf(link.r);
            return (
              <line
                key={pairIdx}
                x1="0"
                y1={rowPos * ROW + ROW / 2}
                x2="56"
                y2={rp * ROW + ROW / 2}
                stroke="#7fcf9a"
                strokeWidth="3"
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 0 4px rgba(127,207,154,.8))' }}
              />
            );
          })}
          {sel !== null && (
            <line
              x1="0"
              y1={left.indexOf(sel) * ROW + ROW / 2}
              x2="56"
              y2={left.indexOf(sel) * ROW + ROW / 2}
              stroke="#e9a23b"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          )}
        </svg>
        <div className="flex flex-col">
          {right.map((pairIdx, rowPos) => {
            const linked = links.some((x) => x.r === pairIdx);
            return (
              <button
                key={pairIdx}
                type="button"
                onClick={() => pickRight(pairIdx, rowPos)}
                style={{ height: ROW }}
                className={cn(
                  'm-1 rounded-xl border px-3 text-sm transition',
                  linked
                    ? 'border-moss/50 bg-moss/10 text-parchment'
                    : bad === rowPos
                      ? 'anim-shake border-coral/60 bg-coral/10 text-parchment'
                      : 'border-ember-500/20 bg-night-900/70 text-parchment hover:border-ember-500/50',
                )}
              >
                {cfg.pairs[pairIdx][1]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <Msg>{sel === null ? 'Обери бажання ліворуч, потім — його корінь праворуч.' : 'Тепер обери корінь праворуч.'}</Msg>
        <Counter value={links.length} total={cfg.pairs.length} label="З'єднано" />
      </div>
      {solved && <Solved text="Коріння прокинулось" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── пам'ять (пари)
export function MemoryPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as MemoryConfig;
  const [tiles, setTiles] = useState(() =>
    shuffle([...cfg.symbols, ...cfg.symbols]).map((sym, id) => ({ id, sym, open: false, matched: false })),
  );
  const [first, setFirst] = useState<number | null>(null);
  const [lock, setLock] = useState(false);
  const [moves, setMoves] = useState(0);
  const solved = tiles.every((t) => t.matched);

  const flip = (id: number) => {
    if (lock || solved) return;
    const t = tiles.find((x) => x.id === id);
    if (!t || t.open) return;
    audio.sfx('tick');
    const open = (ids: number[]) => setTiles((ts) => ts.map((x) => (ids.includes(x.id) ? { ...x, open: true } : x)));
    if (first === null) {
      open([id]);
      setFirst(id);
      return;
    }
    open([id]);
    setMoves((m) => m + 1);
    const a = tiles.find((x) => x.id === first);
    if (a && a.sym === t.sym) {
      audio.sfx('pick');
      setTiles((ts) => ts.map((x) => (x.id === id || x.id === first ? { ...x, matched: true } : x)));
      setFirst(null);
    } else {
      setLock(true);
      window.setTimeout(() => {
        audio.sfx('fail');
        setTiles((ts) => ts.map((x) => (x.id === id || x.id === first ? { ...x, open: false } : x)));
        setFirst(null);
        setLock(false);
      }, 850);
    }
  };

  return (
    <div className="relative">
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => flip(t.id)}
            className="aspect-square cursor-pointer outline-none"
            aria-label={t.open ? t.sym : 'Закрите дзеркало'}
          >
            <div className={cn('flip-card relative h-full w-full', (t.open || t.matched) && 'is-flipped')}>
              <div className="flip-face flex items-center justify-center rounded-xl border border-ember-500/30 bg-night-900/80 text-ember-500/40">
                <Icon name="sparkle" size={22} />
              </div>
              <div
                className={cn(
                  'flip-back flip-face flex items-center justify-center rounded-xl border bg-night-800 text-skyblue',
                  t.matched ? 'border-moss/60 text-moss' : 'border-skyblue/50',
                )}
                style={{ boxShadow: t.matched ? '0 0 18px rgba(127,207,154,.4)' : '0 0 18px rgba(111,179,232,.3)' }}
              >
                <Icon name={t.sym} size={34} />
              </div>
            </div>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Msg>Відкривай по два дзеркала й шукай однакові сузір’я. Ходи: {moves}</Msg>
        <Counter value={tiles.filter((t) => t.matched).length / 2} total={cfg.symbols.length} label="Пари" />
      </div>
      {solved && <Solved text="Усі дзеркала відкриті" onDone={onSolve} />}
    </div>
  );
}

// ───────────────────────── кодовий замок
export function LockPuzzle({ task, onSolve }: PuzzleProps) {
  const cfg = task.config as LockConfig;
  const [idx, setIdx] = useState<number[]>(() => cfg.rings.map(() => 0));
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState(false);
  const [tries, setTries] = useState(0);
  const rot = (ring: number, d: number) => {
    audio.sfx('tick');
    setIdx((arr) => arr.map((v, i) => (i === ring ? (v + d + cfg.rings[i].length) % cfg.rings[i].length : v)));
  };
  const check = () => {
    if (idx.every((v, i) => cfg.rings[i][v] === cfg.code[i])) setSolved(true);
    else {
      setShake(true);
      setTries((t) => t + 1);
      audio.sfx('fail');
      window.setTimeout(() => setShake(false), 500);
    }
  };
  return (
    <div className={cn('relative flex flex-col items-center gap-4', shake && 'anim-shake')}>
      <p className="font-display text-center text-xl italic text-ember-200">Підказка на шафі: {cfg.riddle}</p>
      <div className="flex gap-3 sm:gap-5">
        {cfg.rings.map((letters, ring) => {
          const n = letters.length;
          const v = idx[ring];
          return (
            <div key={ring} className="flex flex-col items-center gap-1">
              <button type="button" aria-label="Вгору" className="btn btn-ghost h-9 w-14" onClick={() => rot(ring, -1)}>
                <Icon name="arrowUp" size={18} />
              </button>
              <div className="relative flex h-32 w-16 flex-col items-center justify-center overflow-hidden rounded-xl border border-ember-500/40 bg-gradient-to-b from-night-700 via-night-800 to-night-900 shadow-inner">
                <span className="absolute top-2 text-lg text-parchment-dim/50">{letters[(v - 1 + n) % n]}</span>
                <span className="font-display text-5xl font-bold text-ember-200">{letters[v]}</span>
                <span className="absolute bottom-2 text-lg text-parchment-dim/50">{letters[(v + 1) % n]}</span>
              </div>
              <button type="button" aria-label="Вниз" className="btn btn-ghost h-9 w-14" onClick={() => rot(ring, 1)}>
                <Icon name="arrowDown" size={18} />
              </button>
            </div>
          );
        })}
      </div>
      <Msg tone={tries ? 'bad' : 'info'}>{tries ? 'Замок не піддається. Перечитай підказку.' : 'Обери по одній літері на кожному кільці.'}</Msg>
      <Button icon="key" onClick={check} disabled={solved}>
        Відкрити шафу
      </Button>
      {solved && <Solved text="Шафа відчинена" onDone={onSolve} />}
    </div>
  );
}
