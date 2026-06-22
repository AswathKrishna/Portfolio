// ============================================================================
//  AK_OS — CINEMATIC SCORE ENGINE
//  Plays the Interstellar main theme as the ambient backdrop, faded in/out
//  through a Web Audio gain stage. Playback begins at the 20s mark.
//  Instantiated only after a user gesture (sound toggle / keypress).
// ============================================================================

class AudioEngine {
  private ctx: AudioContext | null = null;
  private audio: HTMLAudioElement | null = null;
  private musicGain: GainNode | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private started = false;
  private hasSeeked = false;

  private readonly TRACK = "/audio/interstellar-theme.mp3";
  private readonly START_AT = 20; // seconds — skip the quiet intro
  private readonly VOLUME = 0.16;

  private ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
  }

  private buildMusic() {
    if (!this.ctx) return;
    const audio = new Audio(this.TRACK);
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";

    // Loop back to the 20s mark rather than the silent intro.
    audio.addEventListener("ended", () => {
      audio.currentTime = this.START_AT;
      audio.play().catch(() => {});
    });

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0;
    this.source = this.ctx.createMediaElementSource(audio);
    this.source.connect(this.musicGain).connect(this.ctx.destination);
    this.audio = audio;
  }

  private async seekToStart() {
    if (this.hasSeeked || !this.audio) return;
    const audio = this.audio;
    if (audio.readyState >= 1) {
      audio.currentTime = this.START_AT;
    } else {
      await new Promise<void>((resolve) => {
        audio.addEventListener(
          "loadedmetadata",
          () => {
            audio.currentTime = this.START_AT;
            resolve();
          },
          { once: true }
        );
      });
    }
    this.hasSeeked = true;
  }

  async start() {
    this.ensure();
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") await this.ctx.resume();
    if (!this.started) {
      this.buildMusic();
      this.started = true;
    }
    if (!this.audio || !this.musicGain) return;

    await this.seekToStart();
    await this.audio.play().catch(() => {});

    // smooth fade-in
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(this.VOLUME, now + 2.2);
  }

  stop() {
    if (!this.ctx || !this.musicGain || !this.audio) return;
    const now = this.ctx.currentTime;
    const gain = this.musicGain;
    const audio = this.audio;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.8);

    // Pause once faded out and reset position so next start() always plays
    // from the beginning rather than resuming mid-track.
    window.setTimeout(() => {
      if (this.musicGain && this.musicGain.gain.value < 0.02) {
        audio.pause();
        audio.currentTime = this.START_AT;
        this.hasSeeked = false;
      }
    }, 850);
  }

  // soft interaction blip
  blip(freq = 880) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  // Modern mechanical keycap — synthesised per press. Three quick layers stacked
  // to read like a "thocky" linear switch bottoming out: a high plastic TICK, a
  // mid woody THOCK, and a low CASE thump. Routed straight to the speakers (not
  // through the music gain) so a keypress always sounds. The press is itself a
  // valid user gesture, so we can lazily spin up / resume the ctx.
  keyClick(down = true) {
    this.ensure();
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    const vol = down ? 1 : 0.55; // the up-stroke (release) is softer

    const bus = ctx.createGain();
    bus.gain.value = 0.9 * vol;
    bus.connect(ctx.destination);

    // Shared one-shot noise buffer (12 ms) reused for tick + thock.
    const dur = 0.012;
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    // 1) TICK — bright top-out click (high-passed noise, ~4 kHz).
    const tick = ctx.createBufferSource();
    tick.buffer = buf;
    const tickF = ctx.createBiquadFilter();
    tickF.type = "highpass";
    tickF.frequency.value = down ? 3600 : 4400;
    const tickG = ctx.createGain();
    tickG.gain.setValueAtTime(0.55 * vol, now);
    tickG.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    tick.connect(tickF).connect(tickG).connect(bus);
    tick.start(now);

    // 2) THOCK — woody mid body (band-passed noise, lightly de-tuned per press).
    const thock = ctx.createBufferSource();
    thock.buffer = buf;
    thock.loop = true;
    const thockF = ctx.createBiquadFilter();
    thockF.type = "bandpass";
    thockF.frequency.value = (down ? 720 : 880) + (Math.random() - 0.5) * 160;
    thockF.Q.value = 5;
    const thockG = ctx.createGain();
    thockG.gain.setValueAtTime(0.0001, now);
    thockG.gain.exponentialRampToValueAtTime(0.5 * vol, now + 0.003);
    thockG.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    thock.connect(thockF).connect(thockG).connect(bus);
    thock.start(now);
    thock.stop(now + 0.07);

    // 3) CASE — low thump for weight (fast pitch-dropping sine).
    const base = (down ? 168 : 220) + (Math.random() - 0.5) * 30;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.05);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.exponentialRampToValueAtTime(0.32 * vol, now + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(og).connect(bus);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

let engine: AudioEngine | null = null;
export function getAudio(): AudioEngine {
  if (!engine) engine = new AudioEngine();
  return engine;
}
