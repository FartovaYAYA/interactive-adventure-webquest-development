import { useEffect, useMemo, useState } from 'react';
import { IMAGES } from '../assets/images';
import { audio } from '../game/audio';
import { FIRES, FIRE_ORDER } from '../game/data/fires';
import { ENDINGS, computeEnding, kindnessCount, SECRET_TASKS, useGame } from '../game/state';
import type { GameState } from '../game/types';
import { Particles } from './Particles';
import { Button, FireOrb, FiresHud, IconButton } from './ui';
import { Icon } from './Icons';

export function FinaleScreen({ onContinue, onRestart }: { onContinue: () => void; onRestart: () => void }) {
  const { state, dispatch } = useGame();
  const [step, setStep] = useState(0);
  const ending = useMemo(() => computeEnding(state), [state]);
  const info = ENDINGS[ending];

  useEffect(() => {
    dispatch({ type: 'FINISH', ending });
    audio.sfx('fire');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const name = state.playerName || 'Подорожній';
  const steps = buildSteps(state, name, info.title, info.text);
  const last = step >= steps.length - 1;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <img
        key={steps[step].image}
        src={IMAGES[steps[step].image]}
        alt=""
        className="anim-fade-in absolute inset-0 h-full w-full object-cover"
        style={{ filter: steps[step].dim ? 'brightness(.45) saturate(.9)' : 'brightness(.75)' }}
        draggable={false}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/30 to-night-950/50" />
      <Particles mode={step === 1 || step === 2 ? 'snow' : 'embers'} density={0.8} />

      <div className="scroll-thin relative z-10 flex h-full flex-col items-center justify-center overflow-y-auto px-4 py-8">
        {!last ? (
          <div key={step} className="anim-rise max-w-2xl text-center">
            <div className="text-xs uppercase tracking-[.4em] text-ember-300 text-shadow-sm">{steps[step].kicker}</div>
            <h2 className="font-display gold-text mt-3 text-4xl font-bold leading-tight sm:text-6xl">{steps[step].title}</h2>
            <div className="mt-5 space-y-3 text-base leading-relaxed text-parchment text-shadow sm:text-lg">
              {steps[step].paragraphs.map((p, i) => (
                <p key={i} className="anim-rise" style={{ animationDelay: `${200 + i * 260}ms` }}>
                  {p}
                </p>
              ))}
            </div>
            {steps[step].fires && (
              <div className="anim-rise mt-6 flex justify-center" style={{ animationDelay: '900ms' }}>
                <FiresHud fires={FIRE_ORDER} size={34} showNames />
              </div>
            )}
            <div className="mt-8 flex items-center justify-center gap-4">
              <Button size="lg" icon="arrowRight" onClick={() => { setStep(step + 1); audio.sfx('open'); }}>
                {steps[step].button}
              </Button>
            </div>
            <div className="mt-4 flex justify-center gap-1.5">
              {steps.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i <= step ? 'w-6 bg-ember-400' : 'w-2 bg-parchment-dim/40'}`} />
              ))}
            </div>
          </div>
        ) : (
          <Certificate state={state} name={name} rank={info.rank} endingTitle={info.title} onContinue={onContinue} onRestart={onRestart} />
        )}
      </div>

      <div className="absolute right-3 top-3 z-20">
        <IconButton icon={state.muted ? 'mute' : 'sound'} label="Звук" onClick={() => dispatch({ type: 'MUTE', muted: !state.muted })} />
      </div>
    </div>
  );
}

interface Step {
  kicker: string;
  title: string;
  paragraphs: string[];
  image: 'gate' | 'finale';
  button: string;
  fires?: boolean;
  dim?: boolean;
}

function buildSteps(s: GameState, name: string, endingTitle: string, endingText: string): Step[] {
  const wish = s.playerWish.trim();
  const bonus: string[] = [];
  if (s.items.includes('seed')) bonus.push('Насіння світла з Галявини тиші проростає біля Брами — перша квітка року.');
  if (s.items.includes('sand')) bonus.push('Пісок віків скріплює камінь: тепер ці двері не зачиняться ніколи.');
  if (s.items.includes('wish_star')) bonus.push('Зірка бажання пульсує над куполом Обсерваторії — вона пам’ятає твоє бажання.');

  return [
    {
      kicker: 'Брама 2027 року',
      title: 'Сім вогнів горять',
      image: 'gate',
      button: 'Увійти до Брами',
      paragraphs: [
        'Шість вогнів зливаються в одне полум’я, і сьомий — відродження — народжується з них, як світанок із ночі. Кам’яні двері розсуваються без звуку.',
        'За ними — не інший світ. Та сама земля, яка дочекалася.',
      ],
    },
    {
      kicker: '1 січня 2027 року',
      title: 'Ми вдома',
      image: 'finale',
      button: 'Далі',
      paragraphs: [
        'Кожне вікно світиться. На вокзалах зустрічають. У школах — перші дзвінки після довгої тиші. Поля, що були полями бою, знову сіють.',
        'Люди повертаються додому — і їх чекають. Це і є відродження: не велике слово, а обійми біля воріть.',
      ],
    },
    {
      kicker: 'Для тебе',
      title: `${name}, це твоя експедиція`,
      image: 'finale',
      dim: true,
      button: 'Далі',
      fires: true,
      paragraphs: [
        `Сім вогнів повернулися додому. Хай у 2027-му вони світять і тобі:`,
        FIRE_ORDER.map((f) => FIRES[f].wish).join('. ') + '.',
        wish ? `Твоя мрія — «${wish}». Нехай вона здійсниться у 2027-му, а якщо ні — у 2028-му точно.` : 'Мрія, яку сказали вголос, уже має світло. Скажи її цього року.',
        ...(bonus.length ? [bonus.join(' ')] : []),
      ],
    },
    {
      kicker: 'Фінал',
      title: endingTitle,
      image: 'gate',
      button: 'Отримати відзнаку',
      paragraphs: [endingText],
    },
  ];
}

function Certificate({
  state,
  name,
  rank,
  endingTitle,
  onContinue,
  onRestart,
}: {
  state: GameState;
  name: string;
  rank: string;
  endingTitle: string;
  onContinue: () => void;
  onRestart: () => void;
}) {
  const date = new Date(state.finishedAt ?? Date.now()).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
  const download = () => {
    try {
      const url = drawCertificate(state, rank, endingTitle);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vidznaka-2027-${name.replace(/\s+/g, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      audio.sfx('chest');
    } catch {
      audio.sfx('fail');
    }
  };

  return (
    <div className="anim-rise w-full max-w-2xl">
      <div className="panel relative overflow-hidden p-6 text-center sm:p-10">
        <div
          className="rays pointer-events-none absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 opacity-30"
          style={{
            background: 'repeating-conic-gradient(from 0deg, rgba(253,231,179,.6) 0deg 5deg, transparent 5deg 22deg)',
            maskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
            WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 62%)',
          }}
        />
        <div className="relative">
          <div className="text-xs uppercase tracking-[.35em] text-ember-300">Іменна відзнака за проходження квесту</div>
          <h2 className="font-display mt-2 text-3xl font-bold text-ember-200 sm:text-4xl">Експедиція у 2027 рік: у пошуках світла</h2>
          <div className="divider my-5" />
          <div className="text-sm uppercase tracking-[.3em] text-parchment-dim">Вручається</div>
          <div className="font-display gold-text mt-1 text-5xl font-bold sm:text-6xl">{name}</div>
          <div className="mt-3 text-lg text-parchment">— {rank} —</div>
          <div className="mt-5 flex justify-center">
            <div className="flex gap-2 sm:gap-3">
              {FIRE_ORDER.map((f) => (
                <div key={f} className="flex flex-col items-center">
                  <FireOrb color={FIRES[f].color} lit size={34} />
                  <span className="mt-1 text-[11px] text-parchment-dim">{FIRES[f].short}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-parchment-dim">
            Фінал «{endingTitle}» · добрих рішень: {kindnessCount(state)} з 6 · таємних місць: {state.secrets.length} з{' '}
            {SECRET_TASKS.length} · {date}
          </p>
          {state.playerWish && (
            <p className="mx-auto mt-2 max-w-lg font-display text-lg italic text-ember-200">«{state.playerWish}»</p>
          )}
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button icon="download" onClick={download}>
              Завантажити відзнаку
            </Button>
            <Button variant="ghost" icon="map" onClick={onContinue}>
              Продовжити подорож
            </Button>
            <Button variant="ghost" icon="refresh" onClick={onRestart}>
              Нова гра
            </Button>
          </div>
          {state.secrets.length < SECRET_TASKS.length && (
            <p className="mt-4 flex items-center justify-center gap-1 text-xs text-parchment-dim/80">
              <Icon name="lock" size={12} /> У світах ще залишилися таємні місця. Їх можна знайти, продовживши подорож.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function drawCertificate(state: GameState, rank: string, endingTitle: string): string {
  const W = 1400;
  const H = 990;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) throw new Error('no canvas');

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0c1626');
  bg.addColorStop(1, '#070d18');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const rg = g.createRadialGradient(W / 2, 400, 40, W / 2, 400, 760);
  rg.addColorStop(0, 'rgba(233,162,59,.22)');
  rg.addColorStop(1, 'rgba(233,162,59,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);

  g.strokeStyle = '#e9a23b';
  g.lineWidth = 6;
  g.strokeRect(40, 40, W - 80, H - 80);
  g.strokeStyle = 'rgba(233,162,59,.6)';
  g.lineWidth = 1.5;
  g.strokeRect(62, 62, W - 124, H - 124);
  g.fillStyle = '#e9a23b';
  for (const [x, y] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) {
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.fill();
  }

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f8cf7d';
  g.font = '600 24px Georgia, "Times New Roman", serif';
  g.fillText('І М Е Н Н А   В І Д З Н А К А   З А   П Р О Х О Д Ж Е Н Н Я   В Е Б К В Е С Т У', W / 2, 140);
  g.fillStyle = '#fde7b3';
  g.font = '700 66px Georgia, "Times New Roman", serif';
  g.fillText('Експедиція у 2027 рік', W / 2, 225);
  g.fillStyle = '#c6b998';
  g.font = 'italic 500 36px Georgia, "Times New Roman", serif';
  g.fillText('у пошуках світла', W / 2, 285);

  g.fillStyle = '#c6b998';
  g.font = '500 22px Manrope, "Segoe UI", sans-serif';
  g.fillText('В Р У Ч А Є Т Ь С Я', W / 2, 370);
  g.fillStyle = '#fff6dc';
  g.font = '700 74px Georgia, "Times New Roman", serif';
  g.fillText(state.playerName || 'Подорожній', W / 2, 440);
  g.fillStyle = '#f3e9d2';
  g.font = '400 24px Manrope, "Segoe UI", sans-serif';
  g.fillText('сем вогнів майбутнього повернуто додому', W / 2, 500);

  const names = FIRE_ORDER.map((f) => FIRES[f]);
  names.forEach((f, i) => {
    const x = W / 2 + (i - 3) * 150;
    const y = 610;
    const fg = g.createRadialGradient(x, y, 2, x, y, 44);
    fg.addColorStop(0, '#fff6dc');
    fg.addColorStop(0.45, f.color);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fg;
    g.beginPath();
    g.arc(x, y, 44, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f3e9d2';
    g.font = '500 20px Manrope, "Segoe UI", sans-serif';
    g.fillText(f.short, x, y + 70);
  });

  g.fillStyle = '#f8cf7d';
  g.font = '600 42px Georgia, "Times New Roman", serif';
  g.fillText(rank, W / 2, 770);
  g.fillStyle = '#f3e9d2';
  g.font = '400 24px Manrope, "Segoe UI", sans-serif';
  g.fillText(
    `Фінал «${endingTitle}»  ·  добрих рішень ${kindnessCount(state)}/6  ·  таємниць ${state.secrets.length}/${SECRET_TASKS.length}`,
    W / 2,
    822,
  );
  const date = new Date(state.finishedAt ?? Date.now()).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
  g.fillStyle = '#c6b998';
  g.font = '400 22px Manrope, "Segoe UI", sans-serif';
  g.fillText(state.playerWish ? `Мрія на 2027 рік: «${state.playerWish}»  ·  ${date}` : date, W / 2, 880);

  return c.toDataURL('image/png');
}
