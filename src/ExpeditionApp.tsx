import { useEffect, useRef, useState } from 'react';
import { GameProvider, useGame, type TaskStatus } from './game/state';
import { TASK_BY_ID, LOCATIONS } from './game/data/locations';
import { ITEMS } from './game/data/items';
import { audio } from './game/audio';
import type { FireId, GameEvent, ItemId, LocationId, NpcId, RewardConfig, Task } from './game/types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StartScreen } from './components/StartScreen';
import { SceneScreen, type InvTab } from './components/SceneScreen';
import { MapScreen } from './components/MapScreen';
import { FinaleScreen } from './components/FinaleScreen';
import { Dialogue } from './components/Dialogue';
import { Inventory } from './components/Inventory';
import { PuzzleShell } from './components/puzzles/PuzzleShell';
import { Button, Modal, RewardModal, ToastStack, TransitionOverlay } from './components/ui';
import { Icon } from './components/Icons';

export default function ExpeditionApp() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <Game />
      </GameProvider>
    </ErrorBoundary>
  );
}

interface RewardData {
  title: string;
  text?: string;
  items: ItemId[];
  fires: FireId[];
}

function Game() {
  const { state, dispatch } = useGame();
  const [openTask, setOpenTask] = useState<Task | null>(null);
  const [npc, setNpc] = useState<NpcId | null>(null);
  const [reward, setReward] = useState<RewardData | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [invTab, setInvTab] = useState<InvTab | null>(null);
  const [menu, setMenu] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [help, setHelp] = useState(false);
  const [trans, setTrans] = useState<{ kind: 'doors' | 'portal'; token: number } | null>(null);
  const [toasts, setToasts] = useState<GameEvent[]>([]);
  const lastEvent = useRef(0);

  // ── спливаючі повідомлення
  useEffect(() => {
    const fresh = state.events.filter((e) => e.id > lastEvent.current);
    if (!fresh.length) return;
    lastEvent.current = state.events[state.events.length - 1].id;
    setToasts((t) => [...t, ...fresh].slice(-4));
    fresh.forEach((e) =>
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.id)), 3800),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.eventSeq]);

  // ── звук
  useEffect(() => {
    audio.setMuted(state.muted);
  }, [state.muted]);
  useEffect(() => {
    if (!state.started) return;
    const key = state.screen === 'map' ? 'map' : state.screen === 'finale' ? 'finale' : state.current;
    audio.startAmbient(key);
  }, [state.started, state.screen, state.current]);

  const travel = (loc: LocationId, kind: 'doors' | 'portal' = 'portal') => {
    setNpc(null);
    setOpenTask(null);
    setTrans({ kind, token: Date.now() });
    audio.sfx(kind === 'doors' ? 'door' : 'portal');
    if (kind === 'portal') window.setTimeout(() => dispatch({ type: 'TRAVEL', loc }), 420);
    else dispatch({ type: 'TRAVEL', loc });
  };

  const openMap = () => {
    setNpc(null);
    setMenu(false);
    setTrans({ kind: 'portal', token: Date.now() });
    audio.sfx('portal');
    window.setTimeout(() => dispatch({ type: 'SCREEN', screen: 'map' }), 420);
  };

  // ── після ритуалу — фінал
  useEffect(() => {
    if (!state.tasks['ga_ritual'] || state.finaleSeen || reward || state.screen !== 'scene' || trans) return;
    const t = window.setTimeout(() => dispatch({ type: 'SCREEN', screen: 'finale' }), 900);
    return () => window.clearTimeout(t);
  }, [state.tasks['ga_ritual'], state.finaleSeen, reward, state.screen, trans]);

  // ── перехід «двері» при старті/продовженні
  const prevStarted = useRef(state.started);
  useEffect(() => {
    if (state.started && !prevStarted.current) setTrans({ kind: 'doors', token: Date.now() });
    prevStarted.current = state.started;
  }, [state.started]);

  const lockedText = (task: Task): string => {
    const cfg = task.config as Partial<RewardConfig> | undefined;
    if (task.kind === 'reward' && cfg && typeof cfg.locked === 'string') return cfg.locked;
    if (task.minFires) return `Брама чекає на шість вогнів. Зібрано: ${state.fires.length} з ${task.minFires}.`;
    if (task.requiresFlags?.length) return 'Це ще зачинено. Спершу виконай попередні завдання тут.';
    return 'Ще рано. Спершу виконай попередні завдання.';
  };

  const handleOpenTask = (task: Task) => {
    const st: TaskStatus = state.tasks[task.id]
      ? 'done'
      : task.requiresItems && !task.requiresItems.every((i) => state.items.includes(i))
        ? 'locked'
        : task.requiresFlags && !task.requiresFlags.every((f) => state.flags[f])
          ? 'locked'
          : task.minFires && state.fires.length < task.minFires
            ? 'locked'
            : 'available';
    if (st === 'locked') {
      audio.sfx('fail');
      setNotice(lockedText(task));
      return;
    }
    if (st === 'done') {
      setNotice(`«${task.title}» вже виконано.`);
      return;
    }
    audio.sfx('open');
    setOpenTask(task);
  };

  const completeTask = (task: Task) => {
    dispatch({ type: 'COMPLETE_TASK', task });
    setOpenTask(null);
    if (task.kind === 'reward') return; // таємниця показує здобич у собі
    const items = task.rewardItems ?? [];
    const fires = task.rewardFires ?? [];
    if (items.length || fires.length) setReward({ title: 'Завдання виконано', items, fires });
  };

  const dialogueAction = (a: string) => {
    if (a === 'openMap') openMap();
    else if (a === 'finale') dispatch({ type: 'SCREEN', screen: 'finale' });
    else if (a.startsWith('openTask:')) handleOpenTask(TASK_BY_ID[a.slice(9)]);
  };

  const exportProgress = () => {
    try {
      const blob = new Blob([JSON.stringify({ ...state, events: [] }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ekspedytsiia-2027-prohres.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
  };

  const toggleMute = () => {
    audio.init();
    dispatch({ type: 'MUTE', muted: !state.muted });
  };

  const resetGame = () => {
    setMenu(false);
    setConfirmReset(false);
    setNpc(null);
    setOpenTask(null);
    setReward(null);
    setInvTab(null);
    dispatch({ type: 'RESET' });
  };

  const scene = (
    <SceneScreen
      onOpenTask={handleOpenTask}
      onTalk={(n) => {
        setNpc(n);
      }}
      onOpenMap={openMap}
      onOpenInventory={(t) => setInvTab(t)}
      onOpenMenu={() => setMenu(true)}
      onToggleMute={toggleMute}
      onTravel={(loc) => travel(loc, 'doors')}
    />
  );

  return (
    <>
      {!state.started && <StartScreen />}
      {state.started && state.screen === 'scene' && scene}
      {state.started && state.screen === 'map' && (
        <MapScreen onTravel={(loc) => travel(loc, 'portal')} onBack={() => travel(state.current, 'portal')} />
      )}
      {state.started && state.screen === 'finale' && (
        <FinaleScreen
          onContinue={() => {
            setTrans({ kind: 'portal', token: Date.now() });
            audio.sfx('portal');
            window.setTimeout(() => dispatch({ type: 'SCREEN', screen: 'map' }), 420);
          }}
          onRestart={resetGame}
        />
      )}

      {npc && <Dialogue npc={npc} onClose={() => setNpc(null)} onAction={dialogueAction} />}
      {openTask && (
        <ErrorBoundary compact onReset={() => setOpenTask(null)}>
          <PuzzleShell
            task={openTask}
            hasItem={(id) => state.items.includes(id)}
            onSolve={() => completeTask(openTask)}
            onClose={() => setOpenTask(null)}
          />
        </ErrorBoundary>
      )}
      {reward && (
        <RewardModal
          title={reward.title}
          text={reward.text}
          items={reward.items}
          fires={reward.fires}
          onClose={() => setReward(null)}
        />
      )}
      {invTab && <Inventory tab={invTab} onTab={setInvTab} onClose={() => setInvTab(null)} onMap={() => { setInvTab(null); openMap(); }} />}
      {notice && (
        <Modal onClose={() => setNotice(null)} className="max-w-sm p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-ember-500/40 text-ember-300">
            <Icon name="lock" size={26} />
          </div>
          <p className="mt-3 text-parchment">{notice}</p>
          <Button className="mt-5" variant="ghost" onClick={() => setNotice(null)}>
            Зрозуміло
          </Button>
        </Modal>
      )}
      {help && (
        <Modal onClose={() => setHelp(false)} className="max-w-lg p-6">
          <h3 className="font-display text-2xl text-ember-200">Як грати</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-parchment-dim">
            <li>Світні точки в локації — завдання: пошук прихованих предметів, пазли, шифри, лабіринти, механізми.</li>
            <li>Картка героя — розмова з вибором відповідей. Рішення впливають на фінал.</li>
            <li>Карта подорожі відкриває інші світи. Квитки на поїзди треба знаходити.</li>
            <li>Предмети з однієї локації відчиняють двері в іншій — дивись підказки в інвентарі.</li>
            <li>Таємні місця позначені «???». Їх шість — по одному в кожному світі.</li>
          </ul>
          <div className="mt-4 flex justify-end">
            <Button variant="ghost" onClick={() => setHelp(false)}>
              Зрозуміло
            </Button>
          </div>
        </Modal>
      )}
      {menu && (
        <Modal onClose={() => setMenu(false)} className="max-w-md p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl text-ember-200">Меню</h3>
            <span className="text-xs text-parchment-dim">
              {LOCATIONS[state.current].name} · вогнів: {state.fires.length}/7
            </span>
          </div>
          <div className="mt-4 grid gap-2">
            <Button icon="arrowRight" onClick={() => setMenu(false)}>
              Продовжити
            </Button>
            <Button variant="ghost" icon="map" onClick={openMap}>
              Карта подорожі
            </Button>
            <Button variant="ghost" icon="bag" onClick={() => { setMenu(false); setInvTab('journal'); }}>
              Інвентар і журнал
            </Button>
            <Button variant="ghost" icon={state.muted ? 'mute' : 'sound'} onClick={toggleMute}>
              Звук: {state.muted ? 'вимкнено' : 'увімкнено'}
            </Button>
            <Button variant="ghost" icon="info" onClick={() => { setMenu(false); setHelp(true); }}>
              Як грати
            </Button>
            <a href="#" className="btn btn-ghost px-5 py-2.5 text-base">
              <Icon name="search" size={18} /> Інший квест: Таємниця Зниклого Опівночі
            </a>
            <Button variant="ghost" icon="download" onClick={exportProgress}>
              Експортувати прогрес
            </Button>
            <Button variant="danger" icon="refresh" onClick={() => setConfirmReset(true)}>
              Почати заново
            </Button>
          </div>
          <p className="mt-4 text-xs text-parchment-dim/80">
            Прогрес зберігається автоматично в цьому браузері. Гра — один HTML-файл, її можна розмістити на будь-якому хостингу.
          </p>
        </Modal>
      )}
      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)} className="max-w-sm p-6 text-center">
          <h3 className="font-display text-2xl text-ember-200">Почати експедицію заново?</h3>
          <p className="mt-2 text-parchment-dim">Весь прогрес, предмети й вогні буде втрачено.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="danger" onClick={resetGame}>
              Так, заново
            </Button>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Лишити
            </Button>
          </div>
        </Modal>
      )}

      {trans && <TransitionOverlay key={trans.token} kind={trans.kind} token={trans.token} onDone={() => setTrans(null)} />}
      <ToastStack toasts={toasts} />
    </>
  );
}

export { ITEMS };
