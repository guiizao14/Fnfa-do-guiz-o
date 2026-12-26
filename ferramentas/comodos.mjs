// Os cômodos do jogo. +X direita, +Y cima, o jogador olha para -Z (monitor).
// Emissão (em): 1 monitor/chave · 2 LED · 3 abajur/casa · 4 lua · 5 corredor
import { Malha, T, RX, RY, RZ, S, hex, rng } from './malha.mjs';
import { CAM } from '../src/camadas.js';
import { PERSIANA } from '../src/layout.js';
import { fbm, ruido } from './sdf.mjs';

const { PI, sin, cos, abs, min, max } = Math;
const L = CAM;
const placa = (i) => { const u = (i % 4) / 4, v = Math.floor(i / 4) / 4; return [u, v, u + 0.25, v + 0.25]; };
const decal = (m, o, U, V, r, mt = {}) => { m.mt({ c: [1, 1, 1], l: L.PLACAS, r: 0.6, res: 0.2, ...mt }); return m.plano(o, U, V, { uv01: r }); };

// Letras de neon: traços em uma grade 0..1
const LETRAS = {
  Z: [[[0, 1], [0.62, 1], [0, 0], [0.62, 0]]], E: [[[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.52], [0.45, 0.52]]],
  T: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]], I: [[[0.05, 1], [0.05, 0]]],
};
function neon(m, txt, x, y, z, h, r = 0.0075) {
  for (const ch of txt) { for (const tr of LETRAS[ch]) for (let i = 0; i < tr.length - 1; i++) m.tubo([tr[i], tr[i + 1]].map(([a, b]) => [x + a * h, y + b * h, z]), r, { seg: 7, sub: 3 }); x += (ch === 'I' ? 0.28 : 0.86) * h; }
  return x;
}
function livros(m, x, y, z, larg, s, prof = 0.15) {
  const R = rng(s); let q = x; const cores = [0x7a2f3a, 0x2f4a7a, 0x3a6b4a, 0x8a6a2f, 0x4a2f6b, 0x222831, 0xb0a890, 0x9a4a2a];
  while (q < x + larg - 0.03) { const w = 0.018 + R() * 0.024, h = 0.16 + R() * 0.07; m.mt({ c: cores[Math.floor(R() * 8)], l: L.LIVROS, r: 0.75, res: 0.2 }); m.caixa(q + w / 2, y, z, w * 0.94, h, prof - R() * 0.03, { r: 0.002, uv01: '+z' }); q += w; }
}
const rodape = (m, o, U, n) => { m.mt({ c: 0xe6e0d6, r: 0.5, res: 0.1 }); const h = 0.075, e = 0.014; const p = [o[0] + n[0] * e, o[1], o[2] + n[2] * e]; m.plano(p, U, [0, h, 0]); m.plano([p[0], h, p[2]], U, [-n[0] * e, 0, -n[2] * e]); };
const tomada = (m, x, y, z, ry, dois = true) => m.dentro([T(x, y, z), RY(ry)], (q) => { q.mt({ c: 0xeeeae0, r: 0.35, res: 1 }).caixa(0, 0, 0.004, 0.075, 0.118, 0.008, { base: false }); q.mt({ c: 0xcfcabc, r: 0.4, res: 1 }); if (dois) q.caixa(0, 0, 0.009, 0.026, 0.05, 0.006, { base: false }); else { q.caixa(0, 0.02, 0.008, 0.03, 0.03, 0.004, { base: false }); } });
const batente = (m, x0, x1, z, prof, h = 2.08) => { m.mt({ c: 0xd8d0c2, l: L.MADEIRA, r: 0.55, uv: 1.2, res: 0.1 }); for (const x of [x0 - 0.035, x1 + 0.035]) m.caixa(x, 0, z, 0.075, h + 0.07, prof, { r: 0.008 }); m.caixa((x0 + x1) / 2, h, z, x1 - x0 + 0.145, 0.075, prof, { r: 0.008 }); };
const pano = (m, x, z, larg, y0, y1, amp, ondas, s, dir = 'z') => m.sup((u, v) => { const a = u * larg, y = y0 + (y1 - y0) * v, ab = 1 + 0.25 * (1 - v), w = sin(u * ondas * 2 * PI + s) * amp * ab + sin(u * ondas * 4.6 * PI + s * 3) * amp * 0.3 + fbm(u * 4 + s, v * 2, s) * 0.02; return dir === 'z' ? [x + w, y, z + a] : [x + a, y, z + w]; }, Math.round(ondas * 14), 22, { uvE: [larg * 3, (y1 - y0) * 3], vira: true });

// Gaveta de cima do criado-mudo, com origem no centro da frente: desliza para -Z
export function gaveta(m) {
  m.mt({ c: 0x684830, l: L.MADEIRA, r: 0.45, uv: 1.4 }).caixa(0, -0.095, 0, 0.37, 0.19, 0.016, { r: 0.006 }); m.mt({ c: 0xb0a080, l: L.METAL, r: 0.3, m: 0.9 }).esfera(0, 0, -0.016, 0.011, { seg: 10 });
  m.mt({ c: 0x4a3322, l: L.MADEIRA, r: 0.6, uv: 1.4 }).caixa(0, -0.085, 0.16, 0.33, 0.012, 0.31); for (const s of [-1, 1]) m.caixa(s * 0.16, -0.085, 0.16, 0.012, 0.14, 0.31); m.caixa(0, -0.085, 0.31, 0.33, 0.14, 0.012);
}
// Persiana da janela, com origem no alto: o jogo estica de cima para baixo. Fica virada para +X (dentro do quarto)

export function persiana(m) {
  m.dentro([RY(PI / 2)], (q) => { const n = 26, h = PERSIANA.alt / n; for (let i = 0; i < n; i++) { q.mt({ c: i % 2 ? 0x8d8794 : 0x9a94a2, l: L.METAL, r: 0.55, uv: 1, res: 3 }); q.dentro([T(0, -(i + 0.5) * h, 0), RX(0.34)], (k) => k.caixa(0, -h * 0.56, 0, 1.3, h * 1.12, 0.004)); } q.mt({ c: 0x5a5562, l: L.METAL, r: 0.4 }).caixa(0, -PERSIANA.alt - 0.012, 0, 1.31, 0.026, 0.022, { r: 0.004 }); });
}
// Tomada do canto direito e o cabo do nobreak. São dois objetos no mesmo lugar e só um aparece por vez: solto no chão ou ligado
export function cabo(m, ligado) {
  const y = 0.42, z = -0.9, laranja = 0xf07a1c;
  m.dentro([T(2.299, y, z), RY(-PI / 2)], (q) => {
    q.mt({ c: 0xf4f0e4, r: 0.35 }).caixa(0, 0, 0.006, 0.14, 0.2, 0.012, { r: 0.005, base: false }); q.mt({ c: 0xd6d0c0, r: 0.4 }).caixa(0, -0.016, 0.012, 0.074, 0.084, 0.008, { r: 0.004, base: false });
    if (!ligado) { q.mt({ c: 0x0a0a0c, r: 0.7 }); for (const x of [-0.0125, 0.0125]) q.dentro([T(x, -0.012, 0.0205), RX(PI / 2)], (k) => k.cil(0, 0, 0, 0.0052, 0.002, { seg: 10 })); }
    q.mt({ c: ligado ? [0.12, 1, 0.4] : [1, 0.42, 0.06], em: 1 }).caixa(0, 0.062, 0.013, 0.07, 0.02, 0.006, { r: 0.003, base: false });
  });
  const chao = [[0.52, 0.07, -1.1], [0.66, 0.02, -1.02], [0.95, 0.011, -0.9], [1.25, 0.011, -1.05], [1.55, 0.011, -0.86]];
  const plugue = (q) => { q.mt({ c: 0x1c1c20, r: 0.4 }).caixa(0, -0.017, 0.02, 0.046, 0.034, 0.04, { r: 0.008 }); q.caixa(0, -0.011, 0.048, 0.026, 0.022, 0.026, { r: 0.006 }); };
  if (ligado) { m.mt({ c: laranja, r: 0.5 }).tubo([...chao, [1.85, 0.011, -0.98], [2.1, 0.03, -0.93], [2.185, 0.16, -0.905], [2.2, 0.33, -0.9], [2.215, y - 0.02, z], [2.235, y - 0.012, z]], 0.0075, { seg: 8, sub: 5 }); m.dentro([T(2.283, y - 0.012, z), RY(-PI / 2)], plugue); }
  else { m.mt({ c: laranja, r: 0.5 }).tubo([...chao, [1.78, 0.011, -0.74], [1.98, 0.011, -0.82], [1.96, 0.011, -1.0], [1.8, 0.013, -1.02], [1.76, 0.02, -0.9], [1.86, 0.024, -0.8]], 0.0075, { seg: 8, sub: 5 }); m.dentro([T(1.925, 0.026, -0.735), RY(-PI / 2 - 0.85), RX(0.12)], (q) => { plugue(q); q.mt({ c: 0xd8d0b8, l: L.METAL, r: 0.25, m: 0.9 }); for (const x of [-0.0105, 0.0105]) q.dentro([T(x, 0, 0), RX(-PI / 2)], (k) => k.cil(0, 0, 0, 0.0035, 0.02, { seg: 8 })); }); }
}
export function porta(m, w, h, cor, esp = 0.038) { // folha com 4 almofadas; dobradiça em x=0
  m.mt({ c: cor, l: L.MADEIRA, r: 0.5, uv: 1.1, res: 0.12 }).caixa(w / 2, 0.006, 0, w, h - 0.012, esp, { r: 0.005 });
  for (const s of [1, -1]) for (const [px, py, pw, ph] of [[0.27, 0.42, 0.27, 0.52], [0.73, 0.42, 0.27, 0.52], [0.27, 1.38, 0.27, 0.96], [0.73, 1.38, 0.27, 0.96]]) {
    m.caixa(px * w, py + 0.05, s * esp / 2, pw * w / 0.8, ph, 0.012, { r: 0.0058, base: false, sem: s > 0 ? '-z' : '+z' });
    m.caixa(px * w, py + 0.05, s * (esp / 2 + 0.004), pw * w / 0.8 - 0.07, ph - 0.07, 0.014, { r: 0.0065, base: false, sem: s > 0 ? '-z' : '+z' });
  }
  m.mt({ c: 0xb8b0a0, l: L.METAL, r: 0.28, m: 0.9, res: 0.2 });
  for (const s of [1, -1]) { m.caixa(w - 0.07, 1.0, s * (esp / 2 + 0.003), 0.04, 0.16, 0.007, { r: 0.003, base: false }); m.tubo([[w - 0.07, 1.02, s * esp / 2], [w - 0.07, 1.02, s * (esp / 2 + 0.045)], [w - 0.09, 1.02, s * (esp / 2 + 0.05)], [w - 0.19, 1.018, s * (esp / 2 + 0.05)]], 0.0085, { seg: 8, sub: 4 }); }
}

