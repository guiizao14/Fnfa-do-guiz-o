// Gera dados/modelos.bin (personagens) e .cache/enfeites.json (usados pelos cômodos).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import { esculpir } from './sdf.mjs';
import { PERSONAGENS, ENFEITES } from './criaturas.mjs';

if (!isMainThread) {
  const cache = {};
  parentPort.on('message', ({ i, tipo, quem, k }) => {
    const p = tipo === 'enfeite' ? ENFEITES[quem] : (cache[quem] ??= PERSONAGENS[quem]())[k];
    // malha mais leve: o detalhe fino fica na normal, não no número de triângulos
    const leve = tipo === 'enfeite' ? 1 : /cabeca|mandibula/.test(p.nome) ? 1.45 : 1.8;
    parentPort.postMessage({ i, m: esculpir({ ...p, passo: p.passo * leve }) });
  });
} else {
  const t0 = Date.now(), filtro = process.argv[2];
  const tarefas = [];
  for (const quem of Object.keys(ENFEITES)) tarefas.push({ tipo: 'enfeite', quem });
  for (const [quem, fn] of Object.entries(PERSONAGENS)) fn().forEach((p, k) => tarefas.push({ tipo: 'parte', quem, k, nome: p.nome, pai: p.pai || null, em: p.em }));
  let prox = 0; const res = [];
  await Promise.all(Array.from({ length: Math.min(os.cpus().length, 10) }, () => new Promise((ok, erro) => {
    const w = new Worker(new URL(import.meta.url)); w.on('error', erro);
    const manda = () => { if (prox >= tarefas.length) { w.terminate(); ok(); return; } const i = prox++, t = tarefas[i]; w.postMessage({ i, tipo: t.tipo, quem: t.quem, k: t.k }); };
    w.on('message', ({ i, m }) => { res[i] = m; manda(); }); manda();
  })));

  mkdirSync('.cache', { recursive: true });
  const enf = {}; const cab = {}; const blocos = []; let off = 0;
  const poe = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), o = off; blocos.push(b); off += b.length; const r = (4 - (off % 4)) % 4; if (r) { blocos.push(Buffer.alloc(r)); off += r; } return o; };
  tarefas.forEach((t, i) => {
    const m = res[i], n = m.pos.length / 3;
    if (t.tipo === 'enfeite') { enf[t.quem] = { pos: Array.from(m.pos, (v) => +v.toFixed(5)), nor: Array.from(m.nor, (v) => +v.toFixed(3)), cor: Array.from(m.cor, (v) => +v.toFixed(3)), idx: Array.from(m.idx) }; return; }
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let v = 0; v < n; v++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.pos[v * 3 + a]); mx[a] = Math.max(mx[a], m.pos[v * 3 + a]); }
    const c = [0, 1, 2].map((a) => (mn[a] + mx[a]) / 2), esc = Math.max(...[0, 1, 2].map((a) => (mx[a] - mn[a]) / 2)) * 1.0001;
    const P = new Int16Array(n * 4), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4);
    for (let v = 0; v < n; v++) {
      for (let a = 0; a < 3; a++) { P[v * 4 + a] = Math.round(((m.pos[v * 3 + a] - c[a]) / esc) * 32767); N[v * 4 + a] = Math.round(m.nor[v * 3 + a] * 127); C[v * 4 + a] = Math.round(Math.min(1, Math.max(0, m.cor[v * 3 + a])) * 255); }
      C[v * 4 + 3] = Math.round(m.mat[v * 4 + 3] * 255); M[v * 4] = m.mat[v * 4]; M[v * 4 + 1] = Math.round(m.mat[v * 4 + 1] * 255); M[v * 4 + 2] = m.mat[v * 4 + 2];
    }
    const I = n < 65536 ? Uint16Array.from(m.idx) : m.idx;
    (cab[t.quem] ??= []).push({ nome: t.nome, pai: t.pai, em: t.em, c, esc, n, ni: I.length, i32: n >= 65536, P: poe(P), N: poe(N), C: poe(C), M: poe(M), I: poe(I) });
  });
  writeFileSync('.cache/enfeites.json', JSON.stringify(enf));
  const j = Buffer.from(JSON.stringify(cab)); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); const pad = Buffer.alloc((4 - ((4 + j.length) % 4)) % 4);
  writeFileSync('dados/modelos.bin', Buffer.concat([h, j, pad, ...blocos]));
  for (const [q, ps] of Object.entries(cab)) console.log(q.padEnd(11), ps.reduce((a, p) => a + p.n, 0), 'vértices', ps.reduce((a, p) => a + p.ni / 3, 0), 'triângulos');
  console.log('modelos.bin', (off / 1e6).toFixed(2), 'MB em', ((Date.now() - t0) / 1000).toFixed(1), 's', filtro || '');
}
