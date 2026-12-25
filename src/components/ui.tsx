import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { cn } from '../utils/cn';
import { Icon } from './Icons';
import { IMAGES } from '../assets/images';
import { FIRES, FIRE_ORDER } from '../game/data/fires';
import { ITEMS } from '../game/data/items';
import { NPCS } from '../game/data/dialogues';
import { audio } from '../game/audio';
import type { FireId, GameEvent, ItemId, NpcId } from '../game/types';

// ───────────────────────── кнопки
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: string;
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  onClick,
  ...rest
}: BtnProps) {
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-base',
    lg: 'px-7 py-3.5 text-lg',
  };
  return (
    <button
      type="button"
      className={cn('btn', `btn-${variant}`, sizes[size], className)}
      onClick={(e) => {
        audio.sfx('click');
        onClick?.(e);
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 22 : 18} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  className,
  size = 42,
}: {
  icon: string;
  label: string;
  onClick?: () => void;
  className?: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        audio.sfx('click');
        onClick?.();
      }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-ember-500/30 bg-night-900/75 text-parchment backdrop-blur transition duration-200 hover:border-ember-400/70 hover:text-ember-300 active:scale-95',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </button>
  );
}

// ───────────────────────── модальне вікно
export function Modal({
  onClose,
  children,
  className,
  z = 60,
}: {
  onClose?: () => void;
  children: ReactNode;
  className?: string;
  z?: number;
}) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current?.();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div
      className="anim-fade-in fixed inset-0 flex items-center justify-center bg-night-950/80 p-3 backdrop-blur-sm sm:p-6"
      style={{ zIndex: z }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={cn('panel anim-rise scroll-thin relative max-h-[94dvh] w-full overflow-y-auto', className)}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

// ───────────────────────── портрет персонажа (аркуш 3×2 → кадр 2:3)
export function NpcPortrait({ npc, className }: { npc: NpcId; className?: string }) {
  const n = NPCS[npc];
  const style: CSSProperties = {
    backgroundImage: `url(${IMAGES.characters})`,
    backgroundSize: '300% 200%',
    backgroundPosition: `${n.col * 50}% ${n.row * 100}%`,
  };
  return (
    <div className={cn('overflow-hidden', className)} style={style} role="img" aria-label={n.name} />
  );
}

// ───────────────────────── вогні
export function FireOrb({ color, lit, size = 28 }: { color: string; lit: boolean; size?: number }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      {lit && (
        <span
          className="anim-flicker absolute inset-[-40%] rounded-full"
          style={{ background: `radial-gradient(circle, ${color}66 0%, transparent 68%)` }}
        />
      )}
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        style={{ filter: lit ? `drop-shadow(0 0 6px ${color})` : 'none', position: 'relative' }}
        aria-hidden="true"
      >
        <path
          d="M12 2.5c.9 3.6 5.5 5.8 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.1 1-3.5 2.2-4.6.2 1.6.9 2.5 1.9 2.8C10.3 8.6 10.9 5.4 12 2.5Z"
          fill={lit ? color : 'none'}
          stroke={lit ? '#fff6dc' : 'rgba(198,185,152,.5)'}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {lit && (
          <path
            d="M12 12.2c.5 1.6 2.2 2.4 2.2 4.2a2.2 2.2 0 0 1-4.4 0c0-1.5 1.4-2.2 2.2-4.2Z"
            fill="#fff6dc"
            opacity=".85"
          />
        )}
      </svg>
    </span>
  );
}

