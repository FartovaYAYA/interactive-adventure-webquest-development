import { useEffect, useState } from 'react';
import { IMAGES } from '../assets/images';
import { audio } from '../game/audio';
import { Icon } from '../components/Icons';
import { Particles } from '../components/Particles';
import { Button, IconButton } from '../components/ui';
import { CLUE_IDS, ENDINGS, SUSPECT_LIST, endingOf, type MState, type Tone } from './data';

// ───────────────────────── розмова з Орестом
export function OrestTalk({ onClose, onFinish }: { onClose: () => void; onFinish: (t: Tone) => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    audio.sfx('talk');
  }, [step]);
  const lines = [
    'Ви знайшли мене… Я підвернув ногу на сходах, а двері вежі закрило морозом. Вогонь я запалив рівно о дванадцятій, але вийти не міг. Тому й сигналив лампою, скільки було сил.',
    'А тепер скажіть чесно: усі п’ятеро мовчали через мене. Я сам просив їх нічого не розповідати до першого дзвону, бо хотів запалити вогонь у тиші, як мій дід. Що ви зробите?',
  ];
  return (
    <div className="anim-fade-in fixed inset-0 z-[65] flex items-end justify-center bg-night-950/55 p-2 sm:items-center sm:p-6">
      <div className="panel anim-rise scroll-thin relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto p-4 sm:p-6">
        <button type="button" onClick={onClose} aria-label="Закрити" className="absolute right-3 top-3 rounded-full p-1 text-parchment-dim hover:text-ember-300">
          <Icon name="close" size={20} />
        </button>
        <div className="flex gap-4 sm:gap-6">
          <span className="glow flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-ember-400/50 bg-night-900 text-ember-300 sm:h-24 sm:w-24">
            <Icon name="clock" size={40} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[.25em] text-ember-300/80">Орест Вечірній · господар маєтку</div>
            <p key={step} className="anim-fade-in font-display mt-2 text-lg leading-snug text-parchment sm:text-2xl">{lines[step]}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {step === 0 ? (
            <Button icon="arrowRight" onClick={() => setStep(1)}>Головне — що ви цілі. Розповідайте далі.</Button>
          ) : (
            <>
              <button type="button" className="btn btn-ghost w-full justify-start px-4 py-3 text-left" onClick={() => { audio.sfx('click'); onFinish('kind'); }}>
                <Icon name="heart" size={16} className="text-ember-300" />
                <span>Покличемо всіх на дах. Вогонь має світити разом, а не в тиші.</span>
              </button>
              <button type="button" className="btn btn-ghost w-full justify-start px-4 py-3 text-left" onClick={() => { audio.sfx('click'); onFinish('harsh'); }}>
                <Icon name="arrowRight" size={16} className="text-ember-300" />
                <span>Кожен із них має вибачитися за мовчання — потім ми запалимо вогонь.</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── фінальний екран
export function FinaleScreen({ s, onRestart, onBack, onToggleMute }: { s: MState; onRestart: () => void; onBack: () => void; onToggleMute: () => void }) {
  const [step, setStep] = useState(0);
  const ending = endingOf(s);
  const info = ENDINGS[ending];
  const name = s.name || 'Детективе';
  const kindChoice = s.choice === 'kind';
  const clues = s.found.filter((id) => CLUE_IDS.includes(id)).length;

  useEffect(() => {
    audio.sfx('fire');
  }, []);

  const slides = [
    {
      kicker: 'Вежа маєтку',
      title: 'Вогонь горить',
      image: IMAGES.observatory,
      lines: [
        kindChoice
          ? 'Ви кличете всіх на дах: Оріану з тортом, Теодора з ліхтарем, Мирону з порваним листом, Северина з лупою й Зореславу з її запискою. Ніхто не виправдовується — усі просто підходять до вогню.'
          : 'Один за одним гості підіймаються на дах, потупивши очі. Кожен каже кілька тихих слів, а потім Орест кладе руку на жаровню — і вогонь розгоряється.',
        'Орест сміється: «У цьому домі найбільша таємниця — що всі люблять усіх, але бояться сказати».',
      ],
    },
    {
      kicker: 'Новорічна ніч',
      title: `З Новим 2027 роком, ${name}!`,
      image: IMAGES.finale,
      lines: [
        'Нехай уже сказане вчасно, а не вдруге: тиша на вулицях, дім для кожного і світло у кожному вікні. Хай повертаються ті, кого чекають, і здійснюються мрії, про які ми не вирішуємося говорити вголос.',
        s.wish.trim() ? `Твоя мрія — «${s.wish.trim()}». Хай вона збудеться у 2027-му.` : 'Загадай бажання — і скажи його вголос тому, хто тобі дорогий.',
      ],
    },
  ];
  const last = step >= slides.length;

  const download = () => {
    try {
      const url = drawDiploma(s, info.rank, info.title, clues);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vidznaka-detektyva-${(s.name || 'hist').replace(/\s+/g, '-').toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      audio.sfx('chest');
    } catch {
      audio.sfx('fail');
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-night-950">
      <img src={slides[Math.min(step, slides.length - 1)].image} alt="" className="anim-fade-in absolute inset-0 h-full w-full object-cover" style={{ filter: 'brightness(.62)' }} draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/30 to-night-950/50" />
      <Particles mode="embers" density={0.8} />
      <div className="absolute right-3 top-3 z-20">
        <IconButton icon={s.muted ? 'mute' : 'sound'} label="Звук" onClick={onToggleMute} />
      </div>
      <div className="scroll-thin relative z-10 flex h-full flex-col items-center justify-center overflow-y-auto px-4 py-8">
        {!last ? (
          <div key={step} className="anim-rise max-w-2xl text-center">
            <div className="text-xs uppercase tracking-[.4em] text-ember-300 text-shadow-sm">{slides[step].kicker}</div>
            <h2 className="font-display gold-text mt-3 text-4xl font-bold leading-tight sm:text-6xl">{slides[step].title}</h2>
            <div className="mt-5 space-y-3 text-base leading-relaxed text-parchment text-shadow sm:text-lg">
              {slides[step].lines.map((l, i) => (
                <p key={i} className="anim-rise" style={{ animationDelay: `${200 + i * 260}ms` }}>{l}</p>
              ))}
            </div>
            <Button size="lg" icon="arrowRight" className="mt-8" onClick={() => { audio.sfx('open'); setStep(step + 1); }}>
              {step === slides.length - 1 ? 'Звіт детектива' : 'Далі'}
            </Button>
          </div>
        ) : (
          <div className="anim-rise w-full max-w-2xl">
            <div className="panel relative overflow-hidden p-6 text-center sm:p-10">
              <div className="text-xs uppercase tracking-[.35em] text-ember-300">Іменна відзнака</div>
              <h2 className="font-display mt-2 text-3xl font-bold text-ember-200 sm:text-4xl">Таємниця Зниклого Опівночі</h2>
              <div className="divider my-5" />
              <div className="text-sm uppercase tracking-[.3em] text-parchment-dim">Вручається</div>
              <div className="font-display gold-text mt-1 text-5xl font-bold sm:text-6xl">{name}</div>
              <div className="mt-3 text-lg text-parchment">— {info.rank} —</div>
              <p className="mx-auto mt-4 max-w-lg font-display text-xl italic text-ember-200">{info.title}</p>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-parchment-dim">{info.text}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="card p-2"><div className="font-display text-2xl text-ember-200 tabnum">{clues}/{CLUE_IDS.length}</div><div className="text-xs text-parchment-dim">доказів</div></div>
                <div className="card p-2"><div className="font-display text-2xl text-ember-200 tabnum">{s.confessed.length}/{SUSPECT_LIST.length}</div><div className="text-xs text-parchment-dim">зізнань</div></div>
                <div className="card p-2"><div className="font-display text-2xl text-ember-200 tabnum">{s.hints}</div><div className="text-xs text-parchment-dim">підказок</div></div>
              </div>
              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                <Button icon="download" onClick={download}>Завантажити відзнаку</Button>
                <Button variant="ghost" icon="book" onClick={onBack}>Повернутися до маєтку</Button>
                <Button variant="ghost" icon="refresh" onClick={onRestart}>Нова гра</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function drawDiploma(s: MState, rank: string, endingTitle: string, clues: number): string {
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
  const rg = g.createRadialGradient(W / 2, 420, 40, W / 2, 420, 760);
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
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f8cf7d';
  g.font = '600 24px Georgia, "Times New Roman", serif';
  g.fillText('І М Е Н Н А   В І Д З Н А К А   Д Е Т Е К Т И В А', W / 2, 150);
  g.fillStyle = '#fde7b3';
  g.font = '700 62px Georgia, "Times New Roman", serif';
  g.fillText('Таємниця Зниклого Опівночі', W / 2, 240);
  g.fillStyle = '#c6b998';
  g.font = '400 24px Manrope, "Segoe UI", sans-serif';
  g.fillText('В Р У Ч А Є Т Ь С Я', W / 2, 340);
  g.fillStyle = '#fff6dc';
  g.font = '700 78px Georgia, "Times New Roman", serif';
  g.fillText(s.name || 'Детектив', W / 2, 425);
  g.fillStyle = '#f8cf7d';
  g.font = '600 44px Georgia, "Times New Roman", serif';
  g.fillText(rank, W / 2, 530);
  g.fillStyle = '#f3e9d2';
  g.font = 'italic 500 34px Georgia, "Times New Roman", serif';
  g.fillText(`Фінал «${endingTitle}»`, W / 2, 600);
  g.font = '400 26px Manrope, "Segoe UI", sans-serif';
  g.fillText(`доказів ${clues}/${CLUE_IDS.length}  ·  зізнань ${s.confessed.length}/5  ·  підказок ${s.hints}`, W / 2, 680);
  g.fillStyle = '#fde7b3';
  g.font = '600 36px Georgia, "Times New Roman", serif';
  g.fillText(`З Новим 2027 роком!`, W / 2, 780);
  const date = new Date(s.finishedAt ?? Date.now()).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
  g.fillStyle = '#c6b998';
  g.font = '400 22px Manrope, "Segoe UI", sans-serif';
  g.fillText(s.wish.trim() ? `Мрія на 2027 рік: «${s.wish.trim()}»  ·  ${date}` : date, W / 2, 850);
  return c.toDataURL('image/png');
}
