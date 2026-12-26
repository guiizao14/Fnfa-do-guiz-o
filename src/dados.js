// Pega os modelos: embutidos no index.html (jogo pronto) ou soltos na pasta dados/ (desenvolvimento).
import { decodificar } from './codec.js';
export async function carregar(nome) {
  const el = document.getElementById('d-' + nome);
  if (!el) { const r = await fetch(`dados/${nome}.bin`); if (!r.ok) throw new Error('não achei dados/' + nome); return r.arrayBuffer(); }
  const s = el.textContent.trim(); el.remove(); const u = Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const f = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip')); return decodificar(new Uint8Array(await new Response(f).arrayBuffer()));
}
export async function carregarCru(nome) { // já comprimido (MP3): só tira do texto
  const el = document.getElementById('d-' + nome); if (!el) { const r = await fetch(`dados/${nome}.bin`); if (!r.ok) throw new Error('não achei dados/' + nome); return r.arrayBuffer(); }
  const s = el.textContent.trim(); el.remove(); return (Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0))).buffer;
}
