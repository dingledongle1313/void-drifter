/**
 * Procedural retro sound effects using the Web Audio API.
 * Requires no external audio files.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = "square", volume = 0.08) {
    if (this.muted || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playShoot() {
    this.playTone(680, 220, 0.08, "triangle", 0.07);
  }

  playDash() {
    this.playTone(220, 580, 0.14, "sine", 0.09);
  }

  playHit() {
    this.playTone(260, 110, 0.07, "sawtooth", 0.06);
  }

  playExplosion() {
    this.playTone(150, 35, 0.22, "sawtooth", 0.12);
  }

  playPowerUp() {
    this.playTone(440, 880, 0.18, "sine", 0.1);
  }

  playPlayerDamage() {
    this.playTone(190, 60, 0.25, "square", 0.12);
  }

  playGameOver() {
    this.playTone(300, 55, 0.55, "sawtooth", 0.14);
  }
}
