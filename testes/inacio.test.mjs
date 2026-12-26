// Luiz Inácio, persiana e modo personalizado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida, entradaVazia, IDS } from '../src/logica.js';
import { NOITES, PRAZO, ANUNCIO, FALAS_LI, niveisPers } from '../src/regras.js';
import { semente, jogar, calma, anda } from './robo.mjs';

// ---------- Luiz Inácio ----------
const LI = (noite = 2, seed = 5) => { const ev = [], p = new Partida({ noite, rng: semente(seed), emitir: (t, d) => ev.push([t, d]) }); p.proxPorta = p.proxPedido = p.proxMaldita = p.proxRonda = p.proxPerigo = p.proxBug = p.proxDonate = 1e9; for (const id of IDS) p.bichos[id].prox = 1e9; p.visitas = [0]; p.passo(1 / 60, entradaVazia()); return { p, ev, tem: (n) => ev.filter(([t]) => t === n).map(([, d]) => d) }; };
const fecha = (p, menos = '') => { p.escuro = menos !== 'luz'; p.janelaFechada = menos !== 'janela'; p.portaFechada = menos !== 'porta'; return { ...entradaVazia(), olhos: menos !== 'olhos' }; };
test('Luiz Inácio: raro na noite 1, bem presente na noite 5', () => {
  const N = 1500, m = NOITES.map((_, noite) => { let s = 0; for (let i = 1; i <= N; i++) s += new Partida({ noite, rng: semente(i * 31) }).visitas.length; return s / N; }); console.log('visitas por noite:', m.map((x) => x.toFixed(2)).join(' '));
  for (let i = 1; i < m.length; i++) assert.ok(m[i] > m[i - 1] * 1.2, m.join(' ')); assert.ok(m[0] > 0.06 && m[0] < 0.2, 'noite 1'); assert.ok(m[4] > 3, 'noite 5');
  for (let i = 1; i < 200; i++) { const v = new Partida({ noite: 4, rng: semente(i) }).visitas; for (let k = 0; k < v.length; k++) assert.ok(v[k] > 40 && v[k] < 285 && (!k || v[k] - v[k - 1] > 12), v.join(' ')); }
});
test('Luiz Inácio: só quem fecha as quatro coisas sobrevive', () => {
  for (const menos of ['', 'luz', 'janela', 'porta', 'olhos']) { const { p, tem } = LI(); assert.deepEqual(tem('inacioVem')[0], { dur: ANUNCIO + PRAZO, prazo: PRAZO }); const e = fecha(p, menos); anda(p, 28, e); if (menos) assert.equal(p.fim?.por, 'inacio', menos); else { assert.equal(p.fim, null); assert.equal(tem('saiu')[0].id, 'inacio'); } }
  const { p } = LI(); const e = fecha(p); anda(p, ANUNCIO + PRAZO + 1.5, e); assert.equal(p.visita.fase, 'perto'); anda(p, 0.9, { ...e, olhos: false }); assert.equal(p.fim?.por, 'inacio', 'abrir antes da hora mata');
  const q = LI().p; anda(q, ANUNCIO + PRAZO + 0.4, entradaVazia()); assert.equal(q.fim, null); anda(q, 6, fecha(q)); assert.equal(q.fim, null, 'terminar um tiquinho atrasado ainda salva');
});
test('Luiz Inácio: dá para fechar tudo a tempo, e quem demora não consegue', () => {
  const corre = (reacao, noite) => { let v = 0; for (let s = 1; s <= 40; s++) { const { p } = LI(noite, s), e = entradaVazia(); e.modo = 'pc'; e.live = 1; let t = 0, yaw = 0; while (p.visita && !p.fim) { t += 1 / 60; Object.assign(e, { apagar: false, janela: false, porta: false }); if (t > reacao) { if (!p.escuro) e.apagar = true; e.modo = 'quarto'; e.live = -1; const alvo = !p.janelaFechada ? -1.7 : !p.portaFechada ? -3.35 : null; if (alvo !== null) { yaw = Math.max(alvo, yaw - 4.2 / 60); if (yaw <= alvo + 0.3) { if (!p.janelaFechada) e.janela = true; else e.porta = true; } } else e.olhos = true; e.yaw = yaw; } p.passo(1 / 60, e); } if (!p.fim) v++; } return v / 40; };
  for (const noite of [0, 4]) { assert.equal(corre(1.2, noite), 1, 'reação normal'); assert.equal(corre(2.6, noite), 1, 'reação lenta'); assert.equal(corre(5.6, noite), 0, 'quem ignora o aviso'); }
});
test('Luiz Inácio: a visita dura enquanto ele fala, e da noite 3 em diante ele finge que parou', () => {
  const pausas = [0, 2, 4].map((noite) => { let maior = 0; for (let s = 1; s < 120; s++) { const { p, tem } = LI(noite, s); anda(p, ANUNCIO + PRAZO + 0.1, fecha(p)); const { falas, dur } = tem('inacioPerto')[0]; assert.ok(falas.length >= 2); let fim = 0; for (const [som, t] of falas) { assert.ok(FALAS_LI[som] > 1 && t >= fim, som); if (fim) maior = Math.max(maior, t - fim); fim = t + FALAS_LI[som]; } assert.ok(dur > fim && dur < fim + 0.5 && dur < 19, String(dur)); } return maior; }); assert.ok(pausas[0] < 1 && pausas[1] > 1.4 && pausas[2] > 1.4, pausas.join(' '));
});
test('Luiz Inácio: nunca junto com outro bicho, e espera a vez', () => {
  for (let s = 1; s <= 40; s++) for (const noite of [3, 5]) { const { eventos } = jogar({ noite, reacao: 0.75, seed: s * 17 }); let dentro = false; for (const [, t, d] of eventos) { if (t === 'inacioVem') dentro = true; else if (t === 'saiu' && d.id === 'inacio') dentro = false; else if (dentro) assert.ok(!['entregadorVem', 'entrou', 'rondaVem', 'forcou'].includes(t), t); } }
});
test('persiana: fecha e abre com E, e sobe sozinha se ficar fechada', () => {
  const { p, tem } = calma(); p.passo(1 / 60, { ...entradaVazia(), janela: true }); assert.ok(p.janelaFechada); p.passo(1 / 60, { ...entradaVazia(), janela: true }); assert.ok(!p.janelaFechada); p.passo(1 / 60, { ...entradaVazia(), janela: true }); anda(p, 14, entradaVazia()); assert.ok(!p.janelaFechada); assert.ok(tem('janela').at(-1).sozinha);
});
test('modo personalizado: a dificuldade é a da noite e só vem quem foi escolhido', () => {
  for (const dif of [0, 1, 2, 3, 4]) { const p = new Partida({ noite: dif, niveis: niveisPers(dif, ['lag', 'inacio']), rng: semente(dif + 1) }); assert.equal(p.meta, NOITES[dif].meta); p.hora = 5; assert.ok(p.nivel('lag') >= 4 && p.nivel('inacio') > 0); for (const id of ['entregador', 'lurker', 'moderadora', 'sindico']) assert.equal(p.nivel(id), 0, id); }
  for (let s = 1; s < 60; s++) { assert.ok(new Partida({ noite: 0, niveis: niveisPers(0, ['inacio']), rng: semente(s) }).visitas.length >= 1, 'quem escolhe ele, enfrenta ele'); assert.equal(new Partida({ noite: 4, niveis: niveisPers(4, ['lag']), rng: semente(s) }).visitas.length, 0); }
  const so = (ids) => { const vistos = new Set(); for (let s = 1; s <= 6; s++) for (const [, t, d] of jogar({ noite: 2, niveis: niveisPers(2, ids), reacao: 0.75, seed: s }).eventos) { if (t === 'moveu' || t === 'entrou') vistos.add(d.id); if (t === 'rondaVem') vistos.add('sindico'); if (t === 'inacioVem') vistos.add('inacio'); } return [...vistos].sort().join(); }; assert.equal(so(['lurker', 'inacio']), 'inacio,lurker'); assert.equal(so(['sindico']), 'sindico');
});
