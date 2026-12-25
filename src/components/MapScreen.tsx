import { LOCATIONS, LOCATION_ORDER, MAP_EDGES } from '../game/data/locations';
import { FIRES } from '../game/data/fires';
import { canTravel, suggestNext, useGame } from '../game/state';
import type { LocationId } from '../game/types';
import { Icon } from './Icons';
import { Particles } from './Particles';
import { Button, FiresHud, FireOrb, IconButton } from './ui';
import { cn } from '../utils/cn';

const CONTOURS = [
  'M0,18 C30,8 55,32 85,20 S135,4 160,16',
  'M0,44 C40,28 62,58 100,42 S140,28 160,46',
  'M0,70 C22,60 62,86 100,68 S140,56 160,74',
  'M0,92 C40,82 80,106 120,90 S150,80 160,96',
  'M10,0 C20,30 5,60 25,100',
  'M110,0 C100,25 130,55 115,100',
];

export function MapScreen({ onTravel, onBack }: { onTravel: (loc: LocationId) => void; onBack: () => void }) {
  const { state } = useGame();
  const next = suggestNext(state);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 35%, #1c3350 0%, #0c1626 55%, #070d18 100%)' }}
      />
      <Particles mode="snow" density={0.5} />

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <IconButton icon="arrowLeft" label="Повернутися до локації" onClick={onBack} />
          <div>
            <div className="text-[11px] uppercase tracking-[.3em] text-ember-300/90">Експедиція</div>
            <h2 className="font-display text-2xl font-semibold text-parchment text-shadow sm:text-3xl">Карта подорожі</h2>
          </div>
        </div>
        <div className="panel-soft hidden items-center px-3 py-1.5 sm:flex">
          <FiresHud fires={state.fires} size={24} />
        </div>
      </header>

      {/* Мапа */}
      <div
        className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2"
        style={{ width: 'min(100%, calc(78dvh * 1.6), 1100px)', aspectRatio: '16 / 10' }}
      >
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
          {CONTOURS.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="rgba(111,179,232,.12)" strokeWidth=".5" />
          ))}
          <path d="M0,52 C30,48 50,60 80,54 S120,40 160,50" fill="none" stroke="rgba(111,179,232,.22)" strokeWidth=".8" />
          {MAP_EDGES.map(([a, b, secret]) => {
            const A = LOCATIONS[a].mapPos;
            const B = LOCATIONS[b].mapPos;
            const open = canTravel(state, b) || state.visited.includes(b);
            return (
              <line
                key={`${a}-${b}`}
                x1={A.x * 1.6}
                y1={A.y}
                x2={B.x * 1.6}
                y2={B.y}
                stroke={secret ? 'rgba(111,179,232,.55)' : open ? 'rgba(233,162,59,.55)' : 'rgba(198,185,152,.22)'}
                strokeWidth={open ? 0.7 : 0.5}
                strokeDasharray={secret ? '2 2' : open ? '0' : '1.5 2'}
              />
            );
          })}
        </svg>

        {LOCATION_ORDER.map((loc) => {
          const def = LOCATIONS[loc];
          const open = canTravel(state, loc);
          const current = state.current === loc;
          const fire = def.fire;
          const done = fire ? state.fires.includes(fire) : state.tasks['ga_ritual'];
          const isNext = next === loc;
          return (
            <button
              key={loc}
              type="button"
              onClick={() => onTravel(loc)}
              style={{ left: `${def.mapPos.x}%`, top: `${def.mapPos.y}%` }}
              className={cn(
                'group absolute flex w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 outline-none sm:w-36',
              )}
              aria-label={def.name}
            >
              <span
                className={cn(
                  'relative flex h-14 w-14 items-center justify-center rounded-full border-2 bg-night-900/80 backdrop-blur transition duration-200 group-hover:scale-110 group-active:scale-95 sm:h-16 sm:w-16',
                  done
                    ? 'border-moss/70 text-moss'
                    : open
                      ? 'border-ember-400 text-ember-300 shadow-[0_0_26px_rgba(233,162,59,.4)]'
                      : 'border-parchment-dim/35 text-parchment-dim/70',
                  isNext && !done && 'pulse-ring text-ember-300',
                  current && 'ring-4 ring-skyblue/60',
                )}
              >
                <Icon name={done && fire ? 'flame' : open ? def.mapIcon : 'lock'} size={26} />
                {done && fire && (
                  <span className="absolute -right-1 -top-1">
                    <FireOrb color={FIRES[fire].color} lit size={22} />
                  </span>
                )}
                {loc === 'gate' && !done && (
                  <span className="absolute -bottom-2 whitespace-nowrap rounded-full bg-night-950 px-1.5 text-[10px] text-ember-300 tabnum">
                    {Math.min(state.fires.length, 6)}/6
                  </span>
                )}
              </span>
              <span className="text-center text-xs font-semibold leading-tight text-parchment text-shadow sm:text-sm">
                {def.name}
              </span>
              <span
                className={cn(
                  'text-[10px] uppercase tracking-wider text-shadow sm:text-[11px]',
                  done ? 'text-moss' : open ? 'text-ember-300' : 'text-parchment-dim/80',
                )}
              >
                {current
                  ? 'ти тут'
                  : done
                    ? 'вогонь повернуто'
                    : loc === 'gate'
                      ? `чекає на вогні (${Math.min(state.fires.length, 6)}/6)`
                      : open
                        ? 'доступно'
                        : 'потрібен квиток'}
              </span>
            </button>
          );
        })}
      </div>

      <footer className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-3 sm:flex-row sm:justify-between sm:p-4">
        <div className="panel-soft flex items-center gap-2 px-4 py-2 text-sm">
          <Icon name="hint" size={18} className="text-ember-300" />
          <span className="text-parchment-dim">
            {next ? (
              <>
                Підказка: наступний крок — <b className="text-ember-200">{LOCATIONS[next].name}</b>
              </>
            ) : (
              'Усі вогні зібрано. Брама чекає.'
            )}
          </span>
        </div>
        <div className="hidden items-center gap-3 text-xs text-parchment-dim/80 sm:flex">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-moss" /> вогонь повернуто</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-ember-400" /> доступно</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-parchment-dim/50" /> зачинено</span>
        </div>
        <Button variant="ghost" size="sm" icon="arrowLeft" onClick={onBack}>
          До локації
        </Button>
      </footer>
    </div>
  );
}
