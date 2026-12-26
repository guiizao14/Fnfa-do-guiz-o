import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida, entradaVazia, IDS } from '../src/logica.js';
import { ESCONDERIJOS, PORTA_POS, JANELA_POS, ARMARIO_POS, GAVETA_POS, TOMADA_POS, CABO, NOITES, HORA_SEG, LOCAL, SALVA, AVISOS, GASTO, PERDA, yawPara, pitchPara, difAng } from '../src/regras.js';

function semente(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Robô que joga reagindo ao que ouve e vê, com atraso de reação e chance de erro.
export function jogar({ noite = 0, niveis = null, seed = 1, reacao = 0.8, erro = 0, estilo = 'normal' }) {
  const rng = semente(seed), eventos = [];
  const p = new Partida({ noite, niveis, rng, emitir: (t, d) => eventos.push([p?.t ?? 0, t, d]) });
  const e = entradaVazia();
  const dt = 1 / 30;
  let tRonda = 0, tFim = 0, tSos = 0, poupa = false, tVis = 0, visita = null, tForca = 0, tMal = 0, tPed = 0, rngErro = false, percebido = {}, pc = 0, minBat = 100;
  const giro = 4.2 * dt; // velocidade de giro humana (rad/s)
  while (!p.fim && p.t < 600) {
    e.porta = false; e.mexeu = 0; e.gaveta = false; e.banir = false; e.apagar = false; e.cabo = false; e.aviso = null; const q = p.pedido;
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
    // ronda do Síndico: apaga tudo e espera; sem ronda, só fica no escuro para poupar bateria quando nada acontece
    if (estilo !== 'claro') {
      if (poupa ? p.bateria > 60 || p.publico < 0.4 : p.bateria < 32) poupa = !poupa && p.publico > 0.6;
      const quer = p.ronda ? p.escuro || tRonda > reacao * (rngErro ? 99 : 1.2) : p.escuro && tFim < reacao ? true : poupa && p.livre && !p.perigo && !p.maldita;
      if (!p.ronda) rngErro = false; else if (tRonda <= dt) rngErro = rng() < erro;
      if (quer !== p.escuro) e.apagar = true;
      if (quer) e.modo = 'quarto';
    }
    if (p.ronda) { e.live = -1; if (p.escuro) e.modo = 'quarto'; }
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
        if (olha === 'costas') { /* só olha */ } else if (olha === 'porta') e.porta = !p.portaFechada; else if (olha === 'gaveta') e.gaveta = Math.abs(dp) < 0.2; else if (olha === 'cabo') e.cabo = Math.abs(dp) < 0.2; else if (alvo === PORTA_POS) e.porta = true; else e.lanterna = true;
      }
    }
    p.passo(dt, e);
    minBat = Math.min(minBat, p.bateria);
  }
  return { p, eventos, minBat };
}

const HUMANO = { reacao: 1.1, erro: 0.02 }; // joga bem, mas demora um pouco e às vezes não percebe
function taxa(op, n = 120) {
  let v = 0; const m = {};
  for (let s = 1; s <= n; s++) { const { p } = jogar({ ...op, seed: s * 7919 }); if (p.fim?.tipo === 'vitoria') v++; else m[p.apagao ? 'apagao' : p.fim?.por] = (m[p.apagao ? 'apagao' : p.fim?.por] || 0) + 1; }
  return { taxa: v / n, m };
}

