class SfxEngine {
  private ctx: AudioContext | null = null;
  public muted = (() => {
    try {
      return localStorage.getItem("13k-muted") === "1";
    } catch {
      return false;
    }
  })();

  /** Mute everything, remembering the choice and keeping the ambient mode to resume */
  setMuted(m: boolean) {
    if (m === this.muted) return;
    if (m) {
      // remember what was playing so unmuting resumes it
      this.resumeMode = this.ambientMode;
      this.setAmbient(null);
      this.setRain(false);
      this.muted = true;
    } else {
      this.muted = false;
      const r = this.resumeMode;
      this.resumeMode = null;
      if (r) this.setAmbient(r);
    }
    try {
      localStorage.setItem("13k-muted", m ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  private resumeMode: "day" | "night" | null = null;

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

  /** Short filtered noise burst: footsteps, landings, splashes */
  private thud(freq: number, dur: number, vol: number, type: BiquadFilterType = "lowpass") {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  /** Footfall; pitch varies a little so a walk never sounds like a metronome */
  step(soft = false) {
    this.thud(soft ? 900 : 420 + Math.random() * 220, 0.07, soft ? 0.035 : 0.06);
  }

  jump() {
    this.tone(260, 0.12, "sine", 0.035);
    this.tone(390, 0.1, "sine", 0.03, 0.05);
  }

  land(force = 0.5) {
    this.thud(260, 0.14, 0.06 + force * 0.08);
  }

  splash() {
    this.thud(1800, 0.35, 0.07, "bandpass");
    this.thud(500, 0.25, 0.05);
  }

  /** Rising slendro-flavoured phrase, like a gamelan flourish */
  fanfare() {
    const notes = [293.7, 330, 392, 440, 523.3, 587.3];
    notes.forEach((f, i) => this.tone(f, 0.5, "sine", 0.06, i * 0.09));
    this.tone(1174.7, 0.9, "sine", 0.03, 0.5);
    this.drum();
  }

  private ambientNodes: { gain: GainNode; src: AudioBufferSourceNode; lfo: OscillatorNode } | null = null;
  private ambientTimer: ReturnType<typeof setInterval> | null = null;
  private ambientMode: "day" | "night" | null = null;

  /** Ocean surf bed + birds by day / crickets by night */
  setAmbient(mode: "day" | "night" | null) {
    if (this.muted) {
      this.resumeMode = mode;
      return;
    }
    if (mode === this.ambientMode) return;
    this.ambientMode = mode;
    if (this.ambientTimer) clearInterval(this.ambientTimer);
    this.ambientTimer = null;
    if (!mode) {
      if (this.ambientNodes && this.ctx) {
        this.ambientNodes.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.8);
        const n = this.ambientNodes;
        setTimeout(() => {
          n.src.stop();
          n.lfo.stop();
        }, 900);
      }
      this.ambientNodes = null;
      return;
    }
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.ambientNodes) {
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        // brown noise ≈ surf
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      const gain = ctx.createGain();
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 2);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.03;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      lfo.start();
      this.ambientNodes = { gain, src, lfo };
    }
    this.ambientTimer = setInterval(() => {
      if (Math.random() > 0.45) return;
      if (this.ambientMode === "day" && !this.rainNodes) this.chirp();
      else this.cricket();
    }, 1400);
  }

  private rainNodes: { gain: GainNode; src: AudioBufferSourceNode } | null = null;

  /** Soft rain hiss layered over the ambience */
  setRain(on: boolean) {
    const ctx = on ? this.ensure() : this.ctx;
    if (!ctx) return;
    if (on && !this.rainNodes) {
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 2600;
      hp.Q.value = 0.5;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.rainNodes = { gain, src };
    } else if (!on && this.rainNodes) {
      const n = this.rainNodes;
      n.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
      setTimeout(() => n.src.stop(), 1600);
      this.rainNodes = null;
    }
  }

  private chirp() {
    const ctx = this.ensure();
    if (!ctx) return;
    const base = 2200 + Math.random() * 1600;
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
      const now = ctx.currentTime + k * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.07);
      g.gain.setValueAtTime(0.012, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  private cricket() {
    for (let k = 0; k < 4; k++) this.tone(4300, 0.03, "square", 0.004, k * 0.06);
  }

  turn() {
    this.tone(440, 0.1, "triangle", 0.06, 0);
    this.tone(554, 0.14, "triangle", 0.06, 0.08);
  }
}

export const sfx = new SfxEngine();
