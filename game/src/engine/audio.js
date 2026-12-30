// Som: Web Audio com quatro barramentos (efeitos, ambiente, música, interface), som 3D (HRTF),
// reverberação por lugar (rua, casa, salão de pedra, cripta) e sons procedurais (chuva, vento, trovão,
// zumbido grave, coração, rastejar e chocalho das criaturas). Os samples são CC0/CC-BY do jogo antigo.
import * as THREE from 'three';

const SAMPLE_SETS = {
  revolver: 2, footdirt: 6, footwood: 4, footstone: 6, footwet: 3, footgrass: 6,
  dooropen: 2, doorclose: 2, creak: 2, lock: 3, gate: 2, bell: 2, bellring: 1, book: 3, paper: 2,
  ammo: 3, pickup: 3, cloth: 2, clink: 2, hiss: 2, snakehiss: 5, rattle: 2, growl: 4, roar: 3, screech: 2,
  hurtcreature: 2, gurgle: 3, glob: 3, splash: 3, drip: 3, chain: 3, knife: 3, blade: 2, whoosh: 3, slam: 3,
  rumble: 3, metalhit: 3, stone: 3, wood: 3, gulp: 3, deathflesh: 3, flutter: 3, coffin: 2, static: 2,
  crush: 4, gush: 2, punch: 2,
};

function impulse(ctx, seconds, decay, bright) {
  const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const n = Math.random() * 2 - 1;
      lp += (n - lp) * (bright * (1 - t * 0.8));
      d[i] = lp * Math.pow(1 - t, decay) * (i < rate * 0.004 ? i / (rate * 0.004) : 1);
    }
  }
  return buf;
}

function noiseBuffer(ctx, seconds, kind = 'white') {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'pink') {
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
    } else if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

