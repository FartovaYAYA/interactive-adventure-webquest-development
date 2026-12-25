import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import { IMAGES } from '../assets/images';
import { audio } from '../game/audio';
import type { GameEvent } from '../game/types';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Icon } from '../components/Icons';
import { Particles } from '../components/Particles';
import { Button, IconButton, Modal, NpcPortrait, ToastStack, TransitionOverlay } from '../components/ui';
import {
  CLUES, CLUE_IDS, LETTER_STRIPS, LOBBY_ITEMS, SCENES, SCENE_ORDER, SUSPECTS, SUSPECT_LIST, TESTIMONY_IDS, TIMELINE_EVENTS,
  nextStep, type MState, type PuzzleKey, type SceneId, type Spot, type SuspectId, type Tone,
} from './data';
import { ClockCabinet, HiddenScene, OrderPuzzle, SafePuzzle, SignalPuzzle, SimonPuzzle, TracksPuzzle } from './puzzles';
import { FinaleScreen, OrestTalk } from './Finale';

const SAVE_KEY = 'tayemnytsia-opivnochi-save-v1';

const initial: MState = {
  v: 1, started: false, screen: 'start', name: '', wish: '', scene: 'lobby',
  found: [], done: [], confessed: [], tones: {}, asked: [], hints: 0, muted: false, startedAt: 0,
};

type Action =
  | { type: 'NEW'; name: string; wish: string }
  | { type: 'CONTINUE' }
  | { type: 'SCREEN'; screen: MState['screen'] }
  | { type: 'GO'; scene: SceneId }
  | { type: 'FIND'; ids: string[] }
  | { type: 'DONE'; id: string }
  | { type: 'CONFESS'; id: string }
  | { type: 'TONE'; id: string; tone: Tone }
  | { type: 'ASK'; id: string }
  | { type: 'HINT' }
  | { type: 'MUTE'; muted: boolean }
  | { type: 'FINISH'; choice: Tone }
  | { type: 'RESET' };

const add = (arr: string[], v: string) => (arr.includes(v) ? arr : [...arr, v]);

function reducer(s: MState, a: Action): MState {
  switch (a.type) {
    case 'NEW':
      return { ...initial, muted: s.muted, started: true, screen: 'intro', name: a.name.trim(), wish: a.wish.trim(), startedAt: Date.now() };
    case 'CONTINUE':
      return { ...s, screen: 'play' };
    case 'SCREEN':
      return { ...s, screen: a.screen };
    case 'GO':
      return { ...s, scene: a.scene, screen: 'play' };
    case 'FIND':
      return { ...s, found: a.ids.reduce(add, s.found) };
    case 'DONE':
      return { ...s, done: add(s.done, a.id) };
    case 'CONFESS':
      return { ...s, confessed: add(s.confessed, a.id) };
    case 'TONE':
      return { ...s, tones: { ...s.tones, [a.id]: a.tone } };
    case 'ASK':
      return { ...s, asked: add(s.asked, a.id) };
    case 'HINT':
      return { ...s, hints: s.hints + 1 };
    case 'MUTE':
      return { ...s, muted: a.muted };
    case 'FINISH':
      return { ...s, choice: a.choice, finishedAt: s.finishedAt ?? Date.now(), screen: 'finale' };
    case 'RESET':
      return { ...initial, muted: s.muted };
    default:
      return s;
  }
}

function load(): MState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return initial;
    const p = JSON.parse(raw) as Partial<MState>;
    if (!p || !p.started || !Array.isArray(p.found)) return initial;
    const m: MState = {
      ...initial, ...p, screen: 'start',
      found: p.found ?? [], done: Array.isArray(p.done) ? p.done : [], confessed: Array.isArray(p.confessed) ? p.confessed : [],
      asked: Array.isArray(p.asked) ? p.asked : [], tones: p.tones && typeof p.tones === 'object' ? p.tones : {},
    };
    if (!SCENES[m.scene]) m.scene = 'lobby';
    return m;
  } catch {
    return initial;
  }
}

type NbTab = 'clues' | 'testimony' | 'suspects' | 'timeline';
type ModalState =
  | { t: 'read'; title: string; text: string; clue?: string }
  | { t: 'puzzle'; key: PuzzleKey }
  | { t: 'talk'; id: SuspectId }
  | { t: 'orest' }
  | { t: 'notebook'; tab: NbTab }
  | { t: 'map' }
  | { t: 'menu' };

const PUZZLE_INFO: Record<PuzzleKey, { title: string; brief: string }> = {
  hidden_lobby: { title: 'Огляд вестибюлю', brief: 'У півтемряві вестибюлю лишилися сліди. Знайди три речі, що не лежать на своєму місці.' },
  letter: { title: 'Клаптики листа', brief: 'Лист порвали на шість смужок. Склади його в правильному порядку, щоб прочитати.' },
  safe: { title: 'Сейф Ореста', brief: 'Кодовий замок із чотирма цифрами. Орест залишив підказку в листі.' },
  tracks: { title: 'Сліди на снігу', brief: 'Три набори слідів. Зістав кожен із господарем, ґрунтуючись на описі.' },
  signal: { title: 'Сигнал із вежі', brief: 'Зореслава записала мигання світла цифрами. Розшифруй слово.' },
  cabinet: { title: 'Шафа-годинник', brief: 'Механізм слухає лише один час. Постав стрілки так, як вимагає шафа.' },
  passage: { title: 'Дзеркальні колони', brief: 'Хід захищений: колони згасають, якщо повторити послідовність неправильно.' },
};