export function cadeira(m) { // cadeira gamer; origem no assento, encosto em +Z (atrás do jogador)
  const pt = 0x5b636b, vm = 0x49525a;
  m.mt({ c: pt, l: L.COURO, r: 0.45, uv: 3, res: 0.05 });
  m.almofada(0, -0.02, 0, 0.5, 0.12, 0.5, { amassa: 0.003 });
  for (const s of [-1, 1]) m.dentro([T(s * 0.255, 0.015, 0), RZ(s * -0.4)], (q) => q.almofada(0, 0, 0, 0.12, 0.13, 0.48, { amassa: 0.002, n: 10 }));
  m.dentro([T(0, 0.42, 0.27), RX(PI / 2 - 0.16)], (q) => {
    q.mt({ c: pt, l: L.COURO, r: 0.45, uv: 3 }).almofada(0, 0, 0, 0.44, 0.12, 0.86, { amassa: 0.003 });
    q.mt({ c: vm, l: L.COURO, r: 0.45, uv: 3 }); for (const s of [-1, 1]) { q.dentro([T(s * 0.225, 0.03, -0.06), RZ(s * 0.5)], (k) => k.almofada(0, 0, 0, 0.13, 0.11, 0.62, { amassa: 0.002, n: 10 })); q.dentro([T(s * 0.16, 0.02, -0.4)], (k) => k.almofada(0, 0, 0, 0.12, 0.09, 0.22, { amassa: 0.002, n: 8 })); }
    q.mt({ c: 0x8d969e, l: L.TECIDO, r: 0.8, uv: 4 }).almofada(0, 0.07, -0.33, 0.3, 0.08, 0.16, { amassa: 0.003, n: 10 });
  });
  m.mt({ c: 0x202024, r: 0.5, res: 0.1 });
  for (const s of [-1, 1]) { m.caixa(s * 0.33, 0.17, -0.02, 0.09, 0.03, 0.27, { r: 0.014 }); m.caixa(s * 0.33, -0.06, 0.02, 0.035, 0.24, 0.06, { r: 0.008 }); }
  m.cil(0, -0.42, 0, 0.03, 0.36); m.cil(0, -0.42, 0, 0.055, 0.12);
  for (let i = 0; i < 5; i++) m.dentro([RY((i / 5) * 2 * PI + 0.3)], (q) => { q.mt({ c: 0x1a1a1d, r: 0.45, res: 0.15 }); q.dentro([T(0, -0.42, 0.16), RX(0.14)], (k) => k.caixa(0, 0, 0, 0.05, 0.03, 0.3, { r: 0.012 })); q.dentro([T(0, -0.45, 0.3), RZ(PI / 2)], (k) => k.cil(0, -0.02, 0, 0.028, 0.04, { seg: 12 })); });
}

export function helice(m) { // pás do ventilador, eixo Z
  for (let i = 0; i < 4; i++) m.dentro([RZ((i / 4) * 2 * PI)], (q) => { q.mt({ c: 0x9fb4c8, r: 0.3, res: 1 }); q.sup((u, v) => { const r = 0.03 + v * 0.13, a = (u - 0.5) * (0.5 + 0.55 * v); return [sin(a + v * 0.35) * r, cos(a + v * 0.35) * r, (u - 0.5) * 0.045 + 0.006]; }, 6, 6); q.sup((u, v) => { const r = 0.03 + v * 0.13, a = (u - 0.5) * (0.5 + 0.55 * v); return [sin(a + v * 0.35) * r, cos(a + v * 0.35) * r, (u - 0.5) * 0.045]; }, 6, 6, { vira: true }); });
  m.mt({ c: 0xdedede, r: 0.3 }).dentro([RX(PI / 2)], (q) => q.cil(0, -0.02, 0, 0.036, 0.045));
}

export function lanterna(m) { // aponta para -Z
  m.dentro([RX(-PI / 2)], (q) => { q.mt({ c: 0x26262a, l: L.METAL, r: 0.35, m: 0.6, res: 0.2 }).torno(0, -0.09, 0, [[0, 0], [0.015, 0], [0.017, 0.004], [0.017, 0.1], [0.019, 0.104], [0.019, 0.118], [0.017, 0.122], [0.026, 0.145], [0.028, 0.15], [0.028, 0.176], [0.025, 0.178], [0.023, 0.168]], 22); q.mt({ c: 0xfff4d8, r: 0.1, em: 1 }).torno(0, 0.077, 0, [[0.024, 0], [0, 0.001]], 22); q.mt({ c: 0xc02030, r: 0.4 }).caixa(0, 0.0, 0.0175, 0.01, 0.02, 0.006, { r: 0.002 }); });
}

function planta(m, x, y, z, s, seed, zMin = -99) {
  const R = rng(seed); m.mt({ c: 0x8a4a30, l: L.REBOCO, r: 0.85, uv: 3 }).torno(x, y, z, [[0, 0], [0.09 * s, 0], [0.13 * s, 0.2 * s], [0.14 * s, 0.2 * s], [0.14 * s, 0.23 * s], [0.12 * s, 0.23 * s], [0.115 * s, 0.2 * s], [0, 0.2 * s]], 16);
  for (let i = 0; i < 15; i++) { const a = R() * 2 * PI, inc = 0.25 + R() * 0.75, c = (0.35 + R() * 0.45) * s, w = 0.045 * s; m.mt({ c: [0.1 + R() * 0.1, 0.24 + R() * 0.16, 0.1], r: 0.45 }); for (const vira of [false, true]) m.sup((u, v) => { const d = v * c, h = d * cos(inc * v), o = d * sin(inc * v * 1.2), l = (u - 0.5) * w * 2 * sin(PI * min(1, v * 0.92 + 0.08)), y2 = y + 0.2 * s + h - (abs(u - 0.5) * 0.03 - v * v * v * 0.08) * s; return [x + cos(a) * o - sin(a) * l, y2, max(zMin, z + sin(a) * o + cos(a) * l)]; }, 2, 7, { vira }); }
}
// Xadrez cinza e azul pintado nos vértices da colcha
function xadrez(m, v0) { for (let v = v0; v < m.n; v++) { const x = m.pos[v * 3], z = m.pos[v * 3 + 2], f = (q, l) => { const k = (((q / l) % 1) + 1) % 1; return k < 0.36 ? 1 : 0; }, a = f(x + 0.03, 0.25) + f(z, 0.25), g = [1, 0.5, 0.24][a]; for (let k = 0; k < 3; k++) m.cor[v * 3 + k] *= g * [0.92, 0.96, 1.08][k]; } }
function colcha(m, x0, x1, z0, z1, y, cai, cor, s = 1, l = L.TECIDO) { // cobertor amassado com queda nas laterais
  m.mt({ c: cor, l, r: 0.95, uv: 1 });
  m.sup((u, v) => { const larg = x1 - x0 + cai * 2, a = u * larg - cai, z = z0 + (z1 - z0) * v; let x = x0 + a, yy = y; const f = a < 0 ? -a : a > x1 - x0 ? a - (x1 - x0) : 0; if (f > 0) { x = a < 0 ? x0 - 0.02 - 0.02 * sin(z * 15 + s) : x1 + 0.02 + 0.02 * sin(z * 15 + s); yy = y - f; } const am = f > 0 ? 0.2 : 1; return [x, yy + am * (fbm(x * 3.2 + s, z * 3.2, s) * 0.09 + abs(fbm(x * 5 + s, z * 4, 4)) * 0.05 + 0.012), z]; }, 46, 44, { vira: true, uvE: [6, 7] });
}