test('quem não faz nada perde em todas as noites', () => {
  for (let n = 0; n < NOITES.length; n++) assert.ok(taxa({ noite: n, estilo: 'parado' }, 60).taxa <= 0.05, `noite ${n + 1}`);
});
test('ficar só no PC não vence', () => { assert.ok(taxa({ noite: 0, estilo: 'viciado' }, 60).taxa <= 0.05); });
test('trancar a porta a noite toda acaba com a bateria', () => {
  for (let s = 1; s < 40; s++) { const { p } = jogar({ noite: 0, estilo: 'trancado', seed: s }); assert.equal(p.fim.tipo, 'morte'); }
});
test('jogador atento consegue vencer todas as noites, e a dificuldade cresce', () => {
  const r = NOITES.map((_, noite) => taxa({ noite, reacao: 0.75 }));
  const med = NOITES.map((_, noite) => taxa({ noite, reacao: 1.6, erro: 0.06 }));
  console.log('atento :', r.map((x) => x.taxa.toFixed(2)).join(' '), JSON.stringify(r.map((x) => x.m)));
  console.log('mediano:', med.map((x) => x.taxa.toFixed(2)).join(' '), JSON.stringify(med.map((x) => x.m)));
  assert.ok(r[0].taxa > 0.9); assert.ok(r[4].taxa > 0.35);
  assert.ok(med[0].taxa > med[2].taxa && med[2].taxa > med[4].taxa);
});
test('todos os bichos aparecem a partir da noite 2 e nunca exigem coisas impossíveis juntas', () => {
  for (let noite = 1; noite < 6; noite++) for (let seed = 1; seed < 25; seed++) {
    const p = new Partida({ noite, rng: semente(seed) }); const e = entradaVazia();
    while (!p.fim && p.t < 300) {
      p.passo(1 / 20, e); const b = p.bichos;
      const lag = b.lag.local === 3, mod = b.moderadora.local === 3, lur = b.lurker.local === 3, ent = b.entregador.fase === 'andando' || b.entregador.fase === 'batendo';
      assert.ok(!(lag && (mod || lur || ent)) && !(mod && (lur || ent)));
    }
  }
  const vistos = new Set();
  for (let s = 1; s < 30; s++) for (const [, t, d] of jogar({ noite: 1, seed: s, reacao: 0.7 }).eventos) if (t === 'entrou' || t === 'entregadorVem') vistos.add(d.id || 'entregador');
  assert.equal(vistos.size, 4);
});
test('LAG: parado sobrevive, mexer mata', () => {
  for (const mexe of [false, true]) {
    const p = new Partida({ niveis: { lag: 10 }, rng: semente(3) }); const e = entradaVazia(); let saiu = false;
    p.emitir = (t) => { if (t === 'saiu') saiu = true; };
    while (!p.fim && !saiu && p.t < 200) { e.modo = p.exclusivo ? 'quarto' : 'pc'; e.mexeu = mexe && p.bichos.lag.fase === 'presente' ? 0.05 : 0; p.passo(1 / 60, e); }
    assert.equal(saiu, !mexe); if (mexe) assert.equal(p.fim.por, 'lag');
  }
});
test('MODERADORA: olhos fechados salva, abertos bane', () => {
  for (const fecha of [true, false]) {
    const p = new Partida({ niveis: { moderadora: 10 }, rng: semente(4) }); const e = entradaVazia(); let saiu = false;
    p.emitir = (t) => { if (t === 'saiu') saiu = true; };
    while (!p.fim && !saiu && p.t < 200) { e.modo = p.exclusivo ? 'quarto' : 'pc'; e.olhos = fecha && p.exclusivo === 'moderadora'; p.passo(1 / 60, e); }
    assert.equal(saiu, fecha);
  }
});
test('apagão: acaba a energia, desliga a porta e termina em morte ou amanhecer', () => {
  const p = new Partida({ noite: 0, rng: semente(9) }); const e = entradaVazia(); p.bateria = 0.01; p.portaFechada = true; p.passo(1 / 60, { ...e, lanterna: true });
  assert.equal(p.energia, false); assert.equal(p.portaFechada, false);
  while (!p.fim) p.passo(1 / 60, e);
  assert.equal(p.fim.tipo, 'morte');
  const q = new Partida({ noite: 0, rng: semente(9) }); q.t = HORA_SEG * 6 - 3; q.hora = 5; q.subs = 99; q.bateria = 0.001; while (!q.fim) q.passo(1 / 60, { ...e, lanterna: true });
  assert.equal(q.fim.tipo, 'vitoria');
  for (const t of [HORA_SEG * 6 - 3, HORA_SEG * 6 + 5]) { const s = new Partida({ noite: 3, rng: semente(9) }); s.t = t; s.hora = 5; s.bateria = 0.001; while (!s.fim) s.passo(1 / 60, { ...e, lanterna: true }); assert.equal(s.fim.tipo, 'morte', 'sem a meta, ficar no escuro não vence'); }
});

