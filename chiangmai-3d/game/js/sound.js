// เสียงทั้งหมดสังเคราะห์สดในเบราว์เซอร์ (ไม่มีไฟล์เสียง): นก แมลง เสียงเมือง เครื่องยนต์ ฝีเท้า กระดิ่งวัด และเสียงประทับตรา
const rand = (a, b) => a + Math.random() * (b - a);

export class Sound {
  constructor() { this.on = false; this.vol = .8; this.next = { bird: 0, bell: 0 }; this.voices = []; }
  /** ต้องเรียกจากการกดปุ่มของผู้เล่น (เบราว์เซอร์ไม่ให้เล่นเสียงเอง) */
  start() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    try {
      const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), len = A.sampleRate * 2;
      this.out = A.createGain(); this.out.gain.value = 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; this.out.connect(lim).connect(A.destination);
      const make = f => { const b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); f(d); return b; };
      this.white = make(d => { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; });
      this.brown = make(d => { let v = 0; for (let i = 0; i < len; i++) { v = (v + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.4; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[len - 4000 + i] = d[len - 4000 + i] * (1 - k) + d[i] * k; } });
      const loop = (buf, rate = 1) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * 1.8); return s; }, gain = v => { const g = A.createGain(); g.gain.value = v; return g; }, filt = (t, f, q = .7) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
      this.gain = gain; this.filt = filt;
      this.city = gain(0); loop(this.brown).connect(filt('lowpass', 260)).connect(this.city).connect(this.out);
      this.leaf = gain(0); loop(this.white, .7).connect(filt('bandpass', 1900, .35)).connect(this.leaf).connect(this.out);
      this.bug = gain(0); const am = gain(.5), lfo = A.createOscillator(); lfo.frequency.value = 17; const ld = gain(.5); lfo.connect(ld).connect(am.gain); lfo.start(); loop(this.white).connect(filt('bandpass', 5200, 9)).connect(am).connect(this.bug).connect(this.out);
      this.fry = gain(0); loop(this.white, 1.1).connect(filt('highpass', 3800)).connect(this.fry).connect(this.out);
      for (let i = 0; i < 3; i++) {                                               // เครื่องยนต์ของรถ 3 คันที่ใกล้ที่สุด
        const o = A.createOscillator(), o2 = A.createOscillator(); o.type = 'sawtooth'; o2.type = 'square'; const f = filt('lowpass', 320, .9), t = gain(.5), tyre = gain(.25), g = gain(0), p = A.createStereoPanner ? A.createStereoPanner() : gain(1); o.connect(t); o2.connect(t); t.connect(f).connect(g); loop(this.white, .5).connect(filt('bandpass', 700, .5)).connect(tyre).connect(g); g.connect(p).connect(this.out); o.start(); o2.start(); this.voices.push({ o, o2, f, g, p, tyre });
      }
      this.set(this.on);
    } catch { this.ctx = null; }
  }
  set(on) { this.on = on; if (this.ctx) { this.out.gain.setTargetAtTime(on ? this.vol * 1.9 : 0, this.ctx.currentTime, .15); if (on) this.ctx.resume?.().catch(() => {}); } }
  ready() { return this.ctx && this.on && this.ctx.state === 'running'; }
  /** เสียงโน้ตเดียว */
  tone(f, t, len, vol, type = 'sine', pan = 0, slide = 0) { const A = this.ctx, o = A.createOscillator(), g = this.gain(0); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len * .2)); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.out); } else g.connect(this.out); o.start(t); o.stop(t + len + .02); }
  puff(t, len, f, q, vol, type = 'bandpass', pan = 0) { const A = this.ctx, s = A.createBufferSource(), g = this.gain(0), b = this.filt(type, f, q); s.buffer = this.white; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .15); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b).connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.out); } else g.connect(this.out); s.start(t, Math.random() * 1.6, len + .05); }
  bird() {
    const t = this.ctx.currentTime + .02, p = rand(-.8, .8), v = rand(.012, .035), k = Math.random();
    if (k < .4) { const f = rand(2600, 4200), n = 2 + Math.floor(rand(0, 5)); for (let i = 0; i < n; i++) this.tone(f * rand(.96, 1.05), t + i * rand(.11, .15), .085, v, 'sine', p, rand(1.15, 1.5)); }
    else if (k < .7) { const f = rand(1900, 2600); this.tone(f, t, .22, v, 'sine', p, 1.35); this.tone(f * 1.42, t + .26, .30, v, 'sine', p, .72); }
    else if (k < .85) for (let i = 0; i < 9; i++) this.tone(rand(4300, 5400), t + i * .052, .034, v * .7, 'triangle', p, .8);
    else for (let i = 0; i < 3; i++) this.tone(560, t + i * .42, .30, v * .8, 'sine', p, .80);                                  // นกเขา
  }
  /** กระดิ่งลมชายคาวัด */
  bell(vol) { const t = this.ctx.currentTime + .02, p = rand(-.7, .7), f = rand(1900, 2900); for (let i = 0, n = 1 + Math.floor(rand(0, 4)); i < n; i++) { const s = t + i * rand(.09, .34), k = f * rand(.985, 1.015); this.tone(k, s, 1.7, vol, 'sine', p); this.tone(k * 2.41, s, .8, vol * .4, 'sine', p); this.tone(k * 3.9, s, .35, vol * .2, 'sine', p); } }
  step(kind, run) { if (!this.ready()) return; const t = this.ctx.currentTime, v = run ? .11 : .065; if (kind === 0) { this.puff(t, .11, rand(900, 1300), .6, v * 1.1); this.puff(t + .02, .07, 3200, .5, v * .35); } else { this.puff(t, .055, rand(280, 380), 1.1, v * 2.2, 'lowpass'); this.puff(t + .004, .035, rand(1700, 2300), .8, v * .5); } }
  land() { if (this.ready()) this.puff(this.ctx.currentTime, .12, 220, 1, .26, 'lowpass'); }
  flap(n) { if (!this.ready()) return; const t = this.ctx.currentTime; for (let i = 0; i < Math.min(22, 6 + n * 2); i++) this.puff(t + i * .045 + rand(0, .02), .05, rand(900, 1500), .7, .10 * Math.exp(-i * .09), 'bandpass', rand(-.6, .6)); }
  honk(d, pan) { if (!this.ready()) return; const t = this.ctx.currentTime, v = .09 / (1 + d * .08); for (const s of [0, .2]) for (const f of [415, 522]) this.tone(f, t + s, .13, v, 'square', pan); }
  tick() { if (this.ready()) this.tone(880, this.ctx.currentTime, .05, .03, 'triangle'); }
  wai() { if (this.ready()) { const t = this.ctx.currentTime; this.tone(523, t, .5, .05); this.tone(784, t + .09, .7, .045); } }
  stamp(done) { if (!this.ready()) return; const t = this.ctx.currentTime; this.puff(t, .09, 240, 1, .5, 'lowpass'); (done ? [523, 659, 784, 1047, 1319] : [587, 784, 988]).forEach((f, i) => { this.tone(f, t + .10 + i * .09, .9, .07); this.tone(f * 2, t + .10 + i * .09, .4, .02); }); }
  /** ปรับเสียงรอบตัวทุกเฟรม: green 0-1 ต้นไม้รอบตัว, temple ระยะถึงวัด (ม.), road 0-1 ใกล้ถนนใหญ่, stall ระยะถึงรถเข็น */
  update(dt, { green, temple, road, stall, cars, x, y, rx, ry }) {
    if (!this.ready()) return; const T = this.ctx.currentTime, to = (p, v, k = .3) => p.setTargetAtTime(v, T, k);
    to(this.city.gain, .05 + .12 * road, .8); to(this.leaf.gain, .006 + .016 * green * (1 + .5 * Math.sin(T * .23)), 1.2); to(this.bug.gain, .05 * Math.max(0, green - .25) * (.7 + .3 * Math.sin(T * .11)), 1.5); to(this.fry.gain, stall < 9 ? .014 * (1 - stall / 9) : 0, .4);
    if ((this.next.bird -= dt) < 0) { this.next.bird = rand(.6, 3.2) / (.35 + green); this.bird(); }
    if ((this.next.bell -= dt) < 0) { this.next.bell = rand(2.5, 7); if (temple < 45) this.bell(.032 * (1 - temple / 45) + .004); }
    const L = cars.map(c => [Math.hypot(c.x - x, c.y - y), c]).sort((a, b) => a[0] - b[0]);
    this.voices.forEach((v, i) => {
      const q = L[i]; if (!q || q[0] > 70) { to(v.g.gain, 0, .2); return; }
      const [d, c] = q, two = c.kind === 'bike' || c.kind === 'tuktuk', f = two ? 62 + c.v * 9 : 34 + c.v * 4.2; to(v.o.frequency, f, .12); to(v.o2.frequency, f * (two ? 1.5 : .5), .12); to(v.f.frequency, two ? 520 + c.v * 60 : 210 + c.v * 26, .15); to(v.tyre.gain, .05 + c.v * .045, .2);
      to(v.g.gain, (c.kind === 'songthaew' ? .16 : two ? .10 : .085) * (.45 + c.v * .07) / (1 + (d / 6) ** 1.7), .12); if (v.p.pan) to(v.p.pan, Math.max(-.85, Math.min(.85, ((c.x - x) * rx + (c.y - y) * ry) / (d + 4))), .12);
    });
  }
}