export function FiresHud({
  fires,
  size = 26,
  showNames = false,
}: {
  fires: FireId[];
  size?: number;
  showNames?: boolean;
}) {
  return (
    <div className="flex items-start gap-1 sm:gap-2">
      {FIRE_ORDER.map((f) => {
        const lit = fires.includes(f);
        return (
          <span key={f} className="flex flex-col items-center" title={FIRES[f].name}>
            <FireOrb color={FIRES[f].color} lit={lit} size={size} />
            {showNames && (
              <span
                className={cn(
                  'mt-1 text-center text-xs leading-tight',
                  lit ? 'text-ember-200' : 'text-parchment-dim/70',
                )}
              >
                {FIRES[f].short}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function ItemBadge({ item, size = 56 }: { item: ItemId; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-ember-500/35 bg-night-900/80 text-ember-300"
      style={{ width: size, height: size }}
    >
      <Icon name={ITEMS[item]?.icon ?? 'sparkle'} size={Math.round(size * 0.55)} />
    </span>
  );
}

// ───────────────────────── скринька з нагородою
function Chest() {
  const wood = 'linear-gradient(180deg,#8a5524 0%,#5b3514 100%)';
  const iron = 'linear-gradient(180deg,#3a4658,#1b2431)';
  return (
    <div className="relative mx-auto h-28 w-36" style={{ perspective: '520px' }}>
      <div
        className="anim-fade-in absolute inset-x-3 -top-6 h-20 rounded-[50%]"
        style={{ background: 'radial-gradient(ellipse, rgba(253,231,179,.75) 0%, rgba(233,162,59,.25) 45%, transparent 70%)' }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-14 rounded-b-xl border border-ember-700/70"
        style={{ background: wood, boxShadow: '0 10px 24px rgba(0,0,0,.5)' }}
      >
        <span className="absolute inset-y-0 left-3 w-2" style={{ background: iron }} />
        <span className="absolute inset-y-0 right-3 w-2" style={{ background: iron }} />
        <span className="absolute left-1/2 top-0 h-6 w-4 -translate-x-1/2 rounded-b-md border border-ember-200/60 bg-ember-400" />
      </div>
      <div
        className="chest-lid absolute inset-x-0 bottom-[52px] h-9 rounded-t-[30px] border border-ember-700/70"
        style={{ background: wood, transformStyle: 'preserve-3d' }}
      >
        <span className="absolute inset-y-0 left-3 w-2 rounded-t-[20px]" style={{ background: iron }} />
        <span className="absolute inset-y-0 right-3 w-2 rounded-t-[20px]" style={{ background: iron }} />
      </div>
    </div>
  );
}

export function RewardModal({
  title,
  text,
  items = [],
  fires = [],
  onClose,
}: {
  title: string;
  text?: string;
  items?: ItemId[];
  fires?: FireId[];
  onClose: () => void;
}) {
  useEffect(() => {
    audio.sfx('chest');
  }, []);
  return (
    <div className="anim-fade-in fixed inset-0 z-[70] flex items-center justify-center bg-night-950/80 p-4 backdrop-blur-sm">
      <div className="panel anim-rise scroll-thin relative max-h-[92dvh] w-full max-w-lg overflow-y-auto px-6 pb-6 pt-8 text-center">
        <div
          className="rays pointer-events-none absolute left-1/2 top-0 -z-0 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-40"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(253,231,179,.55) 0deg 6deg, transparent 6deg 24deg)',
            maskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
            WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
          }}
        />
        <div className="relative">
          <Chest />
          <h3 className="font-display mt-2 text-3xl font-semibold text-ember-200">{title}</h3>
          {text && <p className="mx-auto mt-2 max-w-md text-parchment-dim">{text}</p>}
          {(items.length > 0 || fires.length > 0) && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {fires.map((f) => (
                <div key={f} className="card flex items-center gap-3 p-3 text-left">
                  <FireOrb color={FIRES[f].color} lit size={44} />
                  <div>
                    <div className="font-semibold text-ember-200">{FIRES[f].name}</div>
                    <div className="text-sm text-parchment-dim">{FIRES[f].line}</div>
                  </div>
                </div>
              ))}
              {items.map((it) => (
                <div key={it} className="card flex items-center gap-3 p-3 text-left">
                  <ItemBadge item={it} size={44} />
                  <div>
                    <div className="font-semibold text-parchment">{ITEMS[it].name}</div>
                    <div className="text-sm text-parchment-dim">{ITEMS[it].desc}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button className="mt-6 w-full sm:w-auto" icon="check" onClick={onClose}>
            Забрати
          </Button>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── переходи
export function TransitionOverlay({
  kind,
  token,
  onDone,
}: {
  kind: 'doors' | 'portal';
  token: number;
  onDone: () => void;
}) {
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    const t = window.setTimeout(() => doneRef.current(), kind === 'doors' ? 1350 : 1050);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, kind]);
  const wood =
    'linear-gradient(90deg,#04080e 0%,#0c1726 55%,#14263d 92%,#e9a23b 100%)';
  const woodR =
    'linear-gradient(270deg,#04080e 0%,#0c1726 55%,#14263d 92%,#e9a23b 100%)';
  if (kind === 'doors') {
    return (
      <div className="pointer-events-none fixed inset-0 z-[80]" aria-hidden="true">
        <div key={`l${token}`} className="door-panel-left absolute inset-y-0 left-0 w-[50.5%] shadow-2xl" style={{ background: wood }} />
        <div key={`r${token}`} className="door-panel-right absolute inset-y-0 right-0 w-[50.5%] shadow-2xl" style={{ background: woodR }} />
      </div>
    );
  }
  return (
    <div
      className="anim-fade-in pointer-events-none fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-night-950/70"
      aria-hidden="true"
    >
      <div
        key={token}
        className="portal-burst rounded-full"
        style={{
          width: '150vmax',
          height: '150vmax',
          background:
            'radial-gradient(circle, #fff6dc 0%, #f4bc55 14%, rgba(233,162,59,.6) 32%, rgba(111,179,232,.22) 50%, transparent 66%)',
        }}
      />
    </div>
  );
}

// ───────────────────────── спливаючі повідомлення
export function ToastStack({ toasts }: { toasts: GameEvent[] }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-[90] flex w-[min(92vw,440px)] -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="panel-soft anim-toast flex items-center gap-2 px-4 py-2 text-sm text-parchment"
        >
          <Icon
            name={t.kind === 'fire' ? 'flame' : t.kind === 'secret' ? 'chest' : t.kind === 'item' ? 'bag' : 'check'}
            size={18}
            className={
              t.kind === 'fire'
                ? 'text-ember-300'
                : t.kind === 'secret'
                  ? 'text-skyblue'
                  : t.kind === 'item'
                    ? 'text-ember-300'
                    : 'text-moss'
            }
          />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}