test('porta: não desfaz o que o jogador acabou de fazer, e segurar vale por um instante', () => {
  const nova = () => { const ev = [], p = new Partida({ noite: 5, rng: semente(4), emitir: (t) => ev.push(t) }); p.proxPorta = p.proxPedido = p.proxMaldita = 1e9; for (const id of IDS) p.bichos[id].prox = 1e9; return { p, ev, b: p.bichos.entregador }; }, e = entradaVazia(), anda = (p, s, q = e) => { for (let i = 0; i < s * 60; i++) p.passo(1 / 60, q); };
  let { p, ev, b } = nova(); Object.assign(b, { fase: 'andando', t: 0, dur: 4, abre: 1 }); anda(p, 1.5); p.passo(1 / 60, { ...e, porta: true }); anda(p, 1); assert.ok(p.portaFechada, 'fechou depois do ponto: continua fechada'); assert.ok(!ev.includes('portaSozinha'));
  ({ p, ev, b } = nova()); p.portaFechada = true; Object.assign(b, { fase: 'andando', t: 0, dur: 4, abre: 1 }); anda(p, 1.2); assert.ok(!p.portaFechada && ev.includes('portaSozinha'), 'fechada desde antes: destranca');
  ({ p, ev, b } = nova()); p.portaFechada = true; Object.assign(b, { fase: 'batendo', t: 0, dur: 1.2, forca: 0.5, forcando: 0 }); anda(p, 0.7); assert.ok(b.forcando > 0); p.passo(1 / 60, { ...e, porta: true }); anda(p, 0.15); p.passo(1 / 60, { ...e, porta: true }); anda(p, 0.2); assert.ok(p.portaFechada && !p.fim, 'apertar E duas vezes não abre');
  ({ p, ev, b } = nova()); p.portaFechada = true; Object.assign(b, { fase: 'batendo', t: 0, dur: 1, forca: 0.8, forcando: 0 }); anda(p, 5); assert.equal(p.fim?.por, 'entregador', 'ignorar o aviso tem preço');
});

test('nunca usar o PC esvazia a live e perde', () => { for (let n = 0; n < NOITES.length; n++) { let v = 0, vazia = 0; for (let s = 1; s <= 25; s++) { const { p } = jogar({ noite: n, seed: s * 131, reacao: 0.5, estilo: 'semPc' }); if (p.fim.tipo === 'vitoria') v++; if (p.fim.motivo === 'vazia') vazia++; } assert.equal(v, 0, `noite ${n + 1}: ${v} vitórias sem PC`); assert.ok(vazia > 0); } });
test('sair do PC por pouco tempo não esvazia a live', () => { const p = new Partida({ noite: 2, niveis: { entregador: 0, lurker: 0, moderadora: 0, lag: 0 } }), e = entradaVazia(); p.proxPedido = p.proxPorta = 1e9; /* pedido ignorado também tira viewers; porta que bate sozinha e fica fechada acaba com a bateria */ for (let k = 0; k < 8; k++) { e.modo = 'quarto'; for (let i = 0; i < 15 * 30; i++) p.passo(1 / 30, e); e.modo = 'pc'; for (let i = 0; i < 5 * 30; i++) p.passo(1 / 30, e); } assert.equal(p.fim, null); assert.ok(p.publico > 0.9, String(p.publico)); });

test('BANIR responde mesmo com a Moderadora no quarto', () => {
  const p = new Partida({ noite: 3, rng: semente(4) }), e = entradaVazia(); for (const id of IDS) p.bichos[id].prox = 1e9; Object.assign(p.bichos.moderadora, { local: LOCAL.QUARTO, fase: 'aviso', t: 0, dur: 9 });
  p.maldita = { id: 'lurker', t: 1, dur: 8 }; p.passo(1 / 60, { ...e, modo: 'pc' }); assert.equal(p.maldita.t, 1, 'o relógio da mensagem espera'); p.passo(1 / 60, { ...e, modo: 'pc', banir: true }); assert.equal(p.maldita, null); assert.equal(p.subs, 1);
});

// Partida sem nada acontecendo sozinho, para testar uma regra por vez
const calma = (noite = 2) => { const ev = [], p = new Partida({ noite, rng: semente(7), emitir: (t, d) => ev.push([t, d]) }); p.proxPorta = p.proxPedido = p.proxMaldita = p.proxRonda = p.proxPerigo = p.proxBug = p.proxDonate = 1e9; for (const id of IDS) p.bichos[id].prox = 1e9; return { p, ev, tem: (n) => ev.filter(([t]) => t === n).map(([, d]) => d) }; };
const anda = (p, s, e) => { for (let i = 0; i < s * 60 && !p.fim; i++) p.passo(1 / 60, e); };

