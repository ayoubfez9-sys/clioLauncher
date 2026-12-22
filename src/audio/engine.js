// Moteur audio WebAudio : synthèse en temps réel de la musique et des effets sonores.
// L'horloge audio est l'horloge maîtresse du gameplay (synchronisation obstacles / musique).
import { createSong } from './musicgen.js';

const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null; this.song = null; this.playing = false;
    this.musicVol = 0.8; this.sfxVol = 0.9;
    this.songStart = 0; this.nextStep = 0; this.timer = null; this.onBeat = null;
    this.beatQueue = [];
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = ctx.createDynamicsCompressor();
    this.master.threshold.value = -14; this.master.ratio.value = 4; this.master.attack.value = 0.004; this.master.release.value = 0.2;
    // limiteur final : aucune saturation, même sur les impacts et les drops
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -6; this.limiter.knee.value = 0; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.001; this.limiter.release.value = 0.12;
    this.out = ctx.createGain(); this.out.gain.value = 0.82;
    this.master.connect(this.limiter); this.limiter.connect(this.out); this.out.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = this.musicVol;
    this.sfx = ctx.createGain(); this.sfx.gain.value = this.sfxVol;
    this.music.connect(this.master); this.sfx.connect(this.master);
    // réverbération (réponse impulsionnelle générée)
    this.reverb = ctx.createConvolver(); this.reverb.buffer = this._impulse(2.2);
    this.revSend = ctx.createGain(); this.revSend.gain.value = 0.3;
    this.revSend.connect(this.reverb); this.reverb.connect(this.music);
    // écho
    this.delay = ctx.createDelay(1.0); this.delayFb = ctx.createGain(); this.delayFb.gain.value = 0.32;
    this.delaySend = ctx.createGain(); this.delaySend.gain.value = 0.2;
    const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2500;
    this.delaySend.connect(this.delay); this.delay.connect(dl); dl.connect(this.delayFb); this.delayFb.connect(this.delay); dl.connect(this.music);
    // bruit blanc partagé
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;
    this.distCurve = (() => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 2.5); } return c; })();
    return ctx;
  }

  _impulse(sec) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    return b;
  }

  // Déblocage iOS / Android : à appeler dans un geste utilisateur
  unlock() {
    const ctx = this.ensure(); if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
  }

  setVolumes(m, s) {
    this.musicVol = m; this.sfxVol = s;
    if (this.ctx) { this.music.gain.setTargetAtTime(m, this.ctx.currentTime, 0.05); this.sfx.gain.setTargetAtTime(s, this.ctx.currentTime, 0.05); }
  }

  // ------------------------------------------------------------- horloge
  get latency() { const c = this.ctx; return c ? (c.outputLatency || 0) + (c.baseLatency || 0) : 0; }
  songTime() {
    if (!this.ctx) return (performance.now() / 1000) - this._fallbackStart;
    // L'horloge audio avance par paquets (10-20 ms sur certains téléphones) : on la lisse avec
    // l'horloge système pour que la balle glisse sans à-coups, calée sur le son réellement entendu.
    const now = performance.now() / 1000;
    this._lat = this._lat == null ? this.latency : this._lat + (Math.min(0.3, this.latency) - this._lat) * 0.02;
    const raw = this.ctx.currentTime - this.songStart - this._lat;
    if (this.ctx.state !== 'running' || this._ct == null) { this._ct = raw; this._cp = now; return raw; }
    let p = this._ct + (now - this._cp); const err = raw - p;
    if (Math.abs(err) > 0.1) p = raw; else p = Math.max(this._ct, p + err * 0.08);
    this._ct = p; this._cp = now; return p;
  }

  // ------------------------------------------------------------- musique
  startSong(music, sections, fromTime = 0) {
    this.stopSong(0); this._ct = null;
    const ctx = this.ensure();
    this.song = createSong(music, sections);
    const st = this.song.style;
    this.stepDur = 60 / music.bpm / 4;
    if (!ctx) { this._fallbackStart = performance.now() / 1000 - fromTime; this.playing = true; return; }
    this.revSend.gain.value = st.reverb; this.delaySend.gain.value = st.delay;
    this.delay.delayTime.value = this.stepDur * 3;
    this.songStart = ctx.currentTime + 0.06 - fromTime;
    this.nextStep = Math.max(0, Math.ceil(fromTime / this.stepDur - 1e-6));
    this.songGain = ctx.createGain(); this.songGain.gain.value = 1; this.songGain.connect(this.music); this.songGain.connect(this.revSend); this.songGain.connect(this.delaySend);
    this.pump = ctx.createGain(); this.pump.gain.value = 1; this.pump.connect(this.songGain);
    this.playing = true;
    this._schedule();
    this.timer = setInterval(() => this._schedule(), 25);
  }

  stopSong(fade = 0.25) {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    this.playing = false;
    if (this.songGain && this.ctx) {
      const g = this.songGain, t = this.ctx.currentTime;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + Math.max(0.01, fade));
      setTimeout(() => { try { g.disconnect(); } catch (e) {} }, (fade + 0.2) * 1000);
      this.songGain = null;
    }
  }

  pause() { if (this.ctx && this.ctx.state === 'running') return this.ctx.suspend(); return Promise.resolve(); }
  resume() { if (this.ctx && this.ctx.state !== 'running') return this.ctx.resume(); return Promise.resolve(); }

  _schedule() {
    const ctx = this.ctx; if (!ctx || !this.playing) return;
    const horizon = ctx.currentTime + 0.14;
    while (true) {
      const when = this.songStart + this.nextStep * this.stepDur;
      if (when > horizon) break;
      const bar = Math.floor(this.nextStep / 16), s = this.nextStep % 16;
      if (bar >= this.song.totalBars + 4) { this.playing = false; break; }
      const sw = (s % 2 === 1 ? this.song.style.swing * this.stepDur : 0);
      for (const e of this.song.barEvents(bar)) if (e.s === s) this._note(e, Math.max(when + sw, ctx.currentTime));
      this.nextStep++;
    }
  }

  _env(g, t, a, peak, dec, sus = 0.0001, rel = 0.05, hold = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    if (hold > 0) { g.gain.setValueAtTime(Math.max(peak, 0.0002), t + a + hold); }
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + hold + dec);
    if (rel) g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + dec + rel);
  }

  _osc(type, f, t, dur, dest) {
    const o = this.ctx.createOscillator(); o.type = type === 'pluck' || type === 'bell' ? 'triangle' : type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  }

  _noise(t, dur, dest) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); return s;
  }

  _note(e, t) {
    const ctx = this.ctx, st = this.song.style, drums = this.songGain; if (!drums) return;
    // les instruments mélodiques passent par le « pompage » qui s'efface sous chaque grosse caisse
    const out = ['bass', 'arp', 'lead', 'pad'].includes(e.inst) ? this.pump : drums;
    const sd = this.stepDur;
    switch (e.inst) {
      case 'kick': {
        const g = ctx.createGain(); g.connect(out);
        const o = ctx.createOscillator(); o.type = 'sine';
        const hard = st.kit === 'heavy' || st.kit === 'big' || st.kit === 'metal';
        o.frequency.setValueAtTime(hard ? 170 : 150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        o.connect(g); this._env(g, t, 0.002, e.v * (hard ? 1.0 : 0.85), 0.32, 0.0001, 0);
        o.start(t); o.stop(t + 0.4);
        if (this.pump && e.v > 0.8) { const p = this.pump.gain, rel = Math.min(0.24, this.stepDur * 3.2); p.cancelScheduledValues(t); p.setValueAtTime(p.value > 0 ? Math.min(1, p.value) : 1, t); p.linearRampToValueAtTime(0.42, t + 0.008); p.setTargetAtTime(1, t + 0.02, rel / 3); }
        if (this.onBeat) this.beatQueue.push(t);
        break;
      }
      case 'snare': case 'clap': {
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = e.inst === 'clap' ? 1300 : 1900; f.Q.value = 0.8;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.revSend);
        this._noise(t, 0.25, f); this._env(g, t, 0.002, e.v * 0.55, e.inst === 'clap' ? 0.14 : 0.18, 0.0001, 0);
        if (e.inst === 'snare') { const g2 = ctx.createGain(); g2.connect(out); this._osc('triangle', 190, t, 0.1, g2); this._env(g2, t, 0.002, e.v * 0.4, 0.08, 0.0001, 0); }
        break;
      }
      case 'hat': case 'ohat': {
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = st.kit === 'chip' ? 5000 : 7500;
        const g = ctx.createGain(); f.connect(g); g.connect(out);
        const d = e.inst === 'ohat' ? 0.2 : 0.035;
        this._noise(t, d + 0.05, f); this._env(g, t, 0.001, e.v * 0.22, d, 0.0001, 0);
        break;
      }
      case 'riser': {
        const dur = e.d * sd;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur);
        const g = ctx.createGain(); f.connect(g); g.connect(drums); g.connect(this.revSend);
        this._noise(t, dur + 0.05, f); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(e.v * 0.28, t + dur * 0.95); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + dur);
        const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 1800; o.connect(of); of.connect(og); og.connect(drums);
        og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(e.v * 0.05, t + dur); og.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
        o.start(t); o.stop(t + dur + 0.05);
        break;
      }
      case 'impact': {
        const g = ctx.createGain(); g.connect(drums); g.connect(this.revSend);
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.9);
        o.connect(g); this._env(g, t, 0.003, e.v * 0.7, 0.9, 0.0001, 0); o.start(t); o.stop(t + 1);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g2 = ctx.createGain(); f.connect(g2); g2.connect(drums);
        this._noise(t, 0.5, f); this._env(g2, t, 0.002, e.v * 0.35, 0.45, 0.0001, 0);
        break;
      }
      case 'crash': {
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.revSend);
        this._noise(t, 1.4, f); this._env(g, t, 0.003, e.v * 0.25, 1.3, 0.0001, 0);
        break;
      }
      case 'tom': case 'wood': {
        const g = ctx.createGain(); g.connect(out);
        const o = ctx.createOscillator(); o.type = e.inst === 'wood' ? 'triangle' : 'sine';
        const f0 = e.inst === 'wood' ? 900 : 180; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.12);
        o.connect(g); o.start(t); o.stop(t + 0.3); this._env(g, t, 0.002, e.v * 0.5, e.inst === 'wood' ? 0.06 : 0.22, 0.0001, 0);
        break;
      }
      case 'metal': {
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 6;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.revSend);
        [1, 1.48, 2.13].forEach((m) => this._osc('square', 540 * m, t, 0.2, f));
        this._env(g, t, 0.001, e.v * 0.3, 0.16, 0.0001, 0);
        break;
      }
      case 'bass': {
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
        const dur = e.d * sd;
        f.frequency.setValueAtTime(st.bass === 'sine' ? 600 : 1400, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
        const g = ctx.createGain(); f.connect(g);
        if (st.dist) { const ws = ctx.createWaveShaper(); ws.curve = this.distCurve; g.connect(ws); ws.connect(out); } else g.connect(out);
        this._osc(st.bass, mtof(e.n), t, dur, f);
        this._env(g, t, 0.004, e.v * 0.42, dur * 0.9, 0.0001, 0.02);
        break;
      }
      case 'arp': {
        const dur = Math.min(e.d * sd, 0.3);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = st.arp === 'sawtooth' ? 2600 : 4200;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.delaySend);
        if (st.arp === 'bell') this._fm(mtof(e.n), t, 0.6, g, e.v * 0.18);
        else { this._osc(st.arp, mtof(e.n), t, dur, f); }
        if (st.arp !== 'bell') this._env(g, t, 0.003, e.v * 0.16, dur * 0.9, 0.0001, 0.02);
        break;
      }
      case 'lead': {
        const dur = e.d * sd;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.revSend); g.connect(this.delaySend);
        if (st.lead === 'bell') { this._fm(mtof(e.n), t, 1.0, g, e.v * 0.2); break; }
        const o1 = this._osc(st.lead, mtof(e.n), t, dur, f); o1.detune.value = -7;
        if (st.lead === 'sawtooth') { const o2 = this._osc(st.lead, mtof(e.n), t, dur, f); o2.detune.value = 7; }
        this._env(g, t, 0.01, e.v * 0.13, dur * 0.85, e.v * 0.05, 0.06);
        break;
      }
      case 'pad': {
        const dur = e.d * sd;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
        const g = ctx.createGain(); f.connect(g); g.connect(out); g.connect(this.revSend);
        const o1 = this._osc(st.pad, mtof(e.n), t, dur + 0.3, f); o1.detune.value = -9;
        const o2 = this._osc(st.pad, mtof(e.n), t, dur + 0.3, f); o2.detune.value = 9;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(e.v * 0.05, t + Math.min(0.4, dur * 0.4));
        g.gain.setValueAtTime(e.v * 0.05, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
        break;
      }
    }
  }

  _fm(f, t, dur, dest, v) {
    const ctx = this.ctx;
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2, t); mg.gain.exponentialRampToValueAtTime(1, t + dur);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(dest);
    this._env(g, t, 0.002, v, dur, 0.0001, 0);
    car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
  }

  // ------------------------------------------------------------- effets sonores
  sfxPlay(name) {
    const ctx = this.ensure(); if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.005, out = this.sfx;
    const tone = (type, f0, f1, dur, v, delay = 0) => {
      const g = ctx.createGain(); g.connect(out);
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + delay);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
      o.connect(g); o.start(t + delay); o.stop(t + delay + dur + 0.05);
      this._env(g, t + delay, 0.004, v, dur, 0.0001, 0);
    };
    const noise = (fType, freq, dur, v, delay = 0) => {
      const f = ctx.createBiquadFilter(); f.type = fType; f.frequency.value = freq;
      const g = ctx.createGain(); f.connect(g); g.connect(out); this._noise(t + delay, dur, f); this._env(g, t + delay, 0.003, v, dur, 0.0001, 0);
    };
    switch (name) {
      case 'diamond': tone('sine', 1568, 0, 0.09, 0.18); tone('sine', 2093, 0, 0.12, 0.14, 0.05); break;
      case 'star': [1047, 1319, 1568, 2093].forEach((f, i) => tone('triangle', f, 0, 0.14, 0.18, i * 0.05)); break;
      case 'crown': [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, 0, 0.12, 0.08, i * 0.06)); tone('sine', 392, 0, 0.5, 0.2); break;
      case 'secret': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone('triangle', f, 0, 0.2, 0.15, i * 0.05)); break;
      case 'bonus': tone('sawtooth', 300, 1200, 0.25, 0.12); tone('sine', 900, 1800, 0.25, 0.12, 0.05); break;
      case 'shieldbreak': noise('bandpass', 2500, 0.25, 0.4); tone('triangle', 900, 200, 0.3, 0.2); break;
      case 'jump': tone('sine', 260, 900, 0.22, 0.22); noise('highpass', 3000, 0.15, 0.08); break;
      case 'land': tone('sine', 120, 60, 0.08, 0.25); break;
      case 'bounce': tone('sine', 300, 650, 0.12, 0.25); tone('sine', 650, 300, 0.1, 0.15, 0.1); break;
      case 'portal': tone('sine', 200, 1600, 0.3, 0.15); tone('triangle', 1600, 300, 0.3, 0.1, 0.12); break;
      case 'crash': noise('lowpass', 1800, 0.45, 0.7); tone('sawtooth', 160, 40, 0.35, 0.3); break;
      case 'fall': tone('triangle', 700, 90, 0.9, 0.25); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => { tone('triangle', f, 0, 0.6, 0.15, i * 0.11); tone('sine', f * 2, 0, 0.4, 0.06, i * 0.11); }); tone('sine', 262, 0, 1.4, 0.2, 0.45); break;
      case 'lose': [392, 330, 262].forEach((f, i) => tone('triangle', f, 0, 0.35, 0.16, i * 0.16)); break;
      case 'click': tone('sine', 1200, 900, 0.05, 0.12); break;
      case 'back': tone('sine', 700, 450, 0.06, 0.12); break;
      case 'buy': [880, 1175, 1760].forEach((f, i) => tone('triangle', f, 0, 0.1, 0.14, i * 0.06)); break;
      case 'error': tone('square', 200, 150, 0.15, 0.08); break;
      case 'count': tone('sine', 880, 0, 0.12, 0.15); break;
      case 'go': tone('sine', 1320, 0, 0.25, 0.18); break;
    }
  }
}