function Game() {
  const [s, dispatch] = useReducer(reducer, undefined, load);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toasts, setToasts] = useState<GameEvent[]>([]);
  const [trans, setTrans] = useState<{ kind: 'doors' | 'portal'; token: number } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [hint, setHint] = useState<{ text: string; scene: SceneId } | null>(null);
  const [intro, setIntro] = useState(true);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      if (s.started) localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      else localStorage.removeItem(SAVE_KEY);
    } catch {
      /* сховище недоступне */
    }
  }, [s]);
  useEffect(() => audio.setMuted(s.muted), [s.muted]);
  useEffect(() => {
    if (!s.started || s.screen === 'start') return;
    audio.startAmbient(s.screen === 'finale' ? 'finale' : s.screen === 'intro' ? 'start' : SCENES[s.scene].ambient);
  }, [s.started, s.screen, s.scene]);
  useEffect(() => () => audio.stopAmbient(), []);
  useEffect(() => {
    setHint(null);
  }, [s.found.length, s.done.length, s.confessed.length]);
  useEffect(() => {
    setIntro(true);
    const t = window.setTimeout(() => setIntro(false), 14000);
    return () => window.clearTimeout(t);
  }, [s.scene]);

  const toast = (text: string, kind: GameEvent['kind'] = 'item') => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, kind, text }].slice(-3));
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  };
  const find = (ids: string[]) => {
    const fresh = ids.filter((id) => !s.found.includes(id));
    if (!fresh.length) return;
    dispatch({ type: 'FIND', ids: fresh });
    audio.sfx('pick');
    fresh.forEach((id) => toast(`Нотатник: ${CLUES[id].title}`, CLUES[id].kind === 'clue' ? 'item' : 'info'));
  };
  const travel = (scene: SceneId, kind: 'doors' | 'portal' = 'doors') => {
    setModal(null);
    setTrans({ kind, token: Date.now() });
    audio.sfx(kind === 'doors' ? 'door' : 'portal');
    if (kind === 'portal') window.setTimeout(() => dispatch({ type: 'GO', scene }), 420);
    else dispatch({ type: 'GO', scene });
  };
  const deny = (text: string) => {
    audio.sfx('fail');
    setNotice(text);
  };
  const toggleMute = () => {
    audio.init();
    dispatch({ type: 'MUTE', muted: !s.muted });
  };
  const sceneOpen = (id: SceneId) => (id === 'passage' ? s.done.includes('cabinet') : id === 'tower' ? s.done.includes('door') : true);

  const onSpot = (sp: Spot) => {
    audio.init();
    if (sp.needs && !sp.needs(s)) return deny(sp.lockedText ?? 'Це поки що недоступно.');
    switch (sp.kind) {
      case 'examine':
        audio.sfx('open');
        dispatch({ type: 'DONE', id: sp.id });
        if (sp.clue) find([sp.clue]);
        setModal({ t: 'read', title: sp.title ?? sp.label, text: sp.text ?? '', clue: sp.clue });
        break;
      case 'npc':
        audio.sfx('talk');
        setModal({ t: 'talk', id: sp.npc! });
        break;
      case 'orest':
        setModal({ t: 'orest' });
        break;
      case 'door':
        if (!s.done.includes('passage')) return deny('Двері не піддаються. Колони поруч мов чекають на тебе: згадай їхню послідовність.');
        if (!s.found.includes('c_key')) return deny('Замок має форму шестерні. Потрібен ключ — Орест, схоже, залишив його в сейфі.');
        dispatch({ type: 'DONE', id: 'door' });
        travel('tower', 'doors');
        break;
      case 'puzzle': {
        const key = sp.puzzle!;
        if (s.done.includes(key)) {
          const rereads: Partial<Record<PuzzleKey, string>> = { letter: 'c_letter', safe: 'c_key', tracks: 'c_tracks', signal: 'c_light' };
          const r = rereads[key];
          if (r) setModal({ t: 'read', title: CLUES[r].title, text: CLUES[r].text });
          else if (key === 'cabinet') travel('passage', 'doors');
          else setNotice('Тут уже все знайдено.');
          return;
        }
        audio.sfx('open');
        setModal({ t: 'puzzle', key });
        break;
      }
    }
  };

  const solved = (key: PuzzleKey, clue?: string) => {
    dispatch({ type: 'DONE', id: key });
    if (clue) {
      find([clue]);
      setModal({ t: 'read', title: CLUES[clue].title, text: CLUES[clue].text, clue });
    } else setModal(null);
  };

  const renderPuzzle = (key: PuzzleKey): ReactNode => {
    switch (key) {
      case 'hidden_lobby':
        return (
          <HiddenScene
            image={IMAGES.station}
            filter={SCENES.lobby.filter}
            items={LOBBY_ITEMS}
            found={s.found}
            onFind={(c) => find([c])}
            onHint={() => dispatch({ type: 'HINT' })}
            onDone={() => solved('hidden_lobby')}
          />
        );
      case 'letter':
        return <OrderPuzzle items={LETTER_STRIPS} hint="Лист починається зі звернення й закінчується підписом." doneText="Лист складено" onSolve={() => solved('letter', 'c_letter')} />;
      case 'safe':
        return <SafePuzzle code="0101" onSolve={() => solved('safe', 'c_key')} />;
      case 'tracks':
        return <TracksPuzzle onSolve={() => solved('tracks', 'c_tracks')} />;
      case 'signal':
        return <SignalPuzzle numbers={[3, 7, 9, 1]} answer="ВЕЖА" onSolve={() => solved('signal', 'c_light')} />;
      case 'cabinet':
        return (
          <ClockCabinet
            onSolve={() => {
              dispatch({ type: 'DONE', id: 'cabinet' });
              toast('Шафа відчинилась: відкрито потайний хід', 'secret');
              travel('passage', 'doors');
            }}
          />
        );
      case 'passage':
        return (
          <SimonPuzzle
            onSolve={() => {
              dispatch({ type: 'DONE', id: 'passage' });
              setModal(null);
              audio.sfx('open');
              setNotice('Колони згасли, а в стіні клацнув механізм: тепер можна підійти до бронзових дверей.');
            }}
          />
        );
    }
  };

  const scene = SCENES[s.scene];
  const step = nextStep(s);

  return (
    <>
      {(!s.started || s.screen === 'start') && (
        <StartScreen s={s} onNew={(n, w) => { audio.init(); audio.sfx('door'); dispatch({ type: 'NEW', name: n, wish: w }); }} onContinue={() => { audio.init(); audio.sfx('door'); dispatch({ type: 'CONTINUE' }); }} onMute={toggleMute} />
      )}
      {s.started && s.screen === 'intro' && <IntroScreen name={s.name} onDone={() => dispatch({ type: 'SCREEN', screen: 'play' })} />}
      {s.started && s.screen === 'play' && (
        <div className="relative h-dvh w-full select-none overflow-hidden bg-night-950">
          <img key={scene.id} src={IMAGES[scene.image]} alt="" draggable={false} className="anim-fade-in absolute inset-0 h-full w-full object-cover" style={{ filter: scene.filter }} />
          <div className="absolute inset-0 bg-gradient-to-b from-night-950/60 via-transparent to-night-950/85" />
          <div className="vignette absolute inset-0" />
          <Particles mode={scene.particles} />

          <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[.3em] text-ember-300/90 text-shadow-sm">Місце події</div>
              <h2 className="font-display truncate text-2xl font-semibold leading-tight text-parchment text-shadow sm:text-3xl">{scene.name}</h2>
              <div className="hidden text-sm text-parchment-dim text-shadow-sm sm:block">{scene.subtitle}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="panel-soft hidden items-center gap-1.5 px-3 py-1.5 text-sm text-parchment-dim sm:flex">
                <Icon name="search" size={16} className="text-ember-300" />
                <b className="tabnum text-ember-200">{s.found.filter((i) => CLUE_IDS.includes(i)).length}/{CLUE_IDS.length}</b>
              </div>
              <IconButton icon="book" label="Нотатник" onClick={() => setModal({ t: 'notebook', tab: 'clues' })} />
              <IconButton icon="map" label="Карта маєтку" onClick={() => setModal({ t: 'map' })} />
              <IconButton icon={s.muted ? 'mute' : 'sound'} label="Звук" onClick={toggleMute} />
              <IconButton icon="menu" label="Меню" onClick={() => setModal({ t: 'menu' })} />
            </div>
          </header>

          {scene.spots.map((sp) => (
            <SpotButton key={sp.id} sp={sp} s={s} onClick={() => onSpot(sp)} />
          ))}

          {intro && (
            <div className="panel-soft anim-rise absolute inset-x-3 bottom-28 z-20 cursor-pointer p-4 sm:inset-x-auto sm:bottom-28 sm:left-6 sm:max-w-md" onClick={() => setIntro(false)}>
              <div className="flex items-start justify-between gap-3">
                <div className="font-display text-xl font-semibold text-ember-200">{scene.name}</div>
                <span className="text-xs uppercase tracking-widest text-ember-300/90">Далі</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-parchment-dim">{scene.intro}</p>
            </div>
          )}

          <footer className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center p-3 sm:p-4">
            <div className="panel-soft flex max-w-[min(94vw,720px)] items-center gap-3 px-4 py-2">
              <Icon name="hint" size={18} className="shrink-0 text-ember-300" />
              <div className="min-w-0 flex-1 text-sm text-parchment sm:text-base">
                {hint ? hint.text : 'Огляд місць, розмови, докази: усе це веде до Ореста.'}
              </div>
              {hint && hint.scene !== s.scene && sceneOpen(hint.scene) && (
                <Button size="sm" variant="ghost" icon="arrowRight" onClick={() => travel(hint.scene, 'portal')}>Піти</Button>
              )}
              {!hint && (
                <Button size="sm" variant="ghost" onClick={() => { dispatch({ type: 'HINT' }); setHint(step); }}>
                  Підказка
                </Button>
              )}
            </div>
          </footer>
        </div>
      )}
      {s.started && s.screen === 'finale' && (
        <FinaleScreen
          s={s}
          onToggleMute={toggleMute}
          onBack={() => dispatch({ type: 'SCREEN', screen: 'play' })}
          onRestart={() => { setModal(null); dispatch({ type: 'RESET' }); }}
        />
      )}

      {modal?.t === 'read' && (
        <Modal onClose={() => setModal(null)} className="max-w-md p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ember-500/40 text-ember-300">
            <Icon name={modal.clue ? CLUES[modal.clue].icon : 'search'} size={26} />
          </div>
          <h3 className="font-display mt-3 text-2xl font-semibold text-ember-200">{modal.title}</h3>
          <p className="mt-2 leading-relaxed text-parchment-dim">{modal.text}</p>
          {modal.clue && <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-ember-500/15 px-3 py-1 text-xs text-ember-300"><Icon name="book" size={13} /> Записано до нотатника</div>}
          <div className="mt-5"><Button icon="check" onClick={() => setModal(null)}>Зрозуміло</Button></div>
        </Modal>
      )}
      {modal?.t === 'puzzle' && (
        <Modal onClose={() => setModal(null)} className="max-w-[760px]" z={60}>
          <header className="flex items-start justify-between gap-3 border-b border-ember-500/20 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">{scene.name}</div>
              <h3 className="font-display text-2xl font-semibold leading-tight text-ember-200">{PUZZLE_INFO[modal.key].title}</h3>
              <p className="mt-1 text-sm leading-snug text-parchment-dim">{PUZZLE_INFO[modal.key].brief}</p>
            </div>
            <button type="button" onClick={() => setModal(null)} aria-label="Закрити" className="shrink-0 rounded-full p-1 text-parchment-dim hover:text-ember-300"><Icon name="close" size={22} /></button>
          </header>
          <div className="relative p-3 sm:p-5">{renderPuzzle(modal.key)}</div>
        </Modal>
      )}
      {modal?.t === 'talk' && <Talk key={modal.id} id={modal.id} s={s} dispatch={dispatch} find={find} onClose={() => setModal(null)} />}
      {modal?.t === 'orest' && (
        <OrestTalk onClose={() => setModal(null)} onFinish={(t) => { setModal(null); setTrans({ kind: 'portal', token: Date.now() }); audio.sfx('portal'); window.setTimeout(() => dispatch({ type: 'FINISH', choice: t }), 420); }} />
      )}
      {modal?.t === 'notebook' && (
        <Notebook
          s={s}
          tab={modal.tab}
          onTab={(tab) => setModal({ t: 'notebook', tab })}
          onClose={() => setModal(null)}
          onTimeline={() => { dispatch({ type: 'DONE', id: 'timeline' }); toast('Хроніку вечора відновлено', 'secret'); }}
        />
      )}
      {modal?.t === 'map' && (
        <Modal onClose={() => setModal(null)} className="max-w-3xl p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-semibold text-ember-200">Карта маєтку</h3>
            <IconButton icon="close" label="Закрити" size={36} onClick={() => setModal(null)} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {SCENE_ORDER.map((id) => {
              const sc = SCENES[id];
              const open = sceneOpen(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => { if (!open) return deny(id === 'passage' ? 'За шафою-годинником щось є… але вона ще зачинена.' : 'Двері вежі ще зачинені.'); if (id === s.scene) return setModal(null); travel(id, 'portal'); }}
                  className={cn('group relative h-28 overflow-hidden rounded-xl border text-left transition', id === s.scene ? 'border-skyblue/70' : open ? 'border-ember-500/40 hover:border-ember-400' : 'border-parchment-dim/20')}
                >
                  <img src={IMAGES[sc.image]} alt="" className={cn('absolute inset-0 h-full w-full object-cover transition group-hover:scale-105', !open && 'blur-sm grayscale')} style={{ filter: open ? sc.filter : undefined }} />
                  <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
                    <div>
                      <div className="font-display text-lg font-semibold text-parchment text-shadow">{open ? sc.name : '???'}</div>
                      <div className="text-xs text-parchment-dim">{open ? (id === s.scene ? 'ти тут' : sc.subtitle) : 'зачинено'}</div>
                    </div>
                    <Icon name={open ? 'arrowRight' : 'lock'} size={18} className="text-ember-300" />
                  </div>
                </button>
              );
            })}
          </div>
        </Modal>
      )}
      {modal?.t === 'menu' && (
        <Modal onClose={() => setModal(null)} className="max-w-md p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl text-ember-200">Меню</h3>
            <span className="text-xs text-parchment-dim">доказів: {s.found.filter((i) => CLUE_IDS.includes(i)).length}/{CLUE_IDS.length}</span>
          </div>
          <div className="mt-4 grid gap-2">
            <Button icon="arrowRight" onClick={() => setModal(null)}>Продовжити</Button>
            <Button variant="ghost" icon="book" onClick={() => setModal({ t: 'notebook', tab: 'clues' })}>Нотатник</Button>
            <Button variant="ghost" icon="map" onClick={() => setModal({ t: 'map' })}>Карта маєтку</Button>
            <Button variant="ghost" icon={s.muted ? 'mute' : 'sound'} onClick={toggleMute}>Звук: {s.muted ? 'вимкнено' : 'увімкнено'}</Button>
            <a href="#/expedition" className="btn btn-ghost px-5 py-2.5 text-base"><Icon name="gate" size={18} /> Інший квест: Експедиція у 2027 рік</a>
            <Button variant="danger" icon="refresh" onClick={() => setConfirmReset(true)}>Почати заново</Button>
          </div>
          <p className="mt-4 text-xs text-parchment-dim/80">Прогрес зберігається автоматично в цьому браузері.</p>
        </Modal>
      )}
      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)} className="max-w-sm p-6 text-center" z={75}>
          <h3 className="font-display text-2xl text-ember-200">Почати розслідування заново?</h3>
          <p className="mt-2 text-parchment-dim">Усі докази, свідчення й прогрес буде втрачено.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="danger" onClick={() => { setConfirmReset(false); setModal(null); dispatch({ type: 'RESET' }); }}>Так, заново</Button>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>Лишити</Button>
          </div>
        </Modal>
      )}
      {notice && (
        <Modal onClose={() => setNotice(null)} className="max-w-sm p-6 text-center" z={80}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ember-500/40 text-ember-300"><Icon name="info" size={26} /></div>
          <p className="mt-3 text-parchment">{notice}</p>
          <Button className="mt-5" variant="ghost" onClick={() => setNotice(null)}>Зрозуміло</Button>
        </Modal>
      )}
      {trans && <TransitionOverlay key={trans.token} kind={trans.kind} token={trans.token} onDone={() => setTrans(null)} />}
      <ToastStack toasts={toasts} />
    </>
  );
}

