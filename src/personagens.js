// Dá vida aos bonecos: poses, caminhada, sustos e onde cada um aparece.
import { POSES, SALA_DA_LIVE } from './layout.js';
import { ESCONDERIJOS, LOCAL, yawPara, clamp, lerp } from './regras.js';

const S = Math.sin, C = Math.cos, PI = Math.PI;
const suave = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rx = (g, x, y = 0, z = 0) => g && g.rotation.set(x, y, z);

const POSE = {
  entregador: {
    parado(P, t) { const r = S(t * 1.3); rx(P.tronco, 0.05 + r * 0.012, 0, S(t * 0.4) * 0.02); rx(P.cabeca, 0.16 + S(t * 0.7) * 0.05, S(t * 0.33) * 0.22, 0.2 + S(t * 0.21) * 0.1); rx(P.mandibula, 0.06 + Math.max(0, S(t * 0.9)) * 0.1); rx(P.bracoD, -0.12 + r * 0.02, 0, 0.1); rx(P.anteD, -0.34); rx(P.sacola, 0.42 + S(t * 1.1) * 0.05); rx(P.bracoE, 0.03, 0, -0.1 + r * 0.01); rx(P.anteE, -0.16); for (const q of 'DE') { rx(P['coxa' + q], 0.0, 0, q === 'D' ? 0.05 : -0.05); rx(P['canela' + q], 0); } P.tronco.position.y = 0; },
    anda(P, f) { const s = S(f), c = C(f); rx(P.tronco, 0.12, s * 0.07, s * 0.05); P.tronco.position.y = -Math.abs(s) * 0.035; rx(P.cabeca, 0.08, -s * 0.07, 0.12); rx(P.mandibula, 0.1); rx(P.coxaD, -s * 0.46 - 0.1); rx(P.canelaD, Math.max(0, c) * 0.8 + 0.08); rx(P.coxaE, s * 0.46 - 0.1); rx(P.canelaE, Math.max(0, -c) * 0.8 + 0.08); rx(P.bracoD, s * 0.22 - 0.1, 0, 0.1); rx(P.anteD, -0.35); rx(P.sacola, 0.4 + s * 0.25); rx(P.bracoE, -s * 0.35, 0, -0.1); rx(P.anteE, -0.3); },
    bate(P, t) { POSE.entregador.parado(P, t); const k = Math.max(0, S(t * 11)) * (t % 1.7 < 0.86 ? 1 : 0); rx(P.bracoE, -1.45, 0, -0.1); rx(P.anteE, -0.85 + k * 0.4); rx(P.cabeca, 0.22, 0, 0.35); },
    ataque(P, k, t) { rx(P.tronco, 0.28, 0, S(t * 47) * 0.03); rx(P.cabeca, -0.2 + S(t * 53) * 0.06, S(t * 41) * 0.08, S(t * 37) * 0.14); rx(P.mandibula, 0.35 + k * 0.45); rx(P.bracoD, -1.5 - k * 0.2, 0, 0.35); rx(P.anteD, -0.5 + k * 0.3); rx(P.bracoE, -1.55 - k * 0.2, 0, -0.35); rx(P.anteE, -0.5 + k * 0.3); rx(P.sacola, 1.6); },
    altura: 1.8, frente: 0.16,
  },
  lurker: {
    parado(P, t, v = 0) { const r = S(t * 2.1); rx(P.tronco, 0.12 + r * 0.02, S(t * 0.5) * 0.04, S(t * 0.37 + v) * 0.05); rx(P.cabeca, -0.1 + r * 0.02, S(t * 0.6 + v) * 0.12, S(t * 0.45 + v) * 0.22); rx(P.mandibula, 0.05 + Math.max(0, S(t * 1.7 + v)) * 0.09); rx(P.bracoD, -1.0 + r * 0.03, 0.15, 0.42); rx(P.anteD, -1.05 + S(t * 3.3) * 0.03, 0, -0.45); rx(P.bracoE, -0.75, -0.15, -0.4); rx(P.anteE, -1.2 + S(t * 2.7) * 0.03, 0, 0.45); },
    luz(P, t, m) { POSE.lurker.parado(P, t * 3); rx(P.cabeca, -0.2 - m * 0.25, S(t * 31) * 0.12 * m, S(t * 27) * 0.2 * m); rx(P.mandibula, 0.2 + m * 0.6); rx(P.bracoD, -1.7, 0.3, 0.3); rx(P.anteD, -1.6 + S(t * 40) * 0.06, 0, -0.5); },
    ataque(P, k, t) { rx(P.tronco, 0.3, 0, S(t * 43) * 0.04); rx(P.cabeca, -0.42 + S(t * 57) * 0.06, S(t * 39) * 0.08, S(t * 33) * 0.15); rx(P.mandibula, 0.45 + k * 0.65); rx(P.bracoD, -1.75, 0, 0.55); rx(P.anteD, -0.55); rx(P.bracoE, -1.75, 0, -0.55); rx(P.anteE, -0.55); },
    altura: 0.2, frente: 0.17,
  },
  moderadora: {
    parado(P, t) { const r = S(t * 0.9); P.tronco.position.y = 0.1 + S(t * 0.8) * 0.04; rx(P.tronco, 0.03, 0, S(t * 0.5) * 0.03); rx(P.cabeca, 0.1 + r * 0.03, S(t * 0.4) * 0.16, S(t * 0.55) * 0.24); rx(P.bracoD, -0.42 + r * 0.02, 0, 0.12); rx(P.anteD, -0.75); rx(P.martelo, 1.15); rx(P.bracoE, -0.2, 0, -0.14); rx(P.anteE, -0.5 + r * 0.04); },
    ataque(P, k, t) { P.tronco.position.y = 0.05; rx(P.tronco, 0.22, 0, S(t * 41) * 0.03); rx(P.cabeca, -0.12, S(t * 47) * 0.07, S(t * 35) * 0.12); rx(P.bracoD, -2.7 + k * 1.5, 0, 0.35); rx(P.anteD, -0.7 + k * 0.5); rx(P.martelo, 1.2); rx(P.bracoE, -1.5, 0, -0.4); rx(P.anteE, -0.5); },
    altura: 2.07, frente: 0.13,
  },
  sindico: {
    parado(P, t, giro = S(t * 0.8) * 0.4) { const r = S(t * 1.6); P.tronco.position.y = 0; rx(P.tronco, 0.09 + r * 0.012, 0, S(t * 0.45) * 0.02); rx(P.cabeca, 0.02 + S(t * 0.7) * 0.05, giro, S(t * 0.5) * 0.06); rx(P.mandibula, 0.05 + Math.max(0, r) * 0.05); rx(P.bracoD, -0.5, 0, 0.14); rx(P.anteD, -1.1 + S(t * 2.3) * 0.03); rx(P.chaves, 1.55 + S(t * 5.1) * 0.12, S(t * 3.7) * 0.2); rx(P.bracoE, 0.08, 0, -0.2); rx(P.anteE, -0.32); for (const q of 'DE') { rx(P['coxa' + q], -0.09, 0, q === 'D' ? 0.07 : -0.07); rx(P['canela' + q], 0.05); } },
    anda(P, f, giro = 0) { const s = S(f), c = C(f); POSE.sindico.parado(P, f * 0.4, giro); P.tronco.position.y = -Math.abs(s) * 0.02; rx(P.tronco, 0.14, s * 0.06, s * 0.07); rx(P.coxaD, -s * 0.28 - 0.12, 0, 0.07); rx(P.canelaD, Math.max(0, c) * 0.42 + 0.1); rx(P.coxaE, s * 0.28 - 0.12, 0, -0.07); rx(P.canelaE, Math.max(0, -c) * 0.42 + 0.1); rx(P.chaves, 1.5 + s * 0.3, c * 0.4); rx(P.bracoE, -s * 0.24, 0, -0.2); },
    ataque(P, k, t) { rx(P.tronco, 0.26, 0, S(t * 45) * 0.03); rx(P.cabeca, -0.2 + S(t * 51) * 0.05, S(t * 39) * 0.08, S(t * 35) * 0.14); rx(P.mandibula, 0.3 + k * 0.5); rx(P.bracoD, -1.6 - k * 0.2, 0, 0.42); rx(P.anteD, -0.55 + k * 0.3); rx(P.chaves, 1.9 + S(t * 33) * 0.4, S(t * 29) * 0.5); rx(P.bracoE, -1.5 - k * 0.2, 0, -0.42); rx(P.anteE, -0.5 + k * 0.3); },
    altura: 1.78, frente: 0.15,
  },
  lag: {
    parado(P, t, v = 0) { const q = Math.floor(t * 1.4 + v * 5), h = (n) => { const x = S((q + n) * 91.7) * 4375.5; return x - Math.floor(x) - 0.5; }; rx(P.tronco, h(1) * 0.12, h(2) * 0.3, h(3) * 0.12); rx(P.cabeca, h(4) * 0.4, h(5) * 0.7, h(6) * 1.1); rx(P.bracoD, h(7) * 0.7, 0, 0.12 + Math.max(0, h(8)) * 2.6); rx(P.anteD, -Math.max(0, h(9)) * 1.9); rx(P.bracoE, h(10) * 0.7, 0, -0.12 - Math.max(0, h(11)) * 2.6); rx(P.anteE, -Math.max(0, h(12)) * 1.9); rx(P.coxaD, h(13) * 0.2, 0, 0.03); rx(P.coxaE, h(14) * 0.2, 0, -0.03); rx(P.canelaD, Math.max(0, h(15)) * 0.4); rx(P.canelaE, Math.max(0, h(16)) * 0.4); },
    ataque(P, k, t) { const q = Math.floor(t * 18), h = (n) => { const x = S((q + n) * 91.7) * 4375.5; return x - Math.floor(x) - 0.5; }; rx(P.tronco, 0.1, h(1) * 0.4, h(2) * 0.3); rx(P.cabeca, h(3) * 0.3, h(4) * 0.3, h(5) * 0.9); rx(P.bracoD, -1.5 + h(6), 0, 0.5 + h(7)); rx(P.anteD, h(8)); rx(P.bracoE, -1.5 + h(9), 0, -0.5 + h(10)); rx(P.anteE, h(11)); },
    altura: 1.7, frente: 0.08,
  },
};