export class AudioSys {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.buffers = new Map();
    this.ready = false;
    this.zone = 'out';
    this.listenerPos = new THREE.Vector3();
    this.loops = [];
  }

  // precisa de um gesto do jogador pra começar
  async start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 3; this.comp.attack.value = 0.005; this.comp.release.value = 0.2;
    this.master.connect(this.comp).connect(ctx.destination);
    this.bus = {};
    for (const k of ['sfx', 'amb', 'music', 'ui']) {
      const g = ctx.createGain();
      g.connect(this.master);
      this.bus[k] = g;
    }
    // reverb por lugar: cada um tem um convolver e um envio
    this.verbs = {};
    const defs = { out: [2.6, 4.5, 0.25, 0.18], room: [0.9, 3.0, 0.5, 0.22], hall: [3.8, 2.2, 0.35, 0.45], crypt: [4.5, 1.8, 0.2, 0.6] };
    for (const [k, [sec, decay, bright, wet]] of Object.entries(defs)) {
      const cv = ctx.createConvolver();
      cv.buffer = impulse(ctx, sec, decay, bright);
      const send = ctx.createGain();
      send.gain.value = k === 'out' ? wet : 0;
      send.connect(cv).connect(this.master);
      this.verbs[k] = { cv, send, wet };
    }
    this.verbIn = ctx.createGain();
    for (const v of Object.values(this.verbs)) this.verbIn.connect(v.send);
    this.noise = { white: noiseBuffer(ctx, 4, 'white'), pink: noiseBuffer(ctx, 4, 'pink'), brown: noiseBuffer(ctx, 6, 'brown') };
    this.applyVolumes();
    await this.loadAll();
    this.ready = true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = this.settings;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime((s.volMaster ?? 0.9), t, 0.05);
    this.bus.sfx.gain.setTargetAtTime((s.volSfx ?? 1), t, 0.05);
    this.bus.amb.gain.setTargetAtTime((s.volAmb ?? 0.8), t, 0.05);
    this.bus.music.gain.setTargetAtTime((s.volMusic ?? 0.7), t, 0.05);
    this.bus.ui.gain.setTargetAtTime(0.8, t, 0.05);
  }

  async loadAll() {
    const jobs = [];
    for (const [name, n] of Object.entries(SAMPLE_SETS)) {
      for (let i = 1; i <= n; i++) {
        const key = name + '-' + i;
        jobs.push(fetch('assets/audio/' + key + '.ogg').then((r) => r.ok ? r.arrayBuffer() : null)
          .then((ab) => ab && this.ctx.decodeAudioData(ab)).then((b) => { if (b) this.buffers.set(key, b); }).catch(() => {}));
      }
    }
    await Promise.all(jobs);
  }

  setZone(z) {
    if (!this.ctx || z === this.zone) return;
    this.zone = z;
    const t = this.ctx.currentTime;
    for (const [k, v] of Object.entries(this.verbs)) v.send.gain.setTargetAtTime(k === z ? v.wet : 0, t, 0.4);
  }

  setListener(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener;
    const p = cam.getWorldPosition(this.listenerPos);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    if (L.positionX) {
      const t = this.ctx.currentTime;
      L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t);
      L.forwardX.setValueAtTime(f.x, t); L.forwardY.setValueAtTime(f.y, t); L.forwardZ.setValueAtTime(f.z, t);
      L.upX.setValueAtTime(u.x, t); L.upY.setValueAtTime(u.y, t); L.upZ.setValueAtTime(u.z, t);
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z);
    }
  }

  panner(pos, ref = 2, roll = 1.2) {
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = ref;
    p.rolloffFactor = roll;
    p.maxDistance = 80;
    this.place(p, pos);
    return p;
  }

  place(p, pos) {
    const t = this.ctx.currentTime;
    if (p.positionX) { p.positionX.setValueAtTime(pos.x, t); p.positionY.setValueAtTime(pos.y, t); p.positionZ.setValueAtTime(pos.z, t); }
    else p.setPosition(pos.x, pos.y, pos.z);
  }

  // toca um sample: name pode ser 'creak' (sorteia entre as variações) ou 'creak-2'
  play(name, opt = {}) {
    if (!this.ready) return null;
    let key = name;
    if (!this.buffers.has(key)) {
      const n = SAMPLE_SETS[name];
      if (!n) return null;
      key = name + '-' + (1 + Math.floor(Math.random() * n));
      if (!this.buffers.has(key)) return null;
    }
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.get(key);
    src.playbackRate.value = (opt.rate ?? 1) * (1 + (Math.random() - 0.5) * (opt.jitter ?? 0.08));
    src.loop = !!opt.loop;
    const g = ctx.createGain();
    g.gain.value = opt.vol ?? 1;
    let node = src.connect(g);
    if (opt.lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = opt.lowpass;
      node = node.connect(f);
    }
    let pan = null;
    if (opt.pos) { pan = this.panner(opt.pos, opt.ref ?? 2, opt.roll ?? 1.2); node = node.connect(pan); }
    node.connect(this.bus[opt.bus || 'sfx']);
    if (opt.verb !== false) {
      const s = ctx.createGain();
      s.gain.value = opt.verbAmt ?? 0.6;
      node.connect(s).connect(this.verbIn);
    }
    src.start(ctx.currentTime + (opt.delay || 0), opt.offset || 0);
    return { src, gain: g, pan };
  }

  // ---------- procedurais ----------

  // laço de ruído filtrado (chuva, vento, rastejo). Devolve controles pra mexer no volume e no filtro.
  noiseLoop(kind, filterType, freq, q, vol, bus = 'amb', pos = null) {
    if (!this.ready) return null;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise[kind];
    src.loop = true;
    src.loopStart = Math.random();
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    let n = src.connect(f).connect(g);
    let pan = null;
    if (pos) { pan = this.panner(pos, 1.5, 1.4); n = n.connect(pan); }
    n.connect(this.bus[bus]);
    src.start(ctx.currentTime, Math.random() * 3);
    const h = { src, f, g, pan, stop: (fade = 0.5) => { g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(() => { try { src.stop(); } catch (e) { /* já parou */ } }, fade * 1000 + 200); } };
    this.loops.push(h);
    return h;
  }

  // chuva em duas camadas (chiado fino + ronco grave), com intensidade 0..1 e "abafado" quando dentro de casa
  rain() {
    if (!this.ready) return null;
    if (this.rainH) return this.rainH;
    const hiss = this.noiseLoop('pink', 'highpass', 1800, 0.4, 0.0);
    const body = this.noiseLoop('brown', 'lowpass', 600, 0.6, 0.0);
    const drops = this.noiseLoop('white', 'bandpass', 4200, 2.5, 0.0);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 20000;
    for (const l of [hiss, body, drops]) { l.g.disconnect(); l.g.connect(lp); }
    lp.connect(this.bus.amb);
    this.rainH = {
      set: (amount, muffled) => {
        const t = this.ctx.currentTime;
        hiss.g.gain.setTargetAtTime(0.55 * amount, t, 0.6);
        body.g.gain.setTargetAtTime(0.7 * amount, t, 0.6);
        drops.g.gain.setTargetAtTime(0.12 * amount, t, 0.6);
        lp.frequency.setTargetAtTime(muffled ? 700 : 18000, t, 0.3);
      },
    };
    return this.rainH;
  }

  wind() {
    if (!this.ready) return null;
    if (this.windH) return this.windH;
    const w = this.noiseLoop('pink', 'bandpass', 380, 1.4, 0.0);
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = this.ctx.createGain();
    lg.gain.value = 180;
    lfo.connect(lg).connect(w.f.frequency);
    lfo.start();
    this.windH = { set: (a) => w.g.gain.setTargetAtTime(0.35 * a, this.ctx.currentTime, 1.0) };
    return this.windH;
  }

  thunder(dist = 1) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.3 + dist * 1.6;
    const src = ctx.createBufferSource();
    src.buffer = this.noise.brown;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2400 / (1 + dist), t);
    f.frequency.exponentialRampToValueAtTime(90, t + 4.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1.4 / (0.6 + dist), t + 0.05 + dist * 0.2);
    for (let i = 0; i < 5; i++) g.gain.setTargetAtTime((1.1 - i * 0.2) / (0.6 + dist), t + 0.4 + i * 0.55 + Math.random() * 0.3, 0.15);
    g.gain.setTargetAtTime(0, t + 3.2, 0.9);
    src.connect(f).connect(g).connect(this.bus.amb);
    const s = ctx.createGain(); s.gain.value = 0.8; g.connect(s).connect(this.verbIn);
    src.start(t, Math.random() * 2);
    src.stop(t + 8);
  }

  // zumbido grave de tensão: dois osciladores desafinados num filtro que respira
  drone(note = 43.65, vol = 0.12) {
    if (!this.ready) return null;
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 4;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
    const lg = ctx.createGain(); lg.gain.value = 120;
    lfo.connect(lg).connect(f.frequency); lfo.start();
    const oscs = [];
    for (const [mul, det, type] of [[1, -7, 'sawtooth'], [1, 6, 'sawtooth'], [1.5, 3, 'triangle'], [2.01, 0, 'sine']]) {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = note * mul; o.detune.value = det;
      const og = ctx.createGain(); og.gain.value = type === 'sine' ? 0.4 : 0.3;
      o.connect(og).connect(f); o.start(); oscs.push(o);
    }
    f.connect(out).connect(this.bus.music);
    return {
      set: (v, tc = 2) => out.gain.setTargetAtTime(v * vol, ctx.currentTime, tc),
      bend: (cents, tc = 4) => oscs.forEach((o) => o.detune.setTargetAtTime(cents + (Math.random() - 0.5) * 14, ctx.currentTime, tc)),
      bright: (hz, tc = 2) => f.frequency.setTargetAtTime(hz, ctx.currentTime, tc),
      stop: () => { out.gain.setTargetAtTime(0, ctx.currentTime, 1); setTimeout(() => oscs.forEach((o) => o.stop()), 4000); },
    };
  }

  // batida de coração (vida baixa e cenas de tensão)
  heartbeat(rate = 1, vol = 0.5) {
    if (!this.ready) return null;
    if (!this.ready) return;
    const ctx = this.ctx;
    for (const [dt, v] of [[0, 1], [0.28 / rate, 0.6]]) {
      const t = ctx.currentTime + dt;
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(70, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g).connect(this.bus.sfx);
      o.start(t); o.stop(t + 0.3);
    }
  }

  // nota de caixinha de música (tema da vela, o lugar seguro)
  bellNote(freq, t0, vol = 0.12, dur = 2.2, bus = 'music') {
    if (!this.ready) return null;
    const ctx = this.ctx, t = ctx.currentTime + t0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    for (const [m, a] of [[1, 1], [2.76, 0.35], [5.4, 0.12], [8.9, 0.05]]) {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = freq * m;
      const og = ctx.createGain(); og.gain.value = a;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + dur + 0.1);
    }
    g.connect(this.bus[bus]);
    const s = ctx.createGain(); s.gain.value = 0.7; g.connect(s).connect(this.verbIn);
  }

  // sino grande da igreja: parciais inarmônicas e cauda longa
  churchBell(vol = 0.5, pos = null) {
    if (!this.ready) return null;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 9);
    const base = 98;
    for (const [m, a, d] of [[0.5, 0.6, 9], [1, 1, 7], [1.183, 0.5, 6], [1.506, 0.4, 5], [2.0, 0.35, 4], [2.74, 0.2, 3], [3.8, 0.1, 2]]) {
      const o = ctx.createOscillator();
      o.frequency.value = base * m * (1 + (Math.random() - 0.5) * 0.002);
      const og = ctx.createGain();
      og.gain.setValueAtTime(a, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(og).connect(g);
      o.start(t); o.stop(t + 9.5);
    }
    let n = g;
    if (pos) { const p = this.panner(pos, 12, 0.6); n = g.connect(p); }
    n.connect(this.bus.sfx);
    const s = ctx.createGain(); s.gain.value = 1.2; g.connect(s).connect(this.verbIn);
  }

  // golpe de tensão (quando uma criatura aparece): cordas raspadas sintetizadas
  stinger(vol = 0.35) {
    if (!this.ready) return null;
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
    for (const fr of [233.1, 246.9, 349.2, 466.2, 493.9]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t);
      o.frequency.linearRampToValueAtTime(fr * 0.97, t + 3);
      const vib = ctx.createOscillator(); vib.frequency.value = 5 + Math.random() * 2;
      const vg = ctx.createGain(); vg.gain.value = 6;
      vib.connect(vg).connect(o.detune); vib.start(t); vib.stop(t + 3.6);
      o.connect(f); o.start(t); o.stop(t + 3.6);
    }
    const nsrc = ctx.createBufferSource(); nsrc.buffer = this.noise.white;
    const nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 3000;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    nsrc.connect(nf).connect(ng).connect(g);
    nsrc.start(t); nsrc.stop(t + 1);
    f.connect(g);
    g.connect(this.bus.music);
    const s = ctx.createGain(); s.gain.value = 0.9; g.connect(s).connect(this.verbIn);
  }

  // estalo do tiro: o sample + um corpo grave + a cauda do lugar
  gunshot(pos) {
    if (!this.ready) return null;
    this.play('revolver', { vol: 0.9, jitter: 0.05, verbAmt: 1.4 });
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g).connect(this.bus.sfx);
    o.start(t); o.stop(t + 0.25);
  }

  muteAll(v) {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(v ? 0 : (this.settings.volMaster ?? 0.9), this.ctx.currentTime, 0.1);
  }
}
