// Tiny WebAudio synth: engine hum, drift sizzle, item chimes, bell toll.
// No audio files — everything is oscillators and filtered noise.
export class GameAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engineOsc.start();
  }

  engine(speedFrac, drifting, boosting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = 62 + speedFrac * 196 + (boosting ? 44 : 0);
    this.engineOsc.frequency.setTargetAtTime(base, t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.028 + speedFrac * 0.05, t, 0.09);
    if (drifting && Math.random() < 0.3) this.noise(0.05, 2600, 0.012);
  }

  tone(freq, dur = 0.16, type = 'sine', gain = 0.09, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.2, cutoff = 1200, gain = 0.06) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  coin() { this.tone(1318, 0.1, 'sine', 0.06); this.tone(1760, 0.14, 'sine', 0.05); }
  itemBox() { [659, 880, 1174].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.08), i * 55)); }
  forge() { this.tone(196, 0.5, 'square', 0.07, 98); this.noise(0.3, 3400, 0.05); this.tone(1568, 0.4, 'sine', 0.06); }
  boost() { this.noise(0.45, 900, 0.09); this.tone(220, 0.45, 'sawtooth', 0.05, 660); }
  hit() { this.noise(0.28, 500, 0.12); this.tone(110, 0.3, 'square', 0.09, 55); }
  bell() { this.tone(523, 1.1, 'sine', 0.12); this.tone(784, 0.9, 'sine', 0.07); this.tone(1046, 0.7, 'sine', 0.05); }
  count(final) { this.tone(final ? 1046 : 523, final ? 0.55 : 0.22, 'square', 0.09); }
  lap() { [784, 988, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'triangle', 0.09), i * 80)); }
  fanfare() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.34, 'triangle', 0.1), i * 150));
  }
}