// ───────────────────────── активні точки
function SpotButton({ sp, s, onClick }: { sp: Spot; s: MState; onClick: () => void }) {
  const locked = sp.needs ? !sp.needs(s) : false;
  const isDone =
    sp.kind === 'examine' ? s.done.includes(sp.id)
    : sp.kind === 'puzzle' ? s.done.includes(sp.puzzle!)
    : sp.kind === 'npc' ? s.confessed.includes(sp.npc!)
    : sp.kind === 'door' ? s.done.includes('door')
    : false;

  if (sp.kind === 'npc' && sp.npc) {
    const sus = SUSPECTS[sp.npc];
    return (
      <button type="button" onClick={onClick} style={{ left: `${sp.x}%`, top: `${sp.y}%` }} className="group absolute z-10 flex -translate-x-1/2 -translate-y-full flex-col items-center outline-none" aria-label={`Говорити: ${sus.name}`}>
        <span className="anim-float relative block aspect-[2/3] w-12 overflow-hidden rounded-lg border-2 border-ember-400/80 shadow-xl ring-2 ring-night-950/60 transition group-hover:scale-105 sm:w-16">
          <NpcPortrait npc={sus.npc} className="h-full w-full" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-950/95 to-transparent p-1 text-center text-[10px] font-semibold text-ember-200 text-shadow sm:text-[11px]">{sus.name}</span>
          {isDone ? <span className="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-bl-md bg-moss text-night-950"><Icon name="check" size={11} strokeWidth={3} /></span> : <span className="pulse-ring absolute -right-1 -top-1 h-3 w-3 rounded-full bg-ember-400 text-ember-400" />}
        </span>
        <span className="mt-1 rounded-full bg-night-950/70 px-2 py-0.5 text-[11px] uppercase tracking-wider text-ember-200">{isDone ? 'зізнався' : 'Говорити'}</span>
      </button>
    );
  }

  const tone = isDone ? 'text-moss border-moss/40' : locked ? 'text-parchment-dim/80 border-parchment-dim/40' : sp.kind === 'orest' ? 'text-ember-200 border-ember-300' : 'text-ember-300 border-ember-400/60';
  return (
    <button type="button" onClick={onClick} style={{ left: `${sp.x}%`, top: `${sp.y}%` }} className="group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center outline-none" aria-label={sp.label}>
      <span className={cn('relative flex items-center justify-center rounded-full border bg-night-900/70 backdrop-blur transition duration-200 group-hover:scale-110 group-active:scale-95', isDone ? 'h-9 w-9 opacity-80' : 'h-12 w-12 sm:h-14 sm:w-14', !isDone && !locked && 'pulse-ring shadow-[0_0_24px_rgba(233,162,59,.35)]', locked && 'border-dashed', tone)}>
        <Icon name={locked ? 'lock' : isDone ? 'check' : sp.icon} size={isDone ? 18 : 24} />
      </span>
      <span className={cn('mt-1 whitespace-nowrap rounded-full bg-night-950/70 px-2 py-0.5 text-xs text-shadow-sm', isDone ? 'text-parchment-dim/70' : 'text-parchment')}>{sp.label}</span>
    </button>
  );
}

