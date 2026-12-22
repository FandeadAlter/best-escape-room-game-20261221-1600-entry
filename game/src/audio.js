// Kota Lama Tide Archive — WebAudio bleeps only. No samples, no drone, no
// clue carried by sound alone. The context is created on the first user
// gesture, so shot scenes and headless tests stay silent and error-free.

const SEQUENCES = {
  select: [[500, 0, 0.045, 'triangle']],
  collect: [[600, 0, 0.07, 'sine'], [900, 0.07, 0.09, 'sine']],
  deny: [[220, 0, 0.08, 'square']],
  wrong: [[180, 0, 0.09, 'square'], [180, 0.13, 0.09, 'square']],
  lock: [[520, 0, 0.09, 'sine'], [690, 0.09, 0.09, 'sine'], [920, 0.18, 0.14, 'sine']],
  pump: [
    [96, 0, 0.16, 'triangle'], [104, 0.22, 0.16, 'triangle'],
    [112, 0.44, 0.16, 'triangle'], [121, 0.66, 0.16, 'triangle'],
    [130, 0.88, 0.2, 'triangle'],
  ],
  escape: [
    [523, 0, 0.12, 'sine'], [659, 0.12, 0.12, 'sine'],
    [784, 0.24, 0.12, 'sine'], [1047, 0.36, 0.24, 'sine'],
  ],
};

export class ArchiveAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  play(name) {
    if (!name || this.muted || !this.ctx || !SEQUENCES[name]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const t0 = this.ctx.currentTime;
    for (const [freq, delay, dur, type] of SEQUENCES[name]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const start = t0 + delay;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.05, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }
}
