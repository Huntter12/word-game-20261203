// Synthesised forge sounds: every clang, thud and sparkle is built
// with the Web Audio API at play time. No audio files, no network.
export class ForgeAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  /** Create (or wake) the audio context on the first user gesture. */
  ensure() {
    try {
      if (!this.context) {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return false;
        this.context = new Ctor();
      }
      if (this.context.state === 'suspended') void this.context.resume();
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** A short metallic strike: detuned partials with a fast decay. */
  clang() {
    if (!this.ensure() || this.muted) return;
    const ctx = this.context;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.22, now);
    master.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    master.connect(ctx.destination);
    for (const [freq, gain] of [[1244, 1], [1866, 0.6], [2489, 0.35], [3111, 0.2]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 0.5);
      const part = ctx.createGain();
      part.gain.value = gain;
      osc.connect(part);
      part.connect(master);
      osc.start(now);
      osc.stop(now + 0.9);
    }
  }

  /** A dull thud for a wrong guess: low sine drop plus filtered noise. */
  thud() {
    if (!this.ensure() || this.muted) return;
    const ctx = this.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  /** A bright rising arpeggio for a forged blend. */
  sparkle() {
    if (!this.ensure() || this.muted) return;
    const ctx = this.context;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const start = now + i * 0.07;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /** A soft tick for each typed letter. */
  tick() {
    if (!this.ensure() || this.muted) return;
    const ctx = this.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 880;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}
