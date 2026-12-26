// Compactação sem perda dos dados 3D: diferença entre vizinhos + planos de bytes, para o gzip render mais.
// Usado pelo build (codificar) e pelo jogo (decodificar).
const T = { P: [2, 4], N: [1, 4], C: [1, 4], M: [1, 4], U: [2, 2], G: [1, 16] };
export function segmentos(cab) {
  const s = [], add = (o, i32) => { for (const k in T) if (o[k] !== undefined) s.push([o[k], o.n, ...T[k]]); s.push([o.I, o.ni, i32 ? 4 : 2, 1]); };
  if (cab.salas) { for (const o of Object.values(cab.salas)) add(o, true); for (const o of Object.values(cab.objetos)) add(o, o.i32); } else for (const ps of Object.values(cab)) for (const o of ps) add(o, o.i32);
  return s;
}
export function abrirCab(u8) { const n = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n))), Math.ceil((4 + n) / 4) * 4]; }
const VISTA = { 1: Int8Array, 2: Int16Array, 4: Int32Array };
export function codificar(orig) {
  const src = new Uint8Array(orig), out = src.slice(), [cab, base] = abrirCab(src);
  for (const [off, n, by, comps] of segmentos(cab)) { const v = new VISTA[by](src.buffer, base + off, n * comps); let w = base + off; const d = 32 - by * 8; for (let c = 0; c < comps; c++) { let ant = 0; for (let i = 0; i < n; i++) { const x = v[i * comps + c]; let q = ((x - ant) << d) >> d; ant = x; q = (q << 1) ^ (q >> 31); for (let b = 0; b < by; b++) out[w + b * n + i] = (q >>> (8 * b)) & 255; } w += by * n; } }
  return out;
}
export function decodificar(src) {
  const out = src.slice(), [cab, base] = abrirCab(src);
  for (const [off, n, by, comps] of segmentos(cab)) { const v = new VISTA[by](out.buffer, base + off, n * comps); let w = base + off; for (let c = 0; c < comps; c++) { let ant = 0; for (let i = 0; i < n; i++) { let q = 0; for (let b = 0; b < by; b++) q |= src[w + b * n + i] << (8 * b); q = (q >>> 1) ^ -(q & 1); ant = (ant + q) | 0; v[i * comps + c] = ant; } w += by * n; } }
  return out.buffer;
}
