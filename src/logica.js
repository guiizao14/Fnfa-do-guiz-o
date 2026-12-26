// Regras do jogo, sem nada de gráfico ou som: roda igual no navegador e no Node (testes).
import {
  LOCAL, ESCONDERIJOS, HORA_SEG, HORAS, NOITES, GASTO, PLATEIA, PORTA_POS, JANELA_POS, ARMARIO_POS, PEDIDOS, PRESENTES, SALVA, PERDA, VOLTA, BRAVO, GASTO_NOITE, CABO, VISITAS, PRAZO, ANUNCIO, FALAS_LI, ROTEIROS_LI,
  anguloAte, clamp, lerp,
} from './regras.js';

const CAMINHO = {
  entregador: [LOCAL.VOVO, LOCAL.MARI, LOCAL.CORREDOR],
  lurker: [LOCAL.MARI, LOCAL.CORREDOR],
  moderadora: [LOCAL.VOVO, LOCAL.MARI],
  lag: [LOCAL.VOVO, LOCAL.MARI, LOCAL.CORREDOR],
};
export const IDS = Object.keys(CAMINHO);
export const TODOS = [...IDS, 'sindico', 'inacio']; // estes dois não andam pelas lives: o Síndico faz a ronda no corredor e o Luiz Inácio vem da rua

export function entradaVazia() {
  return { modo: 'quarto', live: -1, yaw: 0, pitch: 0, lanterna: false, olhos: false, mexeu: 0, porta: false, gaveta: false, banir: false, apagar: false, cabo: false, janela: false, aviso: null };
}

export class Partida {
  constructor({ noite = 0, niveis = null, rng = Math.random, emitir = () => {}, folga = 0 } = {}) {
    this.noite = noite;
    this.cfg = NOITES[noite]; if (niveis) this.cfg = { ...this.cfg, n: niveis, sobe: Object.fromEntries(Object.entries(this.cfg.sobe).filter(([id]) => niveis[id] > 0)) }; // quem não foi marcado não aparece nunca
    this.pers = !!niveis;
    this.dureza = noite; // libera sobreposições nas noites difíceis
    this.rng = rng;
    this.emitir = emitir;
    this.t = 0;
    this.hora = 0;
    this.levados = []; // lives de quem não foi salvo
    this.bateria = 100;
    this.consumo = GASTO_NOITE[noite] ?? 1;
    this.cabo = { ligado: false, t: 0, dur: 0 }; // t = quanto falta para soltar (ligado) ou para a tomada esfriar
    this.avisouBaixa = false;
    this.energia = true;
    this.apagao = null;
    this.portaFechada = false;
    this.portaT = 9; // há quanto tempo a porta está como está
    this.firme = 0;
    this.fim = null; // { tipo:'morte'|'vitoria', por }
    this.respiro = 0;
    this.subs = 0;
    this.meta = this.cfg.meta;
    this.extra = false; // passou das 6h sem bater a meta
    this.pedido = null;
    this.proxPedido = 13 + rng() * 6;
    this.maldita = null;
    this.proxMaldita = 24 + rng() * 10;
    this.gavetaEm = 0; // quando a gaveta volta a ter algo
    this.sal = false;
    this.chave = false;
    this.proxPorta = 40 + rng() * 25;
    this.publico = 1; // 1 = live cheia, 0 = ninguém: cai com o Zetti longe do PC
    this.fora = 0;
    this.avisouPublico = false;
    this.olhosT = 0;
    this.escuro = false; // tudo apagado: recarrega rápido, some do Síndico, mas perde viewers e chama o Lurker
    this.ronda = null; // o Síndico no corredor: { fase: 'vem' | 'olha', t, dur, visto }
    this.proxRonda = lerp(70, 38, this.nivel('sindico') / 20) + rng() * 16;
    this.folga = folga; // segundos a mais no aviso do Luiz Inácio: na primeira vez da vida, e no celular
    this.visita = null; // o Luiz Inácio: { fase: 'aviso' | 'perto', t, dur, visto }
    this.janelaFechada = false; this.janelaT = 0;
    this.visitas = this._agenda();
    this.perigo = null; // streamer sendo atacado: { id, live, t, dur, avisou }
    this.proxPerigo = lerp(26, 16, this.dureza / 5) + rng() * 8;
    this.salvos = 0;
    this.mudez = 0; // intervalo entre uma mensagem pronta e outra
    this.luzCorr = 0; // quando a luz do corredor pode ser acesa de novo
    this.proxBug = 26 + rng() * 20;
    this.proxDonate = 16 + rng() * 14;
    this.bichos = {};
    for (const id of IDS) {
      this.bichos[id] = { id, local: LOCAL.FORA, passo: -1, fase: 'longe', t: 0, dur: 0, prox: this._tempo(id) * (0.5 + rng() * 0.5), prontoEm: 0, medo: 0, visto: 0, esc: 0, ultimoEsc: -1 };
    }
  }

