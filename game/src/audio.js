// Gobble's Great Escape — all sound, synthesized live with WebAudio.
// No audio files: every gobble, thud and jingle is oscillators and noise.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a user gesture; call from any click/key.
  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + (delay || 0);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol, lowpass, delay) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(this.context.sampleRate * dur));
    const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.context.destination);
    src.start(t0);
  }

  click() { this._tone(660, 0.07, 'triangle', 0.12); }
  jump() { this._tone(280, 0.18, 'sine', 0.2, 640); }
  dash() { this._noise(0.16, 0.16, 2400); this._tone(180, 0.14, 'sawtooth', 0.06, 520); }
  slide() { this._noise(0.2, 0.12, 700); }
  pickup() { this._tone(880, 0.09, 'triangle', 0.16); this._tone(1318, 0.12, 'triangle', 0.14, null, 0.07); }
  golden() { [880, 1108, 1318, 1760].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.15, null, i * 0.07)); }

  // The turkey's signature: three quick warbling gobbles.
  gobble() {
    for (let i = 0; i < 3; i++) {
      this._tone(320 - i * 30, 0.09, 'square', 0.07, 180, i * 0.1);
      this._tone(520 - i * 40, 0.07, 'square', 0.05, 260, i * 0.1 + 0.05);
    }
  }

  stumble() { this._noise(0.22, 0.28, 500); this._tone(140, 0.25, 'sawtooth', 0.16, 60); }
  knifeWhizz() { this._noise(0.3, 0.1, 3200); this._tone(1200, 0.28, 'sine', 0.05, 300); }
  spotted() { this._tone(196, 0.16, 'sawtooth', 0.18); this._tone(147, 0.22, 'sawtooth', 0.18, null, 0.14); }
  hideSuccess() { this._tone(523, 0.1, 'triangle', 0.12); this._tone(784, 0.16, 'triangle', 0.12, null, 0.09); }

  caught() {
    [392, 370, 349, 311].forEach((f, i) => this._tone(f, 0.34, 'sawtooth', 0.14, f * 0.94, i * 0.3));
    this._noise(0.4, 0.2, 400, 0.1);
  }

  escaped() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.16, null, i * 0.11));
    this.gobble();
  }

  // A sleepy banjo-ish pluck loop for the run: C major pentatonic, soft.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const notes = [262, 294, 330, 392, 440, 523, 440, 392];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.context) return;
      const f = notes[this.musicStep % notes.length];
      this._tone(f, 0.22, 'triangle', 0.05);
      if (this.musicStep % 4 === 2) this._tone(f / 2, 0.3, 'sine', 0.05);
      this.musicStep++;
    }, 260);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