export function quarto(enf) {
  const m = new Malha(), X = 2.3, Z0 = -1.5, Z1 = 3.3, H = 2.65, PAR = 0xa9ad9c;
  // piso, teto, paredes
  m.mt({ c: 0xb0855c, l: L.PISO, r: 0.36, uv: 0.75, res: 0.055 }).plano([-X, 0, Z1], [2 * X, 0, 0], [0, 0, Z0 - Z1]);
  m.mt({ c: 0xcfc9c0, l: L.REBOCO, r: 0.95, uv: 0.7, res: 0.12 }).plano([-X, H, Z0], [2 * X, 0, 0], [0, 0, Z1 - Z0]);
  const P = (o) => m.mt({ c: PAR, l: L.REBOCO, r: 0.9, uv: 0.8, res: 0.07, ...o });
  P({ res: 0.055 }).plano([-X, 0, Z0], [2 * X, 0, 0], [0, H, 0]);
  P().plano([X, 0, Z1], [1.61 - X, 0, 0], [0, H, 0]); P().plano([0.75, 0, Z1], [-X - 0.75, 0, 0], [0, H, 0]); P().plano([1.61, 2.08, Z1], [-0.86, 0, 0], [0, H - 2.08, 0]);
  P().plano([X, 0, Z0], [0, 0, Z1 - Z0], [0, H, 0]);
  const wa = -0.3, wb = 0.9, wy = 0.95, wt = 2.1; // janela na parede esquerda
  P().plano([-X, 0, Z1], [0, 0, wb - Z1], [0, H, 0]); P().plano([-X, 0, wa], [0, 0, Z0 - wa], [0, H, 0]); P().plano([-X, 0, wb], [0, 0, wa - wb], [0, wy, 0]); P().plano([-X, wt, wb], [0, 0, wa - wb], [0, H - wt, 0]);
  rodape(m, [-X, 0, Z0], [2 * X, 0, 0], [0, 0, 1]); rodape(m, [0.7, 0, Z1], [-X - 0.7, 0, 0], [0, 0, -1]); rodape(m, [X, 0, Z0], [0, 0, 4.8], [-1, 0, 0]); rodape(m, [-X, 0, Z1], [0, 0, -4.8], [1, 0, 0]);
  // janela
  m.mt({ c: 0xe2ddd2, l: L.MADEIRA, r: 0.5, res: 0.1 });
  for (const z of [wa, (wa + wb) / 2, wb]) m.caixa(-X - 0.04, wy, z, 0.07, wt - wy, 0.05); for (const y of [wy - 0.02, 1.52, wt - 0.03]) m.caixa(-X - 0.04, y, (wa + wb) / 2, 0.065, 0.045, wb - wa);
  m.caixa(-X + 0.03, wy - 0.045, (wa + wb) / 2, 0.16, 0.035, wb - wa + 0.16, { r: 0.01 });
  m.mt({ c: [1, 1, 1], l: L.JANELA, r: 0.2, em: 4, fan: 1, res: 0.4 }).plano([-X - 0.35, wy - 0.35, wb + 0.45], [0, 0, wa - wb - 0.9], [0, wt - wy + 0.7, 0], { uv01: true });
  m.mt({ c: 0x4a4048, l: L.METAL, r: 0.4, m: 0.7 }).tubo([[-X + 0.09, 2.27, -0.72], [-X + 0.09, 2.27, 1.42]], 0.011, { sub: 1 });
  m.mt({ c: 0x2c2440, l: L.TECIDO, r: 0.95, uv: 1 }); pano(m, -X + 0.1, 0.8, 0.52, 0.12, 2.26, 0.034, 6, 1.3); m.mt({ c: 0x2c2440, l: L.TECIDO, r: 0.95, uv: 1 }); pano(m, -X + 0.1, -0.68, 0.42, 0.12, 2.26, 0.03, 5, 4.1);

  // mesa
  m.mt({ c: 0x2b211d, l: L.MADEIRA, r: 0.33, uv: 1.1, res: 0.045 }).caixa(0, 0.715, -1.14, 2.24, 0.035, 0.72, { r: 0.007 });
  m.mt({ c: 0x18181b, l: L.METAL, r: 0.45, m: 0.5, res: 0.12 }); for (const x of [-1.05, 1.05]) { m.caixa(x, 0, -1.42, 0.045, 0.715, 0.045); m.caixa(x, 0, -0.86, 0.045, 0.715, 0.045); m.caixa(x, 0.62, -1.14, 0.03, 0.05, 0.54); }
  m.mt({ c: 0x232026, l: L.MADEIRA, r: 0.5, res: 0.09 }).caixa(-0.78, 0.06, -1.16, 0.4, 0.63, 0.56, { r: 0.008 }); for (let i = 0; i < 3; i++) { m.mt({ c: 0x2d2932, l: L.MADEIRA, r: 0.45, res: 0.09 }).caixa(-0.78, 0.09 + i * 0.2, -0.875, 0.37, 0.185, 0.02, { r: 0.006 }); m.mt({ c: 0x8a8580, l: L.METAL, r: 0.3, m: 0.9 }).caixa(-0.78, 0.17 + i * 0.2, -0.858, 0.12, 0.012, 0.014, { r: 0.004 }); }
  // monitor (a tela em si é desenhada pelo jogo)
  m.mt({ c: 0x111114, r: 0.4, res: 0.09 }).caixa(0, 1.14, -1.142, 0.955, 0.553, 0.036, { r: 0.009, base: false }); m.caixa(0, 1.12, -1.18, 0.5, 0.3, 0.06, { r: 0.02, base: false }); m.caixa(0, 0.77, -1.2, 0.07, 0.3, 0.035, { r: 0.01 }); m.caixa(0, 0.752, -1.16, 0.3, 0.014, 0.21, { r: 0.006 });
  m.mt({ c: 0x111114, r: 0.35 }).caixa(0, 1.447, -1.13, 0.085, 0.03, 0.03, { r: 0.012, base: false }); m.mt({ c: 0x050508, r: 0.05 }).dentro([T(0, 1.447, -1.114), RX(PI / 2)], (q) => q.cil(0, 0, 0, 0.0095, 0.005, { seg: 14 })); m.mt({ c: [1, 0.1, 0.1], em: 1 }).esfera(0.028, 1.447, -1.114, 0.0022, { seg: 6 });
  decal(m, [-0.47, 0.79, -1.1225], [0.075, 0.006, 0], [-0.006, 0.075, 0.004], placa(13)); decal(m, [0.392, 0.785, -1.1225], [0.075, -0.004, 0], [0.004, 0.075, 0.004], placa(14));
  // periféricos
  m.mt({ c: 0x241a38, l: L.TECIDO, r: 0.9, uv: 5, res: 0.05 }).caixa(0.06, 0.7505, -0.945, 0.92, 0.004, 0.32, { r: 0.0019 });
  m.mt({ c: 0xffffff, l: L.TECLADO, r: 0.5, res: 0.06 }).dentro([T(-0.08, 0.756, -0.93), RX(0.05)], (q) => q.caixa(0, 0, 0, 0.385, 0.026, 0.142, { r: 0.005, uv01: '+y' }));
  m.mt({ c: 0x17171a, r: 0.35 }).dentro([T(0.31, 0.757, -0.93), S(1, 0.62, 1.75)], (q) => q.esfera(0, 0.018, 0, 0.033, { seg: 20 })); m.mt({ c: [0.7, 0.4, 1], em: 2 }).caixa(0.31, 0.782, -0.955, 0.0035, 0.004, 0.022, { r: 0.0015 });
  // microfone com braço
  m.mt({ c: 0x1b1b1f, l: L.METAL, r: 0.4, m: 0.5 }).cil(-0.98, 0.75, -0.9, 0.028, 0.05); m.tubo([[-0.98, 0.79, -0.9], [-0.9, 1.13, -0.96]], 0.0095, { sub: 1 }); m.tubo([[-0.9, 1.13, -0.96], [-0.58, 1.1, -0.72]], 0.0085, { sub: 1 }); m.esfera(-0.9, 1.13, -0.96, 0.017, { seg: 10 }); m.tubo([[-0.905, 1.12, -0.945], [-0.75, 1.07, -0.82], [-0.59, 1.09, -0.715]], 0.003, { seg: 5 });
  m.dentro([T(-0.56, 1.03, -0.7), RZ(-0.12)], (q) => { q.mt({ c: 0x19191c, l: L.METAL, r: 0.35, m: 0.3 }).cil(0, -0.075, 0, 0.0235, 0.075); q.mt({ c: [0.62, 0.3, 1], em: 2 }).cil(0, 0, 0, 0.0238, 0.012); q.mt({ c: [0.45, 0.24, 0.72], l: L.METAL, r: 0.4, em: 2, uv: 9 }).torno(0, 0.012, 0, [[0.0238, 0], [0.024, 0.045], [0.018, 0.062], [0, 0.068]], 16); q.mt({ c: 0x2a2a2e, r: 0.6 }); for (const a of [0, 1, 2, 3]) q.tubo([[cos(a * PI / 2) * 0.042, -0.05, sin(a * PI / 2) * 0.042], [cos(a * PI / 2 + 0.8) * 0.024, -0.02, sin(a * PI / 2 + 0.8) * 0.024]], 0.0016, { seg: 4, sub: 1 }); q.tubo(Array.from({ length: 12 }, (_, i) => [cos(i / 12 * 2 * PI) * 0.043, -0.05, sin(i / 12 * 2 * PI) * 0.043]), 0.0035, { seg: 6, sub: 2, fecha: true }); });
  // gabinete com lateral de vidro
  m.mt({ c: 0x141417, l: L.METAL, r: 0.4, m: 0.3, res: 0.09 }).caixa(0.9, 0.75, -1.16, 0.2, 0.44, 0.44, { r: 0.008 });
  m.mt({ c: [1, 1, 1], l: L.GABINETE, r: 0.12, em: 2 }).plano([0.799, 0.775, -1.365], [0, 0, 0.41], [0, 0.39, 0], { uv01: [0, 0, 1, 1] });
  m.mt({ c: 0x0c0c0e, l: L.METAL, r: 0.6 }).plano([0.82, 0.775, -0.9385], [0.16, 0, 0], [0, 0.39, 0]); for (let i = 0; i < 3; i++) { m.mt({ c: [0.6, 0.32, 1], em: 2 }); m.tubo(Array.from({ length: 16 }, (_, k) => [0.9 + cos(k / 16 * 2 * PI) * 0.052, 0.845 + i * 0.125 + sin(k / 16 * 2 * PI) * 0.052, -0.934]), 0.0038, { seg: 6, sub: 1, fecha: true }); }
  // caneca, lata, celular, caixinha de som, cacto
  m.mt({ c: 0x6a3fb0, r: 0.25 }).torno(-0.36, 0.75, -0.86, [[0, 0], [0.034, 0], [0.037, 0.004], [0.037, 0.09], [0.034, 0.09], [0.033, 0.02], [0, 0.02]], 20); m.tubo([[-0.397, 0.825, -0.86], [-0.42, 0.815, -0.86], [-0.42, 0.78, -0.86], [-0.397, 0.768, -0.86]], 0.005, { seg: 6 });
  m.mt({ c: 0xffffff, l: L.PLACAS, r: 0.22, m: 0.4 }).sup((u, v) => [0.52 + cos(-u * 2 * PI) * 0.0265, 0.75 + v * 0.155, -0.84 + sin(-u * 2 * PI) * 0.0265], 18, 3, { uvf: (u, v) => { const r = placa(9); return [r[0] + ((u * 2) % 1) * 0.25, r[3] - v * 0.25]; } }); m.mt({ c: 0xaaaaaa, l: L.METAL, r: 0.3, m: 0.9 }).cil(0.52, 0.9, -0.84, 0.024, 0.008);
  m.mt({ c: 0x3a3a40, l: L.METAL, r: 0.5, m: 0.4 }).dentro([T(0.6, 0.752, -0.93), RZ(PI / 2), RX(0.3)], (q) => q.cil(0.0265, -0.08, 0, 0.0262, 0.15));
  m.mt({ c: 0x0d0d10, r: 0.12 }).dentro([T(0.68, 0.7505, -0.86), RY(0.35)], (q) => q.caixa(0, 0, 0, 0.074, 0.009, 0.155, { r: 0.004 }));
  m.mt({ c: 0x17171a, l: L.TECIDO, r: 0.7, uv: 6 }).caixa(-0.66, 0.75, -1.3, 0.12, 0.2, 0.13, { r: 0.012 }); for (const [y, r] of [[0.81, 0.04], [0.895, 0.022]]) m.mt({ c: 0x34343a, r: 0.45 }).dentro([T(-0.66, y, -1.235), RX(PI / 2)], (q) => q.torno(0, 0, 0, [[r, 0], [r * 0.9, 0.006], [r * 0.4, -0.004], [0, 0.002]], 18));
  m.mt({ c: 0xd8d2c4, r: 0.5 }).cil(0.66, 0.75, -1.33, 0.035, 0.055, { r2: 0.042 }); m.mt({ c: 0x3f7a45, l: L.TAPETE, r: 0.9, uv: 5 }).esfera(0.66, 0.85, -1.33, 0.036, { sy: 1.5 }); m.esfera(0.7, 0.86, -1.33, 0.015, { sy: 1.7, seg: 10 });

  // parede do setup: espuma acústica, neon ZETTI, prateleira, quadro
  for (const [x, y, c] of [[-1.02, 1.62, 0x1a1a1f], [-0.72, 1.62, 0x3b1f66], [-1.02, 1.92, 0x3b1f66], [-0.72, 1.92, 0x1a1a1f], [0.72, 1.62, 0x3b1f66], [1.02, 1.62, 0x1a1a1f], [0.72, 1.92, 0x1a1a1f], [1.02, 1.92, 0x3b1f66]]) m.mt({ c, l: L.ESPUMA, r: 1, uv: 3.4, res: 0.05 }).caixa(x, y, -1.485, 0.292, 0.292, 0.035, { r: 0.006, base: false });
  m.mt({ c: [0.72, 0.36, 1], em: 2 }); neon(m, 'ZETTI', -0.4, 1.68, -1.468, 0.24, 0.0085); m.mt({ c: 0x101014, r: 0.4 }); for (const x of [-0.36, 0, 0.36]) m.caixa(x, 1.8, -1.485, 0.012, 0.012, 0.03, { base: false });
  for (const y of [1.25, 1.62]) { m.mt({ c: 0x4a3626, l: L.MADEIRA, r: 0.5, uv: 1.4, res: 0.06 }).caixa(-1.74, y, -1.39, 0.92, 0.026, 0.2, { r: 0.005 }); m.mt({ c: 0x18181b, l: L.METAL, r: 0.5 }); for (const x of [-2.1, -1.38]) m.caixa(x, y - 0.09, -1.48, 0.016, 0.09, 0.03); }
  livros(m, -2.18, 1.646, -1.4, 0.34, 3); livros(m, -1.62, 1.276, -1.4, 0.28, 9);
  m.dentro([T(-1.62, 1.646, -1.39), RY(0.3)], (q) => { q.mt({}); q.cola(enf.capivara, { r: 0.95, l: L.TAPETE, uv: 4 }); });
  m.mt({ c: 0xc9a227, l: L.METAL, r: 0.25, m: 0.9 }).torno(-1.4, 1.646, -1.39, [[0, 0], [0.04, 0], [0.04, 0.02], [0.012, 0.035], [0.01, 0.07], [0.035, 0.1], [0.042, 0.15], [0.038, 0.15], [0.03, 0.105], [0, 0.09]], 18);
  m.mt({ c: 0x8a2f2f, r: 0.35 }).caixa(-2.08, 1.276, -1.4, 0.16, 0.05, 0.12, { r: 0.01 }); m.mt({ c: 0x2f6a8a, r: 0.35 }).caixa(-1.85, 1.276, -1.39, 0.07, 0.17, 0.05, { r: 0.012 }); m.mt({ c: 0xe0b98f, r: 0.5 }).esfera(-1.85, 1.485, -1.39, 0.045); m.mt({ c: 0x2a1a12, r: 0.6 }).esfera(-1.85, 1.5, -1.4, 0.046);
  m.mt({ c: 0x8d8d92, l: L.METAL, r: 0.4 }).caixa(1.74, 1.62, -1.488, 0.86, 0.64, 0.018, { r: 0.006, base: false }); m.mt({ c: [1, 1, 1], l: L.QUADRO, r: 0.3, res: 0.07 }).plano([1.33, 1.32, -1.4775], [0.82, 0, 0], [0, 0.6, 0], { uv01: true });
  // fita de LED no teto + estrutura
  m.mt({ c: [0.6, 0.3, 1], em: 2, r: 0.5, res: 0.3 }); m.caixa(0, 2.585, -1.47, 4.5, 0.012, 0.012, { r: 0.001 }); m.caixa(-2.27, 2.585, 0.0, 0.012, 0.012, 2.95, { r: 0.001 }); m.caixa(2.27, 2.585, 0.0, 0.012, 0.012, 2.95, { r: 0.001 });
  m.mt({ c: 0xd8d2c8, r: 0.6, res: 0.12 }); m.caixa(0, 2.53, -1.44, 4.6, 0.05, 0.02, { r: 0.004 }); m.caixa(-2.24, 2.53, 0, 0.02, 0.05, 2.98, { r: 0.004 }); m.caixa(2.24, 2.53, 0, 0.02, 0.05, 2.98, { r: 0.004 });

  // ventilador de pé (as pás giram no jogo)
  m.mt({ c: 0xe9e9ea, r: 0.35, res: 0.1 }).torno(-1.72, 0, -0.82, [[0, 0], [0.2, 0], [0.205, 0.01], [0.19, 0.03], [0.04, 0.05], [0.02, 0.06]], 26); m.cil(-1.72, 0.05, -0.82, 0.014, 0.98); m.caixa(-1.72, 0.94, -0.82, 0.07, 0.12, 0.05, { r: 0.012 });
  m.dentro([T(-1.72, 1.12, -0.8), RY(1.05)], (q) => { q.dentro([RX(PI / 2)], (k) => k.torno(0, -0.15, 0, [[0, 0], [0.04, 0.005], [0.06, 0.05], [0.055, 0.1], [0, 0.11]], 18)); q.mt({ c: 0xd8d8da, l: L.METAL, r: 0.35, m: 0.6 }); for (const z of [-0.035, 0.055]) q.tubo(Array.from({ length: 24 }, (_, i) => [cos(i / 24 * 2 * PI) * 0.19, sin(i / 24 * 2 * PI) * 0.19, z * 0.35 + 0.006]), 0.0042, { seg: 6, sub: 1, fecha: true }); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; for (const s of [-1, 1]) q.tubo([[cos(a) * 0.03, sin(a) * 0.03, 0.012 + s * 0.052], [cos(a) * 0.12, sin(a) * 0.12, 0.012 + s * 0.05], [cos(a) * 0.19, sin(a) * 0.19, 0.012 + s * 0.012]], 0.0014, { seg: 4, sub: 2 }); } });

  // guarda-roupa com a porta entreaberta
  const gr = 0x4b382b; m.mt({ c: gr, l: L.MADEIRA, r: 0.55, uv: 1, res: 0.08 });
  m.caixa(2.01, 0, 0.51, 0.56, 2.16, 0.03); m.caixa(2.01, 0, 1.89, 0.56, 2.16, 0.03); m.caixa(2.01, 2.14, 1.2, 0.6, 0.035, 1.44); m.caixa(2.01, 0.06, 1.2, 0.56, 0.03, 1.36); m.caixa(2.01, 1.72, 1.2, 0.54, 0.02, 1.36); m.mt({ c: 0x191310, l: L.MADEIRA, r: 0.9, res: 0.1 }).caixa(2.28, 0, 1.2, 0.02, 2.14, 1.4);
  for (let i = 0; i < 9; i++) { m.mt({ c: [0x23283a, 0x5a2030, 0x2e2e33, 0x3b2a55, 0x44443a][i % 5], l: L.TECIDO, r: 0.95, uv: 4 }).caixa(2.02, 0.7 + (i % 3) * 0.05, 0.62 + i * 0.066, 0.42, 0.94, 0.045, { r: 0.018, res: 0.12 }); }
  m.dentro([T(1.735, 0.03, 0.53), RY(-PI / 2)], (q) => { q.mt({ c: gr, l: L.MADEIRA, r: 0.5, uv: 1, res: 0.08 }).caixa(0.335, 0, 0, 0.66, 2.1, 0.024); q.caixa(0.335, 0.08, 0.012, 0.52, 1.94, 0.012, { r: 0.005 }); q.mt({ c: 0xa09888, l: L.METAL, r: 0.3, m: 0.9 }).caixa(0.6, 1.0, 0.03, 0.014, 0.16, 0.02); });
  m.dentro([T(1.735, 0.03, 1.87), RY(-PI / 2 + 0.62)], (q) => { q.mt({ c: gr, l: L.MADEIRA, r: 0.5, uv: 1, res: 0.08 }).caixa(-0.335, 0, 0, 0.66, 2.1, 0.024); q.caixa(-0.335, 0.08, 0.012, 0.52, 1.94, 0.012, { r: 0.005 }); q.mt({ c: 0xa09888, l: L.METAL, r: 0.3, m: 0.9 }).caixa(-0.6, 1.0, 0.03, 0.014, 0.16, 0.02); });
  m.mt({ c: 0x6a5238, l: L.PANO, r: 0.9, uv: 2 }).caixa(2.0, 2.175, 0.95, 0.42, 0.25, 0.5, { r: 0.01 }); m.mt({ c: 0x50586a, l: L.TECIDO, r: 0.9, uv: 2 }).caixa(2.0, 2.175, 1.52, 0.4, 0.2, 0.42, { r: 0.05 });

  // cama de madeira clara com colcha xadrez
  m.mt({ c: 0x9a6a3c, l: L.MADEIRA, r: 0.5, uv: 1.1, res: 0.08 }).caixa(-1.75, 0.1, 2.28, 1.04, 0.24, 1.94, { r: 0.01 }); m.caixa(-1.75, 0, 3.26, 1.08, 1.02, 0.05, { r: 0.012 }); m.caixa(-1.75, 0, 1.3, 1.08, 0.5, 0.045, { r: 0.012 }); for (const x of [-2.24, -1.26]) for (const z of [1.36, 3.18]) m.caixa(x, 0, z, 0.06, 0.12, 0.06);
  const v0 = m.n; m.mt({ c: 0xc8c4bc, l: L.TECIDO, r: 0.95, uv: 3, res: 0.07 }).caixa(-1.75, 0.34, 2.28, 0.98, 0.2, 1.88, { r: 0.05 }); colcha(m, -2.25, -1.25, 1.36, 2.72, 0.55, 0.26, 0x8f929c, 2); xadrez(m, v0);
  m.mt({ c: 0x5d6270, l: L.TECIDO, r: 0.95, uv: 3 }).almofada(-1.98, 0.63, 2.98, 0.48, 0.2, 0.36, { seed: 2, amassa: 0.018 }); m.mt({ c: 0x7d828e, l: L.TECIDO, r: 0.95, uv: 3 }); m.dentro([T(-1.52, 0.65, 2.96), RX(-0.25), RY(0.15)], (q) => q.almofada(0, 0, 0, 0.48, 0.19, 0.36, { seed: 5, amassa: 0.018 }));
  // criado-mudo e abajur
  m.mt({ c: 0x5a3d28, l: L.MADEIRA, r: 0.5, uv: 1.4, res: 0.06 }).caixa(-0.92, 0, 3.05, 0.42, 0.5, 0.4, { r: 0.008 }); for (const y of [0.05]) { m.mt({ c: 0x684830, l: L.MADEIRA, r: 0.45, uv: 1.4 }).caixa(-0.92, y, 2.846, 0.37, 0.19, 0.016, { r: 0.006 }); m.mt({ c: 0xb0a080, l: L.METAL, r: 0.3, m: 0.9 }).esfera(-0.92, y + 0.095, 2.83, 0.011, { seg: 10 }); }
  m.mt({ c: 0x3a5a6a, r: 0.25 }).torno(-0.92, 0.5, 3.08, [[0, 0], [0.06, 0], [0.065, 0.01], [0.035, 0.03], [0.055, 0.1], [0.045, 0.16], [0.012, 0.2], [0.01, 0.25], [0, 0.25]], 22);
  m.mt({ c: [1, 0.72, 0.42], l: L.TECIDO, uv: 6, em: 3, r: 0.9, fan: 1, res: 0.05 }).torno(-0.92, 0.7, 3.08, [[0.145, 0], [0.1, 0.19]], 26); m.torno(-0.92, 0.7, 3.08, [[0.098, 0.19], [0.143, 0]], 26);
  livros(m, -1.02, 0.5, 2.96, 0.06, 4, 0.13); m.mt({ c: 0x101014, r: 0.3 }).caixa(-0.8, 0.5, 2.93, 0.13, 0.06, 0.05, { r: 0.008 });

  // tapete, bagunça do chão
  m.mt({ c: 0x3a2660, l: L.TAPETE, r: 1, uv: 1.6, res: 0.055 }).torno(0, 0, 0.25, [[0.93, 0], [0.92, 0.014], [0, 0.016]], 48);
  m.mt({ c: 0xffffff, l: L.PLACAS, r: 0.8, res: 0.2 }).dentro([T(-0.95, 0.0, 0.75), RY(0.5)], (q) => { q.mt({ c: 0xc9b08a, l: L.PANO, r: 0.9, uv: 2 }).caixa(0, 0, 0, 0.36, 0.045, 0.36, { r: 0.004 }); decal(q, [-0.175, 0.0462, 0.175], [0.35, 0, 0], [0, 0, -0.35], placa(8)); });
  for (const [x, z, r] of [[0.62, 2.5, 0.4], [0.76, 2.38, 0.95]]) m.dentro([T(x, 0, z), RY(r)], (q) => { q.mt({ c: 0xe8e8ea, l: L.TECIDO, r: 0.8, uv: 5 }).dentro([S(0.36, 0.42, 1)], (k) => k.esfera(0, 0.11, 0, 0.145)); q.dentro([T(0, 0.02, 0.06)], (k) => k.almofada(0, 0.05, 0, 0.09, 0.1, 0.13, { n: 8 })); q.mt({ c: 0x7a3fd0, r: 0.6 }).caixa(0, 0, 0.0, 0.092, 0.018, 0.275, { r: 0.008 }); });
  m.mt({ c: 0xe4e0d8, l: L.COURO, r: 0.5, uv: 3 }).esfera(-1.0, 0.11, 1.62 - 0.3, 0.11, { seg: 24 }); m.mt({ c: 0x1b1b20, r: 0.5 }); for (const [a, b] of [[0.4, 0.5], [2.2, 0.3], [4.1, 0.6], [5.3, -0.2], [1.2, 1.2]]) m.dentro([T(-1.0, 0.11, 1.32), RY(a), RX(-b)], (q) => q.dentro([T(0, 0, 0.1065), RX(PI / 2)], (k) => k.torno(0, 0, 0, [[0.034, 0], [0.02, 0.0042], [0, 0.0052]], 5)));
  m.mt({ c: 0x25252c, l: L.TECIDO, r: 0.9, uv: 3 }).dentro([T(1.42, 0, 0.12), RY(-0.5), RX(-0.2)], (q) => { q.caixa(0, 0.0, 0, 0.32, 0.46, 0.18, { r: 0.07 }); q.caixa(0, 0.05, 0.1, 0.25, 0.22, 0.07, { r: 0.03 }); q.tubo([[-0.1, 0.42, -0.08], [-0.13, 0.3, -0.14], [-0.1, 0.08, -0.1]], 0.014); });
  m.mt({ c: 0x34405a, l: L.TECIDO, r: 0.95, uv: 2 }).sup((u, v) => { const a = (u - 0.5) * 0.7, b = (v - 0.5) * 0.55, d = max(0, 1 - (a / 0.35) ** 2 - (b / 0.275) ** 2); return [-0.35 + a, 0.004 + Math.sqrt(d) * 0.07 + d * (fbm(a * 9, b * 9, 2) * 0.09 + 0.03), 2.45 + b]; }, 22, 20, { vira: true, uvE: [2, 2] });
  m.mt({ c: 0x101012, r: 0.6 }); m.tubo([[0.9, 0.76, -1.38], [0.95, 0.5, -1.45], [1.0, 0.1, -1.44], [1.3, 0.012, -1.42], [1.5, 0.05, -1.46], [1.5, 0.3, -1.49]], 0.0045, { seg: 6 }); m.tubo([[0.05, 0.9, -1.24], [0.1, 0.5, -1.46], [0.4, 0.06, -1.45], [0.9, 0.014, -1.4], [1.44, 0.02, -1.44], [1.52, 0.3, -1.49]], 0.004, { seg: 6 }); m.tubo([[-1.72, 0.02, -0.98], [-1.5, 0.012, -1.25], [-1.2, 0.014, -1.42], [-1.15, 0.3, -1.49]], 0.004, { seg: 6 });
  tomada(m, 1.51, 0.32, -1.499, 0); tomada(m, -1.15, 0.32, -1.499, 0); tomada(m, 0.6, 1.12, 3.299, PI, false);
  // nobreak (a "bateria do PC")
  m.mt({ c: 0x1d1d21, r: 0.45, res: 0.08 }).caixa(0.45, 0, -1.25, 0.14, 0.24, 0.32, { r: 0.01 }); m.mt({ c: [0.3, 1, 0.5], em: 1 }).caixa(0.45, 0.19, -1.088, 0.03, 0.008, 0.004, { r: 0.001 });

  // pôsteres e parede do fundo
  const pos = (l, o, U, V) => { m.mt({ c: [1, 1, 1], l, r: 0.42, res: 0.08 }).plano(o, U, V, { uv01: true }); };
  pos(L.POSTER1, [X - 0.006, 1.0, -1.1], [0, 0, 0.62], [0, 0.88, 0]); pos(L.POSTER2, [X - 0.006, 1.12, -0.36], [0, 0, 0.52], [0, 0.74, 0]);
  pos(L.POSTER3, [-X + 0.006, 1.22, 2.25], [0, 0, -0.6], [0, 0.85, 0]); pos(L.POSTER4, [-X + 0.006, 1.3, 3.02], [0, 0, -0.55], [0, 0.78, 0]);
  m.mt({ c: 0x6b4a30, l: L.MADEIRA, r: 0.5 }).caixa(-0.2, 1.62, 3.285, 0.5, 0.38, 0.022, { r: 0.006, base: false }); decal(m, [0.02, 1.47, 3.271], [-0.44, 0, 0], [0, 0.31, 0], placa(12));
  batente(m, 0.75, 1.61, 3.36, 0.17);
  m.mt({ c: 0xe8e4da, r: 0.4 }).torno(0, 2.56, 1.1, [[0, 0], [0.12, 0.004], [0.19, 0.03], [0.2, 0.06], [0.2, 0.09]], 30);
  m.mt({ c: 0xe6e2da, r: 0.5 }).torno(-1.2, 2.61, 2.2, [[0, 0], [0.05, 0.002], [0.055, 0.04]], 20); m.mt({ c: [1, 0.05, 0.05], em: 3 }).esfera(-1.17, 2.609, 2.2, 0.003, { seg: 6 });
  // roupão pendurado atrás da porta, no canto
  m.mt({ c: 0x31303a, l: L.TECIDO, r: 0.95, uv: 1 }); pano(m, 1.86, 3.22, 0.32, 0.75, 1.72, 0.03, 3, 2.2, 'x');

  const luzes = [
    { g: 0, tipo: 'ret', p: [-0.44, 0.9, -1.1], u: [0.88, 0, 0], v: [0, 0.48, 0], I: 3.4 },
    { g: 1, tipo: 'ret', p: [-2.2, 2.6, -1.44], u: [4.4, 0, 0], v: [0, 0, 0.03], I: 5.5, dupla: true }, { g: 1, tipo: 'ret', p: [-2.25, 2.6, -1.4], u: [0, 0, 2.85], v: [0.03, 0, 0], I: 4, dupla: true }, { g: 1, tipo: 'ret', p: [2.25, 2.6, -1.4], u: [0, 0, 2.85], v: [0.03, 0, 0], I: 4, dupla: true },
    { g: 1, tipo: 'ret', p: [0.45, 1.66, -1.44], u: [-0.9, 0, 0], v: [0, 0.28, 0], I: 0.65, dupla: true }, { g: 1, tipo: 'esf', p: [0.72, 0.98, -1.16], r: 0.05, I: 0.05 }, { g: 1, tipo: 'esf', p: [-0.56, 1.06, -0.66], r: 0.03, I: 0.012 }, { g: 1, tipo: 'esf', p: [0, 1.16, -1.27], r: 0.1, I: 0.09 },
    { g: 2, tipo: 'esf', p: [-0.92, 0.8, 3.06], r: 0.05, I: 0.62 },
    { g: 3, tipo: 'ret', p: [-X - 0.05, wy, wb], u: [0, 0, wa - wb], v: [0, wt - wy, 0], I: 0.42 }, { g: 3, tipo: 'dir', d: [0.74, -0.52, 0.42], ang: 0.02, I: 2.1 },
    ...corredorLuzes,
  ];
  return { nome: 'quarto', m, luzes };
}