  nivel(id) {
    const b = this.cfg.n[id] || 0, s = (this.cfg.sobe && this.cfg.sobe[id]) || 0;
    return b <= 0 && s <= 0 ? 0 : Math.min(20, b + s * this.hora + (this.extra ? 4 : 0) + this.levados.length * 1.5); // cada streamer perdido deixa todos mais fortes
  }

  // Sorteia no começo da noite quantas visitas o Luiz Inácio faz e quando
  _agenda() {
    const n = this.nivel('inacio'), i = Math.max(1, VISITAS.findIndex(([q]) => n <= q)), [a, x] = VISITAS[i - 1], [b, y] = VISITAS[i], esperado = n > 0 && this.pers ? Math.max(1.4 + this.dureza * 0.5, lerp(x, y, (n - a) / (b - a))) : lerp(x, y, (n - a) / (b - a)), quantas = Math.floor(esperado) + (this.rng() < esperado % 1 ? 1 : 0);
    const de = 42, vao = (HORA_SEG * HORAS - 22 - de) / Math.max(1, quantas); return Array.from({ length: quantas }, (_, k) => de + vao * (k + 0.12 + this.rng() * 0.76));
  }
  get visitaAtrasada() { return this.visitas.length > 0 && this.t >= this.visitas[0]; }

  _tempo(id) {
    const n = this.nivel(id) / 20;
    return lerp(20, 4.3, n) * (0.78 + this.rng() * 0.44);
  }

  get exclusivo() { // quem está exigindo a atenção total do jogador
    if (this.visita) return 'inacio';
    if (this.ronda) return 'sindico';
    const { lag, moderadora } = this.bichos;
    return lag.local === LOCAL.QUARTO ? 'lag' : moderadora.local === LOCAL.QUARTO ? 'moderadora' : null;
  }

  get livre() { return !this.exclusivo && this.bichos.lurker.local !== LOCAL.QUARTO && this.bichos.entregador.fase === 'longe'; } // ninguém exigindo nada agora

