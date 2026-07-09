/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicInterval: any = null;
  private isMuted: boolean = false;
  private currentTempo: number = 130; // BPM
  private musicStep: number = 0;

  constructor() {
    // Lazy initialization on first gesture
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.15, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported:", e);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.15, this.ctx.currentTime);
    }
  }

  public toggleMute() {
    this.setMute(!this.isMuted);
    return this.isMuted;
  }

  public getIsMuted() {
    return this.isMuted;
  }

  public playClick() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  public playEatRegular() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
    osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.1); // A5

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);

    osc.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  public playEatGolden() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + index * 0.06);

      gain.gain.setValueAtTime(0.15, t + index * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.01, t + index * 0.06 + 0.1);

      osc.connect(gain);
      if (this.masterGain) gain.connect(this.masterGain);
      osc.start(t + index * 0.06);
      osc.stop(t + index * 0.06 + 0.12);
    });
  }

  public playCrash() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.4);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.45);

    osc1.connect(gain);
    osc2.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);

    osc1.start();
    osc2.start();
    osc1.stop(this.ctx.currentTime + 0.45);
    osc2.stop(this.ctx.currentTime + 0.45);
  }

  public playAchievement() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const t = this.ctx.currentTime;
    const chords = [261.63, 329.63, 392.00, 523.25, 659.25]; // C chord arpeggio
    chords.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);

      gain.gain.setValueAtTime(0.12, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.01, t + idx * 0.08 + 0.3);

      osc.connect(gain);
      if (this.masterGain) gain.connect(this.masterGain);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.35);
    });
  }

  public startMusic() {
    this.init();
    if (this.musicInterval) return;

    this.musicStep = 0;
    const stepDuration = 60 / this.currentTempo / 2; // eighth notes

    this.musicInterval = setInterval(() => {
      this.playMusicStep();
    }, stepDuration * 1000);
  }

  public stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  private playMusicStep() {
    this.init();
    if (!this.ctx || this.isMuted) return;
    this.resumeContext();

    const step = this.musicStep % 16;
    this.musicStep++;

    // Simple procedural ambient synth line
    // Bass notes: C2 (65.41), Eb2 (73.42), F2 (87.31), G2 (98.00), Bb2 (116.54)
    const scale = [65.41, 73.42, 87.31, 98.00, 116.54, 130.81];
    
    // Simple 16-step patterns
    let noteIdx = -1;
    let type: OscillatorType = 'triangle';
    let vol = 0.04;
    let decay = 0.2;

    if (step % 4 === 0) {
      // Downbeat bass note
      const phrase = [0, 2, 3, 1];
      noteIdx = phrase[Math.floor(step / 4) % phrase.length];
      decay = 0.3;
    } else if (step % 4 === 2) {
      // Upbeat subtle pulse
      noteIdx = scale.indexOf(130.81);
      vol = 0.02;
      decay = 0.1;
    } else if (step === 7 || step === 15) {
      // Cool synco fill
      noteIdx = 4; // Bb2
      vol = 0.03;
      decay = 0.15;
    }

    if (noteIdx !== -1 && noteIdx < scale.length) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(scale[noteIdx], this.ctx.currentTime);

      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + decay);

      osc.connect(gain);
      if (this.masterGain) gain.connect(this.masterGain);
      osc.start();
      osc.stop(this.ctx.currentTime + decay + 0.05);
    }
  }

  private resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

export const audio = new AudioEngine();