const corredorLuzes = [-5.4, -1.9, 1.35].map((x) => ({ g: 4, tipo: 'ret', p: [x - 0.5, 2.41, 4.08], u: [1, 0, 0], v: [0, 0, 0.2], I: 9 }));

export function corredor() {
  const m = new Malha(), A = -7.2, B = 3.2, Z0 = 3.42, Z1 = 4.95, H = 2.5, d0 = 0.75, d1 = 1.61;
  m.mt({ c: 0xb6aea0, l: L.CERAMICA, r: 0.3, uv: 0.8, res: 0.075 }).plano([A, 0, Z1], [B - A, 0, 0], [0, 0, Z0 - Z1]);
  m.mt({ c: 0xb6aea0, l: L.CERAMICA, r: 0.4, uv: 0.8 }).plano([d0, 0.001, Z0], [d1 - d0, 0, 0], [0, 0, -0.12]);
  m.mt({ c: 0xc9c4b6, l: L.VELHA, r: 0.95, uv: 0.4, res: 0.16 }).plano([A, H, Z0], [B - A, 0, 0], [0, 0, Z1 - Z0]);
  const faixa = 1.15; const par = (o, U) => { for (const [y, h, c, r] of [[0, faixa, 0x5f7466, 0.45], [faixa, H - faixa, 0xb9b19c, 0.9]]) m.mt({ c, l: L.VELHA, r, uv: 0.42, res: 0.09 }).plano([o[0], y, o[2]], U, [0, h, 0]); };
  par([A, 0, Z0], [d0 - A, 0, 0]); par([d1, 0, Z0], [B - d1, 0, 0]); m.mt({ c: 0xb9b19c, l: L.VELHA, r: 0.9, uv: 0.42, res: 0.09 }).plano([d0, 2.08, Z0], [d1 - d0, 0, 0], [0, H - 2.08, 0]);
  par([B, 0, Z1], [A - B, 0, 0]); par([A, 0, Z1], [0, 0, Z0 - Z1]); par([B, 0, Z0], [0, 0, Z1 - Z0]);
  m.mt({ c: 0x3c4a42, r: 0.5, res: 0.3 }); m.caixa((A + d0) / 2, faixa - 0.02, Z0 + 0.004, d0 - A - 0.08, 0.035, 0.014); m.caixa((A + B) / 2, faixa - 0.02, Z1 - 0.004, B - A, 0.035, 0.014); m.caixa((d1 + B) / 2 + 0.04, faixa - 0.02, Z0 + 0.004, B - d1 - 0.08, 0.035, 0.014);
  m.mt({ c: 0x4a4038, l: L.MADEIRA, r: 0.5, res: 0.2 }); m.caixa((A + d0) / 2, 0, Z0 + 0.006, d0 - A - 0.08, 0.1, 0.016); m.caixa((A + B) / 2, 0, Z1 - 0.006, B - A, 0.1, 0.016);
  // portas dos vizinhos
  const viz = (x, z, vir, n, cor) => { m.dentro([T(x, 0, z), RY(vir ? PI : 0)], (q) => { batente(q, -0.43, 0.43, 0.0, 0.05); q.dentro([T(-0.43, 0, 0.004)], (k) => porta(k, 0.86, 2.07, cor, 0.02)); decal(q, [-0.07, 1.62, 0.0205], [0.14, 0, 0], [0, 0.14, 0], placa(n)); q.mt({ c: 0x6a5a48, l: L.TAPETE, r: 1, uv: 2, res: 0.1 }).caixa(0, 0, 0.32, 0.66, 0.014, 0.4, { r: 0.006 }); q.mt({ c: 0x101010, r: 0.3 }).dentro([T(0, 1.5, 0.018), RX(PI / 2)], (k) => k.cil(0, 0, 0, 0.011, 0.012, { seg: 10 })); }); };
  viz(-4.4, Z0, false, 0, 0x5c3f2c); viz(-2.0, Z0, false, 1, 0x3f4f46); viz(-3.4, Z1, true, 2, 0x6a4a34); viz(0.35, Z1, true, 4 + 6, 0x54382a);
  decal(m, [d0 - 0.36, 1.55, Z0 + 0.012], [0.16, 0, 0], [0, 0.16, 0], placa(3));
  // elevador no fundo
  m.mt({ c: 0x8a8d90, l: L.METAL, r: 0.3, m: 0.85, uv: 1.5, res: 0.1 }); for (const s of [-1, 1]) m.caixa(A + 0.02, 0.02, 4.19 + s * 0.225, 0.03, 2.05, 0.445, { r: 0.004 }); m.mt({ c: 0x5a5d60, l: L.METAL, r: 0.35, m: 0.8, res: 0.15 }); for (const s of [-1, 1]) m.caixa(A + 0.03, 0, 4.19 + s * 0.5, 0.07, 2.18, 0.1); m.caixa(A + 0.03, 2.08, 4.19, 0.07, 0.12, 1.1); decal(m, [A + 0.068, 2.1, 4.27], [0, 0, -0.16], [0, 0.08, 0], placa(5), { em: 5 }); m.mt({ c: [1, 0.5, 0.2], em: 5 }).dentro([T(A + 0.02, 1.1, 3.58), RZ(-PI / 2)], (q) => q.cil(0, 0, 0, 0.018, 0.012, { seg: 12 }));
  // luminárias
  for (const x of [-5.4, -1.9, 1.35]) { m.mt({ c: 0xd8d4c8, l: L.METAL, r: 0.5, res: 0.3 }).caixa(x, 2.44, 4.18, 1.14, 0.06, 0.26, { r: 0.012 }); m.mt({ c: [1, 0.9, 0.7], em: 5, r: 0.4, fan: 1 }); for (const z of [4.13, 4.23]) m.dentro([T(x, 2.428, z), RZ(PI / 2)], (q) => q.cil(0, -0.52, 0, 0.0135, 1.04, { seg: 10 })); }
  // canos, extintor, quadro de luz, planta, bicicleta de criança, lixo
  m.mt({ c: 0x8c8674, l: L.METAL, r: 0.6, uv: 2, res: 0.2 }); for (const [y, z, r] of [[2.36, 4.86, 0.035], [2.25, 4.89, 0.022]]) { m.tubo([[A, y, z], [B, y, z]], r, { sub: 40 }); for (let x = -6.6; x < 3; x += 1.7) m.dentro([T(x, y, z), RZ(PI / 2)], (q) => q.cil(0, -0.02, 0, r * 1.25, 0.04, { seg: 12 })); }
  m.mt({ c: 0xb01818, r: 0.28 }).torno(-0.85, 0.95, 4.84, [[0, 0], [0.06, 0], [0.068, 0.012], [0.068, 0.36], [0.045, 0.41], [0.02, 0.425], [0.02, 0.46], [0, 0.46]], 22); m.mt({ c: 0x101010, r: 0.5 }).tubo([[-0.83, 1.4, 4.82], [-0.75, 1.38, 4.78], [-0.75, 1.15, 4.77], [-0.78, 1.02, 4.77]], 0.01); m.caixa(-0.85, 1.4, 4.82, 0.02, 0.035, 0.1); decal(m, [-0.73, 1.62, 4.938], [-0.24, 0, 0], [0, 0.24, 0], placa(4));
  m.mt({ c: 0x9a978c, l: L.METAL, r: 0.5, m: 0.3 }).caixa(2.4, 1.25, 4.92, 0.5, 0.65, 0.06, { r: 0.006 }); m.mt({ c: 0x838075, l: L.METAL, r: 0.5 }).caixa(2.4, 1.28, 4.888, 0.44, 0.59, 0.01, { r: 0.004 }); decal(m, [-1.05, 1.3, Z0 + 0.012], [0.3, 0, 0], [0, 0.4, 0], placa(6));
  planta(m, -5.95, 0, 4.7, 1.35, 5); planta(m, -0.15, 0, 3.66, 0.8, 11, 3.5);
  m.mt({ c: 0x141416, r: 0.35 }).sup((u, v) => { const a = -u * 2 * PI, h = v * 0.5, r = 0.2 * Math.pow(Math.max(0, sin(PI * min(1, v * 0.78 + 0.16))), 0.6) * (1 + 0.1 * sin(a * 7 + v * 5)); return [-2.75 + cos(a) * r * (v > 0.99 ? 0.12 : 1), h, 3.68 + sin(a) * r]; }, 26, 16); m.mt({ c: 0xb08d57, l: L.PANO, r: 0.9, uv: 2 }).caixa(-3.05, 0, 3.6, 0.4, 0.3, 0.26, { r: 0.006 });
  decal(m, [B - 0.006, 2.1, 4.0], [0, 0, 0.4], [0, 0.2, 0], placa(11), { em: 5 });
  return { nome: 'corredor', m, luzes: [] };
}

