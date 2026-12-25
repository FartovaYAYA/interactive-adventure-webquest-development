export type Sfx =
  | 'click'
  | 'pick'
  | 'success'
  | 'fail'
  | 'door'
  | 'portal'
  | 'chest'
  | 'tick'
  | 'step'
  | 'fire'
  | 'open'
  | 'talk';

type Chord = number[];

const Dm: Chord = [146.83, 174.61, 220.0, 293.66];
const Bb: Chord = [116.54, 146.83, 174.61, 233.08];
const F: Chord = [174.61, 220.0, 261.63, 349.23];
const C: Chord = [130.81, 164.81, 196.0, 261.63];
const Am: Chord = [110.0, 130.81, 164.81, 220.0];
const Em: Chord = [82.41, 123.47, 164.81, 196.0];
const G: Chord = [98.0, 123.47, 146.83, 196.0];

const PROGRESSIONS: Record<string, Chord[]> = {
  station: [Dm, Bb, F, C],
  forest: [Em, Am, Em, Dm],
  city: [Am, F, Dm, Em],
  library: [Dm, F, Bb, C],
  workshop: [C, G, Am, F],
  observatory: [Em, Am, C, G],
  gate: [Dm, Bb, F, C],
  map: [Am, F, C, G],
  start: [Dm, Bb, F, C],
  finale: [F, C, Dm, Bb],
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;
  private timer: number | null = null;
  private chordIdx = 0;
  private key = '';

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.9;
      master.connect(ctx.destination);
      const music = ctx.createGain();
      music.gain.value = 0.5;
      music.connect(master);
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);

      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.music = music;
      this.sfxBus = sfxBus;
      this.noise = buf;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.08);
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'sine',
    gain = 0.15,
    when = 0,
    slideTo?: number,
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noiseBurst(
    dur: number,
    gain: number,
    type: BiquadFilterType,
    f0: number,
    f1: number,
    when = 0,
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.noise) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(f1, 40), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  sfx(name: Sfx) {
    if (!this.ctx) return;
    switch (name) {
      case 'click':
        this.tone(520, 0.07, 'sine', 0.1);
        this.tone(780, 0.05, 'sine', 0.04);
        break;
      case 'talk':
        this.tone(392, 0.08, 'triangle', 0.07);
        this.tone(523.25, 0.12, 'triangle', 0.06, 0.07);
        break;
      case 'tick':
        this.tone(1400, 0.035, 'square', 0.025);
        break;
      case 'step':
        this.noiseBurst(0.08, 0.08, 'lowpass', 700, 200);
        break;
      case 'pick':
        this.tone(880, 0.14, 'triangle', 0.12);
        this.tone(1320, 0.25, 'sine', 0.07, 0.06);
        break;
      case 'success':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone(f, 0.42, 'triangle', 0.12, i * 0.11),
        );
        break;
      case 'fail':
        this.tone(196, 0.32, 'triangle', 0.12, 0, 110);
        this.tone(98, 0.3, 'sine', 0.1, 0.02, 70);
        break;
      case 'open':
        this.tone(392, 0.3, 'triangle', 0.09);
        this.tone(587.33, 0.45, 'sine', 0.09, 0.12);
        this.tone(783.99, 0.5, 'sine', 0.06, 0.24);
        break;
      case 'door':
        this.noiseBurst(0.9, 0.14, 'bandpass', 180, 900);
        this.tone(73.42, 1.0, 'sine', 0.16, 0.25, 55);
        break;
      case 'portal':
        this.tone(180, 1.0, 'sine', 0.11, 0, 1400);
        this.tone(270, 1.0, 'triangle', 0.05, 0.05, 2100);
        this.noiseBurst(1.0, 0.06, 'highpass', 400, 4000);
        break;
      case 'chest':
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) =>
          this.tone(f, 1.3, 'sine', 0.09, 0.35 + i * 0.09),
        );
        this.noiseBurst(0.4, 0.06, 'bandpass', 300, 1400, 0.3);
        break;
      case 'fire':
        this.noiseBurst(1.4, 0.12, 'lowpass', 2400, 300);
        this.tone(110, 1.2, 'sine', 0.14, 0, 220);
        [659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
          this.tone(f, 1.6, 'sine', 0.07, 0.5 + i * 0.12),
        );
        break;
    }
  }

  startAmbient(key: string) {
    if (!this.ctx) return;
    if (this.key === key && this.timer !== null) return;
    this.stopAmbient();
    this.key = key;
    const prog = PROGRESSIONS[key] ?? PROGRESSIONS.start;
    const loop = () => {
      const chord = prog[this.chordIdx % prog.length];
      this.chordIdx++;
      this.playChord(chord, key === 'gate' || key === 'finale');
      const wait = 5200 + Math.random() * 1600;
      const bells = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < bells; i++) {
        window.setTimeout(() => this.bell(chord), 900 + Math.random() * (wait - 1200));
      }
      this.timer = window.setTimeout(loop, wait);
    };
    loop();
  }

  stopAmbient() {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.key = '';
  }

  private playChord(chord: Chord, bright: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const t = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = bright ? 1300 : 900;
    filter.connect(this.music);
    const dur = 7.5;
    chord.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 5;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 2.2);
      g.gain.setValueAtTime(0.05, t + dur - 3);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(filter);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  private bell(chord: Chord) {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const f = chord[1 + Math.floor(Math.random() * (chord.length - 1))] * 4;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    o.connect(g);
    g.connect(this.music);
    o.start(t);
    o.stop(t + 3);
  }
}

export const audio = new AudioEngine();
