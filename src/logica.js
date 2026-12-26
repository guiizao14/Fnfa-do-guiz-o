// Regras do jogo, sem nada de gráfico ou som: roda igual no navegador e no Node (testes).
import {
  LOCAL, ESCONDERIJOS, HORA_SEG, HORAS, NOITES, GASTO, PLATEIA, PORTA_POS,
  anguloAte, clamp, lerp,
} from './regras.js';

const CAMINHO = {
  entregador: [LOCAL.VOVO, LOCAL.MARI, LOCAL.CORREDOR],
  lurker: [LOCAL.MARI, LOCAL.CORREDOR],
  moderadora: [LOCAL.VOVO, LOCAL.MARI],
  lag: [LOCAL.VOVO, LOCAL.MARI, LOCAL.CORREDOR],
};
export const IDS = Object.keys(CAMINHO);

export function entradaVazia() {
  return { modo: 'quarto', live: -1, yaw: 0, pitch: 0, lanterna: false, olhos: false, mexeu: 0, porta: false };
}

export class Partida {
  constructor({ noite = 0, niveis = null, rng = Math.random, emitir = () => {} } = {}) {
    this.noite = noite;
    this.cfg = niveis ? { n: niveis, sobe: {} } : NOITES[noite];
    this.dureza = niveis ? 5 : noite; // libera sobreposições nas noites difíceis
    this.rng = rng;
    this.emitir = emitir;
    this.t = 0;
    this.hora = 0;
    this.bateria = 100;
    this.avisouBaixa = false;
    this.energia = true;
    this.apagao = null;
    this.portaFechada = false;
    this.fim = null; // { tipo:'morte'|'vitoria', por }
    this.respiro = 0;
    this.publico = 1; // 1 = live cheia, 0 = ninguém: cai com o Zetti longe do PC
    this.fora = 0;
    this.avisouPublico = false;
    this.olhosT = 0;
    this.proxBug = 26 + rng() * 20;
    this.proxDonate = 16 + rng() * 14;
    this.bichos = {};
    for (const id of IDS) {
      this.bichos[id] = { id, local: LOCAL.FORA, passo: -1, fase: 'longe', t: 0, dur: 0, prox: this._tempo(id) * (0.5 + rng() * 0.5), prontoEm: 0, medo: 0, visto: 0, esc: 0, ultimoEsc: -1 };
    }
  }

  nivel(id) {
    const b = this.cfg.n[id] || 0, s = (this.cfg.sobe && this.cfg.sobe[id]) || 0;
    return Math.min(20, b + s * this.hora);
  }

  _tempo(id) {
    const n = this.nivel(id) / 20;
    return lerp(22, 7, n) * (0.78 + this.rng() * 0.44);
  }

  get exclusivo() { // quem está exigindo a atenção total do jogador
    const { lag, moderadora } = this.bichos;
    return lag.local === LOCAL.QUARTO ? 'lag' : moderadora.local === LOCAL.QUARTO ? 'moderadora' : null;
  }

  podeEntrar(id) {
    if (this.respiro > 0 || this.exclusivo) return false;
    const ent = this.bichos.entregador.fase, lur = this.bichos.lurker.local === LOCAL.QUARTO;
    const entAtivo = ent === 'andando' || ent === 'batendo';
    if (id === 'lag' || id === 'moderadora') return !entAtivo && !lur;
    if (id === 'lurker') return !entAtivo || this.dureza >= 2;
    return !lur || this.dureza >= 2;
  }

  passo(dt, e) {
    if (this.fim) return;
    this.t += dt;
    const h = Math.floor(this.t / HORA_SEG);
    if (h !== this.hora) {
      this.hora = h;
      if (h >= HORAS) { this.fim = { tipo: 'vitoria' }; this.emitir('vitoria', {}); return; }
      this.emitir('hora', { hora: h });
    }
    if (this.energia) this._bateria(dt, e); else { this._escuro(dt, e); return; }
    if (!this.energia) return;

    // porta
    if (e.porta) {
      this.portaFechada = !this.portaFechada;
      this.emitir('porta', { fechada: this.portaFechada });
    }
    this.olhosT = e.olhos ? this.olhosT + dt : 0;
    if (this.respiro > 0) this.respiro -= dt;

    this._andar(dt, e);
    this._entregador(dt, e);
    if (this.fim) return;
    this._lurker(dt, e);
    if (this.fim) return;
    this._moderadora(dt, e);
    if (this.fim) return;
    this._lag(dt, e);
    if (this.fim) return;
    this._plateia(dt, e);
    if (this.fim) return;
    this._ambiente(dt);
  }

