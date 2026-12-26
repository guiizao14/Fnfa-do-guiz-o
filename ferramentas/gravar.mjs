// Gera todos os sons em paralelo, acerta o volume, passa para MP3 (precisa do ffmpeg) e junta em dados/sons.bin.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { EFEITOS } from './efeitos.mjs';
import { MUSICAS } from './musica.mjs';
import { SR } from './sintese.mjs';
const FOLGA = 0.1; // sobra dos dois lados do laço: o MP3 pode atrasar uns milésimos e mesmo assim não há emenda
const ALVO = { terror1: 0.12, terror2: 0.14, donateSusto: 0.52, vultoSting: 0.26, sub: 0.12, pedido: 0.11, falhou: 0.14, maldita: 0.2, celular: 0.15, passosTeto: 0.17, arranha: 0.15, batidaJanela: 0.18, quedaLonge: 0.17, rangido0: 0.17, rangido1: 0.18, rangido2: 0.15, bafo: 0.14, musicaMenu: 0.1, musicaNoite: 0.085, tensao: 0.13, amanhecer: 0.12, morte: 0.15, caixinha: 0.13, ventoinha: 0.1, ventilador: 0.1, canto: 0.15, capacete: 0.12, respira: 0.11, vestido: 0.09, unhas: 0.1, lagado: 0.12, estatica: 0.08, falaVovo: 0.11, falaMari: 0.1, sacola0: 0.13, sacola1: 0.13, mouse: 0.07, clique: 0.12, hora: 0.09, bipe: 0.13, zumbido: 0.11, donate: 0.14, donateMau: 0.17, sininho: 0.13, dentes: 0.17, estalo: 0.13, cano: 0.13, vento: 0.12, elevador: 0.1, coracao: 0.24, reconectou: 0.12, glitch0: 0.17, glitch1: 0.17, glitch2: 0.17, moto: 0.2, portaLonge: 0.2, porrada: 0.33, portaFecha: 0.32, portaArromba: 0.36, guincho: 0.28, apagao: 0.32, susto_entregador: 0.4, susto_lurker: 0.36, susto_moderadora: 0.36, susto_lag: 0.36, sustinho: 0.28 };
// As 13 donates comuns são lidas por uma voz gerada no ElevenLabs: ferramentas/vozes/voz0.mp3 a voz12.mp3, na ordem de DON (src/falas.js).
const VOZES = fileURLToPath(new URL('./vozes/', import.meta.url));
const abreVoz = (nome) => { const f = spawnSync('ffmpeg', ['-v', 'error', '-i', join(VOZES, nome + '.mp3'), '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-'], { maxBuffer: 1e9 }); if (f.status) throw new Error(nome + ': ' + (f.stderr || f.error)); return { b: new Float32Array(new Uint8Array(f.stdout).buffer) }; };
if (!isMainThread) {
  parentPort.on('message', (nome) => {
    const voz = /^(voz|corte)\d+$/.test(nome), r = voz ? abreVoz(nome) : (EFEITOS[nome] || MUSICAS[nome])(), c = r.par || [r.b], n = c[0].length, jan = Math.round((r.laco || MUSICAS[nome] ? 3 : voz ? 0.4 : 0.08) * SR), pas = Math.round(jan / 4); let alto = 1e-9;
    for (let i = 0; i < Math.max(1, n - jan / 2); i += pas) { let e = 0; const f = Math.min(n, i + jan); for (const x of c) for (let k = i; k < f; k++) e += x[k] * x[k]; alto = Math.max(alto, e / c.length / jan); }
    const g = (ALVO[nome] ?? 0.22) / Math.sqrt(alto), teto = 0.94, joelho = 0.62, lim = (x) => { const a = Math.abs(x); return a < joelho ? x : Math.sign(x) * (joelho + (teto - joelho) * Math.tanh((a - joelho) / (teto - joelho))); };
    const s = r.laco ? Math.round(FOLGA * SR) : 0, d = Buffer.alloc((n + 2 * s) * c.length * 2); let pico = 0, corta = 0; for (let i = 0; i < n + 2 * s; i++) c.forEach((x, k) => { const q = x[(i - s + n) % n] * g, v = lim(q); if (!(v === v)) throw new Error('NaN em ' + nome); if (Math.abs(q) > joelho) corta++; pico = Math.max(pico, Math.abs(v)); d.writeInt16LE(Math.round(v * 32767), (i * c.length + k) * 2); });
    const mus = !!MUSICAS[nome] && c.length === 2, arq = join(workerData, nome + '.mp3'), f = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', String(SR), '-ac', String(c.length), '-i', '-', '-c:a', 'libmp3lame', '-map_metadata', '-1', ...(mus ? ['-ar', '32000', '-q:a', '4'] : voz ? ['-ar', '32000', '-q:a', '5'] : ['-q:a', c.length === 2 ? '3' : '4']), arq], { input: d, maxBuffer: 1e9 }); if (f.status) throw new Error(nome + ': ' + (f.stderr || f.error)); parentPort.postMessage({ nome, dur: n / SR, laco: !!r.laco, canais: c.length, pico, corta: corta / n });
  });
} else {
  const raiz = fileURLToPath(new URL('../', import.meta.url)), tmp = join(raiz, '.cache', 'sons'), so = process.argv.slice(2), t0 = Date.now(); mkdirSync(tmp, { recursive: true }); const fila = [...Object.keys(MUSICAS), ...Object.keys(EFEITOS), ...readdirSync(VOZES).filter((a) => a.endsWith('.mp3')).map((a) => a.slice(0, -4))], feitos = {};
  await new Promise((ok, no) => { let vivos = 0; for (let i = 0; i < Math.max(2, availableParallelism() - 3); i++) { const w = new Worker(fileURLToPath(import.meta.url), { workerData: tmp }); vivos++; const prox = () => { const n = fila.shift(); if (n) w.postMessage(n); else { w.terminate(); if (!--vivos) ok(); } }; w.on('message', (m) => { feitos[m.nome] = m; prox(); }); w.on('error', no); prox(); } });
  const lista = [], partes = []; let em = 0; for (const n of Object.keys(feitos).sort()) { const b = readFileSync(join(tmp, n + '.mp3')), f = feitos[n]; lista.push({ n, em, tam: b.length, ...(f.laco ? { laco: +f.dur.toFixed(6) } : {}), ...(MUSICAS[n] && f.canais === 2 ? { mus: 1 } : {}) }); partes.push(b); em += b.length; if (so.includes('-v')) console.log(n.padEnd(18), f.dur.toFixed(2).padStart(6) + ' s', String(Math.round(b.length / 1024)).padStart(5) + ' kB', 'pico', f.pico.toFixed(2), f.corta > 0.02 ? 'limitado ' + (f.corta * 100).toFixed(0) + '%' : ''); }
  const cab = Buffer.from(JSON.stringify({ folga: FOLGA, lista })), tam = Buffer.alloc(4); tam.writeUInt32LE(cab.length); writeFileSync(join(raiz, 'dados', 'sons.bin'), Buffer.concat([tam, cab, ...partes])); if (!so.includes('-g')) rmSync(tmp, { recursive: true }); console.log(`sons.bin ${(em / 1e6).toFixed(2)} MB, ${lista.length} sons, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
