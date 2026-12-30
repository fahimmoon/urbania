/**
 * Zero-dependency WebAudio API cinematic score & SFX for the Urbania trailer.
 * Features a 4-chord progression (Dmaj9 -> Bm7 -> Gmaj7 -> A6), rhythmic sub-pulse,
 * transition risers/impacts, and helicopter rotor thump during Marine One's descent.
 */
export class TrailerAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private rotorGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;
  private started = false;
  private lastAct = -1;
  private lastBeat = -1;
  private lastGateOpen = false;

  initOnGesture(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return;
    }
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.3;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Warm cinematic pad with low-pass sweep
    const padGain = ctx.createGain();
    padGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 760;
    padGain.connect(filter);
    filter.connect(master);
    this.padGain = padGain;

    const baseFreqs = [146.83, 220.0, 277.18, 329.63, 369.99];
    for (let i = 0; i < baseFreqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.value = baseFreqs[i] ?? 220;
      osc.detune.value = (i - 2) * 4.0;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.28 : 0.14;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
      this.padOscs.push(osc);
    }

    // Helicopter rotor thump for Act 4 (LFO modulates lfoMulGain, gated by rotorGain)
    const rotorGain = ctx.createGain();
    rotorGain.gain.value = 0;
    const rotorOsc = ctx.createOscillator();
    rotorOsc.type = 'sawtooth';
    rotorOsc.frequency.value = 52;
    const rotorFilter = ctx.createBiquadFilter();
    rotorFilter.type = 'lowpass';
    rotorFilter.frequency.value = 145;
    const rotorLfoMul = ctx.createGain();
    rotorLfoMul.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9.5;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.45;
    lfo.connect(lfoGain);
    lfoGain.connect(rotorLfoMul.gain);
    rotorOsc.connect(rotorFilter);
    rotorFilter.connect(rotorLfoMul);
    rotorLfoMul.connect(rotorGain);
    rotorGain.connect(master);
    rotorOsc.start();
    lfo.start();
    this.rotorGain = rotorGain;

    // Subtle low-pass motorcade engine hum for Act III
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 68;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 180;
    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    this.engineGain = engineGain;

    padGain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.5);
    this.started = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.3, this.ctx.currentTime, 0.08);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  update(
    elapsedSec: number,
    actIndex: number,
    paused: boolean,
    rotorLevel = 0,
    engineLevel = 0,
    gateOpen = false,
  ): void {
    if (!this.ctx || !this.padGain || !this.rotorGain || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (paused) {
      this.padGain.gain.setTargetAtTime(0.0, now, 0.08);
      this.rotorGain.gain.setTargetAtTime(0, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    this.padGain.gain.setTargetAtTime(actIndex >= 6 ? 0.38 : 0.58, now, 0.25);

    const rotorTarget = elapsedSec >= 19.5 && elapsedSec <= 30.5 ? 0.22 * rotorLevel : 0.0;
    this.rotorGain.gain.setTargetAtTime(rotorTarget, now, 0.12);

    const engineTarget = elapsedSec >= 12.0 && elapsedSec < 19.5 ? 0.1 * engineLevel : 0.0;
    this.engineGain.gain.setTargetAtTime(engineTarget, now, 0.12);

    if (gateOpen !== this.lastGateOpen) {
      this.lastGateOpen = gateOpen;
      this.triggerBarrierMotor(gateOpen);
    }

    // Chord progression per act
    if (actIndex !== this.lastAct) {
      this.lastAct = actIndex;
      const chords: number[][] = [
        [146.83, 220.0, 277.18, 329.63, 369.99], // Dmaj9
        [123.47, 185.0, 220.0, 293.66, 369.99], // Bm7
        [98.0, 196.0, 246.94, 293.66, 369.99], // Gmaj7
        [110.0, 220.0, 277.18, 329.63, 440.0], // A6
        [146.83, 220.0, 293.66, 369.99, 440.0], // D5/add9
        [146.83, 220.0, 277.18, 329.63, 440.0], // Dmaj9 resolve
      ];
      const chord = chords[actIndex % chords.length] ?? chords[0]!;
      for (let i = 0; i < this.padOscs.length; i++) {
        this.padOscs[i]?.frequency.setTargetAtTime(chord[i] ?? 220, now, 0.35);
      }
      this.triggerImpact(actIndex === 5 ? 587.33 : 392 + actIndex * 44);
    }

    // Subtle rhythmic pulse during Acts 2-5 (~100 BPM = 0.6s per beat)
    if (elapsedSec >= 5.5 && elapsedSec < 35.0) {
      const beatIdx = Math.floor(elapsedSec / 0.6);
      if (beatIdx !== this.lastBeat) {
        this.lastBeat = beatIdx;
        this.triggerSubPulse(beatIdx % 4 === 0 ? 0.14 : 0.07);
      }
    }
  }

  private triggerBarrierMotor(opening: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 140 : 210, now);
    osc.frequency.linearRampToValueAtTime(opening ? 220 : 130, now + 0.55);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  private triggerSubPulse(gainLevel: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    g.gain.setValueAtTime(gainLevel, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private triggerImpact(freq: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.12, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
