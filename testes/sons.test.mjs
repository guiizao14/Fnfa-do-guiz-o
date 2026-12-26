import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORTES, N_DONATES, donateComum, donateBicho, real, comum, risada } from '../src/falas.js';
import { CHAT_REAL, COMUNS } from '../src/reais.js';
import { FALAS_LI, ROTEIROS_LI, N_AVISOS_LI } from '../src/regras.js';
const ler = (p) => readFileSync(new URL('../' + p, import.meta.url)), b = ler('dados/sons.bin'), n = b.readUInt32LE(0), { folga, lista } = JSON.parse(b.subarray(4, 4 + n)), tem = new Set(lista.map((q) => q.n)), main = ler('src/main.js').toString();
test('todo som pedido pelo jogo existe no pacote', () => {
  const pedidos = new Set([...main.matchAll(/tocar\((?:[^()'`]*\? )?'([a-zA-Z0-9_]+)'(?: : '([a-zA-Z0-9_]+)')?( \+)?/g)].flatMap((m) => (m[3] ? [] : [m[1], m[2]].filter(Boolean)))); for (const s of ['bota0', 'bota1', 'bota2', 'bota3', 'sacola0', 'sacola1', 'glitch0', 'glitch1', 'glitch2', 'manequim0', 'manequim1', 'manequim2', 'susto_entregador', 'susto_lurker', 'susto_moderadora', 'susto_lag', 'susto_sindico', 'liAviso1', 'liAviso2', ...Object.keys(FALAS_LI), 'chaves0', 'chaves1', 'chinelo0', 'chinelo1', 'estalo', 'armario', 'cano', 'vento', 'elevador', 'moto', 'arranha', 'batidaJanela', 'passosTeto', 'quedaLonge', 'rangido2']) pedidos.add(s); for (let i = 0; i < CORTES.length; i++) pedidos.add('corte' + i); for (let i = 0; i < N_DONATES; i++) pedidos.add('voz' + i);
  assert.deepEqual([...pedidos].filter((s) => !tem.has(s)), []); assert.ok(pedidos.size > 45, String(pedidos.size)); assert.deepEqual([...tem].filter((s) => !pedidos.has(s)), [], 'som gravado e nunca usado');
});
test('o que toca em laço foi gravado como laço', () => { for (const m of main.matchAll(/tocar\('([a-zA-Z0-9_]+)', \{[^}]*loop: true/g)) { const q = lista.find((x) => x.n === m[1]); if (m[1] !== 'zumbido') assert.ok(q.laco > 0, m[1]); } assert.ok(folga > 0.05); });
test('Luiz Inácio: todo trecho de fala existe e é usado', () => { assert.deepEqual([...new Set(ROTEIROS_LI.flat())].sort(), Object.keys(FALAS_LI).sort()); for (let i = 1; i <= N_AVISOS_LI; i++) assert.ok(tem.has('liAviso' + i)); });
test('só o Luiz Inácio fala; nada de voz do sistema', () => { for (const f of ['src/main.js', 'src/audio.js', 'src/pc.js']) assert.doesNotMatch(ler(f).toString(), /speechSynthesis|Utterance|\.falar\(/); });
test('donate comum tem voz; donate de bicho não', () => { for (let i = 0; i < 200; i++) { const d = donateComum(); assert.ok(d.voz >= 0 && d.voz < N_DONATES); } for (const id of ['entregador', 'lurker', 'moderadora', 'lag', 'sindico']) assert.equal(donateBicho(id).voz, undefined); });
test('chat e voz de verdade: completos, sem repetir e sem palavra pesada', () => {
  const RUIM = /\b(porra|caralho|merda|fdp|puta|puto|vsf|tmnc|cu|pau|pica|viado|gay|macac\w*|nigg\w*|preto|estupr\w*|sexo|droga|maconha|suic\w*|pix|cassino|tigrinho)\b/i, Q = ['inicio', 'quarto', 'luz', 'travou', 'ignora', 'susto', 'quem', 'ela', 'pizza', 'lag', 'hora', undefined];
  for (const m of [...CHAT_REAL, ...CORTES]) { assert.ok(m.n && m.t && m.t.length <= 75, JSON.stringify(m)); assert.ok(Q.includes(m.q), m.q); assert.doesNotMatch(m.t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), RUIM, m.t); assert.doesNotMatch(m.t, /https?:|@/); }
  assert.equal(new Set(CHAT_REAL.map((m) => m.n + m.t + m.q)).size, CHAT_REAL.length); assert.equal(new Set(CORTES.map((m) => m.t)).size, CORTES.length);
  for (const c of CORTES) { assert.ok(c.d > 0.5 && c.d < 10, c.t + ' ' + c.d); if (c.r || c.rd) { assert.ok(c.r.length <= 110 && c.rd > 0.3 && c.rd < c.d - 0.2, c.t + ' => ' + c.r); assert.doesNotMatch(c.r.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), RUIM, c.r); } }
  for (const m of COMUNS) { assert.ok(m.t && m.t.length <= 24 && m.c >= 1 && m.n.length, JSON.stringify(m)); assert.doesNotMatch(m.t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), RUIM, m.t); }
  const conta = {}; let ant = ''; for (let i = 0; i < 4000; i++) { const t = comum().t.toLowerCase(); assert.notEqual(t, ant); ant = t; const k = /^k+$/.test(t) ? 'k' : t; conta[k] = (conta[k] || 0) + 1; } const [mais] = Object.entries(conta).sort((a, b) => b[1] - a[1]); assert.equal(mais[0], 'k', 'a risada é a mais mandada'); assert.ok(mais[1] < 2200, 'mas não toma o chat: ' + mais[1]); assert.ok(conta.mds > (conta.ata || 0), 'mds aparece mais que ata'); assert.match(risada().t, /^k{5,}$/i);
  const vistas = new Set(); for (let i = 0; i < 30; i++) vistas.add(real().t); assert.ok(vistas.size > 24, 'mensagens variam: ' + vistas.size); for (const q of ['luz', 'quarto', 'travou', 'ignora', 'susto', 'inicio']) assert.ok(real(q), q); assert.equal(real('nao-existe'), null);
});