  // Longe do PC a live esvazia. Não conta enquanto um bicho prende o jogador fora dele.
  _plateia(dt, e) {
    const b = this.bichos;
    if (e.modo === 'pc') {
      this.fora = 0; this.publico = Math.min(1, this.publico + dt / 7);
      if (this.publico > 0.6) this.avisouPublico = false;
      return;
    }
    if (this.exclusivo || b.lurker.fase === 'sala' || b.entregador.fase !== 'longe') return;
    this.fora += dt;
    if (this.fora > 6) this.publico -= dt / lerp(PLATEIA[0], PLATEIA[1], this.dureza / 5);
    if (this.publico < 0.45 && !this.avisouPublico) { this.avisouPublico = true; this.emitir('publicoBaixo', {}); }
    if (this.publico <= 0) { this.publico = 0; this._morrer('lurker', 'vazia'); }
  }

  _bateria(dt, e) {
    let g = GASTO.base;
    const pc = e.modo === 'pc';
    if (pc) g += GASTO.pc + (e.live >= 0 ? GASTO.liveAberta : 0);
    if (e.lanterna) g += GASTO.lanterna;
    if (this.portaFechada) g += GASTO.porta;
    if (!pc && !e.lanterna && !this.portaFechada) g -= GASTO.recarga;
    this.bateria = clamp(this.bateria - g * dt, 0, 100);
    this.gasto = g;
    if (this.bateria <= 20 && !this.avisouBaixa) { this.avisouBaixa = true; this.emitir('bateriaBaixa', {}); }
    if (this.bateria > 26) this.avisouBaixa = false;
    if (this.bateria <= 0) {
      this.energia = false;
      this.portaFechada = false;
      this.apagao = { t: 0, fim: 11 + this.rng() * 9, musica: false };
      for (const b of Object.values(this.bichos)) { b.local = LOCAL.FORA; b.fase = 'longe'; b.passo = -1; }
      this.emitir('apagao', {});
    }
  }

  _escuro(dt, e) {
    const a = this.apagao;
    a.t += dt * (e.olhos ? 0.6 : 1); // de olhos fechados ele demora mais pra te achar
    if (!a.musica && a.t > 4) { a.musica = true; this.emitir('apagaoPassos', { dur: a.fim - 4 }); }
    if (a.t >= a.fim) this._morrer('entregador');
  }

  _morrer(id, motivo = null) {
    this.fim = { tipo: 'morte', por: id, motivo };
    this.emitir('morte', { por: id, motivo });
  }

  // Avanço pelas lives dos outros até a porta do Zetti
  _andar(dt, e) {
    let fila = null;
    for (const id of IDS) {
      const b = this.bichos[id];
      if (b.fase !== 'longe' || this.nivel(id) <= 0) continue;
      if (b.pronto) { if (!fila || b.prontoEm < fila.prontoEm) fila = this.podeEntrar(id) ? b : fila; continue; }
      let ritmo = 1;
      if (e.modo === 'pc' && e.live === b.local) ritmo = 0.35; // vigiar a live atrasa o bicho
      if (e.olhos && this.olhosT > 2) ritmo *= 1.5;
      b.prox -= dt * ritmo;
      if (b.prox > 0) continue;
      const cam = CAMINHO[id];
      if (b.passo < cam.length - 1) {
        const de = b.local;
        b.passo++;
        b.local = cam[b.passo];
        b.lugar = this.rng() < 0.5 ? 0 : 1;
        b.prox = this._tempo(id);
        this.emitir('moveu', { id, de, para: b.local });
      } else { b.pronto = true; b.prontoEm = this.t; }
    }
    if (fila) { fila.pronto = false; this._entrar(fila); }
  }

  _entrar(b) {
    const k = this.nivel(b.id) / 20;
    this.respiro = 1.4; // nunca dois avisos no mesmo instante
    b.t = 0;
    if (b.id === 'entregador') {
      b.fase = 'andando';
      b.dur = lerp(8.5, 4.6, k);
      this.emitir('entregadorVem', { dur: b.dur });
    } else if (b.id === 'lurker') {
      const max = this.dureza >= 1 ? ESCONDERIJOS.length : 4;
      do { b.esc = Math.floor(this.rng() * max); } while (b.esc === b.ultimoEsc);
      b.ultimoEsc = b.esc;
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'sala'; b.medo = 0;
      b.dur = lerp(14, 7.5, k);
      this.emitir('entrou', { id: b.id, de, esc: b.esc, dur: b.dur });
    } else if (b.id === 'moderadora') {
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'aviso'; b.visto = 0;
      b.dur = lerp(4.2, 2.4, k);
      this.emitir('entrou', { id: b.id, de, dur: b.dur });
    } else {
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'aviso'; b.visto = 0; b.ang = null; b.salto = 0;
      b.dur = lerp(2.1, 1.35, k);
      this.emitir('entrou', { id: b.id, de, dur: b.dur });
    }
  }

  _sair(b, motivo) {
    b.local = LOCAL.FORA; b.passo = -1; b.fase = 'longe'; b.t = 0; b.pronto = false;
    b.prox = this._tempo(b.id) * 1.05;
    this.respiro = Math.max(this.respiro, lerp(4, 1.6, this.nivel(b.id) / 20));
    this.emitir('saiu', { id: b.id, motivo });
  }