// Quem recebe a mensagem obedece na hora: quanto dura cada reação, e quando o bicho começa a sumir (início, duração)
const OBEDECE = { olho: 3.4, luz: 2.8, porta: 3.2, parado: 3.1, cuidado: 2.6 }, SOME = { luz: [0.22, 0.45], olho: [0.24, 0.3], porta: [0.1, 0.34], parado: [0.2, 0.5] };
const XLIVE = [40, 80], PORTA_LIVE = [41.13, 78.88], volta = (a) => Math.atan2(S(a), C(a));

export class Elenco {
  constructor(motor) { this.m = motor; this.rosto = motor.cam.position.clone(); this.chao = { entregador: motor.mancha(0.5), lurker: motor.mancha(0.42), moderadora: motor.mancha(0.68), lag: motor.mancha(0.42), sindico: motor.mancha(0.52) }; this.t = 0; this.ataque = null; this.some = { vovo: 0, mari: 0 }; this.fase = 0; this.vai = 0; this.luzS = null; this.reacao = null; this.sumindo = {}; this.relogio = [0, 7.3, 3.1]; this.batida = [0, 0]; this.recuo = {}; this.giro = []; this.calmo = false; this._a = this.rosto.clone(); this._b = this.rosto.clone(); }
  p(id) { return this.m.pessoas[id]; }
  _em(id, x, y, z, ry, sala) { const p = this.p(id), r = p.raiz; r.visible = true; r.position.set(x, y, z); r.rotation.set(0, ry, 0); const c = this.chao[id]; c.visible = y < 0.9 && !this.ataque; c.position.set(x, 0.012, z); if (p.sala !== sala) { p.sala = sala; this.m.mudarSala(p.mat, sala); } }

