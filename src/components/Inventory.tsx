import { LOCATIONS, LOCATION_ORDER, TASKS } from '../game/data/locations';
import { ITEMS } from '../game/data/items';
import { FIRES, FIRE_ORDER } from '../game/data/fires';
import { SECRET_TASKS, taskStatus, useGame } from '../game/state';
import type { LocationId } from '../game/types';
import { Icon } from './Icons';
import { Button, FiresHud, IconButton, ItemBadge } from './ui';
import type { InvTab } from './SceneScreen';

const TABS: { id: InvTab; label: string; icon: string }[] = [
  { id: 'items', label: 'Предмети', icon: 'bag' },
  { id: 'fires', label: 'Вогні', icon: 'flame' },
  { id: 'journal', label: 'Журнал', icon: 'book' },
];

export function Inventory({ tab, onTab, onClose, onMap }: { tab: InvTab; onTab: (t: InvTab) => void; onClose: () => void; onMap: () => void }) {
  const { state } = useGame();
  return (
    <div className="anim-fade-in fixed inset-0 z-[60] bg-night-950/55 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <aside
        className="panel anim-slide-right scroll-thin absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto rounded-none sm:w-[460px] sm:rounded-l-2xl"
        style={{ animation: 'slide-in-right .35s ease-out both' }}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-center justify-between gap-3 border-b border-ember-500/20 px-4 py-3 sm:px-5">
          <h3 className="font-display text-2xl font-semibold text-ember-200">Інвентар</h3>
          <IconButton icon="close" label="Закрити" onClick={onClose} size={36} />
        </header>
        <nav className="flex gap-1 border-b border-ember-500/15 px-3 pt-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTab(t.id)}
              className={`flex items-center gap-1.5 rounded-t-lg border-b-2 px-3 py-2 text-sm transition ${
                tab === t.id
                  ? 'border-ember-400 text-ember-200'
                  : 'border-transparent text-parchment-dim hover:text-parchment'
              }`}
            >
              <Icon name={t.icon} size={16} />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 px-4 py-4 sm:px-5">
          {tab === 'items' && (
            <>
              {state.items.length === 0 ? (
                <Empty
                  icon="bag"
                  text="Тут поки порожньо. Предмети з’являються, коли виконуєш завдання й розмовляєш з героями."
                  onMap={onMap}
                />
              ) : (
                <div className="grid gap-3">
                  {state.items.map((id) => {
                    const it = ITEMS[id];
                    return (
                      <div key={id} className="card flex gap-3 p-3">
                        <ItemBadge item={id} size={52} />
                        <div className="min-w-0">
                          <div className="font-semibold text-parchment">{it.name}</div>
                          <div className="text-sm leading-snug text-parchment-dim">{it.desc}</div>
                          {it.usedIn && (
                            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-ember-500/15 px-2 py-0.5 text-xs text-ember-300">
                              <Icon name="hint" size={12} />
                              Знадобиться: {it.usedIn}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'fires' && (
            <div className="grid gap-3">
              <div className="card flex items-center justify-between p-3">
                <div>
                  <div className="text-xs uppercase tracking-[.25em] text-ember-300/80">Зібрано</div>
                  <div className="font-display text-3xl text-ember-200 tabnum">
                    {state.fires.length} / 7
                  </div>
                </div>
                <FiresHud fires={state.fires} size={30} />
              </div>
              {FIRE_ORDER.map((f) => {
                const lit = state.fires.includes(f);
                return (
                  <div key={f} className={`card flex gap-3 p-3 ${lit ? '' : 'opacity-70'}`}>
                    <div className="flex h-12 w-12 items-center justify-center">
                      <FireDot color={FIRES[f].color} lit={lit} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-parchment">{FIRES[f].name}</div>
                      <div className="text-sm text-parchment-dim">
                        {lit ? FIRES[f].line : `Ще темний. Шукай: ${FIRES[f].where}.`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'journal' && (
            <div className="grid gap-4">
              <div className="card flex items-center justify-between p-3 text-sm">
                <span className="text-parchment-dim">Таємних місць відкрито</span>
                <span className="font-semibold text-skyblue tabnum">
                  {state.secrets.length} / {SECRET_TASKS.length}
                </span>
              </div>
              {LOCATION_ORDER.map((loc) => (
                <LocationJournal key={loc} loc={loc} />
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function FireDot({ color, lit }: { color: string; lit: boolean }) {
  return (
    <span
      className="inline-block h-7 w-7 rounded-full border"
      style={{
        borderColor: lit ? '#fff6dc' : 'rgba(198,185,152,.5)',
        background: lit ? `radial-gradient(circle, #fff6dc 0%, ${color} 45%, ${color}00 75%)` : 'transparent',
        boxShadow: lit ? `0 0 18px ${color}` : 'none',
      }}
    />
  );
}

function LocationJournal({ loc }: { loc: LocationId }) {
  const { state } = useGame();
  const def = LOCATIONS[loc];
  const tasks = TASKS.filter((t) => t.loc === loc);
  const fire = def.fire ? FIRES[def.fire] : null;
  const fireLit = def.fire ? state.fires.includes(def.fire) : state.tasks['ga_ritual'];
  return (
    <div className="card p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon name={def.mapIcon} size={18} className="text-ember-300" />
          <span className="font-semibold text-parchment">{def.name}</span>
        </div>
        {fire && (
          <span className={`flex items-center gap-1 text-xs ${fireLit ? 'text-ember-200' : 'text-parchment-dim'}`}>
            <Icon name="flame" size={14} />
            {fireLit ? 'вогонь повернуто' : 'вогонь темний'}
          </span>
        )}
        {!fire && loc === 'gate' && (
          <span className={`text-xs ${fireLit ? 'text-ember-200' : 'text-parchment-dim'}`}>
            {fireLit ? 'відкрита' : 'зачинена'}
          </span>
        )}
      </div>
      <ul className="mt-2 space-y-1">
        {tasks.map((t) => {
          const st = taskStatus(state, t);
          return (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <Icon
                name={st === 'done' ? 'check' : st === 'locked' ? 'lock' : 'sparkle'}
                size={14}
                className={st === 'done' ? 'text-moss' : st === 'locked' ? 'text-parchment-dim/60' : 'text-ember-300'}
              />
              <span className={st === 'done' ? 'text-parchment-dim line-through decoration-moss/60' : st === 'locked' && t.secret ? 'text-parchment-dim/70 italic' : 'text-parchment'}>
                {st === 'locked' && t.secret ? '??? (таємниця)' : t.title}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Empty({ icon, text, onMap }: { icon: string; text: string; onMap: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-ember-500/40 text-ember-300/70">
        <Icon name={icon} size={28} />
      </span>
      <p className="max-w-xs text-sm text-parchment-dim">{text}</p>
      <Button variant="ghost" size="sm" icon="map" onClick={onMap}>
        Відкрити карту
      </Button>
    </div>
  );
}