  podeEntrar(id) {
    if (this.respiro > 0 || this.exclusivo || (this.proxRonda <= 0 && this.nivel('sindico') > 0) || this.visitaAtrasada) return false; // quem está atrasado tem a vez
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
    if (h >= HORAS) {
      if (this.subs >= this.meta) { this.fim = { tipo: 'vitoria' }; this.emitir('vitoria', {}); return; }
      if (!this.extra && this.energia) { this.extra = true; this.emitir('horaExtra', { faltam: this.meta - this.subs }); }
    } else if (h !== this.hora) {
      this.hora = h;
      this.emitir('hora', { hora: h });
    }
    if (e.apagar && this.energia) { this.escuro = !this.escuro; this.emitir('luz', { escuro: this.escuro }); }
    if (this.escuro && e.modo === 'pc') e = { ...e, modo: 'quarto', live: -1 }; // PC desligado
    if (this.energia) { this._cabo(dt, e); this._bateria(dt, e); } else { this._escuro(dt, e); return; }
    if (!this.energia) return;

    // porta
    this.portaT += dt; this.firme -= dt;
    if (e.porta && this.bichos.entregador.forcando > 0) { this.bichos.entregador.forcando = 0; this.firme = 1.2; this.emitir('segurou', {}); } else if (e.porta && this.firme <= 0 && this.ronda?.fase !== 'olha') { // logo depois de segurar, apertar E de novo não abre
      this.portaFechada = !this.portaFechada; this.portaT = 0;
      this.emitir('porta', { fechada: this.portaFechada });
    }
    this.olhosT = e.olhos ? this.olhosT + dt : 0;
    if (this.respiro > 0) this.respiro -= dt;

    this._visita(dt, e);
    if (this.fim) return;
    this._ronda(dt, e);
    if (this.fim) return;
    this._resgate(dt, e);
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
    this._pedidos(dt, e);
    this._gaveta(e);
    this._portaSozinha(dt);
    this._ambiente(dt);
  }

  _ganha(n, por) { this.subs += n; this.emitir('subs', { n, por, bateu: this.subs >= this.meta && this.subs - n < this.meta }); }
  _apressa(id, s) { const b = this.bichos[id]; if (b.fase === 'longe' && this.nivel(id) > 0) b.prox -= s; }
  _algum() { const v = IDS.filter((id) => this.nivel(id) > 0); return v[Math.floor(this.rng() * v.length)] || 'lurker'; }

  // O chat pede coisas (dão subs) e às vezes manda uma mensagem amaldiçoada, que precisa ser banida
  _pedidos(dt, e) {
    const k = this.dureza / 5, livre = !this.exclusivo;
    if (this.pedido && livre) {
      const q = this.pedido, noQuarto = e.modo === 'quarto', mira = (p, a = 0.35) => noQuarto && e.lanterna && !e.olhos && anguloAte(e.yaw, e.pitch, p) < a;
      const vale = { janela: () => mira(JANELA_POS), armario: () => mira(ARMARIO_POS), olhos: () => e.olhos, porta: () => this.portaFechada, costas: () => noQuarto && !e.olhos && olhandoPorta(e), live: () => e.modo === 'pc' && e.live === q.live, gaveta: () => q.abriu }[q.id]();
      if (vale) q.feito += dt;
      q.t += dt;
      if (vale && q.feito >= PEDIDOS[q.id]) { this.pedido = null; this.bateria = Math.min(100, this.bateria + 5); this.emitir('pedidoFeito', { id: q.id }); this._ganha(3, 'pedido'); }
      else if (q.t >= q.dur) { this.pedido = null; this.publico = Math.max(0.12, this.publico - 0.2); this._apressa(this._algum(), 5); this.emitir('pedidoFalhou', { id: q.id }); }
    } else if (!this.pedido && livre && (this.proxPedido -= dt) <= 0) {
      this.proxPedido = lerp(15, 9, k) + this.rng() * 7;
      const v = Object.keys(PEDIDOS).filter((id) => id !== this.ultPedido && !(id === 'gaveta' && this.t < this.gavetaEm)), id = v[Math.floor(this.rng() * v.length)];
      this.ultPedido = id; this.pedido = { id, t: 0, feito: 0, dur: lerp(24, 15, k) + PEDIDOS[id], seg: PEDIDOS[id], live: this._noAr(), abriu: false };
      this.emitir('pedido', { id, live: this.pedido.live, dur: this.pedido.dur });
    }
    if (this.maldita && e.banir && e.modo === 'pc') { const { id } = this.maldita; this.maldita = null; this.emitir('baniu', { id }); this._ganha(1, 'ban'); } // o botão responde sempre; só o relógio dela para com bicho no quarto
    else if (this.maldita && livre) {
      const m = this.maldita; m.t += dt;
      if (m.t >= m.dur) { this.maldita = null; this._apressa(m.id, 9); this.emitir('malditaPegou', { id: m.id }); }
    } else if (!this.maldita && livre && (this.proxMaldita -= dt) <= 0) {
      this.proxMaldita = lerp(24, 13, k) + this.rng() * 9; this.maldita = { id: this._algum(), t: 0, dur: lerp(10, 6.5, k) }; this.emitir('maldita', { id: this.maldita.id, dur: this.maldita.dur });
    }
  }