// ───────────────────────── допит
function Talk({ id, s, dispatch, find, onClose }: { id: SuspectId; s: MState; dispatch: (a: Action) => void; find: (ids: string[]) => void; onClose: () => void }) {
  const sus = SUSPECTS[id];
  const tone = s.tones[id];
  const confessed = s.confessed.includes(id);
  const [line, setLine] = useState<string>(() => (tone ? (s.confessed.includes(id) ? sus.after : sus.statement) : sus.look));
  const [mode, setMode] = useState<'menu' | 'evidence'>('menu');
  const [note, setNote] = useState('');
  const clues = s.found.filter((c) => CLUE_IDS.includes(c));

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const open = (t: Tone) => {
    const o = sus.openers.find((x) => x.tone === t)!;
    dispatch({ type: 'TONE', id, tone: t });
    setLine(`${o.reply}\n\n${sus.statement}`);
    audio.sfx('talk');
  };
  const ask = (tp: Suspect_Topic) => {
    dispatch({ type: 'ASK', id: tp.id });
    setLine(tp.answer);
    setNote(tp.gives ? 'Нотатник оновлено.' : '');
    if (tp.gives) find([tp.gives]);
    audio.sfx('talk');
  };
  const show = (clueId: string) => {
    setMode('menu');
    const c = sus.confront[clueId];
    if (confessed) {
      setLine(sus.after);
      setNote('');
    } else if (c) {
      dispatch({ type: 'CONFESS', id });
      find(c.gives);
      setLine(c.reaction);
      setNote('Зізнання отримано. Свідчення записано до нотатника.');
      audio.sfx('success');
    } else {
      setLine(sus.stubborn);
      setNote('');
      audio.sfx('fail');
    }
  };

  return (
    <div className="anim-fade-in fixed inset-0 z-[65] flex items-end justify-center bg-night-950/55 p-2 sm:items-center sm:p-6">
      <div className="panel anim-rise scroll-thin relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-4 sm:p-6">
        <button type="button" onClick={onClose} aria-label="Завершити розмову" className="absolute right-3 top-3 rounded-full p-1 text-parchment-dim transition hover:text-ember-300"><Icon name="close" size={20} /></button>
        <div className="flex gap-4 sm:gap-6">
          <NpcPortrait npc={sus.npc} className="aspect-[2/3] w-14 shrink-0 rounded-xl border border-ember-500/40 sm:w-36" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">
              {sus.name} · {sus.role}
              {confessed && <span className="ml-2 rounded-full bg-moss/20 px-2 py-0.5 text-moss">зізнання отримано</span>}
            </div>
            <p key={line} className="anim-fade-in font-display mt-2 whitespace-pre-line text-lg leading-snug text-parchment sm:text-2xl">{line}</p>
            {note && <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-ember-500/15 px-3 py-1 text-xs text-ember-300"><Icon name="book" size={13} /> {note}</div>}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {!tone ? (
            sus.openers.map((o, i) => (
              <button key={o.tone} type="button" className="btn btn-ghost anim-rise w-full justify-start px-4 py-3 text-left text-sm sm:text-base" style={{ animationDelay: `${i * 80}ms` }} onClick={() => { audio.sfx('click'); open(o.tone); }}>
                <Icon name={o.tone === 'kind' ? 'heart' : 'arrowRight'} size={16} className="text-ember-300" />
                <span>{o.text}</span>
              </button>
            ))
          ) : mode === 'evidence' ? (
            <>
              <div className="text-xs uppercase tracking-[.25em] text-ember-300/80">Яким доказом ви відповісте?</div>
              {clues.length === 0 && <div className="text-sm text-parchment-dim">У нотатнику ще немає доказів.</div>}
              <div className="grid gap-2 sm:grid-cols-2">
                {clues.map((c) => (
                  <button key={c} type="button" className="btn btn-ghost justify-start px-3 py-2 text-left text-sm" onClick={() => { audio.sfx('click'); show(c); }}>
                    <Icon name={CLUES[c].icon} size={16} className="text-ember-300" />
                    <span>{CLUES[c].title}</span>
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" icon="arrowLeft" onClick={() => setMode('menu')}>Назад</Button>
            </>
          ) : (
            <>
              {sus.topics.map((tp) => (
                <button key={tp.id} type="button" className="btn btn-ghost w-full justify-start px-4 py-3 text-left text-sm sm:text-base" onClick={() => { audio.sfx('click'); ask(tp); }}>
                  <Icon name="talk" size={16} className="text-ember-300" />
                  <span>{tp.ask}</span>
                </button>
              ))}
              {!confessed && (
                <button type="button" className="btn btn-primary w-full justify-start px-4 py-3 text-left text-sm sm:text-base" onClick={() => { audio.sfx('click'); setMode('evidence'); }}>
                  <Icon name="search" size={16} />
                  <span>Пред’явити доказ</span>
                </button>
              )}
              <Button variant="ghost" size="sm" icon="check" onClick={onClose}>Завершити розмову</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
type Suspect_Topic = (typeof SUSPECTS)[SuspectId]['topics'][number];

// ───────────────────────── нотатник
function Notebook({ s, tab, onTab, onClose, onTimeline }: { s: MState; tab: NbTab; onTab: (t: NbTab) => void; onClose: () => void; onTimeline: () => void }) {
  const tests = TESTIMONY_IDS.filter((t) => s.found.includes(t));
  const tabs: { id: NbTab; label: string; icon: string }[] = [
    { id: 'clues', label: 'Докази', icon: 'search' },
    { id: 'testimony', label: 'Свідчення', icon: 'talk' },
    { id: 'suspects', label: 'Гості', icon: 'heart' },
    { id: 'timeline', label: 'Хроніка', icon: 'clock' },
  ];
  return (
    <Modal onClose={onClose} className="max-w-3xl" z={62}>
      <header className="flex items-center justify-between gap-3 border-b border-ember-500/20 px-4 py-3 sm:px-5">
        <h3 className="font-display text-2xl font-semibold text-ember-200">Нотатник детектива</h3>
        <IconButton icon="close" label="Закрити" size={36} onClick={onClose} />
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b border-ember-500/15 px-3 pt-3">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => onTab(t.id)} className={cn('flex shrink-0 items-center gap-1.5 rounded-t-lg border-b-2 px-3 py-2 text-sm transition', tab === t.id ? 'border-ember-400 text-ember-200' : 'border-transparent text-parchment-dim hover:text-parchment')}>
            <Icon name={t.icon} size={16} />
            {t.label}
          </button>
        ))}
      </nav>
      <div className="p-4 sm:p-5">
        {tab === 'clues' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {CLUE_IDS.map((id) => {
              const f = s.found.includes(id);
              return (
                <div key={id} className={cn('card flex gap-3 p-3', !f && 'opacity-50')}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ember-500/35 text-ember-300"><Icon name={f ? CLUES[id].icon : 'lock'} size={22} /></span>
                  <div>
                    <div className="font-semibold text-parchment">{f ? CLUES[id].title : '???'}</div>
                    <div className="text-sm leading-snug text-parchment-dim">{f ? CLUES[id].text : 'Ще не знайдено.'}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === 'testimony' && (
          tests.length === 0 ? (
            <p className="py-10 text-center text-parchment-dim">Свідчень поки немає. Поговоріть із гостями й покажіть їм докази.</p>
          ) : (
            <div className="grid gap-3">
              {tests.map((id) => (
                <div key={id} className="card p-3">
                  <div className="font-semibold text-ember-200">{CLUES[id].title}</div>
                  <div className="mt-1 text-sm leading-snug text-parchment-dim">{CLUES[id].text}</div>
                </div>
              ))}
            </div>
          )
        )}
        {tab === 'suspects' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {SUSPECT_LIST.map((x) => (
              <div key={x.id} className="card flex gap-3 p-3">
                <NpcPortrait npc={x.npc} className="aspect-[2/3] w-14 shrink-0 rounded-lg border border-ember-500/40" />
                <div className="min-w-0">
                  <div className="font-semibold text-parchment">{x.name}</div>
                  <div className="text-xs text-parchment-dim">{x.role}</div>
                  <div className={cn('mt-1 text-xs', s.confessed.includes(x.id) ? 'text-moss' : s.tones[x.id] ? 'text-ember-300' : 'text-parchment-dim/70')}>
                    {s.confessed.includes(x.id) ? 'Зізнання отримано' : s.tones[x.id] ? 'Допитано, щось приховує' : 'Ще не допитано'}
                  </div>
                  {s.tones[x.id] && <div className="mt-1 text-sm italic leading-snug text-parchment-dim">«{x.statement}»</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 'timeline' && (
          s.done.includes('timeline') ? (
            <ol className="grid gap-2">
              {TIMELINE_EVENTS.map((e, i) => (
                <li key={i} className="card flex items-center gap-3 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-moss/20 text-xs text-moss tabnum">{i + 1}</span>
                  <span className="text-parchment">{e}</span>
                </li>
              ))}
            </ol>
          ) : tests.length < 3 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-ember-500/40 text-ember-300"><Icon name="lock" size={24} /></span>
              <p className="max-w-sm text-parchment-dim">Для хроніки потрібно хоча б три свідчення. Зараз: {tests.length} з 3.</p>
            </div>
          ) : (
            <OrderPuzzle
              items={TIMELINE_EVENTS}
              hint="Спирайся на час зі свідчень. Що Орест міг зробити між вісім до дванадцятої й півночі?"
              doneText="Хроніку відновлено"
              onSolve={onTimeline}
              prefix={
                <div className="mb-3 grid gap-1.5 rounded-xl border border-ember-500/20 bg-night-900/50 p-3 text-xs text-parchment-dim sm:text-sm">
                  {tests.map((t) => <div key={t}><b className="text-ember-200">{CLUES[t].title}:</b> {CLUES[t].text}</div>)}
                </div>
              }
            />
          )
        )}
      </div>
    </Modal>
  );
}

// ───────────────────────── старт і вступ
function StartScreen({ s, onNew, onContinue, onMute }: { s: MState; onNew: (n: string, w: string) => void; onContinue: () => void; onMute: () => void }) {
  const [name, setName] = useState(s.name);
  const [wish, setWish] = useState(s.wish);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <img src={IMAGES.station} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.6) hue-rotate(-8deg)' }} draggable={false} />
      <div className="absolute inset-0 bg-night-950/40" />
      <div className="vignette absolute inset-0" />
      <Particles mode="snow" />
      <div className="absolute right-3 top-3 z-20"><IconButton icon={s.muted ? 'mute' : 'sound'} label="Звук" onClick={onMute} /></div>
      <div className="scroll-thin relative z-10 flex h-full flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
        <div className="anim-rise max-w-2xl">
          <div className="text-xs uppercase tracking-[.4em] text-ember-300 text-shadow-sm">Новорічний детективний вебквест</div>
          <h1 className="font-display gold-text mt-3 text-5xl font-bold leading-none sm:text-7xl">Таємниця Зниклого Опівночі</h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-parchment text-shadow sm:text-lg">
            Новорічна ніч у маєтку «Північна зоря». Рівно о дванадцятій господар, колекціонер годинників Орест Вечірній, зникає з замкненої зали. П’ятеро гостей — і кожен щось приховує. Ти єдиний, кому Орест устиг написати.
          </p>
          <div className="panel mx-auto mt-7 max-w-md p-4 text-left sm:p-5">
            <label className="block text-sm text-parchment-dim">
              Як звати детектива?
              <input className="input mt-1" value={name} maxLength={24} placeholder="Детектив" onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="mt-3 block text-sm text-parchment-dim">
              Твоя мрія на 2027 рік <span className="opacity-70">(необов’язково)</span>
              <input className="input mt-1" value={wish} maxLength={80} placeholder="Наприклад: щоб усі були вдома" onChange={(e) => setWish(e.target.value)} />
            </label>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {s.started ? (
                <>
                  <Button icon="arrowRight" className="flex-1" onClick={onContinue}>Продовжити розслідування</Button>
                  <Button variant="ghost" className="flex-1" onClick={() => setConfirm(true)}>Нова гра</Button>
                </>
              ) : (
                <Button icon="arrowRight" size="lg" className="flex-1" onClick={() => onNew(name || 'Детектив', wish)}>Почати розслідування</Button>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-parchment-dim/90">
            <span>7 локацій</span><span>5 підозрюваних</span><span>12 доказів</span><span>7 завдань</span><span>3 фінали</span>
          </div>
          <a href="#/expedition" className="mt-5 inline-block text-sm text-ember-300 underline decoration-ember-500/40 underline-offset-4 hover:text-ember-200">
            Інший квест: «Експедиція у 2027 рік: у пошуках світла»
          </a>
        </div>
      </div>
      {confirm && (
        <Modal onClose={() => setConfirm(false)} className="max-w-md p-6 text-center">
          <h3 className="font-display text-2xl text-ember-200">Почати заново?</h3>
          <p className="mt-2 text-parchment-dim">Поточний прогрес буде втрачено.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="danger" onClick={() => onNew(name || 'Детектив', wish)}>Так, нова гра</Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>Лишити прогрес</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function IntroScreen({ name, onDone }: { name: string; onDone: () => void }) {
  const [i, setI] = useState(0);
  const slides = [
    { title: '31 грудня, 23:40', img: IMAGES.station, text: `${name || 'Детективе'}, ви в’їжджаєте до маєтку «Північна зоря». Сніг лягає на ґанок, у вікнах — вогні новорічного бала. У кишені — запрошення: «Прийдіть до півночі. Мені потрібен погляд збоку».` },
    { title: '23:59', img: IMAGES.workshop, text: 'Гості збираються в Годинниковій залі на спільний тост. Господар, Орест Вечірній, сидить у кріслі й усміхається. Годинник заносить руку для першого удару…' },
    { title: '00:00', img: IMAGES.library, text: 'Світло блимає. Крісло порожнє. Двері зали замкнені зсередини, а годинник мовчить. Орест зник у ту мить, коли минув старий рік. Знайди його до світанку.' },
  ];
  const sl = slides[i];
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <img key={i} src={sl.img} alt="" className="anim-fade-in absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.55)' }} draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-night-950/95 via-night-950/40 to-night-950/60" />
      <Particles mode="snow" />
      <div className="relative z-10 flex h-full items-center justify-center px-5">
        <div key={i} className="anim-rise max-w-xl text-center">
          <div className="font-display gold-text text-5xl font-bold sm:text-6xl">{sl.title}</div>
          <p className="mt-5 text-lg leading-relaxed text-parchment text-shadow">{sl.text}</p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button size="lg" icon="arrowRight" onClick={() => (i < slides.length - 1 ? setI(i + 1) : onDone())}>{i < slides.length - 1 ? 'Далі' : 'Почати розслідування'}</Button>
            {i < slides.length - 1 && <Button variant="ghost" size="lg" onClick={onDone}>Пропустити</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MysteryApp() {
  return (
    <ErrorBoundary>
      <Game />
    </ErrorBoundary>
  );
}