export function salaVovo(enf) {
  const m = new Malha(), X = 2.1, Z0 = -1.4, Z1 = 3.0, H = 2.6;
  m.mt({ c: 0x8a5a38, l: L.PISO, r: 0.4, uv: 0.7, res: 0.09 }).plano([-X, 0, Z1], [2 * X, 0, 0], [0, 0, Z0 - Z1]); m.mt({ c: 0xcfc4ae, l: L.REBOCO, r: 0.95, res: 0.2 }).plano([-X, H, Z0], [2 * X, 0, 0], [0, 0, Z1 - Z0]);
  const P = () => m.mt({ c: 0xffffff, l: L.FLORAL, r: 0.9, uv: 0.95, res: 0.1 });
  P().plano([-X, 0, Z0], [2 * X, 0, 0], [0, H, 0]); P().plano([X, 0, Z0], [0, 0, Z1 - Z0], [0, H, 0]); P().plano([-X, 0, Z1], [0, 0, Z0 - Z1], [0, H, 0]);
  P().plano([X, 0, Z1], [1.55 - X, 0, 0], [0, H, 0]); P().plano([0.72, 0, Z1], [-X - 0.72, 0, 0], [0, H, 0]); P().plano([1.55, 2.05, Z1], [-0.83, 0, 0], [0, H - 2.05, 0]); batente(m, 0.72, 1.55, Z1, 0.1, 2.05); rodape(m, [0.7, 0, Z1], [-2.8, 0, 0], [0, 0, -1]); rodape(m, [X, 0, Z0], [0, 0, 4.4], [-1, 0, 0]); rodape(m, [-X, 0, Z1], [0, 0, -4.4], [1, 0, 0]);
  // cozinha escura além da porta
  m.mt({ c: 0x9aa39a, l: L.CERAMICA, r: 0.4, res: 0.15 }).plano([0.2, 0, 4.9], [1.9, 0, 0], [0, 0, -1.9]); m.mt({ c: 0xa8b0a0, l: L.CERAMICA, r: 0.5, uv: 1.4, res: 0.15 }).plano([2.1, 0, 4.9], [-1.9, 0, 0], [0, H, 0]); m.plano([0.2, 0, 4.9], [0, 0, -1.85], [0, H, 0]); m.plano([2.1, 0, 3.05], [0, 0, 1.85], [0, H, 0]); m.mt({ c: 0xd8d8d2, r: 0.35, res: 0.15 }).caixa(0.62, 0, 4.55, 0.62, 1.65, 0.6, { r: 0.02 }); m.mt({ c: 0x999999, l: L.METAL, r: 0.3, m: 0.9 }).caixa(0.87, 0.85, 4.235, 0.02, 0.4, 0.03);
  // sofá com crochê
  const S1 = 0x6a4030; m.mt({ c: S1, l: L.TECIDO, r: 0.95, uv: 3, res: 0.07 }).caixa(-1.0, 0.1, 2.5, 1.75, 0.32, 0.8, { r: 0.06 }); m.caixa(-1.0, 0.3, 2.82, 1.75, 0.6, 0.24, { r: 0.09 }); for (const x of [-1.86, -0.14]) m.caixa(x, 0.1, 2.48, 0.2, 0.52, 0.8, { r: 0.08 }); for (const x of [-1.4, -0.6]) m.almofada(x, 0.45, 2.42, 0.78, 0.18, 0.66, { seed: x, amassa: 0.01 });
  m.mt({ c: 0xffffff, l: L.CROCHE, r: 1, uv: 1 }).sup((u, v) => { const x = -1.6 + u * 1.2; return v < 0.5 ? [x, 0.92 + 0.012, 2.93 - v * 0.44 + 0 * u] : [x, 0.932 - (v - 0.5) * 0.8 - 0.02 * abs(sin(u * PI * 8)) * v, 2.694 - 0.012]; }, 26, 14, { uvE: [3, 2] });
  m.mt({}); m.dentro([T(-0.52, 0.53, 2.4), RY(0.5)], (q) => q.cola(enf.gato, { l: L.TAPETE, uv: 4 }));
  // TV de tubo no móvel
  m.mt({ c: 0x4a2f1e, l: L.MADEIRA, r: 0.4, uv: 1.2, res: 0.08 }).caixa(-1.78, 0, 1.35, 0.5, 0.55, 0.9, { r: 0.01 }); m.mt({ c: 0x3a2a20, l: L.MADEIRA, r: 0.45, res: 0.08 }).caixa(-1.8, 0.55, 1.35, 0.44, 0.46, 0.6, { r: 0.02 }); m.mt({ c: [0.5, 0.62, 0.7], l: L.REBOCO, uv: 8, em: 1, r: 0.1 }).plano([-1.575, 0.62, 1.57], [0, 0, -0.38], [0, 0.31, 0]); m.mt({ c: 0x999080, l: L.METAL, r: 0.4 }).tubo([[-1.8, 1.0, 1.35], [-1.7, 1.3, 1.15]], 0.004, { sub: 1 }); m.tubo([[-1.8, 1.0, 1.35], [-1.7, 1.32, 1.5]], 0.004, { sub: 1 }); m.mt({ c: 0xffffff, l: L.CROCHE, r: 1, uv: 3 }).plano([-2.0, 1.013, 1.6], [0.4, 0, 0], [0, 0, -0.5]);
  // árvore de natal com pisca-pisca
  for (let i = 0; i < 5; i++) m.mt({ c: [0.05, 0.16 + i * 0.012, 0.07], l: L.TAPETE, r: 1, uv: 3, res: 0.05 }).torno(1.62, 0.3 + i * 0.24, 1.75, [[0.4 - i * 0.072, 0], [0.38 - i * 0.07, 0.03], [0.14 - i * 0.024, 0.3]], 22); m.mt({ c: 0x4a3020, l: L.MADEIRA }).cil(1.62, 0, 1.75, 0.05, 0.4); m.mt({ c: 0x8a2020, r: 0.5 }).cil(1.62, 0, 1.75, 0.16, 0.16, { r2: 0.19 }); { const R = rng(8); for (let i = 0; i < 46; i++) { const k = R(), a = i * 2.4, r = 0.41 * (1 - k * 0.86); m.mt({ c: [[1, 0.2, 0.15], [0.2, 1, 0.3], [0.3, 0.5, 1], [1, 0.75, 0.2]][i % 4], em: 2, r: 0.3 }).esfera(1.62 + cos(a) * r, 0.33 + k * 1.2, 1.75 + sin(a) * r, 0.013, { seg: 7 }); } m.mt({ c: [1, 0.85, 0.3], em: 2 }).esfera(1.62, 1.6, 1.75, 0.045, { seg: 5 }); }
  for (const [x, w, c] of [[1.35, 0.18, 0x2f6a4a], [1.85, 0.24, 0x9a2a2a], [1.5, 0.14, 0xc09a3a]]) m.mt({ c, l: L.PANO, r: 0.5, uv: 2 }).caixa(x, 0, 1.3 + w * 0.6, w, w * 0.8, w, { r: 0.006 });
  // quadros, relógio, abajur, tapete
  for (const [x, y, w, h, n] of [[-1.6, 1.62, 0.42, 0.34, 10], [-1.02, 1.72, 0.36, 0.46, 6], [-0.45, 1.6, 0.4, 0.32, 12]]) { m.mt({ c: 0x7a5a2a, l: L.MADEIRA, r: 0.4 }).caixa(x, y, Z1 - 0.014, w, h, 0.028, { r: 0.01, base: false }); decal(m, [x + w / 2 - 0.035, y - h / 2 + 0.035, Z1 - 0.03], [0.07 - w, 0, 0], [0, h - 0.07, 0], placa(n), { c: 0xc0a888 }); }
  m.mt({ c: 0x5a3a20, l: L.MADEIRA, r: 0.4 }).dentro([T(0.3, 1.95, Z1 - 0.02), RX(-PI / 2)], (q) => q.cil(0, 0, 0, 0.17, 0.03, { seg: 28 })); decal(m, [0.44, 1.81, Z1 - 0.054], [-0.28, 0, 0], [0, 0.28, 0], placa(15));
  m.mt({ c: 0x6a5030, l: L.METAL, r: 0.4, m: 0.6 }).cil(0.35, 0, 2.7, 0.13, 0.025); m.cil(0.35, 0.02, 2.7, 0.011, 1.4); m.mt({ c: [1, 0.68, 0.36], l: L.TECIDO, em: 3, uv: 5, fan: 1, res: 0.05 }).torno(0.35, 1.36, 2.7, [[0.2, 0], [0.11, 0.24]], 24);
  m.mt({ c: 0x7a3a30, l: L.CROCHE, r: 1, uv: 0.8, res: 0.09 }).torno(0, 0, 1.2, [[1.0, 0], [0.99, 0.012], [0, 0.013]], 40); m.mt({ c: 0x3a4a6a, l: L.TECIDO, r: 0.9, uv: 3, res: 0.07 }).caixa(0, 0.3, 0.33, 0.62, 0.95, 0.16, { r: 0.07 }); m.mt({ c: 0xffffff, l: L.CROCHE, r: 1, uv: 2 }).caixa(0, 0.95, 0.33, 0.4, 0.31, 0.175, { r: 0.05 });
  return { nome: 'vovo', m, luzes: [
    { g: 0, tipo: 'ret', p: [-0.4, 0.95, -1.05], u: [0.8, 0, 0], v: [0, 0.45, 0], I: 3 }, { g: 0, tipo: 'ret', p: [-1.56, 0.62, 1.57], u: [0, 0, -0.38], v: [0, 0.31, 0], I: 3.2 },
    { g: 1, tipo: 'esf', p: [1.2, 0.9, 1.6], r: 0.2, I: 0.2 }, { g: 2, tipo: 'esf', p: [0.35, 1.46, 2.68], r: 0.05, I: 1.5 }, { g: 3, tipo: 'ret', p: [-1.9, 2.55, -1.2], u: [3.8, 0, 0], v: [0, 0, 4], I: 0.03 }, { g: 4, tipo: 'ret', p: [0.7, 2.5, 3.5], u: [1, 0, 0], v: [0, 0, 0.8], I: 1.1 }] };
}

