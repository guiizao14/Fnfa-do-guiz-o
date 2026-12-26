// Robôs jogam centenas de noites para medir a dificuldade.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida, entradaVazia } from '../src/logica.js';
import { NOITES } from '../src/regras.js';
import { semente, jogar, HUMANO, taxa } from './robo.mjs';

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
test('nunca usar o PC esvazia a live e perde', () => { for (let n = 0; n < NOITES.length; n++) { let v = 0, vazia = 0; for (let s = 1; s <= 25; s++) { const { p } = jogar({ noite: n, seed: s * 131, reacao: 0.5, estilo: 'semPc' }); if (p.fim.tipo === 'vitoria') v++; if (p.fim.motivo === 'vazia') vazia++; } assert.equal(v, 0, `noite ${n + 1}: ${v} vitórias sem PC`); assert.ok(vazia > 0); } });
test('na noite 1 quase ninguém perde por falta de bateria', () => { for (const estilo of ['normal', 'semCabo']) { const { m, taxa: v } = taxa({ noite: 0, reacao: 1.6, erro: 0.06, estilo }, 100); console.log('noite 1,', estilo + ':', v, JSON.stringify(m)); assert.ok((m.apagao || 0) <= 5, estilo + ' ' + JSON.stringify(m)); } });
test('quem nunca apaga a luz não vence noite nenhuma', () => { for (let n = 0; n < NOITES.length; n++) assert.ok(taxa({ noite: n, estilo: 'claro', reacao: 0.6 }, 25).taxa <= 0.05, `noite ${n + 1}`); });
test('sair espantando tudo o que aparece nas lives não deixa o jogo fácil', () => { const N = 60, r = [3, 5].map((noite) => taxa({ noite, ...HUMANO, estilo: 'cacador' }, N).taxa); console.log('caçador:', r.join(' ')); assert.ok(r[0] > 0.55 && r[0] < 0.95 && r[1] < 0.3, r.join(' ')); });
test('ignorar os outros streamers custa vitórias nas noites difíceis', () => { const media = (estilo) => [3, 4].reduce((a, noite) => a + taxa({ noite, ...HUMANO, estilo }, 130).taxa / 2, 0), bom = media('normal'), mau = media('egoista'); console.log('cuida dos outros:', bom.toFixed(2), '· ignora:', mau.toFixed(2)); assert.ok(bom - mau > 0.08, `${bom} contra ${mau}`); });
test('com o cabo ninguém que joga direito perde por bateria, e as noites continuam difíceis', () => { const r = NOITES.map((_, noite) => taxa({ noite, ...HUMANO }, 60)); console.log('humano :', r.map((x) => x.taxa.toFixed(2)).join(' ')); assert.ok(r.every((x) => (x.m.apagao || 0) <= 2), JSON.stringify(r.map((x) => x.m))); assert.ok(r[0].taxa > 0.65 && r[4].taxa < 0.75 && r[5].taxa < 0.3); });