  _gaveta(e) {
    if (!e.gaveta || this.exclusivo) return;
    if (this.pedido?.id === 'gaveta') this.pedido.abriu = true;
    if (this.t < this.gavetaEm) { this.emitir('gaveta', { item: 'vazia' }); return; }
    this.gavetaEm = this.t + 38 + this.rng() * 25;
    const v = Object.entries(PRESENTES).filter(([k]) => !(k === 'sal' && this.sal) && !(k === 'chave' && this.chave)); let x = this.rng() * v.reduce((a, q) => a + q[1], 0), item = v[0][0];
    for (const [k, w] of v) { x -= w; if (x <= 0) { item = k; break; } }
    if (item === 'pilha') this.bateria = Math.min(100, this.bateria + 22); else if (item === 'sal') this.sal = true; else if (item === 'chave') this.chave = true;
    this.emitir('gaveta', { item }); if (item === 'bilhete' || item === 'foto') this._ganha(1, 'gaveta');
  }

  // A porta mexe sozinha: fechada gasta bateria, aberta deixa entrar
  _portaSozinha(dt) {
    if (this.chave || this.exclusivo || this.bichos.entregador.fase !== 'longe' || (this.proxPorta -= dt) > 0) return;
    this.proxPorta = lerp(55, 26, this.dureza / 5) * (0.7 + this.rng() * 0.6); this.portaFechada = !this.portaFechada; this.emitir('portaSozinha', { fechada: this.portaFechada });
  }

  _noAr() { const v = [0, 1, 2].filter((i) => !this.levados.includes(i)); return v[Math.floor(this.rng() * v.length)]; }

  // O Luiz Inácio avisa ("o amor venceu") e dá 3 segundos: luz, janela, porta e olhos. Depois fica falando no ouvido até cansar.
  falta(e) { const v = []; if (!this.escuro || e.lanterna) v.push('luz'); if (!this.janelaFechada) v.push('janela'); if (!this.portaFechada) v.push('porta'); if (!e.olhos) v.push('olhos'); return v; }
  _visita(dt, e) {
    const v = this.visita; this.janelaT += dt;
    if (e.janela) { this.janelaFechada = !this.janelaFechada; this.janelaT = 0; this.emitir('janela', { fechada: this.janelaFechada }); }
    if (!v) {
      if (this.janelaFechada && this.janelaT > 13) { this.janelaFechada = false; this.janelaT = 0; this.emitir('janela', { fechada: false, sozinha: true }); } // o trinco não segura: não dá para deixar fechada a noite toda
      if (!this.visitaAtrasada || !this.livre || this.respiro > 0) return;
      this.visitas.shift(); this.visita = { fase: 'aviso', t: 0, dur: ANUNCIO + PRAZO + this.folga, prazo: PRAZO + this.folga, visto: 0 }; this.emitir('inacioVem', { dur: this.visita.dur, prazo: this.visita.prazo });
      return;
    }
    v.t += dt;
    if (v.fase === 'aviso') {
      if (v.t < v.dur) return;
      const [falas, dur] = this._roteiro(); Object.assign(v, { fase: 'perto', t: 0, dur }); this.emitir('inacioPerto', { dur, falas, falta: this.falta(e) });
      return;
    }
    v.visto = Math.max(0, v.visto + (this.falta(e).length ? dt / 0.7 : -dt * 0.1)); // menos de 1 s de perdão para quem terminou atrasado
    if (v.visto >= 1) this._morrer('inacio'); else if (v.t >= v.dur) this._fimVisita('fechado');
  }
  // O que ele vai dizer e quando. Da noite 3 em diante ele faz uma pausa comprida, fingindo que já parou
  _roteiro() {
    const n = this.nivel('inacio'), v = ROTEIROS_LI.slice(0, n >= 7 ? 6 : 3).filter((q) => q !== this.ultRoteiro), q = v[Math.floor(this.rng() * v.length)], finge = n >= 7 ? Math.floor(this.rng() * (q.length - 1)) : -1; this.ultRoteiro = q;
    let t = 0.35; const falas = q.map((som, i) => { const em = t; t += FALAS_LI[som] + (i === q.length - 1 ? 0.35 : i === finge ? 1.5 + this.rng() * 0.8 : 0.45 + this.rng() * 0.4); return [som, em]; }); return [falas, t];
  }
  _fimVisita(motivo) { this.visita = null; this.janelaT = 7; this.respiro = Math.max(this.respiro, 2.4); this.emitir('saiu', { id: 'inacio', motivo }); }