  // quadro a quadro, a partir do estado da partida
  atualizar(dt, g, yaw, camPos) {
    this.t += dt; for (const k in this.chao) this.chao[k].visible = false; const t = this.t, m = this.m;
    this.some.vovo = g?.levados.includes(0) ? 1 : 0; this.some.mari = g?.levados.includes(1) ? 1 : 0; this._streamers(yaw, dt);
    if (this.ataque) return this._atacar(dt, camPos);
    for (const id of Object.keys(POSE)) {
      const p = this.p(id), b = g?.bichos[id], u = p.mat.uniforms; p.raiz.visible = false; u.uSome.value = 0; u.uGl.value = id === 'lag' ? 0.32 : 0; u.uOlho.value = 1; u.uBrilho.value = 1;
      if (!b || !g.energia) continue;
      if (id === 'entregador' && b.fase !== 'longe') { this._corredor(p, b, dt, g); continue; }
      if (b.local === LOCAL.FORA) continue;
      if (b.local < LOCAL.QUARTO) {
        const r = (this.recuo[id] = lerp(this.recuo[id] || 0, b.perto ? -0.9 : b.avisado ? 1 : 0, Math.min(1, dt * 7))), q0 = POSES[id][b.local][b.lugar || 0], q = b.local < 2 ? [q0[0], q0[1] + r * 0.45, q0[2]] : q0, sala = SALA_DA_LIVE[b.local], y = id === 'lurker' ? 0.84 : 0; if (g.perigo?.id === id) { this._cerca(id, g.perigo, q, y, sala); continue; } this._em(id, q[0], y, q[1], q[2], sala); POSE[id].parado(p.P, t, b.local);
        if (id === 'lurker' && b.local === 2) { p.raiz.position.y = 0.84; }
        continue;
      }
      if (id === 'lurker') { this._lurker(p, b, t); this.chao.lurker.visible = false; }
      else if (id === 'moderadora') this._moderadora(p, b, yaw, t);
      else if (id === 'lag') this._lag(p, b, t);
    }
    this._sumir(dt, g); this._sindico(dt, g); this._vulto(dt, g);
  }

