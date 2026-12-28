// All sound is synthesised: no audio files.
const Snd = {
  ctx: null, on: true, song: null,
  init() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createGain(); this.out.gain.value = this.on ? .5 : 0; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination); this.mus = c.createGain(); this.mus.gain.value = .3; this.mus.connect(this.out); const b = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { this.ctx = null; } },
  toggle() { this.on = !this.on; if (this.out) this.out.gain.value = this.on ? .5 : 0; return this.on; },
  tone(type, f0, f1, len, vol, at = 0, to) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(to || this.out); o.start(t); o.stop(t + len + .02); },
  noise(type, f0, f1, len, vol, at = 0, to) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f); f.connect(g); g.connect(to || this.out); s.start(t, Math.random() * .8); s.stop(t + len + .02); },
  play(n) {
    if (!this.ctx || !this.on) return; const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a), arp = (a, d, v, y = 'square') => a.forEach((f, i) => T(y, f, f, d * 1.7, v, i * d));
    ({
      swish: () => N('bandpass', 1800, 700, .1, .28), swing: () => N('bandpass', 900, 300, .19, .5), jump: () => T('triangle', 190, 420, .13, .22), land: () => N('lowpass', 420, 100, .09, .4),
      hit: () => { N('lowpass', 3200, 500, .1, .8); T('triangle', 240, 80, .1, .6); }, heavy: () => { N('lowpass', 2600, 200, .24, 1); T('sine', 190, 38, .28, 1); T('square', 110, 40, .1, .25); },
      block: () => { T('square', 620, 380, .07, .16); N('highpass', 2500, 1500, .06, .25); }, special: () => { T('sawtooth', 300, 880, .15, .16); T('square', 600, 1500, .13, .07, .04); },
      ult: () => { T('sawtooth', 70, 640, .8, .3); T('sawtooth', 105, 960, .8, .18); N('bandpass', 300, 5000, .8, .3); arp([523, 659, 784, 1047], .07, .14); }, zap: () => { N('highpass', 5000, 900, .25, .6); T('sawtooth', 1300, 60, .24, .35); },
      boom: () => { N('lowpass', 900, 50, .7, 1.2); T('sine', 110, 26, .7, 1.2); }, thud: () => { T('sine', 110, 40, .17, .8); N('lowpass', 500, 100, .13, .5); }, grab: () => T('square', 160, 260, .1, .3), warp: () => { T('sine', 1500, 130, .2, .3); T('sine', 130, 1500, .18, .22, .16); },
      counter: () => arp([880, 1175, 1568], .06, .2), deny: () => { T('square', 150, 140, .06, .12); T('square', 120, 110, .08, .12, .07); }, off: () => { T('sawtooth', 900, 28, .8, .45); N('lowpass', 2000, 60, .5, .6); },
      ko: () => { T('sawtooth', 520, 38, 1.2, .5); N('lowpass', 4000, 60, 1.1, 1); T('sine', 80, 24, 1.2, 1); }, round: () => arp([392, 392, 523], .13, .2), fight: () => { arp([784, 1047], .09, .26); N('lowpass', 2000, 200, .3, .5); },
      win: () => arp([523, 659, 784, 1047, 784, 1047], .12, .2), move: () => T('square', 520, 560, .04, .09), ok: () => arp([660, 990], .06, .15),
    })[n]?.();
  },
  music(m) {
    clearInterval(this.tick); this.song = m; if (!m || !this.ctx) return;
    const c = this.ctx, step = 60 / m.bpm / 4, r = seeded(m.seed * 991 + 7); let i = 0, next = c.currentTime + .1; const hz = n => 440 * 2 ** ((n - 69) / 12);
    const tune = Array.from({ length: 32 }, (_, k) => r() < (k % 4 === 0 ? .8 : .42) ? r() * m.scale.length | 0 : -1), bass = Array.from({ length: 16 }, (_, k) => k % 4 === 0 || r() < .4);
    this.tick = setInterval(() => {
      if (c.state !== 'running') { next = c.currentTime + .1; return; }
      while (next < c.currentTime + .18) {
        const at = next - c.currentTime, s = i % 16, bar = (i / 16 | 0), ch = m.prog[(bar >> 1) % m.prog.length], root = m.root + ch, M = this.mus;
        if (s % 8 === 0 || (s === 10 && bar % 2)) this.tone('sine', 150, 42, .16, .95, at, M); if (s % 8 === 4) { this.noise('bandpass', 1900, 900, .13, .6, at, M); } if (s % 2 === 0) this.noise('highpass', 8000, 7000, .035, s % 4 === 2 ? .3 : .14, at, M);
        if (bass[s]) this.tone('sawtooth', hz(root + (s % 8 === 6 ? 12 : 0)), hz(root + (s % 8 === 6 ? 12 : 0)), step * 1.7, .32, at, M);
        const n = tune[i % 32]; if (n >= 0 && bar % 8 > 1) { const f = hz(root + 24 + m.scale[n] + (bar % 8 > 5 && s > 8 ? 12 : 0)); this.tone('square', f, f, step * 1.8, .13, at, M); }
        if (bar % 4 > 1 && s % 4 === 2) for (const q of [0, 2, 4]) { const f = hz(root + 12 + m.scale[q % m.scale.length]); this.tone('triangle', f, f, step * 2.4, .14, at, M); }
        next += step; i++;
      }
    }, 50);
  },
};