  // O Síndico passa procurando luz acesa. Tem a chave de todas as portas: só o escuro resolve.
  _ronda(dt, e) {
    const k = this.nivel('sindico') / 20, r = this.ronda;
    if (!r) {
      if (k <= 0 || (this.proxRonda -= dt) > 0 || !this.livre || this.respiro > 0) return;
      this.ronda = { fase: 'vem', t: 0, dur: lerp(8, 4.8, k), visto: 0 }; this.emitir('rondaVem', { dur: this.ronda.dur });
      return;
    }
    r.t += dt;
    if (r.fase === 'vem') {
      if (r.t < r.dur) return;
      const abriu = this.portaFechada; this.portaFechada = false; if (abriu) this.portaT = 0;
      Object.assign(r, { fase: 'olha', t: 0, dur: lerp(4.4, 6.4, k) }); this.emitir('rondaOlha', { dur: r.dur, abriu });
      return;
    }
    r.visto = Math.max(0, r.visto + (this.escuro && !e.lanterna ? -dt * 0.15 : dt / 0.75));
    if (r.visto >= 1) this._morrer('sindico'); else if (r.t >= r.dur) this._fimRonda('escuro');
  }
  _fimRonda(motivo) { this.ronda = null; this.proxRonda = lerp(82, 38, this.nivel('sindico') / 20) * (0.8 + this.rng() * 0.4); this.respiro = Math.max(this.respiro, 1.6); this.emitir('saiu', { id: 'sindico', motivo }); }

