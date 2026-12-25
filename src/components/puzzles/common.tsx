import { useEffect, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import type { ItemId, Task } from '../../game/types';
import { audio } from '../../game/audio';
import { Button } from '../ui';
import { Icon } from '../Icons';

export interface PuzzleProps {
  task: Task;
  onSolve: () => void;
  hasItem: (id: ItemId) => boolean;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Solved({
  text = 'Виконано!',
  onDone,
  doneText = 'Продовжити',
}: {
  text?: string;
  onDone: () => void;
  doneText?: string;
}) {
  useEffect(() => {
    audio.sfx('success');
  }, []);
  return (
    <div className="anim-pop absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-night-950/75 p-4 text-center backdrop-blur-[2px]">
      <span className="glow flex h-20 w-20 items-center justify-center rounded-full border border-moss/60 bg-moss/15 text-moss">
        <Icon name="check" size={40} />
      </span>
      <div className="font-display text-3xl font-semibold text-ember-200">{text}</div>
      <Button icon="arrowRight" onClick={onDone}>
        {doneText}
      </Button>
    </div>
  );
}

export function Msg({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'bad' | 'good' }) {
  return (
    <div
      className={cn(
        'min-h-[1.5rem] text-center text-sm',
        tone === 'bad' ? 'text-coral' : tone === 'good' ? 'text-moss' : 'text-parchment-dim',
      )}
    >
      {children}
    </div>
  );
}

export function Counter({ value, total, label = 'Знайдено' }: { value: number; total: number; label?: string }) {
  return (
    <span className="text-sm text-parchment-dim">
      {label}:{' '}
      <b className="text-ember-200 tabnum">
        {value} / {total}
      </b>
    </span>
  );
}