  // Bicho chegando nas costas do outro streamer: quanto mais perto, menos tempo falta
  _cerca(id, d, q, y, sala) {
    let k = clamp(d.t / d.dur); if (id === 'lag') k = Math.floor(k * 5) / 5; k = suave(k) * 0.9 + k * 0.1; const X = d.live ? 80 : 40, lado = q[0] < X ? -1 : 1, x = lerp(q[0], X + lado * 0.36, k), z = lerp(q[1], 0.62, k);
    this._em(id, x, lerp(y, id === 'lurker' ? 1.0 : id === 'moderadora' ? -0.42 : -0.1, k), z, Math.atan2(X - x, -z - 0.5), sala); const p = this.p(id); POSE[id].parado(p.P, this.t * (1 + k)); p.mat.uniforms.uOlho.value = 1 + k * 0.6;
    if (k > 0.45 && id !== 'lag') { const a = suave((k - 0.45) / 0.5); p.P.bracoD.rotation.x -= a * 0.9; p.P.bracoE.rotation.x -= a * 0.9; }
  }

  // O Síndico: vem pelo corredor, para na porta e varre o quarto com as lanternas que tem no lugar dos olhos
  _sindico(dt, g) {
    const r = g?.energia ? g.ronda : null, p = this.p('sindico'), t = this.t; if (r) this.vai = 2.8; else if (!g?.energia || (this.vai -= dt) <= 0) { this.vai = 0; this.luzS = null; return; }
    let x, z, ry, giro, w;
    if (r?.fase === 'vem') { const k = clamp(r.t / r.dur); x = lerp(-6.4, 1.14, k); z = lerp(4.14, 3.9, suave((k - 0.9) * 10)); ry = lerp(PI / 2, PI, suave((k - 0.88) * 8)); giro = S(t * 1.9) * 0.4 + (k > 0.55 ? 0.35 : 0); w = 3.4; this._em('sindico', x, 0, z, ry, 'corredor'); POSE.sindico.anda(p.P, k * PI * 12, giro); }
    else if (r) { const k = suave(r.t / 0.7), v = clamp(r.visto * 2.2); x = 1.14; z = lerp(3.9, 3.34, k); ry = PI; const alvo = Math.atan2(-x, -z) - PI, mira = Math.atan2(S(alvo), C(alvo)); giro = lerp(S(r.t * 1.7) * 0.72, mira, v); w = 5.2 + v * 2; this._em('sindico', x, 0, z, ry, 'quarto'); POSE.sindico.parado(p.P, t, giro); p.P.cabeca.rotation.x = 0.1 + S(r.t * 1.1) * 0.13 * (1 - v); }
    else { const k = 1 - this.vai / 2.8; x = lerp(1.14, -2.8, suave(k * 1.1)); z = lerp(3.5, 4.14, suave(k * 5)); ry = lerp(PI, PI * 1.5, suave(k * 5)); giro = S(t * 1.6) * 0.2; w = 3 * (1 - k); this._em('sindico', x, 0, z, ry, 'corredor'); POSE.sindico.anda(p.P, k * PI * 7, giro); }
    const u = p.mat.uniforms; u.uSome.value = 0; u.uGl.value = 0; u.uOlho.value = 2.4 + S(t * 23) * S(t * 7) * 0.3; u.uBrilho.value = 1;
    p.P.cabeca.updateWorldMatrix(true, false); const a = this._a.set(0, 0.172, 0.2).applyMatrix4(p.P.cabeca.matrixWorld), b = this._b.set(0, 0.172, 1.2).applyMatrix4(p.P.cabeca.matrixWorld).sub(a).normalize(); this.luzS = { o: [a.x, a.y, a.z], d: [b.x, b.y, b.z], w: w * (S(t * 31) * S(t * 9.7) > 0.8 ? 0.55 : 1) };
  }
  // O Vovô e a Mari leem a mensagem e fazem o que ela manda, tenha bicho ali ou não
  reage(live, aviso) {
    const r = Object.keys(POSE).map((id) => this.p(id).raiz).find((q) => q.visible && Math.abs(q.position.x - XLIVE[live]) < 3); this.reacao = { live, aviso, t: 0, x: aviso !== 'porta' && r ? r.position.x : PORTA_LIVE[live], z: aviso !== 'porta' && r ? r.position.z : 3 };
  }
  // O bicho já saiu da partida: aqui ele só termina de desaparecer, no ponto em que estava
  espanta(id, live, aviso) {
    const r = this.p(id).raiz, q = POSES[id][live]?.[0]; if (!q) return; const aqui = Math.abs(r.position.x - q[0]) < 3, o = aqui ? r.position : { x: q[0], y: id === 'lurker' ? 0.84 : 0, z: q[1] };
    this.sumindo[id] = { live, aviso, t: 0, x: o.x, y: o.y, z: o.z, ry: aqui ? r.rotation.y : q[2] };
  }
  _sumir(dt, g) {
    for (const [id, f] of Object.entries(this.sumindo)) {
      const p = this.p(id), u = p.mat.uniforms, [a, d] = SOME[f.aviso], k = clamp(((f.t += dt) - a) / d), t = this.t, s = suave(k); if (k >= 1 || !g?.energia || g.bichos[id].local !== LOCAL.FORA) { delete this.sumindo[id]; continue; }
      let { x, y, z } = f; u.uSome.value = s; u.uOlho.value = 1 + k;
      if (id === 'lurker') { POSE.lurker.luz(p.P, t, 1); x += S(t * 61) * 0.03; z += s * 0.7; u.uBrilho.value = 1 + k; } // a luz queima
      else if (id === 'entregador') { x = lerp(x, PORTA_LIVE[f.live] ?? x - 1, s); y = lerp(y, 0, s); z = lerp(z, 3.7, s); POSE.entregador.anda(p.P, k * 9); u.uSome.value = suave((k - 0.45) / 0.55); } // sai de costas antes de a porta bater
      else if (id === 'moderadora') { POSE.moderadora.parado(p.P, t); y -= s * 0.35; u.uBrilho.value = 1 - 0.9 * s; } // ninguém olhando: ela apaga
      else { const e = Math.floor(k * 6) / 6; POSE.lag.parado(p.P, t * 5); x += (((Math.floor(k * 9) * 7) % 5) - 2) * 0.11; u.uGl.value = 1 + k * 2; u.uSome.value = e; } // trava, quebra em pedaços e cai
      this._em(id, x, y, z, f.ry, SALA_DA_LIVE[f.live]); this.chao[id].visible = false;
    }
  }