  // Um bicho para numa live e vai para cima do streamer. A mensagem certa, na live certa, salva.
  _ataca(b) { this.perigo = { id: b.id, live: b.local, t: 0, dur: lerp(21, 12, this.nivel(b.id) / 20), avisou: false }; b.caca = true; this.emitir('perigo', { id: b.id, live: b.local, dur: this.perigo.dur }); }
  _descansa() { this.perigo = null; this.proxPerigo = lerp(30, 15, this.dureza / 5) + this.rng() * 10; }
  _resgate(dt, e) {
    this.mudez -= dt; this.luzCorr -= dt; const q = this.perigo;
    if (e.aviso && e.modo === 'pc' && e.live >= 0 && e.live < 3 && this.mudez <= 0 && !this.levados.includes(e.live)) {
      this.mudez = 1.5; const { live, aviso } = e;
      if (live === LOCAL.CORREDOR) this._luzCorredor();
      else {
        const ali = IDS.map((id) => this.bichos[id]).filter((b) => b.local === live && b.fase === 'longe'), ataque = q?.live === live, some = ali.find((b) => SALVA[b.id] === aviso);
        if (some) { // o streamer obedece e o bicho some na hora, esteja atacando ou só olhando
          const caca = !!some.caca; some.caca = false; if (caca) { this._descansa(); this.salvos++; } this._sair(some, 'resgate', true); this.publico = Math.min(1, this.publico + (caca ? 0.25 : 0.04));
          this.emitir('aviso', { live, aviso, deu: 'certo', id: some.id }); this.emitir('salvo', { id: some.id, live, caca }); if (caca) this._ganha(2, 'resgate'); else { some.prox *= VOLTA; some.bravo = this.rng() < BRAVO; }
          return;
        }
        if (!ali.length) { this.publico = Math.max(0.12, this.publico - 0.03); this.emitir('aviso', { live, aviso, deu: 'nada' }); }
        else if (aviso === 'cuidado') { // só vale uma vez por visita
          let ganhou = false; if (ataque) { if (!q.avisou) { ganhou = q.avisou = true; q.t = Math.max(0, q.t - 4.5); } } else for (const b of ali) if (!b.avisado) { ganhou = b.avisado = true; b.perto = false; b.prox += 4; }
          this.emitir('aviso', { live, aviso, deu: 'tempo', ganhou });
        }
        else { if (ataque) q.t += 3; else for (const b of ali) { b.prox -= 3; b.perto = true; } this.emitir('aviso', { live, aviso, deu: 'errado' }); }
      }
    }
    if (!this.livre) return; // os dois relógios esperam quando o Zetti está ocupado em não morrer
    if (!q) { this.proxPerigo -= dt; return; }
    q.t += dt; if (q.t < q.dur) return;
    const b = this.bichos[q.id]; b.caca = false; b.prox = 2 + this.rng() * 2; this.levados.push(q.live); if (this.pedido?.id === 'live' && this.pedido.live === q.live) this.pedido = null; this._descansa(); this.publico = Math.max(0.12, this.publico - 0.15); const menos = Math.min(this.subs, PERDA); this.subs -= menos; this.emitir('levou', { id: b.id, live: q.live, menos });
  }
  _luzCorredor() { // na câmera do corredor não tem ninguém para salvar, mas o dono acende a luz de lá
    if (this.luzCorr > 0) { this.emitir('corredorLuz', { espera: Math.ceil(this.luzCorr) }); return; }
    this.luzCorr = 28; const foi = [];
    for (const id of IDS) { const b = this.bichos[id]; if (b.local !== LOCAL.CORREDOR || b.fase !== 'longe') continue; foi.push(id); if (id === 'lurker') { this._sair(b, 'luz', true); continue; }
      do b.passo--; while (b.passo >= 0 && this.levados.includes(CAMINHO[id][b.passo])); // os outros somem dali e voltam uma casa
      b.local = b.passo < 0 ? LOCAL.FORA : CAMINHO[id][b.passo]; b.pronto = false; b.prox = this._tempo(id); }
    this.emitir('corredorLuz', { foi });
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
    if (this.escuro) this.fora = Math.max(this.fora, 6.01); // tela preta: o povo sai na hora
    if (this.fora > 6) this.publico -= ((this.escuro ? 1.7 : 1) * dt) / lerp(PLATEIA[0], PLATEIA[1], this.dureza / 5);
    if (this.publico < 0.45 && !this.avisouPublico) { this.avisouPublico = true; this.emitir('publicoBaixo', {}); }
    if (this.publico <= 0) { this.publico = 0; this._morrer('lurker', 'vazia'); }
  }

  // O cabo recarrega enquanto o Zetti faz outra coisa, mas a tomada é ruim: ele sempre acaba soltando
  _cabo(dt, e) {
    const c = this.cabo, n = Math.min(this.noite, NOITES.length - 1);
    if (e.cabo) {
      if (c.ligado) this.emitir('cabo', { deu: 'ja' });
      else if (c.t > 0) this.emitir('cabo', { deu: 'quente', espera: Math.ceil(c.t) });
      else { c.ligado = true; c.t = c.dur = CABO.dura[n] * (0.85 + this.rng() * 0.3); this.emitir('cabo', { deu: 'ligou', dur: c.dur }); return; }
    }
    if (c.t > 0) c.t -= dt;
    if (c.ligado && c.t <= 0) { c.ligado = false; c.t = CABO.esfria[n]; this.emitir('caboSoltou', { espera: c.t, puxaram: this.noite >= 1 && this.rng() < 0.35 }); }
  }

