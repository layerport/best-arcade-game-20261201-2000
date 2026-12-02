// All sound is synthesised with WebAudio — no audio files, nothing fetched.
// The context is created on the first user gesture, so autoplay rules never
// block the page; until then every call is a safe no-op.

const NOTES = [110, 130.81, 146.83, 164.81, 196, 220, 246.94];
const BASS_LINE = [0, 0, 4, 0, 5, 0, 3, 2];
const MELODY = [0, 2, 4, 7, 4, 2, 0, -1];

/** The whole sound engine: effects plus a quiet looping night-time bass line. */
export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.enabled = true;
  }

  /** Create the context (call from a user gesture) and start the music loop. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    this.startMusic();
  }

  /** One short oscillator blip, with a pitch slide and a quick fade. */
  tone(frequency, endFrequency, seconds, type, volume, when = 0) {
    if (!this.context || !this.enabled) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  /** A burst of filtered noise: whooshes, pops and the death thud. */
  noise(seconds, volume, filterFrequency) {
    if (!this.context || !this.enabled) return;
    const start = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  /** Turn the sound on or off; returns the new state. */
  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.5 : 0;
    return this.enabled;
  }

  collect(combo) {
    const base = 520 + Math.min(combo, 12) * 36;
    this.tone(base, base * 1.6, 0.12, 'sine', 0.22);
    this.tone(base * 2, base * 2.4, 0.08, 'triangle', 0.08, 0.03);
  }

  dash() {
    this.noise(0.16, 0.2, 2400);
    this.tone(320, 90, 0.16, 'sawtooth', 0.08);
  }

  graze() {
    this.tone(880, 1320, 0.14, 'sine', 0.16);
    this.tone(1320, 1760, 0.1, 'sine', 0.1, 0.05);
  }

  ring() {
    this.tone(392, 784, 0.22, 'triangle', 0.2);
    this.tone(523, 1046, 0.22, 'triangle', 0.14, 0.06);
  }

  waspDown() {
    this.tone(220, 55, 0.25, 'square', 0.16);
    this.noise(0.2, 0.18, 900);
  }

  hurt() {
    this.tone(160, 40, 0.4, 'sawtooth', 0.28);
    this.noise(0.35, 0.3, 500);
  }

  waveClear() {
    [523, 659, 784, 1046].forEach((note, i) => this.tone(note, note, 0.18, 'triangle', 0.16, i * 0.07));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((note, i) => this.tone(note, note * 0.94, 0.3, 'triangle', 0.18, i * 0.16));
  }

  /** A slow minor-key bass line with a sparse sparkle on top, every 220 ms. */
  startMusic() {
    if (this.musicTimer) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.context || this.context.state !== 'running') return;
      const step = this.musicStep;
      this.musicStep += 1;
      if (step % 2 === 0) {
        const note = NOTES[BASS_LINE[(step / 2) % BASS_LINE.length]];
        this.tone(note, note, 0.4, 'triangle', 0.07);
      }
      const melodyNote = MELODY[step % MELODY.length];
      if (melodyNote >= 0 && step % 4 === 2) {
        const note = NOTES[melodyNote] * 2;
        this.tone(note, note * 1.01, 0.3, 'sine', 0.045);
      }
    }, 220);
  }
}
