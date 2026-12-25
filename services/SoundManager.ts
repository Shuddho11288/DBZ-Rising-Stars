
export class SoundManager {
  private ctx: AudioContext;
  private gain: GainNode;
  private masterVolume: number = 0.7;
  private muted: boolean = false;

  constructor() {
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.gain = this.ctx.createGain();
    this.gain.connect(this.ctx.destination);
    this.applyGain();
  }

  private applyGain() {
    this.gain.gain.value = this.muted ? 0 : this.masterVolume * 0.42;
  }

  public setVolume(percent01: number) {
    this.masterVolume = Math.max(0, Math.min(1, percent01));
    this.applyGain();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.applyGain();
  }

  public resume() {
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createOscillator(type: OscillatorType, freq: number, duration: number, vol: number = 1) {
    this.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.gain);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
    return { osc, gain };
  }

  private createNoise(duration: number) {
    this.resume();
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    
    const gain = this.ctx.createGain();
    noise.connect(gain);
    gain.connect(this.gain);
    
    return { noise, gain };
  }

  public playLightAttack() {
    // High pitch "whiff"
    const { osc } = this.createOscillator('triangle', 600, 0.1, 0.5);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.1);
  }

  public playHeavyAttack() {
    // Low pitch "whoosh"
    const { osc } = this.createOscillator('sawtooth', 200, 0.2, 0.6);
    osc.frequency.linearRampToValueAtTime(50, this.ctx.currentTime + 0.2);
  }

  public playHit(heavy: boolean = false) {
    // Punch impact
    const { noise, gain } = this.createNoise(heavy ? 0.3 : 0.1);
    gain.gain.setValueAtTime(heavy ? 0.8 : 0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + (heavy ? 0.3 : 0.1));
    noise.start();

    if (heavy) {
        const { osc } = this.createOscillator('square', 100, 0.2, 0.5);
        osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.2);
    }
  }

  public playDash() {
    // Jet engine style swoosh
    const { noise, gain } = this.createNoise(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, this.ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(1500, this.ctx.currentTime + 0.3);
    
    noise.disconnect();
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.gain);
    
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
    noise.start();
  }

  public playCharge() {
    // Rising hum
    const { osc, gain } = this.createOscillator('sawtooth', 100, 0.1, 0.1);
    osc.frequency.linearRampToValueAtTime(150, this.ctx.currentTime + 0.1);
  }

  public playBeamFire() {
    // Laser sound
    const { osc, gain } = this.createOscillator('square', 800, 1.0, 0.4);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 1.0);
    
    // Tremolo
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 20;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 500;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();
    lfo.stop(this.ctx.currentTime + 1.0);
  }

  public playGuard() {
      // Metallic clank
      const { osc } = this.createOscillator('triangle', 400, 0.1, 0.5);
      osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.05);
  }

  public playBeamClashStart() {
    // High energy impact sound
    const { osc } = this.createOscillator('sawtooth', 100, 0.5, 0.5);
    osc.frequency.linearRampToValueAtTime(800, this.ctx.currentTime + 0.1);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.4);
    
    const { noise, gain } = this.createNoise(0.3);
    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    noise.start();
  }

  public playVanish() {
    // Classic DBZ Instant Transmission / Step-Vanish snap!
    const { osc } = this.createOscillator('sine', 1650, 0.11, 0.42);
    osc.frequency.exponentialRampToValueAtTime(280, this.ctx.currentTime + 0.09);

    const { noise, gain } = this.createNoise(0.12);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.11);
    filter.Q.value = 1.6;
    noise.disconnect();
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.gain);
    gain.gain.setValueAtTime(0.55, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
    noise.start();
  }
}