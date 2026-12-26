// Junta tudo num único index.html na raiz: abre com dois cliques e também no GitHub Pages.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { codificar, decodificar } from '../src/codec.js';
const raiz = new URL('../', import.meta.url), ler = (p) => readFile(new URL(p, raiz));
const [js, css, html] = await Promise.all([
  build({ entryPoints: [new URL('src/main.js', raiz).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, format: 'esm', minify: true, write: false, target: 'es2022', legalComments: 'none' }).then((r) => r.outputFiles[0].text),
  ler('src/estilo.css').then(String), ler('src/index.html').then(String),
]);
let dados = '';
for (const nome of ['cena', 'modelos']) {
  const b = await ler(`dados/${nome}.bin`), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), c = codificar(ab), volta = new Uint8Array(decodificar(c));
  if (Buffer.compare(Buffer.from(volta), b) !== 0) throw new Error('codec quebrou ' + nome);
  const g = gzipSync(c, { level: 9 }); dados += `<script type="text/plain" id="d-${nome}">${g.toString('base64')}</script>\n`; console.log(nome, (b.length / 1e6).toFixed(2) + ' MB →', (g.length / 1e6).toFixed(2) + ' MB');
}
{ const b = await ler('dados/sons.bin'); dados += `<script type="text/plain" id="d-sons">${b.toString('base64')}</script>\n`; console.log('sons', (b.length / 1e6).toFixed(2) + ' MB'); }
for (const id of ['entregador', 'lurker', 'moderadora', 'lag', 'sindico']) { // fotos do "Como jogar" (npm run retratos)
  const b = await ler(`dados/retratos/${id}.jpg`).catch(() => null); if (b) dados += `<script type="text/plain" id="d-foto-${id}">${b.toString('base64')}</script>\n`; else console.log('sem foto de', id);
}
const saida = html.replace('/*CSS*/', () => css).replace('<!--DADOS-->', () => dados).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
await writeFile(new URL('index.html', raiz), saida); console.log('index.html', (saida.length / 1e6).toFixed(2) + ' MB · código', (js.length / 1e3).toFixed(0) + ' kB');
