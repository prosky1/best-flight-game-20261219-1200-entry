// Procedural audio: radial-engine hum tied to throttle, wind tied to airspeed,
// gate chimes and touchdown thuds. No audio files, starts on first interaction.
export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    // engine: two detuned saws through a lowpass, pitch follows throttle
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator();
    this.engineOsc2.type = 'square';
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineOsc.start();
    this.engineOsc2.start();

    // wind: looped noise buffer through a bandpass, gain follows airspeed
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.wind = ctx.createBufferSource();
    this.wind.buffer = buffer;
    this.wind.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.wind.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.wind.start();
  }

  update(f, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    const rpm = 52 + f.throttle * 88 + (f.stalled ? Math.sin(t * 23) * 7 : 0);
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + f.throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(on && !f.engineOut ? 0.05 + f.throttle * 0.1 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.16, f.speed / 900) : 0, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(480 + f.speed * 5, t, 0.2);
  }

  blip(freq, dur = 0.16, type = 'sine', gain = 0.16) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  gate() { this.blip(880, 0.18); setTimeout(() => this.blip(1318, 0.26), 90); }
  drop() { this.blip(392, 0.3, 'triangle', 0.14); }
  thud(hard) { this.blip(hard ? 58 : 84, 0.34, 'sine', 0.32); }
  alarm() { this.blip(1174, 0.12, 'square', 0.05); }
  coin() { this.blip(1568, 0.12); setTimeout(() => this.blip(2093, 0.2), 70); }
}