test('SÍNDICO: luz acesa mata, tudo apagado salva, lanterna entrega', () => {
  for (const [caso, apaga, lanterna, vive] of [['no escuro', true, false, true], ['PC ligado', false, false, false], ['escuro com lanterna', true, true, false]]) {
    const { p, tem } = calma(), e = { ...entradaVazia(), lanterna }; p.proxRonda = 0; p.portaFechada = true; p.passo(1 / 60, e); assert.equal(p.ronda?.fase, 'vem', caso);
    if (apaga) p.passo(1 / 60, { ...e, apagar: true }); anda(p, 25, e);
    assert.equal(!p.fim, vive, caso); if (vive) { assert.equal(tem('saiu')[0].id, 'sindico'); assert.equal(tem('rondaOlha')[0].abriu, true, 'ele tem a chave: porta fechada não segura'); } else assert.equal(p.fim.por, 'sindico');
  }
});
test('SÍNDICO: sempre dá tempo de apagar, e a ronda nunca vem junto com outro bicho', () => {
  for (let noite = 0; noite < 6; noite++) for (let s = 1; s < 25; s++) {
    const p = new Partida({ noite, rng: semente(s * 13), emitir: (t, d) => { if (t === 'rondaVem') { assert.ok(d.dur >= 4.5, 'aviso curto demais'); assert.ok(p.livre || p.exclusivo === 'sindico'); } } }), e = entradaVazia();
    while (!p.fim && p.t < 300) { p.passo(1 / 20, e); const b = p.bichos; if (p.ronda) assert.ok(b.lag.local < 3 && b.moderadora.local < 3 && b.lurker.local < 3 && b.entregador.fase === 'longe'); }
  }
});
test('escuro: recarrega a bateria, derruba o PC e afasta viewers', () => {
  const { p } = calma(), e = { ...entradaVazia(), modo: 'pc', live: 1 }; p.bateria = 40; anda(p, 10, e); const gastou = 40 - p.bateria; assert.ok(gastou > 5);
  p.passo(1 / 60, { ...e, apagar: true }); assert.ok(p.escuro); const antes = p.bateria, pub = p.publico; anda(p, 10, e); assert.ok(p.bateria - antes > 12, 'recarregou pouco'); assert.ok(p.publico < pub - 0.2);
  p.passo(1 / 60, { ...e, apagar: true }); assert.ok(!p.escuro); const q = calma().p; q.bateria = 40; anda(q, 10, entradaVazia()); assert.ok(q.bateria < 40, 'fora do escuro não recarrega'); assert.ok(GASTO.escuro > 1);
});
test('cabo: recarrega com o PC ligado, solta sozinho e a tomada precisa esfriar', () => {
  for (const noite of [0, 2, 5]) {
    const { p, tem } = calma(noite), pc = { ...entradaVazia(), modo: 'pc', live: 1 }; p.bateria = 30; p.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.ok(p.cabo.ligado); const dur = tem('cabo')[0].dur; assert.ok(Math.abs(dur / CABO.dura[noite] - 1) <= 0.151, String(dur));
    anda(p, 10, pc); assert.ok(p.bateria > 39, `noite ${noite + 1}: com live aberta ainda sobe, ${p.bateria}`); p.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.equal(tem('cabo')[1].deu, 'ja', 'apertar de novo não solta');
    anda(p, dur - 9, pc); assert.ok(!p.cabo.ligado); assert.equal(tem('caboSoltou').length, 1); const b = p.bateria; anda(p, 1, pc); assert.ok(p.bateria < b, 'solto volta a gastar');
    p.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.equal(tem('cabo')[2].deu, 'quente'); assert.ok(!p.cabo.ligado); anda(p, CABO.esfria[noite] - 3, pc); p.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.ok(!p.cabo.ligado, 'ainda quente'); anda(p, 2, pc); p.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.ok(p.cabo.ligado, 'esfriou: liga de novo');
  }
});
test('cabo não funciona no apagão e não passa de 100%', () => {
  const { p } = calma(0); p.bateria = 99; p.passo(1 / 60, { ...entradaVazia(), cabo: true }); anda(p, 5, entradaVazia()); assert.equal(p.bateria, 100);
  const q = calma(5).p; q.cabo.ligado = true; q.cabo.t = 9; q.bateria = 0.001; q.cabo.ligado = false; q.passo(1 / 60, { ...entradaVazia(), lanterna: true }); assert.equal(q.energia, false); q.passo(1 / 60, { ...entradaVazia(), cabo: true }); assert.ok(!q.cabo.ligado);
});
test('noite 1: a bateria dura quase a noite toda no PC, e cada noite gasta mais', () => {
  const dura = NOITES.map((_, noite) => { const { p } = calma(noite); let t = 0; while (p.energia && t < 900) { p.passo(1 / 20, { ...entradaVazia(), modo: 'pc', live: 1 }); p.fim = null; p.extra = true; t += 1 / 20; } return Math.round(t); });
  console.log('bateria dura (s), PC com live aberta:', dura.join(' ')); assert.ok(dura[0] > 270, String(dura[0])); for (let i = 1; i < 5; i++) assert.ok(dura[i] < dura[i - 1]);
});
test('na noite 1 quase ninguém perde por falta de bateria', () => { for (const estilo of ['normal', 'semCabo']) { const { m, taxa: v } = taxa({ noite: 0, reacao: 1.6, erro: 0.06, estilo }, 100); console.log('noite 1,', estilo + ':', v, JSON.stringify(m)); assert.ok((m.apagao || 0) <= 5, estilo + ' ' + JSON.stringify(m)); } });
test('quem nunca apaga a luz não vence noite nenhuma', () => { for (let n = 0; n < NOITES.length; n++) assert.ok(taxa({ noite: n, estilo: 'claro', reacao: 0.6 }, 25).taxa <= 0.05, `noite ${n + 1}`); });
test('mensagens: cada bicho tem a sua, a errada piora e "cuidado" ganha tempo uma vez', () => {
  for (const id of IDS) {
    const { p, tem } = calma(), e = { ...entradaVazia(), modo: 'pc', live: 1 }, b = p.bichos[id]; Object.assign(b, { local: 1, passo: 0 }); p._ataca(b); anda(p, 3, e); assert.equal(p.perigo.id, id);
    let t = p.perigo.t; p.passo(1 / 60, { ...e, aviso: 'cuidado' }); assert.ok(p.perigo.t < t, 'cuidado ganha tempo'); anda(p, 1.6, e); t = p.perigo.t; p.passo(1 / 60, { ...e, aviso: 'cuidado' }); assert.ok(p.perigo.t >= t, 'só uma vez'); assert.deepEqual(tem('aviso').map((a) => a.ganhou), [true, false]);
    anda(p, 1.6, e); t = p.perigo.t; p.passo(1 / 60, { ...e, aviso: Object.keys(AVISOS).find((a) => a !== 'cuidado' && a !== SALVA[id]) }); assert.ok(p.perigo.t > t + 2, 'errada piora');
    anda(p, 0.5, e); p.passo(1 / 60, { ...e, aviso: SALVA[id] }); assert.ok(p.perigo, 'não dá para sair clicando em tudo'); anda(p, 1.2, e); p.passo(1 / 60, { ...e, aviso: SALVA[id] });
    assert.equal(p.perigo, null); assert.equal(p.salvos, 1); assert.equal(b.local, LOCAL.FORA); assert.equal(p.subs, 2); assert.deepEqual(tem('salvo')[0], { id, live: 1, caca: true });
  }
});
test('mensagem certa espanta também quem só está passando pela live, na hora', () => {
  for (const id of IDS) for (const live of [0, 1]) {
    if (id === 'lurker' && live === 0) continue; const { p, tem } = calma(), b = p.bichos[id], e = { ...entradaVazia(), modo: 'pc', live }; Object.assign(b, { local: live, passo: id === 'lurker' ? 0 : live, prox: 9 });
    p.passo(1 / 60, { ...e, aviso: SALVA[id] }); assert.equal(b.local, LOCAL.FORA, `${id} some no mesmo quadro`); assert.equal(tem('aviso')[0].deu, 'certo'); assert.deepEqual(tem('salvo')[0], { id, live, caca: false }); assert.equal(p.subs, 0, 'só dá subs quem estava em perigo'); assert.equal(p.salvos, 0); assert.ok(b.prox > 0);
  }
});
test('com dois bichos na live, some só o da mensagem; a errada aproxima quem está lá', () => {
  const { p, tem } = calma(), e = { ...entradaVazia(), modo: 'pc', live: 1 }, { lurker, moderadora } = p.bichos; Object.assign(lurker, { local: 1, passo: 0, prox: 20 }); Object.assign(moderadora, { local: 1, passo: 1, prox: 20 });
  p.passo(1 / 60, { ...e, aviso: 'porta' }); assert.equal(tem('aviso')[0].deu, 'errado'); assert.ok(lurker.prox < 17.1); anda(p, 1.6, e); p.passo(1 / 60, { ...e, aviso: 'olho' }); assert.equal(moderadora.local, LOCAL.FORA); assert.equal(lurker.local, LOCAL.MARI);
});
test('sair espantando tudo o que aparece nas lives não deixa o jogo fácil', () => { const N = 60, r = [3, 5].map((noite) => taxa({ noite, ...HUMANO, estilo: 'cacador' }, N).taxa); console.log('caçador:', r.join(' ')); assert.ok(r[0] > 0.55 && r[0] < 0.95 && r[1] < 0.3, r.join(' ')); });
test('mensagem na live errada não salva, e fora do PC não sai', () => {
  const { p, tem } = calma(), b = p.bichos.lurker; Object.assign(b, { local: 1, passo: 0 }); p._ataca(b); p.passo(1 / 60, { ...entradaVazia(), modo: 'pc', live: 0, aviso: 'luz' }); assert.ok(p.perigo); assert.equal(tem('aviso')[0].deu, 'nada'); anda(p, 2, entradaVazia()); p.passo(1 / 60, { ...entradaVazia(), live: 1, aviso: 'luz' }); assert.ok(p.perigo); assert.equal(tem('aviso').length, 1);
});
test('streamer não avisado é levado: custa subs, encurta o caminho e não volta', () => {
  const { p, tem } = calma(), e = entradaVazia(), b = p.bichos.lag; p.subs = 10; const n = p.nivel('lurker'); Object.assign(b, { local: 1, passo: 1 }); p._ataca(b); p.pedido = { id: 'live', live: 1, t: 0, feito: 0, dur: 99 }; anda(p, 30, { ...e, modo: 'pc' });
  assert.deepEqual(p.levados, [1]); assert.equal(p.subs, 10 - PERDA); assert.equal(tem('levou')[0].live, 1); assert.ok(p.nivel('lurker') > n); assert.equal(p.pedido, null, 'pedido de olhar a live que caiu some'); assert.ok(!Array.from({ length: 40 }, () => p._noAr()).includes(1));
  const l = p.bichos.lurker; Object.assign(l, { local: -1, passo: -1, prox: 0 }); p.passo(1 / 60, e); assert.equal(l.local, LOCAL.CORREDOR, 'pula a live vazia');
});
test('o resgate espera quando o Zetti está preso com um bicho', () => {
  const { p } = calma(), b = p.bichos.entregador; Object.assign(b, { local: 0, passo: 0 }); p._ataca(b); Object.assign(p.bichos.moderadora, { local: LOCAL.QUARTO, fase: 'aviso', t: 0, dur: 5 }); anda(p, 4, { ...entradaVazia(), olhos: true }); assert.equal(p.perigo.t, 0);
});
test('luz do corredor: espanta o Lurker, atrasa os outros e demora para voltar', () => {
  const { p, tem } = calma(), e = { ...entradaVazia(), modo: 'pc', live: 2 }; Object.assign(p.bichos.lurker, { local: 2, passo: 1 }); Object.assign(p.bichos.lag, { local: 2, passo: 2, prox: 1 }); p.passo(1 / 60, { ...e, aviso: 'luz' });
  assert.equal(p.bichos.lurker.local, LOCAL.FORA); assert.ok(p.bichos.lag.prox > 6); assert.deepEqual(tem('corredorLuz')[0].foi, ['lurker', 'lag']); anda(p, 3, e); p.passo(1 / 60, { ...e, aviso: 'luz' }); assert.ok(tem('corredorLuz')[1].espera > 20);
});
test('ignorar os outros streamers custa vitórias nas noites difíceis', () => { const media = (estilo) => [3, 4].reduce((a, noite) => a + taxa({ noite, ...HUMANO, estilo }, 130).taxa / 2, 0), bom = media('normal'), mau = media('egoista'); console.log('cuida dos outros:', bom.toFixed(2), '· ignora:', mau.toFixed(2)); assert.ok(bom - mau > 0.08, `${bom} contra ${mau}`); });
test('com o cabo ninguém que joga direito perde por bateria, e as noites continuam difíceis', () => { const r = NOITES.map((_, noite) => taxa({ noite, ...HUMANO }, 60)); console.log('humano :', r.map((x) => x.taxa.toFixed(2)).join(' ')); assert.ok(r.every((x) => (x.m.apagao || 0) <= 2), JSON.stringify(r.map((x) => x.m))); assert.ok(r[0].taxa > 0.65 && r[4].taxa < 0.75 && r[5].taxa < 0.3); });