  _entregador(dt, e) {
    const b = this.bichos.entregador;
    if (b.fase === 'andando') {
      b.t += dt;
      if (b.t < b.dur) return;
      b.t = 0;
      if (this.portaFechada) {
        b.fase = 'batendo';
        b.dur = lerp(3.4, 5.4, this.nivel('entregador') / 20);
        this.emitir('bateu', { dur: b.dur });
      } else {
        b.fase = 'dentro'; b.dur = 0.55;
        this.emitir('entregadorEntrou', {});
      }
    } else if (b.fase === 'batendo') {
      b.t += dt;
      if (!this.portaFechada) { b.fase = 'dentro'; b.t = 0; b.dur = 0.4; this.emitir('entregadorEntrou', {}); return; }
      if (b.t >= b.dur) this._sair(b, 'porta');
    } else if (b.fase === 'dentro') {
      b.t += dt;
      if (b.t >= b.dur) this._morrer('entregador');
    }
  }

  _lurker(dt, e) {
    const b = this.bichos.lurker;
    if (b.fase !== 'sala') return;
    const alvo = ESCONDERIJOS[b.esc].pos;
    const ang = anguloAte(e.yaw, e.pitch, alvo);
    const naLuz = e.lanterna && e.modo === 'quarto' && !e.olhos && ang < 0.2;
    b.naLuz = naLuz;
    if (naLuz) {
      b.medo += dt / 1.05;
      if (b.medo >= 1) { this._sair(b, 'luz'); return; }
    } else {
      b.medo = Math.max(0, b.medo - dt * 0.35);
      b.t += dt;
      if (b.t >= b.dur) this._morrer('lurker');
    }
  }

  _moderadora(dt, e) {
    const b = this.bichos.moderadora;
    if (b.local !== LOCAL.QUARTO) return;
    b.t += dt;
    if (b.fase === 'aviso') {
      if (b.t >= b.dur) {
        b.fase = 'presente'; b.t = 0;
        b.dur = lerp(4.6, 6.6, this.nivel('moderadora') / 20);
        this.emitir('moderadoraPerto', { dur: b.dur });
      }
      return;
    }
    if (!e.olhos) {
      b.visto += dt / 0.6;
      if (b.visto >= 1) { this._morrer('moderadora'); return; }
    }
    if (b.t >= b.dur) this._sair(b, 'olhos');
  }

  _lag(dt, e) {
    const b = this.bichos.lag;
    if (b.local !== LOCAL.QUARTO) return;
    b.t += dt;
    if (b.ang === null || (b.fase === 'aviso' && b.t < b.dur * 0.6)) {
      // sempre nasce fora do campo de visão
      const lado = b.ang === null ? (this.rng() < 0.5 ? -1 : 1) * (0.25 + this.rng() * 0.45) : b.lado;
      b.lado = lado;
      b.ang = e.yaw + Math.PI + lado;
    }
    if (b.fase === 'aviso') {
      if (b.t >= b.dur) {
        b.fase = 'presente'; b.t = 0; b.salto = 0;
        b.dur = lerp(4.2, 6.6, this.nivel('lag') / 20);
        this.emitir('lagPerto', { dur: b.dur });
      }
      return;
    }
    const s = Math.min(3, Math.floor((b.t / b.dur) * 4));
    if (s !== b.salto) { b.salto = s; this.emitir('lagSalto', { n: s }); }
    let d = Math.abs(((b.ang - e.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
    b.visto += e.mexeu;
    if (e.lanterna) b.visto += dt * 0.9;
    if (d < 0.7 && !e.olhos && e.modo === 'quarto') b.visto += dt * 1.4;
    b.visto = Math.max(0, b.visto - dt * 0.12);
    if (b.visto >= 1) { this._morrer('lag'); return; }
    if (b.t >= b.dur) this._sair(b, 'parado');
  }

  // Sustos que não matam e donates comuns
  _ambiente(dt) {
    this.proxBug -= dt;
    if (this.proxBug <= 0) {
      this.proxBug = lerp(44, 20, clamp((this.noite + this.hora / 6) / 5)) * (0.7 + this.rng() * 0.6);
      if (!this.exclusivo) this.emitir('bug', { forte: this.rng() < 0.22 + this.noite * 0.05 && this.hora >= 1 });
    }
    this.proxDonate -= dt;
    if (this.proxDonate <= 0) {
      this.proxDonate = 24 + this.rng() * 26;
      if (!this.exclusivo) this.emitir('donate', {});
    }
  }

  // Distância normalizada (0 = na porta, 1 = longe) do Entregador durante a caminhada
  get caminhada() {
    const b = this.bichos.entregador;
    return b.fase === 'andando' ? 1 - b.t / b.dur : b.fase === 'batendo' || b.fase === 'dentro' ? 0 : 1;
  }
}

export const olhandoPorta = (e) => e.modo === 'quarto' && anguloAte(e.yaw, e.pitch * 0.4, PORTA_POS) < 0.75;
