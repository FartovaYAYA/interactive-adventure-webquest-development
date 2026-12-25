import { useEffect, type ReactNode } from 'react';
import { LOCATIONS } from '../../game/data/locations';
import type { Task } from '../../game/types';
import { Icon } from '../Icons';
import { CipherPuzzle, ClockPuzzle, HiddenObjects, SequencePuzzle } from './set1';
import { LockPuzzle, MazePuzzle, MatchPuzzle, MemoryPuzzle } from './set2';
import { ConstellationPuzzle, GearsPuzzle, PipesPuzzle, TelescopePuzzle } from './set3';
import { DifferencesPuzzle, LanternsPuzzle, RitualPuzzle, SecretRoom } from './set4';
import type { PuzzleProps } from './common';

export function PuzzleShell({ task, onSolve, onClose, hasItem }: PuzzleProps & { onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const props = { task, onSolve, hasItem };
  let body: ReactNode = null;
  switch (task.kind) {
    case 'hidden':
      body = <HiddenObjects {...props} />;
      break;
    case 'sequence':
      body = <SequencePuzzle {...props} />;
      break;
    case 'clock':
      body = <ClockPuzzle {...props} />;
      break;
    case 'cipher':
      body = <CipherPuzzle {...props} />;
      break;
    case 'maze':
      body = <MazePuzzle {...props} />;
      break;
    case 'match':
      body = <MatchPuzzle {...props} />;
      break;
    case 'memory':
      body = <MemoryPuzzle {...props} />;
      break;
    case 'lock':
      body = <LockPuzzle {...props} />;
      break;
    case 'gears':
      body = <GearsPuzzle {...props} />;
      break;
    case 'pipes':
      body = <PipesPuzzle {...props} />;
      break;
    case 'constellation':
      body = <ConstellationPuzzle {...props} />;
      break;
    case 'telescope':
      body = <TelescopePuzzle {...props} />;
      break;
    case 'differences':
      body = <DifferencesPuzzle {...props} />;
      break;
    case 'ritual':
      body = <RitualPuzzle {...props} />;
      break;
    case 'lanterns':
      body = <LanternsPuzzle {...props} />;
      break;
    case 'reward':
      return <SecretRoom {...props} />;
    default:
      body = <div className="p-6 text-center text-parchment-dim">Це завдання ще не готове.</div>;
  }

  const wide = task.kind === 'differences' || task.kind === 'match';

  return (
    <div
      className="anim-fade-in fixed inset-0 z-[60] flex items-center justify-center bg-night-950/80 p-2 backdrop-blur-sm sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="panel anim-rise scroll-thin relative flex max-h-[96dvh] w-full flex-col overflow-y-auto"
        style={{ maxWidth: wide ? 900 : 720 }}
        role="dialog"
        aria-modal="true"
        aria-label={task.title}
      >
        <header className="flex items-start justify-between gap-3 border-b border-ember-500/20 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">{LOCATIONS[task.loc].name}</div>
            <h3 className="font-display text-2xl font-semibold leading-tight text-ember-200">{task.title}</h3>
            <p className="mt-1 text-sm leading-snug text-parchment-dim">{task.brief}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити"
            className="shrink-0 rounded-full p-1 text-parchment-dim transition hover:text-ember-300"
          >
            <Icon name="close" size={22} />
          </button>
        </header>
        <div className="relative p-3 sm:p-5">{body}</div>
      </div>
    </div>
  );
}

export type { Task };