  // Aparição de susto: some sozinha e não faz parte da partida
  vulto(id, x, y, z, ry, dur, sala) { this.vt = { id, x, y, z, ry, T: dur, sala }; }
  _vulto(dt, g) { const v = this.vt; if (!v) return; const q = g?.bichos[v.id]; if (!g || !g.energia || q.local >= LOCAL.QUARTO || (v.id === 'entregador' && q.fase !== 'longe')) { this.vt = null; return; } if ((v.T -= dt) <= 0) { this.vt = null; return; } const p = this.p(v.id); this._em(v.id, v.x, v.y, v.z, v.ry, v.sala); if (v.sala === 'quarto') POSE[v.id].ataque(p.P, 1, this.t); else POSE[v.id].parado(p.P, this.t); p.mat.uniforms.uSome.value = 0; }

  _streamers(yaw, dt = 0) {
    const t = this.t, { zetti, mari, vovo } = this.m.pessoas;
    zetti.raiz.rotation.y = PI - yaw; this.m.cadeira.rotation.y = -yaw; rx(zetti.P.cabeca, 0.05 + S(t * 0.8) * 0.02, S(t * 0.37) * 0.06, S(t * 0.5) * 0.03); rx(zetti.P.tronco, S(t * 1.5) * 0.007);
    if (this.reacao && (this.reacao.t += dt) > OBEDECE[this.reacao.aviso]) this.reacao = null;
    [vovo, mari, zetti].forEach((p, i) => this._pessoa(p, i, dt));
    mari.raiz.visible = !this.some.mari; vovo.raiz.visible = !this.some.vovo;
  }