  _bateria(dt, e) {
    let g = this.escuro ? 0 : GASTO.base;
    const pc = e.modo === 'pc';
    if (pc) g += GASTO.pc + (e.live >= 0 ? GASTO.liveAberta : 0);
    if (e.lanterna) g += GASTO.lanterna;
    if (this.portaFechada) g += GASTO.porta;
    g = g * this.consumo - (this.escuro ? GASTO.escuro : 0) - (this.cabo.ligado ? CABO.carga : 0);
    this.bateria = clamp(this.bateria - g * dt, 0, 100);
    this.gasto = g;
    if (this.bateria <= 20 && !this.avisouBaixa) { this.avisouBaixa = true; this.emitir('bateriaBaixa', {}); }
    if (this.bateria > 26) this.avisouBaixa = false;
    if (this.bateria <= 0) {
      this.energia = false; this.cabo.ligado = false;
      this.portaFechada = false;
      this.apagao = { t: 0, fim: 11 + this.rng() * 9, musica: false };
      for (const b of Object.values(this.bichos)) { b.local = LOCAL.FORA; b.fase = 'longe'; b.passo = -1; b.forcando = 0; b.caca = false; }
      this.pedido = this.maldita = this.ronda = this.visita = this.perigo = null; this.escuro = this.janelaFechada = false;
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
    if (this.sal && this.energia && motivo !== 'vazia') { this.sal = false; if (id === 'sindico' || id === 'inacio') { id === 'sindico' ? this._fimRonda('sal') : this._fimVisita('sal'); this.emitir('salvou', { id }); return; } const b = this.bichos[id]; if (id === 'entregador') this.portaFechada = false; this._sair(b, 'sal'); this.emitir('salvou', { id }); return; }
    this.fim = { tipo: 'morte', por: id, motivo };
    this.emitir('morte', { por: id, motivo });
  }

  // Avanço pelas lives dos outros até a porta do Zetti
  _andar(dt, e) {
    let fila = null;
    for (const id of IDS) {
      const b = this.bichos[id];
      if (b.fase !== 'longe' || b.caca || this.nivel(id) <= 0) continue;
      if (b.pronto) { if (!fila || b.prontoEm < fila.prontoEm) fila = this.podeEntrar(id) ? b : fila; continue; }
      let ritmo = 1;
      if (e.modo === 'pc' && e.live === b.local) ritmo = 0.35; // vigiar a live atrasa o bicho
      if (e.olhos && this.olhosT > 2) ritmo *= 1.5;
      if (this.escuro) ritmo *= id === 'lurker' ? 1.7 : id === 'entregador' ? 0.5 : 1; // o Lurker gosta do escuro; o Entregador acha que não tem ninguém
      b.prox -= dt * ritmo;
      if (b.prox > 0) continue;
      const cam = CAMINHO[id];
      if (b.passo < cam.length - 1) {
        const de = b.local;
        if (b.bravo && b.passo < 0) b.passo = cam.length - 2; // espantado: volta por fora, direto para o fim do caminho
        b.bravo = false; b.passo++;
        while (b.passo < cam.length - 1 && this.levados.includes(cam[b.passo])) b.passo++; // live sem dono não segura ninguém: o caminho fica mais curto
        b.local = cam[b.passo];
        b.lugar = this.rng() < 0.5 ? 0 : 1; b.avisado = b.perto = false;
        b.prox = this._tempo(id);
        this.emitir('moveu', { id, de, para: b.local });
        if (b.local < LOCAL.CORREDOR && !this.perigo && this.proxPerigo <= 0 && !this.levados.includes(b.local)) this._ataca(b);
      } else { b.pronto = true; b.prontoEm = this.t; }
    }
    if (fila) { fila.pronto = false; this._entrar(fila); }
  }

  _entrar(b) {
    const k = this.nivel(b.id) / 20;
    this.respiro = 1.4; // nunca dois avisos no mesmo instante
    b.t = 0;
    if (b.id === 'entregador') {
      b.fase = 'andando'; b.forcando = 0; b.forca = Infinity;
      b.dur = lerp(7.8, 4.2, k);
      b.abre = !this.chave && this.rng() < 0.12 + this.dureza * 0.07 ? b.dur * (0.3 + this.rng() * 0.2) : Infinity; // a porta destranca sozinha no meio do caminho
      this.emitir('entregadorVem', { dur: b.dur });
    } else if (b.id === 'lurker') {
      const max = this.dureza >= 1 ? ESCONDERIJOS.length : 4;
      do { b.esc = Math.floor(this.rng() * max); } while (b.esc === b.ultimoEsc);
      b.ultimoEsc = b.esc;
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'sala'; b.medo = 0;
      b.dur = lerp(12.5, 6, k);
      this.emitir('entrou', { id: b.id, de, esc: b.esc, dur: b.dur });
    } else if (b.id === 'moderadora') {
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'aviso'; b.visto = 0;
      b.dur = lerp(3.7, 2, k);
      this.emitir('entrou', { id: b.id, de, dur: b.dur });
    } else {
      const de = b.local; b.local = LOCAL.QUARTO; b.fase = 'aviso'; b.visto = 0; b.ang = null; b.salto = 0;
      b.dur = lerp(1.9, 1.15, k);
      this.emitir('entrou', { id: b.id, de, dur: b.dur });
    }
  }

  _sair(b, motivo, longe = false) { // longe = foi embora sem ter chegado ao quarto
    b.local = LOCAL.FORA; b.passo = -1; b.fase = 'longe'; b.t = 0; b.pronto = false; b.forcando = 0;
    b.prox = this._tempo(b.id) * 1.05;
    if (longe) return;
    this.respiro = Math.max(this.respiro, lerp(3.4, 1.1, this.nivel(b.id) / 20));
    this.emitir('saiu', { id: b.id, motivo });
  }

  _entregador(dt, e) {
    const b = this.bichos.entregador;
    if (b.fase === 'andando') {
      b.t += dt;
      if (b.t >= b.abre) { // uma chance só, e nunca desfaz o que o jogador acabou de fazer
        b.abre = Infinity;
        if (this.portaFechada && this.portaT > 0.9) { this.portaFechada = false; this.portaT = 0; this.emitir('portaSozinha', { fechada: false, perigo: true }); }
      }
      if (b.t < b.dur) return;
      b.t = 0;
      if (this.portaFechada) {
        b.fase = 'batendo';
        b.dur = lerp(3.4, 5.4, this.nivel('entregador') / 20);
        b.forca = !this.chave && this.rng() < 0.2 + this.dureza * 0.12 ? b.dur * (0.35 + this.rng() * 0.3) : Infinity;
        this.emitir('bateu', { dur: b.dur });
      } else {
        b.fase = 'dentro'; b.dur = 0.55;
        this.emitir('entregadorEntrou', {});
      }
    } else if (b.fase === 'batendo') {
      b.t += dt;
      if (b.t >= b.forca) { b.forca = Infinity; b.forcando = lerp(2.3, 1.35, this.dureza / 5); this.emitir('forcou', { dur: b.forcando }); }
      if (b.forcando > 0 && (b.forcando -= dt) <= 0) this.portaFechada = false;
      if (!this.portaFechada) { b.fase = 'dentro'; b.t = 0; b.dur = 0.4; this.emitir('entregadorEntrou', {}); return; }
      if (b.t >= b.dur && !(b.forcando > 0)) this._sair(b, 'porta');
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
      b.visto += dt / 0.5;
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
