// Every sound in Misty Hollow is synthesised with WebAudio — no audio files.
// Cast whoosh, bobber plop, nibble ticks, the bite blip, reel clicks, line
// strain, splashes, a catch chime, and a soft bed of water and birdsong.

export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientOn = false;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.ambientOn) { this.ambientOn = true; this.startAmbient(); }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  noise(dur, filterFreq, vol = 0.2, type = 'lowpass', delay = 0, sweepTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  cast()   { this.noise(0.45, 500, 0.16, 'bandpass', 0, 2400); }
  plop()   { this.tone(420, 0.16, 'sine', 0.22, 120); this.noise(0.12, 900, 0.1); }
  nibble() { this.tone(880, 0.07, 'triangle', 0.08, 660); }
  bite()   { this.tone(1180, 0.12, 'triangle', 0.24, 1560); this.tone(1560, 0.18, 'triangle', 0.2, null, 0.09); this.noise(0.2, 1400, 0.14); }
  hook()   { this.noise(0.25, 700, 0.2, 'bandpass', 0, 2000); this.tone(300, 0.2, 'triangle', 0.16, 520); }
  reelClick() { this.noise(0.03, 3200, 0.05, 'highpass'); }
  strain(level) { this.tone(140 + level * 260, 0.14, 'sawtooth', 0.015 + level * 0.035); }
  splash(big = false) { this.noise(big ? 0.55 : 0.3, 1100, big ? 0.3 : 0.16, 'lowpass', 0, 350); }
  snap()   { this.noise(0.08, 2600, 0.28, 'highpass'); this.tone(900, 0.25, 'square', 0.06, 200); }
  escape() { this.splash(); this.tone(520, 0.4, 'triangle', 0.12, 240); }
  caught(stars = 1) {
    const notes = [523, 659, 784, 1047];
    notes.slice(0, 2 + stars).forEach((n, i) => this.tone(n, 0.42, 'triangle', 0.18, null, i * 0.11));
    this.splash(true);
  }
  coin()   { this.tone(1320, 0.09, 'square', 0.07); this.tone(1760, 0.22, 'square', 0.07, null, 0.07); }
  uiClick(){ this.tone(660, 0.06, 'triangle', 0.08); }
  denied() { this.tone(200, 0.18, 'triangle', 0.12, 150); }
  dayEnd() { [392, 494, 587, 494].forEach((n, i) => this.tone(n, 0.6, 'triangle', 0.14, null, i * 0.22)); }

  startAmbient() {
    if (!this.ctx) return;
    // Water: looping filtered noise, breathing slowly.
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.05; d[i] = last * 2.4; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480;
    const g = this.ctx.createGain(); g.gain.value = 0.16;
    const lfo = this.ctx.createOscillator(), lfoG = this.ctx.createGain();
    lfo.frequency.value = 0.09; lfoG.gain.value = 0.06;
    lfo.connect(lfoG).connect(g.gain);
    src.connect(f).connect(g).connect(this.master);
    src.start(); lfo.start();
    // Birds: occasional two-note chirps, sparser as the day wears on.
    const chirp = () => {
      if (!this.muted && Math.random() < 0.8) {
        const base = 2100 + Math.random() * 1400;
        this.tone(base, 0.09, 'sine', 0.035, base * 1.25);
        this.tone(base * 1.12, 0.12, 'sine', 0.03, base * 0.9, 0.13);
      }
      this.birdTimer = setTimeout(chirp, 3500 + Math.random() * 7000);
    };
    this.birdTimer = setTimeout(chirp, 1800);
  }
}