  // i: 0 = Vovô, 1 = Mari, 2 = Zetti (só pisca)
  _pessoa({ P, raiz }, i, dt) {
    const q = this.reacao?.live === i ? this.reacao : null, a = q?.aviso, T = q ? OBEDECE[a] : 1, k = q ? suave((q.t - 0.04) / 0.2) * suave((T - q.t) / 0.45) : 0; if (a !== 'parado') this.relogio[i] += dt; const t = this.relogio[i]; // "não se mexe": até a respiração para
    const pisca = (t * 0.27 + i * 0.4) % 1; let palp = pisca < 0.035 ? S((pisca / 0.035) * PI) : 0;
    if (i < 2) {
      const cab = i ? [0.02 + S(t * 1.9) * 0.05, S(t * 0.7) * 0.2 + S(t * 2.3) * 0.05, S(t * 1.1) * 0.1] : [0.13 + S(t * 0.5) * 0.09, S(t * 0.27) * 0.16, S(t * 0.33) * 0.05], tr = i ? [0.02 + S(t * 1.3) * 0.02, S(t * 0.6) * 0.06] : [0.04 + S(t * 1.1) * 0.012, 0]; let corpo = 0, luz = 1, zoom = 0; const para = (n, x, y, z) => { cab[0] = lerp(cab[0], x, n); cab[1] = lerp(cab[1], y, n); cab[2] = lerp(cab[2], z, n); };
      if (a === 'olho') { palp = Math.max(palp, suave((q.t - 0.05) / 0.12) * suave((T - 0.35 - q.t) / 0.15)); para(k, 0.1 + S(this.t * 21) * 0.012, 0, S(this.t * 17) * 0.012); tr[0] += 0.06 * k; zoom = 1; const e = clamp((q.t - 0.12) / 0.5); luz = 1 - 0.82 * S(e * PI); } // fecha com força; a sala pisca junto
      else if (a === 'luz' || a === 'porta') { // gira na cadeira e olha para trás de verdade
        const g = volta(Math.atan2(q.x - XLIVE[i], q.z) - PI); corpo = clamp(g * 0.45, -1.15, 1.15) * k; para(k, -0.04, clamp(g * 0.5, -1.3, 1.3), 0.05); palp = 0;
        if (a === 'luz' && q.t > 0.16) { const e = Math.exp(-(q.t - 0.16) * 1.5) * suave((T - q.t) / 0.4); luz = 1 + (this.calmo ? 0.9 : 3) * e * (this.calmo || q.t > 0.42 || S(q.t * 95) > -0.2 ? 1 : 0.35); }
      } else if (a === 'parado') { para(k, 0.03, 0, 0); tr[0] = lerp(tr[0], -0.03, k); tr[1] *= 1 - k; palp = 0; zoom = 0.5; if (!this.calmo && q.t > 0.2 && q.t < 0.7) luz = S(q.t * 71) > 0 ? 1.25 : 0.55; }
      else if (a === 'cuidado') { const l = S(clamp((q.t - 0.1) / 2) * PI * 2); corpo = l * 0.7 * k; para(k, -0.02, l * 1.25, 0); tr[0] -= 0.1 * k; palp = 0; } // leva um susto e olha para os dois lados
      const v0 = (this.giro[i] ||= [corpo, ...cab]), n = Math.min(1, dt * 24); [corpo, ...cab].forEach((x, j) => { v0[j] += (x - v0[j]) * n; }); // uma ordem em cima da outra não dá tranco
      raiz.rotation.y = PI + v0[0]; rx(P.tronco, tr[0], tr[1]); rx(P.cabeca, v0[1], v0[2], v0[3]); this.m.luzLive[i] = luz; this.m.zoomLive[i] += (zoom * (q ? suave((T - q.t) / 0.5) : 0) - this.m.zoomLive[i]) * Math.min(1, dt * 9);
      if (a === 'porta' && q.t > 0.3) this.batida[i] = Math.max(this.batida[i], 3.6 - q.t); else this.batida[i] = Math.max(0, this.batida[i] - dt);
      const f = this.m.portasLive[i], v = f.userData, alvo = this.batida[i] > 0 ? 1 : 0; v.k = clamp((v.k || 0) + (alvo ? dt / 0.13 : -dt / 0.9)); f.visible = v.k > 0; f.rotation.y = lerp(v.giro[0], v.giro[1], suave(v.k));
    }
    const o = P.palpebras; if (o) { o.visible = palp > 0.03; o.rotation.x = lerp(-1.35, 0, palp); }
  }

