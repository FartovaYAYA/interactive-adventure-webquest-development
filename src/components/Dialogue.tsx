import { useEffect, useRef, useState } from 'react';
import { DLG, NPCS, dialogueStart } from '../game/data/dialogues';
import { LOCATIONS } from '../game/data/locations';
import { audio } from '../game/audio';
import { useGame } from '../game/state';
import type { DlgOption, NpcId } from '../game/types';
import { Button, NpcPortrait } from './ui';
import { Icon } from './Icons';

export function Dialogue({
  npc,
  onClose,
  onAction,
}: {
  npc: NpcId;
  onClose: () => void;
  onAction: (a: string) => void;
}) {
  const { state, dispatch } = useGame();
  const [nodeId, setNodeId] = useState(() => dialogueStart(npc, LOCATIONS[state.current].id, state));
  const applied = useRef(new Set<string>());
  const node = DLG[nodeId] ?? DLG.or_fires;

  useEffect(() => {
    if (node.effect && !applied.current.has(nodeId)) {
      applied.current.add(nodeId);
      dispatch({ type: 'EFFECTS', effects: node.effect });
    }
    audio.sfx('talk');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const text = typeof node.text === 'function' ? node.text(state) : node.text;
  const options = (node.options ?? []).filter((o) => !o.condition || o.condition(state));
  const n = NPCS[npc];

  const choose = (o: DlgOption) => {
    if (o.effect) dispatch({ type: 'EFFECTS', effects: o.effect });
    if (o.action) {
      if (o.action !== 'close') onAction(o.action);
      onClose();
      return;
    }
    if (o.next && DLG[o.next]) {
      setNodeId(o.next);
      return;
    }
    onClose();
  };

  return (
    <div className="anim-fade-in fixed inset-0 z-[65] flex items-end justify-center bg-night-950/55 p-2 sm:items-center sm:p-6">
      <div className="panel anim-rise scroll-thin relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-4 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Завершити розмову"
          className="absolute right-3 top-3 rounded-full p-1 text-parchment-dim transition hover:text-ember-300"
        >
          <Icon name="close" size={20} />
        </button>
        <div className="flex gap-4 sm:gap-6">
          <NpcPortrait
            npc={npc}
            className="aspect-[2/3] w-14 shrink-0 rounded-xl border border-ember-500/40 sm:w-36"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">
              {node.speaker} · {n.role}
            </div>
            <p
              key={nodeId}
              className="anim-fade-in font-display mt-2 whitespace-pre-line text-lg leading-snug text-parchment sm:text-2xl"
            >
              {text}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {options.length > 0 ? (
            options.map((o, i) => (
              <button
                key={`${nodeId}-${i}`}
                type="button"
                className="btn btn-ghost anim-rise w-full justify-start px-4 py-3 text-left text-sm sm:text-base"
                style={{ animationDelay: `${120 + i * 80}ms` }}
                onClick={() => {
                  audio.sfx('click');
                  choose(o);
                }}
              >
                <Icon name="arrowRight" size={16} className="text-ember-300" />
                <span>{o.text}</span>
              </button>
            ))
          ) : node.next && DLG[node.next] ? (
            <Button icon="arrowRight" onClick={() => setNodeId(node.next!)}>
              Далі
            </Button>
          ) : (
            <Button icon="check" onClick={onClose}>
              Завершити розмову
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
