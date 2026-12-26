// Servidor local. "/" remonta o código a cada recarga; "/index.html" é o jogo pronto.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = fileURLToPath(new URL('../', import.meta.url)), porta = +(process.env.PORT || process.argv[2] || 5180), TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); r.setHeader('Cache-Control', 'no-store');
    if (u === '/') { const [h, c] = await Promise.all(['src/index.html', 'src/estilo.css'].map((p) => readFile(join(raiz, p), 'utf8'))); r.setHeader('Content-Type', TIPO['.html']); return r.end(h.replace('/*CSS*/', () => c).replace('<!--DADOS-->', '').replace('<script type="module">/*JS*/</script>', '<script type="module" src="/pacote.js"></script>')); }
    if (u === '/pacote.js') { const o = await build({ entryPoints: [join(raiz, 'src/main.js')], bundle: true, format: 'esm', write: false, sourcemap: 'inline', target: 'es2022' }); r.setHeader('Content-Type', TIPO['.js']); return r.end(o.outputFiles[0].text); }
    const f = normalize(join(raiz, u)); if (!f.startsWith(raiz.endsWith(sep) ? raiz : raiz + sep)) { r.statusCode = 403; return r.end(); }
    const d = await readFile(f); r.setHeader('Content-Type', TIPO[extname(f)] || 'application/octet-stream'); r.end(d);
  } catch (e) { r.statusCode = e.code === 'ENOENT' ? 404 : 500; r.end(String(e.message)); }
}).listen(porta, '127.0.0.1', () => console.log('http://localhost:' + porta));