  _corredor(p, b, dt, g) {
    const k = b.fase === 'andando' ? clamp(b.t / b.dur) : 1, x = lerp(-6.4, 1.18, Math.min(1, k * 1.06)), vira = suave((k - 0.9) * 10);
    if (b.fase === 'dentro') { this._em('entregador', 1.18, 0, lerp(3.7, 2.5, clamp(b.t / b.dur)), PI + 0.2, 'quarto'); this.fase += dt * 11; POSE.entregador.anda(p.P, this.fase); return; }
    this._em('entregador', x, 0, lerp(4.12, 3.86, vira) + (b.fase === 'batendo' ? clamp(b.t * 5) * 0.32 : 0), lerp(PI / 2, PI, vira), 'corredor'); // porta fechada: um passo atrás, senão o braço atravessa a madeira
    if (b.fase === 'andando') { this.fase = (b.t / b.dur) * PI * 13; POSE.entregador.anda(p.P, this.fase); } else POSE.entregador.bate(p.P, b.t);
  }

  _lurker(p, b, t) {
    const e = ESCONDERIJOS[b.esc], ry = yawPara(e.pos), giro = Math.atan2(-e.pos[0], -e.pos[2]); void ry;
    const surge = suave(b.t / 1.2), u = p.mat.uniforms; this._em('lurker', 0, 0, 0, giro, 'quarto'); const teto = e.id === 'teto';
    const a = b.naLuz ? Math.min(1, 0.35 + b.medo) : 0; if (a) POSE.lurker.luz(p.P, t, a); else POSE.lurker.parado(p.P, t, b.esc);
    const f = POSE.lurker, off = 0.13 + (1 - surge) * 0.35, s = teto ? -1 : 1; p.raiz.rotation.z = teto ? PI : 0;
    p.raiz.position.set(e.pos[0] - S(giro) * (f.frente + off * 0.3), e.pos[1] - s * f.altura - (teto ? -1 : 1) * (1 - surge) * 0.25, e.pos[2] - C(giro) * (f.frente + off * 0.3));
    if (a) p.raiz.position.x += S(t * 61) * 0.012 * a; u.uSome.value = b.naLuz ? b.medo * 0.75 : 0; u.uOlho.value = 0.55 + 0.45 * S(t * 1.3) * S(t * 0.7);
  }