export function quartoMari(enf) {
  const m = new Malha(), X = 1.95, Z0 = -1.4, Z1 = 2.8, H = 2.6;
  m.mt({ c: 0xd8b8a0, l: L.PISO, r: 0.35, uv: 0.7, res: 0.09 }).plano([-X, 0, Z1], [2 * X, 0, 0], [0, 0, Z0 - Z1]); m.mt({ c: 0xf0dce4, l: L.REBOCO, r: 0.95, res: 0.2 }).plano([-X, H, Z0], [2 * X, 0, 0], [0, 0, Z1 - Z0]);
  const P = () => m.mt({ c: 0xffffff, l: L.LISTRAS, r: 0.85, uv: 1, res: 0.1 }); P().plano([-X, 0, Z0], [2 * X, 0, 0], [0, H, 0]); P().plano([X, 0, Z0], [0, 0, Z1 - Z0], [0, H, 0]); P().plano([-X, 0, Z1], [0, 0, Z0 - Z1], [0, H, 0]);
  P().plano([X, 0, Z1], [-X - 0.7 + 0.0 - (X - 1.95), 0, 0], [0, H, 0]); P().plano([-1.55, 0, Z1], [-0.4, 0, 0], [0, H, 0]); P().plano([-0.7, 2.05, Z1], [-0.85, 0, 0], [0, H - 2.05, 0]); batente(m, -1.55, -0.7, Z1, 0.1, 2.05); rodape(m, [X, 0, Z1], [-2.62, 0, 0], [0, 0, -1]); rodape(m, [X, 0, Z0], [0, 0, 4.2], [-1, 0, 0]); rodape(m, [-X, 0, Z1], [0, 0, -4.2], [1, 0, 0]);
  m.mt({ c: 0x9a9088, l: L.CERAMICA, r: 0.4, res: 0.15 }).plano([-2.2, 0, 4.4], [2.1, 0, 0], [0, 0, -1.6]); m.mt({ c: 0x8a8090, l: L.VELHA, r: 0.9, res: 0.15 }).plano([-0.1, 0, 4.4], [-2.1, 0, 0], [0, H, 0]); m.plano([-2.2, 0, 4.4], [0, 0, -1.6], [0, H, 0]); m.plano([-0.1, 0, 2.8], [0, 0, 1.6], [0, H, 0]);
  // cama com pelúcias
  m.mt({ c: 0xf2ecec, l: L.MADEIRA, r: 0.4, res: 0.09 }).caixa(1.35, 0.08, 1.85, 1.02, 0.26, 1.8, { r: 0.02 }); m.caixa(1.35, 0, 2.74, 1.08, 1.05, 0.06, { r: 0.03 }); m.mt({ c: 0xf5e6ea, l: L.TECIDO, r: 0.95, uv: 3, res: 0.08 }).caixa(1.35, 0.33, 1.85, 0.98, 0.2, 1.75, { r: 0.05 }); colcha(m, 0.85, 1.85, 0.98, 2.2, 0.54, 0.24, 0xd87a9a, 5);
  for (const [x, z, c, s] of [[1.12, 2.5, 0xffffff, 2], [1.6, 2.52, 0xf0a8c0, 7]]) m.mt({ c, l: L.TECIDO, r: 0.95, uv: 3 }).dentro([T(x, 0.68, z), RX(-0.5)], (q) => q.almofada(0, 0, 0, 0.46, 0.18, 0.34, { seed: s, amassa: 0.015 }));
  for (const [x, y, z, r, s, q] of [[1.3, 0.6, 2.25, 3.4, 1, 'urso'], [1.65, 0.6, 2.05, 2.8, 0.8, 'capivara'], [0.98, 0.6, 2.1, 3.0, 0.7, 'urso']]) { m.mt({}); m.dentro([T(x, y, z), RY(r), S(s)], (k) => k.cola(enf[q], { l: L.TAPETE, uv: 4 })); }
  // prateleiras
  for (const y of [1.35, 1.75]) { m.mt({ c: 0xf5f0f0, l: L.MADEIRA, r: 0.4, res: 0.1 }).caixa(0.25, y, 2.7, 1.1, 0.025, 0.18, { r: 0.005 }); } livros(m, -0.25, 1.375, 2.7, 0.35, 21); m.mt({}); m.dentro([T(0.45, 1.375, 2.68), RY(PI + 0.2), S(0.75)], (q) => q.cola(enf.urso, { l: L.TAPETE, uv: 4 })); m.dentro([T(0.0, 1.775, 2.68), RY(PI - 0.4)], (q) => q.cola(enf.capivara, { l: L.TAPETE, uv: 4 })); planta(m, 0.62, 1.775, 2.68, 0.5, 14);
  m.mt({ c: 0xffd0e0, r: 0.3 }).cil(0.25, 1.775, 2.69, 0.04, 0.13);
  // coração de neon e cordão de luzes
  m.mt({ c: [1, 0.35, 0.65], em: 2 }); m.tubo(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * PI; return [1.35 + 0.012 * 16 * sin(t) ** 3, 1.72 + 0.012 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)), 2.765]; }), 0.0085, { seg: 7, sub: 2, fecha: true });
  m.mt({ c: 0x4a4040, r: 0.6 }); const fio = (u) => [-1.94 + u * 3.88, 2.42 - 0.14 * abs(sin(u * PI * 3)), 2.76]; m.tubo(Array.from({ length: 30 }, (_, i) => fio(i / 29)), 0.0025, { seg: 4, sub: 1 }); for (let i = 1; i < 28; i++) { const p = fio(i / 28); m.mt({ c: [1, 0.78, 0.45], em: 3 }).esfera(p[0], p[1] - 0.02, p[2], 0.013, { seg: 7 }); }
  // penteadeira, espelho, tapete, cadeira
  m.mt({ c: 0xf2ecec, l: L.MADEIRA, r: 0.4, res: 0.09 }).caixa(-1.68, 0, 1.0, 0.45, 0.72, 0.95, { r: 0.015 }); m.mt({ c: 0xf0a8c0, r: 0.35 }).dentro([T(-1.9, 1.15, 1.0), RZ(-PI / 2)], (q) => q.cil(0, 0, 0, 0.3, 0.025, { seg: 34 })); m.mt({ c: 0x8890a0, l: L.METAL, r: 0.06, m: 0.9 }).dentro([T(-1.872, 1.15, 1.0), RZ(-PI / 2)], (q) => q.torno(0, 0, 0, [[0.27, 0], [0, 0.001]], 34)); for (let i = 0; i < 6; i++) m.mt({ c: [0xe05a80, 0xd0b060, 0x80a0d0][i % 3], r: 0.25 }).cil(-1.62 + (i % 2) * 0.1, 0.72, 0.68 + i * 0.12, 0.018, 0.05 + (i % 3) * 0.03, { seg: 12 });
  m.mt({ c: 0xf0c0d0, l: L.TAPETE, r: 1, uv: 1.5, res: 0.09 }).torno(-0.1, 0, 1.1, [[0.95, 0], [0.94, 0.02], [0, 0.022]], 40); m.mt({ c: 0xf0a0bc, l: L.COURO, r: 0.5, uv: 3, res: 0.07 }).caixa(0, 0.3, 0.33, 0.52, 0.98, 0.13, { r: 0.06 }); m.mt({ c: 0xffffff, l: L.COURO, r: 0.5, uv: 3, res: 0.07 }).caixa(0, 1.02, 0.32, 0.34, 0.2, 0.16, { r: 0.06 });
  const pos = (l, o, U, V) => m.mt({ c: [1, 1, 1], l, r: 0.42, res: 0.1 }).plano(o, U, V, { uv01: true }); pos(L.POSTER2, [X - 0.006, 1.2, 0.5], [0, 0, 0.5], [0, 0.72, 0]); pos(L.POSTER4, [-X + 0.006, 1.3, 2.3], [0, 0, -0.45], [0, 0.64, 0]);
  return { nome: 'mari', m, luzes: [
    { g: 0, tipo: 'ret', p: [-0.4, 1.0, -1.05], u: [0.8, 0, 0], v: [0, 0.6, 0], I: 3.6 }, { g: 1, tipo: 'esf', p: [1.35, 1.75, 2.6], r: 0.14, I: 0.45 }, { g: 1, tipo: 'ret', p: [-1.9, 2.55, -1.3], u: [0, 0, 4], v: [0.03, 0, 0], I: 3, dupla: true },
    { g: 2, tipo: 'ret', p: [-1.9, 2.32, 2.7], u: [3.8, 0, 0], v: [0, 0.08, 0], I: 0.9, dupla: true }, { g: 3, tipo: 'ret', p: [-1.8, 2.55, -1.2], u: [3.6, 0, 0], v: [0, 0, 3.8], I: 0.03 }, { g: 4, tipo: 'ret', p: [-1.6, 2.5, 3.2], u: [1.1, 0, 0], v: [0, 0, 0.7], I: 1.0 }] };
}
