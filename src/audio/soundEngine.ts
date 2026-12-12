import type { MusicTheme } from '../types/game';

interface ThemePattern {
  bass: number[]; // MIDI notes (16, 64, or 128 steps)
  lead: number[]; // MIDI notes (0 = rest)
  arp?: number[]; // Optional fast 16th-note piano/bell arpeggio (0 = rest)
  pad?: (number[] | null)[]; // Optional chord pad triggered on specific steps
  kick: number[]; // 1 = hit
  snare: number[];
  hat: number[];
}

const PATTERNS: Record<MusicTheme, ThemePattern> = {
  // 110 BPM: Driving Retro Synthwave (A minor)
  synthwave: {
    bass: [45, 45, 57, 45, 45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43],
    lead: [69, 0, 72, 0, 76, 0, 72, 74, 65, 0, 69, 0, 72, 0, 71, 67],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
  },
  // 128 BPM: Energetic Cyberpunk Electro (F# minor)
  cyberpunk: {
    bass: [42, 42, 0, 42, 45, 42, 49, 42, 38, 38, 0, 38, 40, 40, 47, 40],
    lead: [66, 69, 73, 0, 76, 73, 69, 0, 62, 66, 69, 73, 71, 0, 68, 71],
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
  },
  // 145 BPM: High-Speed Dubstep / Hyperspace (D minor)
  hyperspace: {
    bass: [38, 50, 38, 38, 41, 53, 38, 45, 34, 46, 34, 34, 36, 48, 36, 43],
    lead: [74, 0, 77, 81, 79, 77, 74, 0, 70, 74, 77, 0, 76, 79, 81, 86],
    kick: [1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1],
  },
  // 150 BPM: Every End... (Dimrain47 inspired) — 8-bar / 128-step A Minor Epic Trance
  // Progression: Am -> F -> C -> G -> Dm -> Am -> F -> E
  every_end: {
    bass: [
      // Bar 1: Am (A1=33, A2=45)
      33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 40,
      // Bar 2: F (F1=29, F2=41)
      41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 48,
      // Bar 3: C (C2=36, C3=48)
      36, 48, 36, 48, 36, 48, 36, 48, 36, 48, 36, 48, 36, 48, 36, 43,
      // Bar 4: G (G1=31, G2=43)
      43, 55, 43, 55, 43, 55, 43, 55, 43, 55, 43, 55, 43, 55, 43, 50,
      // Bar 5: Dm (D2=38, D3=50)
      38, 50, 38, 50, 38, 50, 38, 50, 38, 50, 38, 50, 38, 50, 38, 45,
      // Bar 6: Am (A1=33, A2=45)
      33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 45, 33, 40,
      // Bar 7: F (F2=41, F3=53)
      41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 53, 41, 48,
      // Bar 8: E (E2=40, E3=52)
      40, 52, 40, 52, 40, 52, 40, 52, 40, 52, 40, 52, 40, 52, 44, 47,
    ],
    // Crystalline Dimrain47-style 16th-note Sytrus piano/trance arpeggio (E-A-C-E-D-C-B-C motif)
    arp: [
      // Bar 1: Am
      64, 69, 72, 76, 74, 72, 71, 72, 64, 69, 72, 76, 81, 76, 72, 69,
      // Bar 2: F
      65, 69, 72, 77, 76, 72, 69, 72, 65, 69, 72, 77, 81, 77, 72, 69,
      // Bar 3: C
      60, 64, 67, 72, 74, 72, 71, 72, 60, 64, 67, 72, 79, 76, 72, 67,
      // Bar 4: G
      62, 67, 71, 74, 76, 74, 71, 74, 62, 67, 71, 74, 79, 74, 71, 67,
      // Bar 5: Dm
      62, 65, 69, 74, 76, 74, 72, 74, 62, 65, 69, 74, 81, 77, 74, 69,
      // Bar 6: Am
      64, 69, 72, 76, 74, 72, 71, 72, 64, 69, 72, 76, 81, 76, 72, 69,
      // Bar 7: F
      65, 69, 72, 77, 76, 74, 72, 69, 65, 69, 72, 77, 81, 77, 72, 69,
      // Bar 8: E
      64, 68, 71, 76, 79, 76, 74, 71, 64, 68, 71, 76, 83, 80, 76, 71,
    ],
    // Soaring emotional trance melody over the arpeggio
    lead: [
      // Bar 1: Am
      81, 0, 0, 79, 81, 0, 84, 0, 83, 0, 81, 0, 79, 0, 76, 0,
      // Bar 2: F
      77, 0, 0, 76, 77, 0, 81, 0, 79, 0, 77, 0, 76, 0, 72, 0,
      // Bar 3: C
      79, 0, 0, 76, 79, 0, 84, 0, 83, 0, 79, 0, 76, 0, 74, 0,
      // Bar 4: G
      74, 0, 0, 76, 79, 0, 83, 0, 81, 0, 79, 0, 76, 74, 71, 0,
      // Bar 5: Dm
      86, 0, 0, 84, 86, 0, 88, 0, 86, 0, 84, 0, 81, 0, 77, 0,
      // Bar 6: Am
      81, 0, 0, 83, 84, 0, 88, 0, 84, 0, 81, 0, 79, 0, 76, 0,
      // Bar 7: F
      77, 0, 81, 0, 84, 0, 86, 0, 84, 0, 81, 0, 79, 0, 77, 0,
      // Bar 8: E
      80, 0, 0, 83, 88, 0, 86, 0, 83, 0, 80, 0, 79, 76, 74, 0,
    ],
    pad: [
      [57, 60, 64], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [53, 57, 60], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [60, 64, 67], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [55, 59, 62], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [50, 53, 57], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [57, 60, 64], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [53, 57, 60], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      [52, 56, 59], null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
    ],
    kick: [
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0,
    ],
    snare: [
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1,
    ],
    hat: [
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1,
    ],
  },
  // 170 BPM: Code Red — Aggressive Dark Drumstep / DnB (Death Corridor)
  code_red: {
    bass: [
      37, 0, 37, 49, 37, 0, 40, 37, 37, 0, 37, 44, 43, 40, 37, 0,
      37, 0, 37, 49, 37, 0, 42, 40, 35, 0, 35, 47, 44, 42, 40, 37,
      33, 0, 33, 45, 33, 0, 37, 33, 33, 0, 33, 40, 37, 35, 33, 0,
      36, 0, 36, 48, 36, 0, 43, 40, 35, 35, 47, 35, 44, 42, 40, 37,
    ],
    lead: [
      73, 0, 0, 76, 73, 0, 80, 0, 79, 0, 76, 0, 73, 72, 73, 0,
      73, 0, 0, 76, 80, 0, 85, 0, 83, 0, 80, 79, 76, 0, 73, 0,
      69, 0, 0, 73, 76, 0, 81, 0, 80, 0, 76, 0, 73, 72, 69, 0,
      72, 0, 76, 79, 84, 0, 83, 0, 80, 79, 76, 73, 72, 73, 76, 80,
    ],
    kick: [
      1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0,
      1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0,
    ],
    snare: [
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1,
    ],
    hat: [
      1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1,
      1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1,
      1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1,
      1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  private isPlaying = false;
  private bpm = 120;
  private theme: MusicTheme = 'synthwave';
  private currentStep = 0;
  private nextNoteTime = 0;
  private schedulerId: number | null = null;
  private lastBeatTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        mute ? 0 : 0.45,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public startMusic(bpm: number, theme: MusicTheme): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopMusic();
    this.bpm = bpm;
    this.theme = theme;
    this.currentStep = 0;
    this.isPlaying = true;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.lastBeatTime = ctx.currentTime;

    this.schedulerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stopMusic(): void {
    this.isPlaying = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  /** Returns 0..1 pulse synchronized to the current BPM beat */
  public getBeatPulse(): number {
    const beatDur = 60 / this.bpm;
    if (!this.ctx || !this.isPlaying) {
      // Fallback visual pulse based on performance.now()
      const t = (performance.now() / 1000) % beatDur;
      return Math.max(0, 1 - t / (beatDur * 0.65));
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.lastBeatTime);
    const phase = (elapsed % beatDur) / beatDur;
    return Math.pow(Math.max(0, 1 - phase * 1.45), 2);
  }

  private scheduler(): void {
    if (!this.ctx || !this.isPlaying) return;
    const lookahead = 0.1; // seconds
    const stepDuration = 60 / this.bpm / 4; // 16th note
    const totalSteps = PATTERNS[this.theme].bass.length;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextNoteTime, stepDuration);
      if (this.currentStep % 4 === 0) {
        this.lastBeatTime = this.nextNoteTime;
      }
      this.nextNoteTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % totalSteps;
    }
  }

  private scheduleStep(step: number, time: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    const pat = PATTERNS[this.theme];

    if (pat.kick[step]) this.triggerKick(time);
    if (pat.snare[step]) this.triggerSnare(time);
    if (pat.hat[step]) this.triggerHat(time);

    const bassNote = pat.bass[step];
    if (bassNote > 0) {
      this.triggerBass(midiToFreq(bassNote), time, dur * 0.92);
    }

    const leadNote = pat.lead[step];
    if (leadNote > 0) {
      this.triggerLead(midiToFreq(leadNote), time, dur * 0.85);
    }

    if (pat.arp) {
      const arpNote = pat.arp[step];
      if (arpNote > 0) {
        this.triggerArp(midiToFreq(arpNote), time, dur * 0.9);
      }
    }

    if (pat.pad) {
      const chord = pat.pad[step];
      if (chord && chord.length > 0) {
        this.triggerPadChord(chord, time, dur * 15.5);
      }
    }
  }

  private triggerKick(time: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.11);

    gain.gain.setValueAtTime(0.75, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private triggerSnare(time: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.14);
  }

  private triggerHat(time: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.05);
  }

  private triggerBass(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      this.theme === 'code_red'
        ? 1350
        : this.theme === 'hyperspace'
          ? 1100
          : this.theme === 'every_end'
            ? 960
            : 780,
      time
    );
    filter.frequency.exponentialRampToValueAtTime(180, time + dur);
    filter.Q.value = this.theme === 'code_red' ? 6 : 4;

    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private triggerLead(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.theme === 'code_red') {
      // Sharp aggressive neuro/drumstep sawtooth lead for Death Corridor (Code Red)
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(freq * 0.996, time);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, time);
      filter.Q.value = 1.8;

      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.15);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur * 1.2);
      osc2.stop(time + dur * 1.2);
      return;
    }

    if (this.theme === 'every_end') {
      // Bright layered trance synth-piano lead for Every End
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.003, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, time);
      filter.frequency.exponentialRampToValueAtTime(900, time + dur * 1.35);

      gain.gain.setValueAtTime(0.11, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.4);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur * 1.45);
      osc2.stop(time + dur * 1.45);
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.13, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private triggerArp(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    // Crystalline Sytrus-style piano/bell pluck arpeggio
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, time);
    filter.frequency.exponentialRampToValueAtTime(1200, time + dur);

    gain.gain.setValueAtTime(0.095, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 1.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur * 1.2);
  }

  private triggerPadChord(midiNotes: number[], time: number, dur: number): void {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time);
    filter.frequency.exponentialRampToValueAtTime(750, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.045, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(gain);
    gain.connect(this.masterGain);

    for (const midi of midiNotes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
  }

  // --- Sound Effects ---

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playPad(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playOrb(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.1);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPortal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [660, 990].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      gain.gain.setValueAtTime(0.18, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.15);
    });
  }

  public playCrash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Sub impact
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
    oscGain.gain.setValueAtTime(0.45, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.31);

    // Explosion noise
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.3);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.33);
    }
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }
}

export const soundEngine = new SoundEngine();
