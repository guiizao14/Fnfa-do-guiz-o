import { Partida, entradaVazia, IDS } from '../src/logica.js';
import { ESCONDERIJOS, PORTA_POS, JANELA_POS, ARMARIO_POS, GAVETA_POS, TOMADA_POS, LOCAL, SALVA, AVISOS, yawPara, pitchPara, difAng } from '../src/regras.js';

export function semente(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Robô que joga reagindo ao que ouve e vê, com atraso de reação e chance de erro.
export function jogar({ noite = 0, niveis = null, seed = 1, reacao = 0.8, erro = 0, estilo = 'normal' }) {
  const rng = semente(seed), eventos = [];
  const p = new Partida({ noite, niveis, rng, emitir: (t, d) => eventos.push([p?.t ?? 0, t, d]) });
  const e = entradaVazia();
  const dt = 1 / 30;
  let tVisita = 0, vacila = false, tRonda = 0, tFim = 0, tSos = 0, poupa = false, tVis = 0, visita = null, tForca = 0, tMal = 0, tPed = 0, rngErro = false, percebido = {}, pc = 0, minBat = 100;
  const giro = 4.2 * dt; // velocidade de giro humana (rad/s)
  while (!p.fim && p.t < 600) {
    e.porta = false; e.mexeu = 0; e.gaveta = false; e.banir = false; e.apagar = false; e.cabo = false; e.janela = false; e.aviso = null; const q = p.pedido;
    const b = p.bichos;
    if (estilo === 'parado') { p.passo(dt, e); continue; }
    if (estilo === 'trancado') { e.porta = !p.portaFechada; p.passo(dt, e); continue; }
    if (estilo === 'viciado') { e.modo = 'pc'; e.live = 3; p.passo(dt, e); continue; }
    // percepção com atraso
    const ativo = {
      lag: b.lag.local === LOCAL.QUARTO, moderadora: b.moderadora.local === LOCAL.QUARTO,
      entregador: b.entregador.fase === 'andando' || b.entregador.fase === 'batendo', lurker: b.lurker.fase === 'sala',
    };
    for (const id of IDS) {
      if (!ativo[id]) { percebido[id] = undefined; continue; }
      if (percebido[id] === undefined) percebido[id] = p.t + reacao * (0.7 + rng() * 0.6) + (rng() < erro ? 9 : 0);
    }
    const ve = (id) => percebido[id] !== undefined && p.t >= percebido[id];
    if (p.ronda) { tRonda += dt; tFim = 0; } else { tRonda = 0; tFim += dt; } if (p.perigo) tSos += dt; else tSos = 0;
    let alvo = null, mexer = true, olha = null;
    e.olhos = false; e.lanterna = false;
    if (b.entregador.forcando > 0) { tForca = (tForca || 0) + dt; } else tForca = 0;
    if (p.maldita) tMal += dt; else tMal = 0; if (q) tPed += dt; else tPed = 0;
    if (p.visita) { if (!tVisita) vacila = rng() < erro; tVisita += dt; } else tVisita = 0;
    // ronda do Síndico: apaga tudo e espera; sem ronda, só fica no escuro para poupar bateria quando nada acontece
    if (estilo !== 'claro') {
      if (poupa ? p.bateria > 60 || p.publico < 0.4 : p.bateria < 32) poupa = !poupa && p.publico > 0.6;
      const quer = p.visita ? p.escuro || tVisita > reacao * (vacila ? 99 : 1) : p.ronda ? p.escuro || tRonda > reacao * (rngErro ? 99 : 1.2) : p.escuro && tFim < reacao ? true : poupa && p.livre && !p.perigo && !p.maldita;
      if (!p.ronda) rngErro = false; else if (tRonda <= dt) rngErro = rng() < erro;
      if (quer !== p.escuro) e.apagar = true;
      if (quer) e.modo = 'quarto';
    }
    if (p.visita) { // o Luiz Inácio: luz, janela, porta e olhos, nessa ordem, girando sempre para o mesmo lado
      e.live = -1; if (p.escuro) { e.modo = 'quarto'; const f = p.falta(e); if (f.includes('janela')) { alvo = JANELA_POS; olha = 'vidro'; } else if (f.includes('porta')) alvo = PORTA_POS; else e.olhos = true; }
    }
    else if (p.ronda) { e.live = -1; if (p.escuro) e.modo = 'quarto'; }
    else if (ve('lag')) { mexer = false; }
    else if (ve('moderadora')) { e.olhos = true; }
    else if (ve('entregador') && !p.portaFechada) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else if (p.portaFechada && tForca > reacao) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else if (ve('lurker')) { e.modo = 'quarto'; alvo = ESCONDERIJOS[b.lurker.esc].pos; }
    else if (p.escuro && poupa) { e.modo = 'quarto'; }
    else if (!['semPc', 'egoista'].includes(estilo) && p.perigo && p.livre && tSos > reacao + 0.6) {
      e.modo = 'pc'; e.live = p.perigo.live; // abre a live, reconhece o bicho, escolhe a mensagem
      if (tSos > reacao * 2 + 1.4 && p.mudez <= 0) e.aviso = rng() < erro * 3 ? Object.keys(AVISOS)[Math.floor(rng() * 5)] : SALVA[p.perigo.id];
    }
    else if (estilo !== 'semPc' && p.maldita && tMal > reacao + 0.8) { e.modo = 'pc'; e.live = -1; e.banir = tMal > reacao + 1.6; }
    else if (q && !(estilo === 'semPc' && q.id === 'live') && tPed > reacao + 1 && ['janela', 'armario', 'costas', 'gaveta', 'olhos', 'live', 'porta'].includes(q.id) && !ativo.entregador) {
      if (q.id === 'olhos') e.olhos = true; else if (q.id === 'live') { e.modo = 'pc'; e.live = q.live; } else { e.modo = 'quarto'; alvo = { janela: JANELA_POS, armario: ARMARIO_POS, costas: PORTA_POS, porta: PORTA_POS, gaveta: GAVETA_POS }[q.id]; olha = q.id; }
    }
    else if (p.portaFechada && !ativo.entregador) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else if (estilo !== 'semCabo' && p.bateria < 62 && !p.cabo.ligado && p.cabo.t <= 0 && !p.escuro) { e.modo = 'quarto'; alvo = TOMADA_POS; olha = 'cabo'; } // liga o cabo quando sobra um respiro
    else if (estilo === 'cacador' && (visita = IDS.map((id) => b[id]).find((x) => x.fase === 'longe' && (x.local === 0 || x.local === 1 || (x.local === 2 && p.luzCorr <= 0))))) { // espanta das lives quem ainda nem atacou
      e.modo = 'pc'; e.live = visita.local; tVis += dt; if (tVis > reacao * 2 + 1 && p.mudez <= 0) { e.aviso = visita.local === 2 ? 'luz' : rng() < erro * 3 ? Object.keys(AVISOS)[Math.floor(rng() * 5)] : SALVA[visita.id]; tVis = 0; }
    }
    else {
      tVis = 0;
      // alterna entre vigiar as lives e descansar a bateria
      pc -= dt; if (estilo === 'semPc') { e.modo = 'quarto'; e.live = -1; pc = 9; }
      if (pc <= 0) { e.modo = e.modo === 'pc' ? 'quarto' : 'pc'; pc = e.modo === 'pc' ? 6 + rng() * 5 : 3 + rng() * 3; e.live = e.modo === 'pc' ? Math.floor(rng() * 4) : -1; e.mexeu += 0.2; }
    }
    if (mexer && alvo) {
      const dy = difAng(yawPara(alvo), e.yaw), dp = pitchPara(alvo) - e.pitch;
      e.yaw += Math.sign(dy) * Math.min(Math.abs(dy), giro); e.pitch += Math.sign(dp) * Math.min(Math.abs(dp), giro);
      e.mexeu += 0.3;
      if (Math.abs(dy) < 0.15) {
        if (olha === 'costas') { /* só olha */ } else if (olha === 'porta') e.porta = !p.portaFechada; else if (olha === 'gaveta') e.gaveta = Math.abs(dp) < 0.2; else if (olha === 'cabo') e.cabo = Math.abs(dp) < 0.2; else if (olha === 'vidro') e.janela = Math.abs(dp) < 0.4; else if (alvo === PORTA_POS) e.porta = true; else e.lanterna = true;
      }
    }
    p.passo(dt, e);
    minBat = Math.min(minBat, p.bateria);
  }
  return { p, eventos, minBat };
}

export const HUMANO = { reacao: 1.1, erro: 0.02 }; // joga bem, mas demora um pouco e às vezes não percebe
export function taxa(op, n = 120) {
  let v = 0; const m = {};
  for (let s = 1; s <= n; s++) { const { p } = jogar({ ...op, seed: s * 7919 }); if (p.fim?.tipo === 'vitoria') v++; else m[p.apagao ? 'apagao' : p.fim?.por] = (m[p.apagao ? 'apagao' : p.fim?.por] || 0) + 1; }
  return { taxa: v / n, m };
}
export const calma = (noite = 2) => { const ev = [], p = new Partida({ noite, rng: semente(7), emitir: (t, d) => ev.push([t, d]) }); p.proxPorta = p.proxPedido = p.proxMaldita = p.proxRonda = p.proxPerigo = p.proxBug = p.proxDonate = 1e9; for (const id of IDS) p.bichos[id].prox = 1e9; return { p, ev, tem: (n) => ev.filter(([t]) => t === n).map(([, d]) => d) }; };
export const anda = (p, s, e) => { for (let i = 0; i < s * 60 && !p.fim; i++) p.passo(1 / 60, e); };