  _moderadora(p, b, yaw, t) {
    let x, z, ang; if (b.fase === 'aviso') { const k = suave(b.t / b.dur); x = lerp(1.18, S(yaw) * 1.0, k); z = lerp(3.0, -C(yaw) * 1.0, k); if (z < -0.45) z = -0.45; ang = Math.atan2(-x, -z); }
    else { const a = yaw + S(b.t * 1.35) * 1.0, d = 0.86; x = S(a) * d; z = Math.max(-0.5, -C(a) * d); ang = Math.atan2(-x, -z); }
    this.modAng = [x, z]; const baixo = b.fase === 'aviso' ? suave(b.t / b.dur) : 1; this._em('moderadora', x, -0.7 * baixo, z, ang, 'quarto'); POSE.moderadora.parado(p.P, t); p.mat.uniforms.uSome.value = b.fase === 'aviso' ? 0.55 * (1 - b.t / b.dur) : 0; p.mat.uniforms.uOlho.value = 1.1;
  }

  _lag(p, b, t) {
    if (b.ang == null) return; const d = b.fase === 'aviso' ? 2.1 : [1.9, 1.5, 1.15, 0.85][b.salto || 0]; let x = S(b.ang) * d, z = -C(b.ang) * d; x = clamp(x, -1.05, 1.5); z = clamp(z, -0.35, 2.9);
    this._em('lag', x, 0, z, Math.atan2(-x, -z), 'quarto'); POSE.lag.parado(p.P, b.fase === 'aviso' ? t : 0, b.salto || 0); p.mat.uniforms.uGl.value = b.fase === 'aviso' ? 1 : 0.3 + 0.5 * (b.visto || 0);
  }

  // Susto: o bicho pula na cara do jogador, na direção para onde a câmera foi virada
  atacar(id, yaw) { this.ataque = { id, yaw, t: 0 }; for (const k of Object.keys(POSE)) this.p(k).raiz.visible = false; }
  _atacar(dt, cam) { // põe o ROSTO na frente da câmera, seja qual for a pose do corpo
    const a = this.ataque; a.t += dt; const p = this.p(a.id), c = POSE[a.id], k = 1 - Math.pow(1 - clamp(a.t / 0.3), 3), t = this.t, dir = [S(a.yaw), -C(a.yaw)], d = lerp(1.7, { entregador: 0.52, lurker: 0.44, moderadora: 0.5, lag: 0.42, sindico: 0.5 }[a.id], k);
    this._em(a.id, 0, 0, 0, -a.yaw, 'quarto'); c.ataque(p.P, clamp(a.t / 0.55), t); p.P.cabeca.updateWorldMatrix(true, false); const r = this.rosto.set(0, { entregador: 0.13, lurker: 0.165, moderadora: 0.14, lag: 0.12, sindico: 0.14 }[a.id], c.frente).applyMatrix4(p.P.cabeca.matrixWorld);
    p.raiz.position.set(cam.x + dir[0] * d - r.x + S(t * 83) * 0.012, cam.y - 0.01 - r.y + S(t * 67) * 0.012, cam.z + dir[1] * d - r.z); this.chao[a.id].visible = false;
    const u = p.mat.uniforms; u.uSome.value = 0; u.uGl.value = a.id === 'lag' ? 0.28 : 0; u.uOlho.value = 1.7; u.uBrilho.value = 1.3;
  }
  // Apagão: ele fica parado na porta, o rosto acendendo e apagando no ritmo da caixinha
  naPorta(t) { const k = S(t * 2.1) * S(t * 5.3) > -0.25 ? 1 : 0.05; this._em('entregador', 1.12, 0, 3.12, PI + 0.32, 'quarto'); const p = this.p('entregador'); POSE.entregador.parado(p.P, t); p.mat.uniforms.uOlho.value = 2.6 * k; p.mat.uniforms.uBrilho.value = 1.8; p.mat.uniforms.uSome.value = 0; }
  parar() { this.vai = 0; this.luzS = null; this.reacao = null; this.sumindo = {}; this.recuo = {}; this.giro = []; this.batida = [0, 0]; this.m.luzLive = [1, 1]; this.m.zoomLive = [0, 0]; for (const f of this.m.portasLive) { f.userData.k = 0; f.visible = false; } this.vt = null; this.ataque = null; for (const k of Object.keys(POSE)) this.p(k).raiz.visible = false; }
  exibir(id, x, y, z, ry, sala = 'quarto', t = this.t) { this._em(id, x, y, z, ry, sala); POSE[id].parado(this.p(id).P, t); }
}
export { POSE };
