// Mistura e posicionamento 3D (HRTF). O fone de ouvido faz parte do jogo.
import { carregarCru } from './dados.js';

export class Som {
  constructor() { this.ok = false; this.buf = {}; this.laco = {}; this.vol = 0.8; this.musica = true; this.vozes = new Set(); }
  async preparar(progresso = () => {}) { // abre os sons gravados (dados/sons.bin); não precisa do clique do jogador
    const ab = await carregarCru('sons'), n = new DataView(ab).getUint32(0, true), { folga, lista } = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, efe = new C(1, 1, 44100), mus = new C(2, 1, 32000); let k = 0;
    await Promise.all(lista.map(async (q) => { this.buf[q.n] = await new Promise((ok, no) => (q.mus ? mus : efe).decodeAudioData(ab.slice(4 + n + q.em, 4 + n + q.em + q.tam), ok, no)); if (q.laco) this.laco[q.n] = [folga * 0.6, folga * 0.6 + q.laco]; progresso(++k / lista.length); }));
  }
  ligar() { // precisa de um clique do jogador
    if (this.ctx) { this.ctx.resume(); return; }
    const c = (this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); this.ok = true;
    const g = (v, para) => { const x = c.createGain(); x.gain.value = v; x.connect(para); return x; }; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18; const lim = c.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09; comp.connect(lim); lim.connect(c.destination);
    this.mestre = g(this.vol, comp); this.gago = g(1, this.mestre); this.fSala = c.createBiquadFilter(); this.fSala.type = 'lowpass'; this.fSala.frequency.value = 18000; this.fSala.connect(this.gago); this.sala = g(1, this.fSala); this.amb = g(1, this.gago); this.mus = g(this.musica ? 1 : 0, this.amb); this.ui = g(0.8, this.mestre); this.susto = g(1, this.mestre);
    this.fPc = c.createBiquadFilter(); this.fPc.type = 'bandpass'; this.fPc.frequency.value = 1300; this.fPc.Q.value = 0.5; this.fPc.connect(this.gago); this.pc = g(0.5, this.fPc);
    const fq = c.sampleRate, ir = c.createBuffer(2, Math.round(fq * 1.1), fq); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = l * Math.exp((-i / fq) * 6.5); } } this.rev = c.createConvolver(); this.rev.buffer = ir; this.gRev = g(0.3, this.fSala); this.rev.connect(this.gRev);
  }
  volume(v) { this.vol = v; if (this.ok) this.mestre.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); }
  ligarMusica(sim) { this.musica = sim; if (this.ok) this.mus.gain.setTargetAtTime(sim ? 1 : 0, this.ctx.currentTime, 0.2); }
  // opções: pos [x,y,z] | bus | vol | rate | loop | corredor (abafa se a porta fecha) | atraso
  tocar(nome, { pos = null, bus = 'sala', vol = 1, rate = 1, loop = false, corredor = false, atraso = 0, ref = corredor ? 2.3 : 1.3, seco = false } = {}) {
    if (!this.ok || !this.buf[nome]) return NADA; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.buf[nome]; s.loop = loop; const la = loop && this.laco[nome]; if (la) { s.loopStart = la[0]; s.loopEnd = la[1]; } s.playbackRate.value = rate; const g = c.createGain(); g.gain.value = corredor ? vol * 1.5 : vol; s.connect(g); let ult = g, pan = null, f = null;
    if (corredor) { f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = this.portaFechada ? 420 : 7000; ult.connect(f); ult = f; }
    if (pos) { pan = c.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = ref; pan.rolloffFactor = 1.15; pan.maxDistance = 30; this._p(pan, pos); ult.connect(pan); if (!seco) { const e = c.createGain(); e.gain.value = 0.5; ult.connect(e); e.connect(this.rev); } ult = pan; } ult.connect(this[bus]);
    const h = { nome, corredor: f, vivo: true, pos: (x, y, z) => pan && this._p(pan, [x, y, z], 0.04), vol: (v, t = 0.08) => g.gain.setTargetAtTime(v, c.currentTime, t), rate: (v) => s.playbackRate.setTargetAtTime(v, c.currentTime, 0.05), parar: (t = 0.12) => { if (!h.vivo) return; h.vivo = false; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, t / 3); try { s.stop(c.currentTime + t + 0.05); } catch { /* já parou */ } } };
    s.onended = () => { h.vivo = false; this.vozes.delete(h); for (const n of [s, g, f, pan]) n?.disconnect(); }; this.vozes.add(h); s.start(c.currentTime + atraso, la ? la[0] : 0); return h;
  }
  _p(p, [x, y, z], t = 0) { const a = this.ctx.currentTime; if (p.positionX) { if (t) { p.positionX.setTargetAtTime(x, a, t); p.positionY.setTargetAtTime(y, a, t); p.positionZ.setTargetAtTime(z, a, t); } else { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } } else p.setPosition(x, y, z); }
  ouvinte(yaw, pitch, p) { if (!this.ok) return; const l = this.ctx.listener, c = Math.cos(pitch), f = [Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c], u = [-Math.sin(yaw) * Math.sin(pitch), c, Math.cos(yaw) * Math.sin(pitch)]; if (l.forwardX) { l.forwardX.value = f[0]; l.forwardY.value = f[1]; l.forwardZ.value = f[2]; l.upX.value = u[0]; l.upY.value = u[1]; l.upZ.value = u[2]; l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; } else { l.setOrientation(...f, ...u); l.setPosition(p.x, p.y, p.z); } }
  porta(fechada) { this.portaFechada = fechada; if (this.ok) for (const h of this.vozes) h.corredor?.frequency.setTargetAtTime(fechada ? 420 : 7000, this.ctx.currentTime, 0.06); }
  noPc(sim) { if (!this.ok) return; const a = this.ctx.currentTime; this.fSala.frequency.setTargetAtTime(sim ? 3400 : 18000, a, 0.08); this.sala.gain.setTargetAtTime(sim ? 0.78 : 1, a, 0.08); }
  olhos(k) { if (this.ok) this.amb.gain.setTargetAtTime(1 - k * 0.6, this.ctx.currentTime, 0.1); }
  gaguejar(sim) { if (!this.ok) return; const g = this.gago.gain, a = this.ctx.currentTime; g.cancelScheduledValues(a); if (!sim) { g.setTargetAtTime(1, a, 0.02); return; } g.setValueAtTime(1, a); for (let i = 0; i < 130; i++) g.setValueAtTime(i % 2 ? 1 : 0.12 + 0.25 * Math.random(), a + 0.05 + i * 0.077); }
  calar() { for (const h of [...this.vozes]) h.parar(0.15); this.gaguejar(false); }
  pausar(p) { if (!this.ok) return; if (p) this.ctx.suspend(); else this.ctx.resume(); }
}
const NADA = { vivo: false, pos() {}, vol() {}, rate() {}, parar() {} };
