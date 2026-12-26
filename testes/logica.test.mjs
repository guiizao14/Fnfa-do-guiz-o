import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida, entradaVazia, IDS } from '../src/logica.js';
import { ESCONDERIJOS, PORTA_POS, JANELA_POS, ARMARIO_POS, GAVETA_POS, NOITES, HORA_SEG, LOCAL, yawPara, pitchPara, difAng } from '../src/regras.js';

function semente(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Robô que joga reagindo ao que ouve e vê, com atraso de reação e chance de erro.
export function jogar({ noite = 0, niveis = null, seed = 1, reacao = 0.8, erro = 0, estilo = 'normal' }) {
  const rng = semente(seed), eventos = [];
  const p = new Partida({ noite, niveis, rng, emitir: (t, d) => eventos.push([p?.t ?? 0, t, d]) });
  const e = entradaVazia();
  const dt = 1 / 30;
  let tForca = 0, tMal = 0, tPed = 0, percebido = {}, pc = 0, minBat = 100;
  const giro = 4.2 * dt; // velocidade de giro humana (rad/s)
  while (!p.fim && p.t < 600) {
    e.porta = false; e.mexeu = 0; e.gaveta = false; e.banir = false; const q = p.pedido;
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
    let alvo = null, mexer = true, olha = null;
    e.olhos = false; e.lanterna = false;
    if (b.entregador.forcando > 0) { tForca = (tForca || 0) + dt; } else tForca = 0;
    if (p.maldita) tMal += dt; else tMal = 0; if (q) tPed += dt; else tPed = 0;
    if (ve('lag')) { mexer = false; }
    else if (ve('moderadora')) { e.olhos = true; }
    else if (ve('entregador') && !p.portaFechada) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else if (p.portaFechada && tForca > reacao) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else if (ve('lurker')) { e.modo = 'quarto'; alvo = ESCONDERIJOS[b.lurker.esc].pos; }
    else if (estilo !== 'semPc' && p.maldita && tMal > reacao + 0.8) { e.modo = 'pc'; e.live = -1; e.banir = tMal > reacao + 1.6; }
    else if (q && !(estilo === 'semPc' && q.id === 'live') && tPed > reacao + 1 && ['janela', 'armario', 'costas', 'gaveta', 'olhos', 'live', 'porta'].includes(q.id) && !ativo.entregador) {
      if (q.id === 'olhos') e.olhos = true; else if (q.id === 'live') { e.modo = 'pc'; e.live = q.live; } else { e.modo = 'quarto'; alvo = { janela: JANELA_POS, armario: ARMARIO_POS, costas: PORTA_POS, porta: PORTA_POS, gaveta: GAVETA_POS }[q.id]; olha = q.id; }
    }
    else if (p.portaFechada && !ativo.entregador) { e.modo = 'quarto'; alvo = PORTA_POS; }
    else {
      // alterna entre vigiar as lives e descansar a bateria
      pc -= dt; if (estilo === 'semPc') { e.modo = 'quarto'; e.live = -1; pc = 9; }
      if (pc <= 0) { e.modo = e.modo === 'pc' ? 'quarto' : 'pc'; pc = e.modo === 'pc' ? 6 + rng() * 5 : 3 + rng() * 3; e.live = e.modo === 'pc' ? Math.floor(rng() * 4) : -1; e.mexeu += 0.2; }
    }
    if (mexer && alvo) {
      const dy = difAng(yawPara(alvo), e.yaw), dp = pitchPara(alvo) - e.pitch;
      e.yaw += Math.sign(dy) * Math.min(Math.abs(dy), giro); e.pitch += Math.sign(dp) * Math.min(Math.abs(dp), giro);
      e.mexeu += 0.3;
      if (Math.abs(dy) < 0.15) {
        if (olha === 'costas') { /* só olha */ } else if (olha === 'porta') e.porta = !p.portaFechada; else if (olha === 'gaveta') e.gaveta = Math.abs(dp) < 0.2; else if (alvo === PORTA_POS) e.porta = true; else e.lanterna = true;
      }
    }
    p.passo(dt, e);
    minBat = Math.min(minBat, p.bateria);
  }
  return { p, eventos, minBat };
}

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
test('sair do PC por pouco tempo não esvazia a live', () => { const p = new Partida({ noite: 2, niveis: { entregador: 0, lurker: 0, moderadora: 0, lag: 0 } }), e = entradaVazia(); p.proxPedido = 1e9; /* pedido ignorado também tira viewers */ for (let k = 0; k < 8; k++) { e.modo = 'quarto'; for (let i = 0; i < 15 * 30; i++) p.passo(1 / 30, e); e.modo = 'pc'; for (let i = 0; i < 5 * 30; i++) p.passo(1 / 30, e); } assert.equal(p.fim, null); assert.ok(p.publico > 0.9, String(p.publico)); });

test('BANIR responde mesmo com a Moderadora no quarto', () => {
  const p = new Partida({ noite: 3, rng: semente(4) }), e = entradaVazia(); for (const id of IDS) p.bichos[id].prox = 1e9; Object.assign(p.bichos.moderadora, { local: LOCAL.QUARTO, fase: 'aviso', t: 0, dur: 9 });
  p.maldita = { id: 'lurker', t: 1, dur: 8 }; p.passo(1 / 60, { ...e, modo: 'pc' }); assert.equal(p.maldita.t, 1, 'o relógio da mensagem espera'); p.passo(1 / 60, { ...e, modo: 'pc', banir: true }); assert.equal(p.maldita, null); assert.equal(p.subs, 1);
});
