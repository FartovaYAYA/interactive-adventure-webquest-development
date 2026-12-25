import { useState } from 'react';
import { IMAGES } from '../assets/images';
import { audio } from '../game/audio';
import { FIRE_ORDER } from '../game/data/fires';
import { useGame } from '../game/state';
import { Particles } from './Particles';
import { Button, FiresHud, IconButton, Modal } from './ui';
import { Icon } from './Icons';

export function StartScreen() {
  const { state, dispatch } = useGame();
  const [name, setName] = useState(state.playerName);
  const [wish, setWish] = useState(state.playerWish);
  const [confirmNew, setConfirmNew] = useState(false);
  const [info, setInfo] = useState(false);
  const hasSave = state.started;

  const start = () => {
    audio.init();
    audio.sfx('door');
    dispatch({ type: 'NEW_GAME', name: name.trim() || 'Подорожній', wish });
  };
  const cont = () => {
    audio.init();
    audio.sfx('door');
    dispatch({ type: 'CONTINUE' });
  };
  const toggleMute = () => dispatch({ type: 'MUTE', muted: !state.muted });

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <img src={IMAGES.gate} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-night-950/55" />
      <div className="vignette absolute inset-0" />
      <Particles mode="snow" />

      <div className="absolute right-3 top-3 z-20 flex gap-2 sm:right-5 sm:top-5">
        <IconButton icon={state.muted ? 'mute' : 'sound'} label={state.muted ? 'Увімкнути звук' : 'Вимкнути звук'} onClick={() => { audio.init(); toggleMute(); }} />
        <IconButton icon="info" label="Як грати" onClick={() => setInfo(true)} />
      </div>

      <div className="scroll-thin relative z-10 flex h-full flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
        <div className="anim-rise max-w-2xl">
          <div className="text-xs uppercase tracking-[.4em] text-ember-300 text-shadow-sm">Інтерактивний вебквест</div>
          <h1 className="font-display gold-text mt-3 text-5xl font-bold leading-none sm:text-7xl">Експедиція у 2027 рік</h1>
          <div className="font-display mt-2 text-2xl italic text-ember-200 text-shadow sm:text-3xl">у пошуках світла</div>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-parchment text-shadow sm:text-lg">
            Напередодні Нового року згасли сім вогнів майбутнього: миру, надії, єдності, мудрості, доброти, мрії та
            відродження. Сім світів, герої, які чекають на тебе, і Брама, що відкриється лише для того, хто донесе
            світло.
          </p>
          <div className="mt-5 flex justify-center">
            <FiresHud fires={FIRE_ORDER} size={30} showNames />
          </div>

          <div className="panel mx-auto mt-7 max-w-md p-4 text-left sm:p-5">
            <label className="block text-sm text-parchment-dim">
              Як до тебе звертатись?
              <input
                className="input mt-1"
                value={name}
                maxLength={24}
                placeholder="Подорожній"
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="mt-3 block text-sm text-parchment-dim">
              Твоя мрія на 2027 рік <span className="opacity-70">(необов’язково)</span>
              <input
                className="input mt-1"
                value={wish}
                maxLength={80}
                placeholder="Наприклад: щоб усі повернулися додому"
                onChange={(e) => setWish(e.target.value)}
              />
            </label>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {hasSave ? (
                <>
                  <Button icon="arrowRight" onClick={cont} className="flex-1">
                    Продовжити експедицію
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmNew(true)} className="flex-1">
                    Нова гра
                  </Button>
                </>
              ) : (
                <Button icon="arrowRight" onClick={start} className="flex-1" size="lg">
                  Почати експедицію
                </Button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-parchment-dim/90">
            <span>7 локацій</span>
            <span>6 героїв</span>
            <span>15 типів завдань</span>
            <span>6 таємних місць</span>
            <span>3 фінали</span>
          </div>
        </div>
      </div>

      {confirmNew && (
        <Modal onClose={() => setConfirmNew(false)} className="max-w-md p-6 text-center">
          <h3 className="font-display text-2xl text-ember-200">Почати заново?</h3>
          <p className="mt-2 text-parchment-dim">Поточний прогрес буде втрачено. Вогні згаснуть знову — і ти знайдеш їх іншим шляхом.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="danger" onClick={start}>Так, нова гра</Button>
            <Button variant="ghost" onClick={() => setConfirmNew(false)}>Лишити прогрес</Button>
          </div>
        </Modal>
      )}

      {info && (
        <Modal onClose={() => setInfo(false)} className="max-w-lg p-6">
          <h3 className="font-display text-2xl text-ember-200">Як грати</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-parchment-dim">
            <li className="flex gap-2"><Icon name="search" size={18} className="mt-0.5 shrink-0 text-ember-300" /> Натискай на світні точки в локації — це завдання. Картка героя — розмова з вибором відповідей.</li>
            <li className="flex gap-2"><Icon name="map" size={18} className="mt-0.5 shrink-0 text-ember-300" /> Карта подорожі відкриває інші світи. Деякі маршрути вимагають квитків, які треба знайти.</li>
            <li className="flex gap-2"><Icon name="bag" size={18} className="mt-0.5 shrink-0 text-ember-300" /> Предмети з однієї локації часто відчиняють двері в іншій. Інвентар підкаже, де знадобиться річ.</li>
            <li className="flex gap-2"><Icon name="heart" size={18} className="mt-0.5 shrink-0 text-ember-300" /> Твої рішення в розмовах впливають на фінал. Таємні місця позначені «???».</li>
            <li className="flex gap-2"><Icon name="info" size={18} className="mt-0.5 shrink-0 text-ember-300" /> Прогрес зберігається автоматично. Працює на комп’ютері, планшеті та смартфоні.</li>
          </ul>
          <p className="mt-4 text-xs text-parchment-dim/80">
            Гра збирається в один HTML-файл і може бути розміщена на будь-якому хостингу (Netlify, GitHub Pages, Vercel).
          </p>
          <div className="mt-4 flex justify-end">
            <Button variant="ghost" onClick={() => setInfo(false)}>Зрозуміло</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
