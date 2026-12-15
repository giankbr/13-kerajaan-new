class SfxEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = "triangle", vol = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  click() {
    this.tone(520, 0.06, "triangle", 0.05);
  }

  coin() {
    this.tone(880, 0.09, "sine", 0.07, 0);
    this.tone(1320, 0.14, "sine", 0.07, 0.06);
  }

  drum() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  battle(won: boolean) {
    this.drum();
    this.tone(220, 0.15, "sawtooth", 0.07, 0.08);
    if (won) {
      this.tone(523, 0.15, "triangle", 0.09, 0.18);
      this.tone(659, 0.18, "triangle", 0.09, 0.3);
      this.tone(784, 0.28, "triangle", 0.1, 0.42);
    } else {
      this.tone(311, 0.18, "sawtooth", 0.07, 0.18);
      this.tone(233, 0.28, "sawtooth", 0.07, 0.32);
    }
  }

  turn() {
    this.tone(440, 0.1, "triangle", 0.06, 0);
    this.tone(554, 0.14, "triangle", 0.06, 0.08);
  }
}

export const sfx = new SfxEngine();
