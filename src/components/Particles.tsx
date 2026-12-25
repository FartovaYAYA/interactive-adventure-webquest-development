import { useEffect, useRef } from 'react';
import type { ParticleMode } from '../game/types';

interface P {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  ph: number;
  sp: number;
}

/** Повноекранні частинки: сніг, пил, іскри, зорі. Обмежена кількість, DPR ≤ 2. */
export function Particles({ mode, density = 1 }: { mode: ParticleMode; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || mode === 'none') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0;
    let h = 0;
    let ps: P[] = [];
    let raf = 0;
    let last = performance.now();

    const rnd = (a: number, b: number) => a + Math.random() * (b - a);

    const make = (anywhere: boolean): P => {
      switch (mode) {
        case 'snow':
          return {
            x: rnd(0, w),
            y: anywhere ? rnd(0, h) : -10,
            r: rnd(0.8, 3),
            vx: rnd(-12, 12),
            vy: rnd(22, 62),
            a: rnd(0.35, 0.9),
            ph: rnd(0, 6.28),
            sp: rnd(0.4, 1.2),
          };
        case 'dust':
          return {
            x: rnd(0, w),
            y: rnd(0, h),
            r: rnd(0.6, 1.8),
            vx: rnd(-6, 6),
            vy: rnd(-8, 2),
            a: rnd(0.15, 0.55),
            ph: rnd(0, 6.28),
            sp: rnd(0.3, 0.9),
          };
        case 'embers':
          return {
            x: rnd(0, w),
            y: anywhere ? rnd(0, h) : h + 10,
            r: rnd(0.8, 2.4),
            vx: rnd(-10, 10),
            vy: rnd(-55, -18),
            a: rnd(0.4, 0.95),
            ph: rnd(0, 6.28),
            sp: rnd(0.8, 2),
          };
        default:
          return {
            x: rnd(0, w),
            y: rnd(0, h),
            r: rnd(0.5, 1.7),
            vx: 0,
            vy: 0,
            a: rnd(0.3, 0.9),
            ph: rnd(0, 6.28),
            sp: rnd(0.4, 1.4),
          };
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = (w * h) / (1280 * 720);
      const base = mode === 'snow' ? 150 : mode === 'dust' ? 70 : mode === 'embers' ? 60 : 110;
      const n = Math.round(Math.min(200, Math.max(24, base * area)) * (reduce ? 0.4 : density));
      ps = Array.from({ length: n }, () => make(true));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        const tw = 0.6 + 0.4 * Math.sin(t * p.sp * 2.2 + p.ph);
        if (mode === 'stars') {
          ctx.globalAlpha = p.a * tw;
          ctx.fillStyle = '#eaf3ff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, 6.283);
          ctx.fill();
          continue;
        }
        p.x += (p.vx + Math.sin(t * p.sp + p.ph) * (mode === 'snow' ? 18 : 6)) * dt;
        p.y += p.vy * dt;
        if (mode === 'snow' && p.y > h + 8) Object.assign(p, make(false));
        if (mode === 'embers' && p.y < -10) Object.assign(p, make(false));
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (mode === 'dust') {
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;
        }
        ctx.globalAlpha = p.a * tw;
        ctx.fillStyle = mode === 'snow' ? '#ffffff' : mode === 'dust' ? '#f8cf7d' : '#ffb056';
        ctx.shadowBlur = mode === 'embers' ? 8 : 0;
        ctx.shadowColor = 'rgba(255,160,60,.9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [mode, density]);

  return (
    <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
  );
}
