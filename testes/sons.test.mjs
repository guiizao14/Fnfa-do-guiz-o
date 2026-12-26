import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ler = (p) => readFileSync(new URL('../' + p, import.meta.url)), b = ler('dados/sons.bin'), n = b.readUInt32LE(0), { folga, lista } = JSON.parse(b.subarray(4, 4 + n)), tem = new Set(lista.map((q) => q.n)), main = ler('src/main.js').toString();
test('todo som pedido pelo jogo existe no pacote', () => {
  const pedidos = new Set([...main.matchAll(/tocar\((?:[^()'`]*\? )?'([a-zA-Z0-9_]+)'(?: : '([a-zA-Z0-9_]+)')?( \+)?/g)].flatMap((m) => (m[3] ? [] : [m[1], m[2]].filter(Boolean)))); for (const s of ['bota0', 'bota1', 'bota2', 'bota3', 'sacola0', 'sacola1', 'glitch0', 'glitch1', 'glitch2', 'manequim0', 'manequim1', 'manequim2', 'susto_entregador', 'susto_lurker', 'susto_moderadora', 'susto_lag', 'estalo', 'armario', 'cano', 'vento', 'elevador', 'moto']) pedidos.add(s);
  assert.deepEqual([...pedidos].filter((s) => !tem.has(s)), []); assert.ok(pedidos.size > 45, String(pedidos.size)); assert.deepEqual([...tem].filter((s) => !pedidos.has(s)), [], 'som gravado e nunca usado');
});
test('o que toca em laço foi gravado como laço', () => { for (const m of main.matchAll(/tocar\('([a-zA-Z0-9_]+)', \{[^}]*loop: true/g)) { const q = lista.find((x) => x.n === m[1]); if (m[1] !== 'zumbido') assert.ok(q.laco > 0, m[1]); } assert.ok(folga > 0.05); });
test('nenhum bicho fala: nada de voz do sistema', () => { for (const f of ['src/main.js', 'src/audio.js', 'src/pc.js']) assert.doesNotMatch(ler(f).toString(), /speechSynthesis|Utterance|\.falar\(/); });
