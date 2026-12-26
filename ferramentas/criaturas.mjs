// Escultura dos personagens. Tudo original, descrito por funções de distância.
// Cada personagem = lista de partes rígidas { nome, pai, em:[x,y,z], f, c, de, ate, passo }.
import { esf, elip, caps, cx, toro, smin, smax, rot, fbm, ruido } from './sdf.mjs';
import { CAM } from '../src/camadas.js';

const { min, max, abs, sqrt, sin, cos, hypot, PI, atan2, floor } = Math;
const mix = (a, b, t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); };
const passo = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mat = (c, l, r, e = 0) => [c[0], c[1], c[2], l, r, e];

// Mão comprida; aponta para -Y. s = lado (+1/-1), g = quanto os dedos curvam, L = comprimento
function mao(s, L = 0.2, g = 0.35, esp = 1) {
  const D = [];
  for (let i = 0; i < 4; i++) {
    const x0 = (i - 1.5) * 0.021 * esp, a = (i - 1.5) * 0.1, k = [0.9, 1, 0.97, 0.8][i] * L;
    let p = [x0, -0.075 * esp, 0], an = 0.12; const seg = [];
    for (let j = 0; j < 3; j++) { const q = [p[0] + sin(a) * k * 0.3, p[1] - cos(an) * k * 0.36, p[2] + sin(an) * k * 0.36]; seg.push([p, q, (0.0098 - j * 0.0018) * esp, (0.0085 - j * 0.002) * esp]); p = q; an += g; }
    D.push(seg);
  }
  const pol = [[[-s * 0.03 * esp, -0.02, 0.005], [-s * 0.062 * esp, -0.075, 0.03], 0.012 * esp, 0.01 * esp], [[-s * 0.062 * esp, -0.075, 0.03], [-s * 0.06 * esp, -0.075 - L * 0.3, 0.055], 0.0095 * esp, 0.005 * esp]];
  return {
    d(x, y, z) {
      let d = elip(x, y, z, 0, -0.045, 0, 0.042 * esp, 0.055, 0.02 * esp);
      for (const seg of D) { let q = 9; for (const [a, b, r1, r2] of seg) q = smin(q, caps(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], r1, r2), 0.006); for (const [, b, , r] of seg) q = smin(q, esf(x, y, z, b[0], b[1], b[2], r * 1.12), 0.004); d = smin(d, q, 0.012); }
      let p = 9; for (const [a, b, r1, r2] of pol) p = smin(p, caps(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], r1, r2), 0.008);
      return smin(d, p, 0.016);
    },
    ponta: (y) => passo(-0.07 - L * 0.78, -0.07 - L * 0.98, y),
    fundo: -0.1 - L * 1.12,
  };
}

// ───────────────────────────── O LURKER ─────────────────────────────
function lurker() {
  const pele = (x, y, z) => { const v = abs(ruido(x * 34, y * 34, z * 34)), m = fbm(x * 14, y * 14, z * 14); let c = mix([0.66, 0.63, 0.62], [0.47, 0.4, 0.47], 0.5 + m * 1.4); if (v < 0.09) c = mix(c, [0.33, 0.2, 0.36], (0.09 - v) * 8); return c; };
  const pano = (x, y, z) => mix([0.15, 0.09, 0.2], [0.09, 0.06, 0.12], 0.5 + fbm(x * 20, y * 20, z * 20) * 1.5);
  const linha = (x) => 0.066 + 5.2 * x * x; // curva do sorriso
  const cranio = (x, y, z) => {
    let d = elip(x, y, z, 0, 0.165, 0.005, 0.108, 0.142, 0.122);
    d = smin(d, elip(x, y, z, 0, 0.075, 0.045, 0.088, 0.075, 0.082), 0.05);
    const ax = abs(x);
    d = smin(d, elip(ax, y, z, 0.072, 0.118, 0.074, 0.032, 0.02, 0.03), 0.03); // maçãs do rosto
    d = smin(d, caps(ax, y, z, 0.015, 0.212, 0.115, 0.082, 0.203, 0.075, 0.014, 0.012), 0.022); // sobrancelha
    d = smax(d, -elip(ax, y, z, 0.047, 0.168, 0.125, 0.036, 0.034, 0.036), 0.016); // órbitas
    d = smax(d, -caps(ax, y, z, 0.007, 0.118, 0.132, 0.013, 0.132, 0.128, 0.0045), 0.004); // narinas
    d = smax(d, -elip(ax, y, z, 0.092, 0.1, 0.055, 0.02, 0.05, 0.05), 0.03); // bochecha funda
    d += fbm(x * 38, y * 26, z * 38) * 0.0026 + abs(ruido(x * 16, y * 70, z * 16)) * 0.0012 * passo(0.19, 0.24, y);
    return d;
  };
  const boca = (x, y, z) => elip(x, y, z, 0, 0.07, 0.055, 0.082, 0.05, 0.078);
  const superf = (x, y) => { const q = 1 - (x / 0.092) ** 2; return 0.038 + 0.083 * sqrt(max(0, q)) - 0.004; };
  const dentes = (x, y, z, cima) => {
    let d = 9; const P = 0.0098, i0 = floor(x / P);
    for (let i = i0 - 1; i <= i0 + 2; i++) { const tx = (i + 0.5) * P; if (abs(tx) > 0.081) continue; const h = 0.021 + 0.008 * ruido(i * 3.7, cima ? 1 : 7, 0), yb = linha(tx) + (cima ? 0.012 : -0.013), z0 = superf(tx, yb) - 0.006, jx = 0.0022 * ruido(i * 5.1, 2, 3); d = min(d, caps(x, y, z, tx, yb, z0, tx + jx, yb + (cima ? -h : h), z0 + 0.004, 0.0052, 0.0011)); }
    return d;
  };
  const capuz = (x, y, z) => {
    let d = max(elip(x, y, z, 0, 0.165, -0.022, 0.15, 0.192, 0.165), -elip(x, y, z, 0, 0.16, -0.012, 0.135, 0.176, 0.152));
    d = smax(d, -elip(x, y, z, 0, 0.13, 0.175, 0.118, 0.165, 0.15), 0.012);
    return d + fbm(x * 9, y * 7, z * 9) * 0.012 + sin((y + abs(x) * 0.7) * 62) * 0.0016;
  };
  const olho = (x, y, z) => esf(abs(x), y, z, 0.046, 0.168, 0.094, 0.0305);
  const corCab = (x, y, z) => {
    if (olho(x, y, z) < 0.0014) { const r = hypot(abs(x) - 0.046, y - 0.168); return r < 0.0065 ? mat([0.01, 0.01, 0.01], CAM.LISO, 0.05, 0) : r < 0.0098 ? mat([1, 0.85, 0.4], CAM.LISO, 0.1, 1) : mat(mix([0.95, 0.93, 0.8], [0.75, 0.3, 0.25], passo(0.016, 0.03, r) * 0.8), CAM.LISO, 0.1, 2); }
    if (min(dentes(x, y, z, true), dentes(x, y, z, false)) < 0.0012) return mat(mix([0.72, 0.66, 0.46], [0.35, 0.22, 0.12], 0.4 + ruido(x * 90, y * 60, 1) * 0.6), CAM.LISO, 0.25);
    if (capuz(x, y, z) < 0.0018) return mat(pano(x, y, z), CAM.PANO, 0.95);
    if (boca(x, y, z) < 0.003) return mat([0.16, 0.02, 0.03], CAM.LISO, 0.2);
    let c = pele(x, y, z); const o = hypot(abs(x) - 0.047, (y - 0.166) * 1.1); c = mix(c, [0.16, 0.09, 0.14], passo(0.056, 0.026, o)); const b = abs(y - linha(x)); if (abs(x) < 0.1 && z > 0.03) c = mix(c, [0.3, 0.05, 0.07], passo(0.02, 0.006, b));
    return mat(c, CAM.PELE, 0.48);
  };
  const cab = (x, y, z) => {
    let d = max(cranio(x, y, z), linha(x) + 0.004 - y); d = smax(d, -boca(x, y, z), 0.004);
    if (z < 0) d = min(d, cranio(x, y, z) + 0.004); // nuca inteira
    return min(d, olho(x, y, z), dentes(x, y, z, true), capuz(x, y, z));
  };
  const mand = (x, y, z) => { let d = max(cranio(x, y, z), y - linha(x) + 0.004, -z - 0.005); d = smax(d, -boca(x, y, z), 0.004); return min(d, dentes(x, y, z, false)); };
  const tronco = (x, y, z) => {
    const ax = abs(x);
    let d = elip(x, y, z, 0, -0.12, -0.05, 0.17, 0.2, 0.125);
    d = smin(d, elip(x, y, z, 0, -0.38, -0.06, 0.125, 0.17, 0.1), 0.09);
    d = smin(d, caps(ax, y, z, 0.03, -0.01, -0.05, 0.19, -0.07, -0.03, 0.062, 0.058), 0.05);
    d = smin(d, toro(x, y * 1.0, z, 0, 0.005, -0.02, 0.105, 0.045), 0.05); // gola caída
    d += fbm(x * 8, y * 6, z * 8) * 0.024 + sin(y * 48 + x * 14 + fbm(x * 6, y * 6, z * 6) * 9) * 0.0042;
    let p = 9; // pernas encolhidas
    p = min(p, caps(ax, y, z, 0.09, -0.5, -0.03, 0.17, -0.42, 0.24, 0.062, 0.045)); p = smin(p, caps(ax, y, z, 0.17, -0.42, 0.24, 0.13, -0.78, 0.14, 0.043, 0.03), 0.03); p = smin(p, caps(ax, y, z, 0.13, -0.79, 0.13, 0.15, -0.81, 0.29, 0.03, 0.022), 0.025);
    return smin(d, p + fbm(x * 18, y * 18, z * 18) * 0.005, 0.03);
  };
  const braco = (s) => ({ f: (x, y, z) => caps(x, y, z, 0, 0.02, 0, s * 0.01, -0.33, 0.01, 0.05, 0.036) + fbm(x * 12, y * 10, z * 12) * 0.012 + sin(y * 70 + x * 20) * 0.002, c: (x, y, z) => mat(pano(x, y, z), CAM.PANO, 0.95) });
  const ante = (s) => { const m = mao(s, 0.235, 0.32, 1.02); const manga = (x, y, z) => max(caps(x, y, z, 0, 0.02, 0, 0, -0.17, 0, 0.041, 0.047), -(y + 0.16 + ruido(x * 50, 0, z * 50) * 0.02)) + fbm(x * 14, y * 12, z * 14) * 0.009; const osso = (x, y, z) => smin(caps(x, y, z, 0, 0, 0, 0, -0.36, 0, 0.026, 0.017), m.d(x, y + 0.36, z), 0.02) + fbm(x * 40, y * 25, z * 40) * 0.0018; return { f: (x, y, z) => min(manga(x, y, z), osso(x, y, z)), c: (x, y, z) => manga(x, y, z) < osso(x, y, z) ? mat(pano(x, y, z), CAM.PANO, 0.95) : mat(mix(pele(x, y, z), [0.07, 0.05, 0.06], m.ponta(y + 0.36)), CAM.PELE, 0.45), fundo: -0.36 + m.fundo }; };
  const A = ante(1), B = ante(-1), P = braco(1), Q = braco(-1);
  return [
    { nome: 'tronco', em: [0, 0, 0], f: tronco, c: (x, y, z) => mat(pano(x, y, z), CAM.PANO, 0.95), de: [-0.32, -0.9, -0.3], ate: [0.32, 0.14, 0.4], passo: 0.0125 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 0.03, 0.05], f: cab, c: corCab, de: [-0.19, -0.06, -0.24], ate: [0.19, 0.4, 0.2], passo: 0.0045 },
    { nome: 'mandibula', pai: 'cabeca', em: [0, 0, 0], f: mand, c: corCab, de: [-0.12, -0.06, -0.03], ate: [0.12, 0.13, 0.17], passo: 0.004 },
    { nome: 'bracoD', pai: 'tronco', em: [0.21, -0.07, -0.03], ...P, de: [-0.09, -0.42, -0.09], ate: [0.1, 0.1, 0.1], passo: 0.011 },
    { nome: 'anteD', pai: 'bracoD', em: [0.01, -0.33, 0.01], ...A, de: [-0.13, A.fundo - 0.02, -0.08], ate: [0.13, 0.08, 0.24], passo: 0.0058 },
    { nome: 'bracoE', pai: 'tronco', em: [-0.21, -0.07, -0.03], ...Q, de: [-0.1, -0.42, -0.09], ate: [0.09, 0.1, 0.1], passo: 0.011 },
    { nome: 'anteE', pai: 'bracoE', em: [-0.01, -0.33, 0.01], ...B, de: [-0.13, B.fundo - 0.02, -0.08], ate: [0.13, 0.08, 0.24], passo: 0.0058 },
  ];
}

// ─────────────────────────── O ENTREGADOR ───────────────────────────
function entregador() {
  const suj = (x, y, z) => fbm(x * 7 + 3, y * 7, z * 7, 4);
  const capa = (x, y, z) => mix([0.78, 0.29, 0.05], [0.3, 0.12, 0.05], 0.38 + suj(x, y, z) * 1.5);
  const FAIXA = [0.86, 0.88, 0.84];
  const casco = (x, y, z) => { let d = elip(x, y, z, 0, 0.17, -0.01, 0.146, 0.165, 0.172); return smin(d, elip(x, y, z, 0, 0.09, 0.055, 0.118, 0.08, 0.128), 0.05); };
  const visor = (x, y, z) => cx(x, y - 0.012 * sin((x + 0.1) * 5), z, 0, 0.185, 0.2, 0.128, 0.05, 0.2, 0.045);
  const corte = 0.108;
  const dentesE = (x, y, z, cima) => { let d = 9; const P = 0.0175, i0 = floor(x / P); for (let i = i0 - 1; i <= i0 + 2; i++) { const tx = (i + 0.5) * P; if (abs(tx) > 0.098) continue; const zz = 0.052 + 0.125 * sqrt(max(0, 1 - (tx / 0.118) ** 2)) - 0.013, h = 0.032 + 0.013 * ruido(i * 4.3, cima ? 2 : 9, 0); d = min(d, caps(x, y, z, tx, corte + (cima ? 0.014 : -0.018), zz, tx + 0.003 * ruido(i, 5, 5), corte + (cima ? -h : h) * 0.8, zz + 0.004, 0.0085, 0.0013)); } return d; };
  const cabeca = (x, y, z) => {
    const c = casco(x, y, z); let d = smax(c, -max(visor(x, y, z), -(c + 0.02)), 0.006);
    d = min(d, max(c + 0.016, visor(x, y, z) - 0.02)); // viseira funda
    d = smin(d, max(toro(x, y, z, 0, 0.245, 0.0, 0.15, 0.007), -z), 0.008);
    d = max(d, corte + 0.004 - y); d = smax(d, -elip(x, y, z, 0, 0.09, 0.07, 0.094, 0.055, 0.1), 0.006);
    d = min(d, caps(x, y, z, 0, -0.09, -0.02, 0, 0.1, -0.02, 0.062, 0.07) + fbm(x * 30, y * 30, z * 30) * 0.004, dentesE(x, y, z, true));
    d = min(d, cx(abs(x), y, z, 0.148, 0.18, 0.0, 0.012, 0.03, 0.03, 0.01));
    const ol = min(esf(x, y, z, 0.05, 0.188, 0.132, 0.02), esf(x, y, z, -0.047, 0.182, 0.13, 0.024));
    return min(d, ol);
  };
  const corCab = (x, y, z) => {
    const o1 = hypot(x - 0.05, y - 0.188), o2 = hypot(x + 0.047, y - 0.182);
    if (esf(x, y, z, 0.05, 0.188, 0.132, 0.02) < 0.0016 || esf(x, y, z, -0.047, 0.182, 0.13, 0.024) < 0.0016) return min(o1, o2) < 0.0055 ? mat([0.02, 0, 0], CAM.LISO, 0.1) : mat([1, 0.42, 0.06], CAM.LISO, 0.2, 1);
    if (min(dentesE(x, y, z, true), dentesE(x, y, z, false)) < 0.0015) return mat(mix([0.76, 0.68, 0.5], [0.3, 0.15, 0.08], 0.35 + ruido(x * 80, y * 50, 2) * 0.6), CAM.LISO, 0.28);
    if (y < 0.09 && z < 0.03 && hypot(x, z + 0.02) < 0.085) return mat([0.12, 0.05, 0.05], CAM.PELE, 0.6);
    if (elip(x, y, z, 0, 0.09, 0.07, 0.094, 0.055, 0.1) < 0.004) return mat([0.2, 0.02, 0.02], CAM.PELE, 0.15);
    if (visor(x, y, z) < 0.012 && z > 0.03 && casco(x, y, z) < -0.004) { const r = abs(ruido(x * 26, y * 26, 3)); return mat(r < 0.05 ? [0.5, 0.5, 0.55] : [0.012, 0.012, 0.02], CAM.LISO, 0.06); }
    const f = abs(x) < 0.018 || (abs(x) > 0.03 && abs(x) < 0.036); const arr = passo(0.12, 0.3, fbm(x * 30, y * 9, z * 30));
    return mat(mix(f ? [0.8, 0.3, 0.06] : [0.055, 0.055, 0.065], [0.33, 0.32, 0.3], arr * 0.8), CAM.METAL, 0.24);
  };
  const mand = (x, y, z) => { const c = casco(x, y, z); let d = max(c, y - corte + 0.004, -z + 0.0); d = smax(d, -elip(x, y, z, 0, 0.095, 0.07, 0.094, 0.055, 0.1), 0.006); return min(d, dentesE(x, y, z, false)); };
  const tronco = (x, y, z) => {
    const ax = abs(x), t = passo(1.45, 0.62, y);
    let d = elip(x, y, z, 0, 1.38, 0, 0.225, 0.2, 0.15);
    d = smin(d, caps(ax, y, z, 0.06, 1.53, -0.01, 0.235, 1.49, -0.01, 0.075, 0.072), 0.07);
    d = smin(d, elip(x, y, z, 0, 1.1, 0.01, 0.185, 0.34, 0.14), 0.09);
    const a = atan2(z, x), R = 0.19 + 0.09 * t + 0.014 * sin(a * 9 + y * 3) * t + 0.01 * sin(a * 17 - y * 5) * t; // saia da capa
    const saia = max((hypot(x * 0.86, z * 1.12) - R) * 0.8, y - 1.15, 0.6 + 0.035 * ruido(x * 13, 0, z * 13) - y);
    d = smin(d, saia, 0.06);
    d = smin(d, toro(x, y, z, 0, 1.6, -0.015, 0.082, 0.032), 0.02);
    d += fbm(x * 9, y * 5, z * 9) * 0.02 + sin(y * 30 + x * 18 + fbm(x * 5, y * 4, z * 5) * 10) * 0.0035;
    d = smax(d, -caps(x, y, z, 0, 0.7, 0.24, 0, 1.55, 0.155, 0.005), 0.006); // zíper
    for (const s of [1, -1]) d = smin(d, max(abs(x - s * 0.125) - 0.022, abs(hypot(x * 0.9, z, 0) - 0.166) - 0.012, 1.14 - y, y - 1.6), 0.006); // alças
    return d;
  };
  const corTr = (x, y, z) => {
    if (abs(abs(x) - 0.125) < 0.023 && y > 1.14 && y < 1.57 && z > 0.05) return mat([0.05, 0.05, 0.055], CAM.TECIDO, 0.9);
    if ((abs(y - 1.03) < 0.027 || abs(y - 1.24) < 0.027) && fbm(x * 22, y * 22, z * 22) < 0.24) return mat(FAIXA, CAM.TECIDO, 0.35, 3);
    if (y < 0.7) return mat(mix(capa(x, y, z), [0.08, 0.05, 0.04], passo(0.75, 0.58, y)), CAM.PANO, 0.5);
    return mat(capa(x, y, z), CAM.PANO, 0.42);
  };
  const manga = (L) => (x, y, z) => caps(x, y, z, 0, 0.02, 0, 0, -L, 0, 0.074, 0.06) + fbm(x * 11, y * 7, z * 11) * 0.018 + sin(y * 52 + x * 22 + z * 15) * 0.003;
  const corMg = (x, y, z) => abs(y + 0.2) < 0.022 ? mat(FAIXA, CAM.TECIDO, 0.35, 3) : mat(capa(x, y + 1.4, z), CAM.PANO, 0.42);
  const ante = (s) => { const m = mao(s, 0.2, 0.42, 1.3), mg = (x, y, z) => max(manga(0.3)(x, y, z), -0.3 - y) , pu = (x, y, z) => toro(x, y, z, 0, -0.3, 0, 0.05, 0.014), lu = (x, y, z) => smin(caps(x, y, z, 0, -0.28, 0, 0, -0.36, 0, 0.036, 0.034), m.d(x, y + 0.36, z), 0.02) + fbm(x * 30, y * 30, z * 30) * 0.002; return { f: (x, y, z) => min(mg(x, y, z), pu(x, y, z), lu(x, y, z)), c: (x, y, z) => lu(x, y, z) < min(mg(x, y, z), pu(x, y, z)) ? mat(mix([0.045, 0.045, 0.05], [0.16, 0.03, 0.02], passo(0.1, 0.4, fbm(x * 20, y * 20, z * 20) + (y < -0.5 ? 0.2 : 0))), CAM.COURO, 0.5) : corMg(x, y + 0.05, z), fundo: -0.36 + m.fundo }; };
  const coxa = (x, y, z) => caps(x, y, z, 0, 0.03, 0, 0, -0.43, 0.01, 0.092, 0.066) + fbm(x * 9, y * 7, z * 9) * 0.02 + sin(y * 38 + x * 20) * 0.0025;
  const bota = (x, y, z) => { let d = smin(caps(x, y, z, 0, -0.17, -0.005, 0, -0.38, -0.005, 0.066, 0.056), elip(x, y, z, 0, -0.405, 0.06, 0.056, 0.05, 0.125), 0.05); d = max(d, -0.455 - y); return min(smin(d, max(elip(x, y, z, 0, -0.43, 0.05, 0.064, 0.05, 0.145), abs(y + 0.44) - 0.018), 0.008), toro(x, y, z, 0, -0.165, -0.005, 0.06, 0.012)) + abs(sin(y * 95)) * (y > -0.36 && z > 0.03 ? 0.003 : 0); };
  const canela = (x, y, z) => min(caps(x, y, z, 0, 0.0, 0.0, 0, -0.2, 0, 0.066, 0.055) + fbm(x * 10, y * 8, z * 10) * 0.016, bota(x, y, z));
  const corCan = (x, y, z) => bota(x, y, z) < 0.002 ? mat(mix([0.05, 0.045, 0.045], [0.22, 0.17, 0.11], passo(-0.3, -0.46, y) * (0.5 + fbm(x * 20, y * 20, z * 20))), CAM.COURO, 0.42) : mat([0.075, 0.08, 0.1], CAM.PANO, 0.85);
  const bolsa = (x, y, z) => { let d = cx(x, y, z, 0, 0, 0, 0.225, 0.24, 0.2, 0.03) + fbm(x * 6, y * 6, z * 6) * 0.016; d = min(d, cx(x, y, z, 0, 0.215, 0, 0.234, 0.038, 0.21, 0.02) + fbm(x * 9, y * 9, z * 9) * 0.008); return smin(d, max(abs(abs(x) - 0.13) - 0.016, abs(z + 0.2) - 0.008, abs(y) - 0.24), 0.006); };
  const corBolsa = (x, y, z) => {
    const b = z < -0.15, r = hypot(x, y + 0.03);
    if (b) { // carinha sorridente pichada
      const ex = abs(abs(x) - 0.055), ey = abs(y - 0.02), xis = max(ex, ey) < 0.024 && abs(ex - ey) < 0.0075, bo = abs(r - 0.1) < 0.008 && y < -0.055, dente = y < -0.05 && r > 0.082 && r < 0.12 && abs(((x * 60) % 1 + 1) % 1 - 0.5) < 0.1 && y < -0.075;
      if (xis || bo || dente || abs(r - 0.14) < 0.007) return mat([0.03, 0.02, 0.02], CAM.TECIDO, 0.7);
    }
    if (abs(abs(y) - 0.0) < 0.0 || (abs(z) < 0.19 && abs(x) > 0.2 && abs(y + 0.02) < 0.028)) return mat(FAIXA, CAM.TECIDO, 0.35, 3);
    return mat(mix([0.82, 0.24, 0.06], [0.24, 0.08, 0.05], 0.3 + suj(x + 2, y * 1.3, z) * 1.6), CAM.TECIDO, 0.6);
  };
  const sacola = (x, y, z) => { const am = fbm(x * 13, y * 13, z * 13, 4) * 0.045; let d = elip(x, y, z, 0, -0.2, 0, 0.125, 0.15, 0.085) + am; d = smin(d, caps(x, y, z, 0, -0.1, 0, 0, -0.03, 0, 0.055, 0.02) + am * 0.5, 0.05); return min(d, toro(x, y, z, 0, 0.0, 0, 0.036, 0.007, 'x')); };
  const A = ante(1), B = ante(-1), M = manga(0.32);
  return [
    { nome: 'tronco', em: [0, 0, 0], f: tronco, c: corTr, de: [-0.36, 0.53, -0.32], ate: [0.36, 1.7, 0.32], passo: 0.0125 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 1.62, 0.02], f: cabeca, c: corCab, de: [-0.19, -0.1, -0.21], ate: [0.19, 0.36, 0.22], passo: 0.0052 },
    { nome: 'mandibula', pai: 'cabeca', em: [0, 0, 0], f: mand, c: corCab, de: [-0.15, -0.02, -0.02], ate: [0.15, 0.17, 0.22], passo: 0.0046 },
    { nome: 'mochila', pai: 'tronco', em: [0, 1.28, -0.36], f: bolsa, c: corBolsa, de: [-0.27, -0.28, -0.25], ate: [0.27, 0.28, 0.25], passo: 0.0088 },
    { nome: 'bracoD', pai: 'tronco', em: [0.255, 1.485, -0.01], f: M, c: corMg, de: [-0.12, -0.42, -0.12], ate: [0.12, 0.13, 0.12], passo: 0.0125 },
    { nome: 'anteD', pai: 'bracoD', em: [0, -0.32, 0], ...A, de: [-0.16, A.fundo - 0.02, -0.1], ate: [0.16, 0.12, 0.25], passo: 0.0072 },
    { nome: 'sacola', pai: 'anteD', em: [0, -0.46, 0.05], f: sacola, c: (x, y, z) => mat(mix([0.82, 0.82, 0.8], [0.42, 0.02, 0.02], passo(0.0, 0.3, fbm(x * 9 + 4, y * 9, z * 9) - (y + 0.18) * 1.6)), CAM.LISO, 0.3), de: [-0.17, -0.38, -0.13], ate: [0.17, 0.06, 0.13], passo: 0.0085 },
    { nome: 'bracoE', pai: 'tronco', em: [-0.255, 1.485, -0.01], f: M, c: corMg, de: [-0.12, -0.42, -0.12], ate: [0.12, 0.13, 0.12], passo: 0.0125 },
    { nome: 'anteE', pai: 'bracoE', em: [0, -0.32, 0], ...B, de: [-0.16, B.fundo - 0.02, -0.1], ate: [0.16, 0.12, 0.25], passo: 0.0072 },
    { nome: 'coxaD', pai: 'tronco', em: [0.105, 0.9, 0], f: coxa, c: () => mat([0.075, 0.08, 0.1], CAM.PANO, 0.85), de: [-0.12, -0.52, -0.12], ate: [0.12, 0.14, 0.12], passo: 0.014 },
    { nome: 'canelaD', pai: 'coxaD', em: [0, -0.43, 0.01], f: canela, c: corCan, de: [-0.1, -0.5, -0.12], ate: [0.1, 0.09, 0.22], passo: 0.01 },
    { nome: 'coxaE', pai: 'tronco', em: [-0.105, 0.9, 0], f: coxa, c: () => mat([0.075, 0.08, 0.1], CAM.PANO, 0.85), de: [-0.12, -0.52, -0.12], ate: [0.12, 0.14, 0.12], passo: 0.014 },
    { nome: 'canelaE', pai: 'coxaE', em: [0, -0.43, 0.01], f: canela, c: corCan, de: [-0.1, -0.5, -0.12], ate: [0.1, 0.09, 0.22], passo: 0.01 },
  ];
}

// ─────────────────────────── A MODERADORA ───────────────────────────
function moderadora() {
  const pele = (x, y, z) => { const v = abs(ruido(x * 30, y * 30, z * 30)); let c = mix([0.72, 0.75, 0.7], [0.45, 0.52, 0.46], 0.5 + fbm(x * 12, y * 12, z * 12) * 1.4); return v < 0.07 ? mix(c, [0.12, 0.3, 0.2], (0.07 - v) * 10) : c; };
  const rosto = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 0.15, 0.01, 0.088, 0.135, 0.1);
    d = smin(d, elip(x, y, z, 0, 0.055, 0.045, 0.05, 0.055, 0.05), 0.05);
    d = smin(d, elip(ax, y, z, 0.058, 0.115, 0.06, 0.024, 0.016, 0.024), 0.025);
    d = smin(d, caps(x, y, z, 0, 0.23, 0.095, 0, 0.255, 0.075, 0.018), 0.03);
    d = smax(d, -elip(x, y, z, 0, 0.168, 0.125, 0.034, 0.062, 0.045), 0.012); // olho vertical único
    d = smax(d, -elip(ax, y, z, 0.075, 0.075, 0.05, 0.02, 0.045, 0.04), 0.025);
    const yb = 0.062 - 9 * x * x * 0.4; d = smax(d, -caps(ax, y, z, 0, 0.066, 0.094, 0.036, 0.056, 0.074, 0.0032), 0.004);
    return d + fbm(x * 40, y * 26, z * 40) * 0.0018 + 0 * yb;
  };
  const olho = (x, y, z) => elip(x, y, z, 0, 0.168, 0.078, 0.031, 0.056, 0.034);
  const cabelo = (x, y, z) => {
    const ax = abs(x), a = atan2(z, x), fio = sin(a * 44 + fbm(x * 9, y * 3, z * 9) * 7) * 0.0032 + sin(a * 97 + y * 6) * 0.0014;
    let d = max(elip(x, y, z, 0, 0.165, -0.018, 0.112, 0.152, 0.122), -elip(x, y, z, 0, 0.12, 0.14, 0.063, 0.2, 0.12));
    let m = 9; for (const [px, pz, r, L] of [[0.088, 0.045, 0.034, 0.62], [0.1, -0.02, 0.042, 0.72], [0.07, -0.085, 0.05, 0.8], [0, -0.1, 0.055, 0.84]]) m = smin(m, caps(ax, y, z, px, 0.17, pz, px * 1.25 + 0.012 * sin(y * 9), 0.17 - L, pz * 1.1 - 0.02, r, 0.012), 0.03);
    d = smin(d, m, 0.03);
    return (d + fio) * 0.85;
  };
  const espadas = (x, y, z) => { // coroa de lâminas verdes atrás da cabeça
    let d = 9; for (let i = -3; i <= 3; i++) { const an = i * 0.36, [X, Y] = rot(x, y - 0.17, an), L = 0.21 - abs(i) * 0.014; const lam = max(abs(X) - 0.014 * passo(0.19 + L, 0.19 + L - 0.07, Y), abs(z + 0.115) - 0.0035, 0.19 - Y, Y - 0.19 - L); d = min(d, lam, cx(X, Y, z, 0, 0.187, -0.115, 0.034, 0.007, 0.008, 0.004), caps(X, Y, z, 0, 0.185, -0.115, 0, 0.14, -0.115, 0.0068)); } return d;
  };
  const cabeca = (x, y, z) => min(rosto(x, y, z), olho(x, y, z), cabelo(x, y, z), espadas(x, y, z), caps(x, y, z, 0, -0.1, -0.01, 0, 0.06, 0.0, 0.034, 0.036));
  const corCab = (x, y, z) => {
    if (espadas(x, y, z) < 0.0016) return hypot(x, y - 0.17) > 0.198 ? mat([0.15, 1, 0.5], CAM.METAL, 0.2, 1) : mat([0.5, 0.42, 0.2], CAM.METAL, 0.3);
    if (olho(x, y, z) < 0.0016) { const r = hypot(x, y - 0.168), v = abs(x) / 0.0058 + ((y - 0.168) / 0.021) ** 2; return v < 1 ? mat([0, 0.01, 0], CAM.LISO, 0.05) : r < 0.0235 ? mat(mix([0.25, 1, 0.5], [0.02, 0.5, 0.2], r / 0.0235 + ruido(atan2(y - 0.168, x) * 9, 0, 0) * 0.4), CAM.LISO, 0.08, 1) : mat(mix([0.92, 0.93, 0.86], [0.6, 0.2, 0.18], passo(0.028, 0.055, r)), CAM.LISO, 0.1, 2); }
    if (cabelo(x, y, z) < 0.002) return mat(mix([0.028, 0.03, 0.034], [0.07, 0.08, 0.08], ruido(x * 60, y * 5, z * 60)), CAM.LISO, 0.34);
    let c = pele(x, y, z); c = mix(c, [0.1, 0.14, 0.11], passo(0.058, 0.034, hypot(x * 1.5, (y - 0.168) * 0.8))); if (abs(y - 0.063) < 0.007 && abs(x) < 0.04 && z > 0) c = [0.12, 0.02, 0.03];
    return mat(c, CAM.PELE, 0.42);
  };
  const vestido = (x, y, z) => {
    const ax = abs(x), a = atan2(z, x), t = passo(1.35, 0.05, y);
    let d = elip(x, y, z, 0, 1.62, 0, 0.14, 0.2, 0.095); d = smin(d, caps(ax, y, z, 0.03, 1.8, -0.01, 0.15, 1.755, -0.01, 0.034, 0.036), 0.05); d = smin(d, elip(x, y, z, 0, 1.36, 0, 0.098, 0.2, 0.078), 0.07);
    const R = 0.1 + 0.27 * t * t + 0.1 * t + (0.02 * sin(a * 7 + y * 1.6) + 0.012 * sin(a * 15 - y * 3)) * (0.3 + t);
    const saia = max((hypot(x, z * 1.15) - R) * 0.7, y - 1.36, 0.06 + 0.16 * abs(ruido(a * 3.4, 1, 0)) + 0.05 * ruido(a * 9, 4, 0) - y);
    d = smin(d, saia, 0.07); d = smin(d, toro(x, y, z, 0, 1.86, -0.005, 0.045, 0.016), 0.02);
    return d + fbm(x * 12, y * 5, z * 12) * 0.008;
  };
  const corV = (x, y, z) => { const r = abs(ruido(x * 16, y * 11, z * 16)); let c = mix([0.035, 0.05, 0.045], [0.06, 0.09, 0.08], 0.5 + fbm(x * 8, y * 8, z * 8)); if (y > 1.3 && r < 0.045) return mat([0.08, 0.45, 0.25], CAM.TECIDO, 0.5); return mat(c, CAM.TECIDO, 0.72); };
  const braco = (x, y, z) => caps(x, y, z, 0, 0.01, 0, 0, -0.36, 0, 0.037, 0.026) + sin(y * 60) * 0.0012 + fbm(x * 16, y * 9, z * 16) * 0.006;
  const ante = (s) => { const m = mao(s, 0.25, 0.3, 0.92), mg = (x, y, z) => max((hypot(x, z) - (0.032 + 0.055 * passo(0.02, -0.26, y))) * 0.8, y - 0.02, -0.26 + 0.05 * ruido(atan2(z, x) * 3, 0, 0) - y, -(hypot(x, z) - (0.022 + 0.055 * passo(0.02, -0.26, y)))), os = (x, y, z) => smin(caps(x, y, z, 0, 0, 0, 0, -0.38, 0, 0.022, 0.0145), m.d(x, y + 0.38, z), 0.018) + fbm(x * 40, y * 25, z * 40) * 0.0014; return { f: (x, y, z) => min(mg(x, y, z), os(x, y, z)), c: (x, y, z) => mg(x, y, z) < os(x, y, z) ? corV(x, y, z) : mat(mix(pele(x, y, z), [0.03, 0.14, 0.09], m.ponta(y + 0.38)), CAM.PELE, 0.4), fundo: -0.38 + m.fundo }; };
  const martelo = (x, y, z) => { let d = caps(x, y, z, 0, 0.18, 0, 0, -0.52, 0, 0.015, 0.018) + sin(y * 90) * 0.0008; const Z = z, X = x, Y = y + 0.55; d = min(d, smax(hypot(X, Y) - 0.092, abs(Z) - 0.155, 0.012)); for (const q of [0.13, 0.0, -0.13]) d = min(d, smax(hypot(X, Y) - 0.102, abs(Z - q) - (q ? 0.017 : 0.012), 0.006)); return d; };
  const corM = (x, y, z) => { const Y = y + 0.55, r = hypot(x, Y); if (abs(z) > 0.15 && abs(r - 0.055) < 0.006) return mat([0.2, 1, 0.5], CAM.LISO, 0.3, 1); if (r < 0.11 && r > 0.0945) return mat([0.62, 0.5, 0.22], CAM.METAL, 0.28); return mat(mix([0.26, 0.12, 0.06], [0.12, 0.05, 0.03], 0.5 + ruido(x * 30, y * 30, z * 6)), CAM.MADEIRA, 0.4); };
  const A = ante(1), B = ante(-1);
  return [
    { nome: 'tronco', em: [0, 0, 0], f: vestido, c: corV, de: [-0.5, 0.0, -0.46], ate: [0.5, 1.92, 0.46], passo: 0.0145 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 1.9, 0.01], f: cabeca, c: corCab, de: [-0.46, -0.75, -0.2], ate: [0.46, 0.6, 0.17], passo: 0.0058 },
    { nome: 'bracoD', pai: 'tronco', em: [0.175, 1.755, -0.005], f: braco, c: corV, de: [-0.06, -0.42, -0.06], ate: [0.06, 0.07, 0.06], passo: 0.01 },
    { nome: 'anteD', pai: 'bracoD', em: [0, -0.36, 0], ...A, de: [-0.12, A.fundo - 0.02, -0.1], ate: [0.12, 0.06, 0.24], passo: 0.0056 },
    { nome: 'martelo', pai: 'anteD', em: [0, -0.47, 0.045], f: martelo, c: corM, de: [-0.12, -0.68, -0.19], ate: [0.12, 0.22, 0.19], passo: 0.0072 },
    { nome: 'bracoE', pai: 'tronco', em: [-0.175, 1.755, -0.005], f: braco, c: corV, de: [-0.06, -0.42, -0.06], ate: [0.06, 0.07, 0.06], passo: 0.01 },
    { nome: 'anteE', pai: 'bracoE', em: [0, -0.36, 0], ...B, de: [-0.12, B.fundo - 0.02, -0.1], ate: [0.12, 0.06, 0.24], passo: 0.0056 },
  ];
}

// ─────────────────────────────── O LAG ───────────────────────────────
function lag() {
  const cor = (x, y, z, r = 0.22) => { const f = ruido(1, y * 46, 3), g = ruido(x * 5, y * 120, 9); if (f > 0.62) return mat([0.02, 0.02, 0.025], CAM.LISO, 0.12); if (g > 0.86) return mat([[1, 0.1, 0.3], [0.1, 1, 0.9], [0.3, 0.3, 1]][floor(abs(y * 97)) % 3], CAM.LISO, 0.3, 2); return mat(mix([0.8, 0.81, 0.84], [0.5, 0.51, 0.56], 0.35 + fbm(x * 9, y * 9, z * 9)), CAM.LISO, r); };
  const cabeca = (x, y, z) => { let d = elip(x, y, z, 0, 0.14, 0, 0.098, 0.145, 0.112); d = smax(d, z - 0.066, 0.02); d = smin(d, max(abs(hypot(x, (y - 0.14) * 0.72) - 0.083) - 0.004, abs(z - 0.066) - 0.005), 0.004); return min(d, caps(x, y, z, 0, -0.06, -0.01, 0, 0.05, -0.01, 0.034)); };
  const corCab = (x, y, z) => {
    const Y = y - 0.14, r = hypot(x, Y);
    if (z > 0.055 && hypot(x, Y * 0.72) < 0.082) { // tela preta com a bolinha de "carregando"
      const a = ((atan2(x, Y) / (PI * 2)) + 1) % 1, k = floor(a * 8 + 0.5) % 8, ak = (k / 8) * PI * 2, d = hypot(x - sin(ak) * 0.046, Y - cos(ak) * 0.046);
      if (d < 0.0095) return mat([1, 1, 1], CAM.LISO, 0.3, 10 + k);
      return mat([0.008, 0.008, 0.012], CAM.LISO, 0.04);
    }
    return cor(x, y + 1.6, z);
  };
  const tronco = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 1.36, 0, 0.158, 0.185, 0.1); d = smin(d, caps(ax, y, z, 0.05, 1.49, 0, 0.185, 1.47, 0, 0.052, 0.05), 0.05);
    d = min(d, elip(x, y, z, 0, 1.13, 0, 0.085, 0.095, 0.07)); d = min(d, smin(elip(x, y, z, 0, 0.98, 0, 0.135, 0.095, 0.095), esf(ax, y, z, 0.085, 0.92, 0, 0.068), 0.04));
    return smax(d, -max(abs(y - 1.19) - 0.003, 0.04 - hypot(x, z)), 0.004);
  };
  const osso = (L, r1, r2) => (x, y, z) => { let d = caps(x, y, z, 0, -0.03, 0, 0, -L + 0.02, 0, r1, r2); d = max(d, y + 0.012, -L + 0.012 - y); return min(d, esf(x, y, z, 0, 0, 0, r1 * 0.78)); };
  const ant = (s) => { const m = mao(s, 0.3, 0.06, 0.95), o = osso(0.42, 0.036, 0.024); return { f: (x, y, z) => min(o(x, y, z), esf(x, y, z, 0, -0.42, 0, 0.02), m.d(x, y + 0.42, z)), c: cor, fundo: -0.42 + m.fundo }; };
  const pe = (x, y, z) => min(osso(0.42, 0.056, 0.034)(x, y, z), max(smin(elip(x, y, z, 0, -0.445, 0.05, 0.042, 0.036, 0.11), esf(x, y, z, 0, -0.42, 0, 0.034), 0.03), -0.47 - y));
  const A = ant(1), B = ant(-1), up = osso(0.35, 0.046, 0.034), cx1 = osso(0.44, 0.078, 0.052);
  return [
    { nome: 'tronco', em: [0, 0, 0], f: tronco, c: cor, de: [-0.27, 0.82, -0.14], ate: [0.27, 1.58, 0.14], passo: 0.0105 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 1.56, 0], f: cabeca, c: corCab, de: [-0.13, -0.12, -0.14], ate: [0.13, 0.31, 0.1], passo: 0.0042 },
    { nome: 'bracoD', pai: 'tronco', em: [0.225, 1.47, 0], f: up, c: cor, de: [-0.07, -0.38, -0.07], ate: [0.07, 0.07, 0.07], passo: 0.0095 },
    { nome: 'anteD', pai: 'bracoD', em: [0, -0.355, 0], ...A, de: [-0.12, A.fundo - 0.03, -0.07], ate: [0.12, 0.06, 0.18], passo: 0.0062 },
    { nome: 'bracoE', pai: 'tronco', em: [-0.225, 1.47, 0], f: up, c: cor, de: [-0.07, -0.38, -0.07], ate: [0.07, 0.07, 0.07], passo: 0.0095 },
    { nome: 'anteE', pai: 'bracoE', em: [0, -0.355, 0], ...B, de: [-0.12, B.fundo - 0.03, -0.07], ate: [0.12, 0.06, 0.18], passo: 0.0062 },
    { nome: 'coxaD', pai: 'tronco', em: [0.09, 0.9, 0], f: cx1, c: cor, de: [-0.1, -0.47, -0.1], ate: [0.1, 0.1, 0.1], passo: 0.012 },
    { nome: 'canelaD', pai: 'coxaD', em: [0, -0.44, 0], f: pe, c: cor, de: [-0.08, -0.5, -0.09], ate: [0.08, 0.08, 0.19], passo: 0.0095 },
    { nome: 'coxaE', pai: 'tronco', em: [-0.09, 0.9, 0], f: cx1, c: cor, de: [-0.1, -0.47, -0.1], ate: [0.1, 0.1, 0.1], passo: 0.012 },
    { nome: 'canelaE', pai: 'coxaE', em: [0, -0.44, 0], f: pe, c: cor, de: [-0.08, -0.5, -0.09], ate: [0.08, 0.08, 0.19], passo: 0.0095 },
  ];
}

// ──────────────────── Streamers (bonecos estilizados) ────────────────────
// Origem no assento da cadeira; olhando para +Z. São caricaturas, não retratos.
function pessoa({ pele, blusa, blusa2, cabelo, corCab, fone, foneLuz, oculos, bigode, boina, orelhas, semCamisa, tatuagem, barba, olhosCor = [0.12, 0.07, 0.04] }) {
  const cacho = (x, y, z, f, a) => fbm(x * f, y * f, z * f) * a;
  const rosto = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 0.14, 0.0, 0.082, 0.118, 0.095); d = smin(d, elip(x, y, z, 0, 0.07, 0.025, 0.06, 0.055, 0.06), 0.05);
    d = smin(d, caps(x, y, z, 0, 0.145, 0.092, 0, 0.108, 0.108, 0.0085, 0.0125), 0.014); d = smin(d, elip(ax, y, z, 0.013, 0.106, 0.1, 0.008, 0.006, 0.008), 0.006);
    d = smax(d, -elip(ax, y, z, 0.032, 0.14, 0.106, 0.022, 0.014, 0.018), 0.014); d = smin(d, caps(ax, y, z, 0.014, 0.163, 0.092, 0.048, 0.163, 0.076, 0.005), 0.012);
    d = smin(d, elip(x, y, z, 0, 0.073, 0.085, 0.024, 0.006, 0.008), 0.007); d = smin(d, elip(x, y, z, 0, 0.0635, 0.083, 0.02, 0.007, 0.008), 0.006); d = smax(d, -caps(ax, y, z, 0, 0.0688, 0.0955, 0.022, 0.0698, 0.084, 0.0012), 0.002);
    if (semCamisa) { d = smin(d, caps(x, y, z, 0, 0.152, 0.092, 0, 0.112, 0.11, 0.0072, 0.0095), 0.012); d = smin(d, elip(x, y, z, 0, 0.032, 0.062, 0.027, 0.02, 0.024), 0.03); d = smin(d, caps(ax, y, z, 0.066, 0.078, 0.01, 0.022, 0.03, 0.055, 0.017, 0.017), 0.03); d = smin(d, max(esf(ax, y, z, 0.0345, 0.14, 0.0795, 0.0184), 0.1428 - y), 0.002); d = smin(d, max(esf(ax, y, z, 0.0345, 0.14, 0.0795, 0.0176), y - 0.1325), 0.002); }
    d = smin(d, elip(ax, y, z, 0.086, 0.125, -0.005, 0.01, 0.026, 0.017), 0.01); return smin(d, caps(x, y, z, 0, -0.07, -0.02, 0, 0.05, -0.012, 0.046, 0.045), 0.03);
  };
  const cab = (x, y, z) => {
    let d = 9; const ax = abs(x);
    if (cabelo === 'cacheado') d = smax(elip(x, y, z, 0, 0.175, -0.018, 0.104, 0.108, 0.116) + cacho(x, y, z, 30, 0.024) + cacho(x, y, z, 62, 0.008), -elip(x, y, z, 0, 0.11, 0.115, 0.066, 0.082, 0.075), 0.012);
    else if (cabelo === 'ondulado') { // curto dos lados, volume e ondas em cima, franja caindo na testa
      const c1 = cacho(x, y, z, 26, 0.022), c2 = cacho(x + 3, y, z, 58, 0.009), onda = c1 + c2;
      d = smax(elip(x, y, z, 0, 0.16, -0.024, 0.0915, 0.098, 0.107) + c2 * 0.7, -elip(x, y, z, 0, 0.105, 0.115, 0.068, 0.088, 0.08), 0.01);
      d = smin(d, elip(x, y, z, 0.004, 0.228, 0.004, 0.09, 0.046, 0.1) + onda, 0.02);
      for (const [fx, fz, a, r] of [[-0.066, 0.07, 0.3, 0.017], [-0.038, 0.088, 1.4, 0.019], [-0.01, 0.094, 2.2, 0.018], [0.02, 0.093, 0.8, 0.02], [0.048, 0.083, 1.9, 0.018], [0.07, 0.064, 0.2, 0.016]]) { const q = [fx + 0.008 * cos(a), 0.212 + 0.006 * sin(a * 3), fz]; d = smin(d, elip(x, y, z, q[0], q[1], q[2], r, r * 1.05, r * 0.95) + c2 * 0.8, 0.009); d = smin(d, elip(x, y, z, q[0] + 0.009, q[1] - 0.017, q[2] + 0.003, r * 0.55, r * 0.7, r * 0.5) + c2 * 0.4, 0.007); }
    } else if (cabelo === 'longo') { d = smax(elip(x, y, z, 0, 0.165, -0.02, 0.1, 0.108, 0.112), -elip(x, y, z, 0, 0.105, 0.115, 0.06, 0.088, 0.075), 0.01); d = smin(d, caps(ax, y, z, 0.082, 0.14, -0.02, 0.1, -0.16, 0.02, 0.032, 0.016), 0.03); d = smin(d, caps(x, y, z, 0, 0.12, -0.08, 0, -0.15, -0.09, 0.06, 0.05), 0.03); d += sin(atan2(z, x) * 40 + y * 12) * 0.0022; }
    else d = max(elip(x, y, z, 0, 0.14, -0.022, 0.093, 0.09, 0.105) + cacho(x, y, z, 40, 0.012), z - 0.045, y - 0.18);
    return d;
  };
  const Fo = (x, y, z) => { const ax = abs(x); let d = max(toro(x, y, z, 0, 0.14, -0.012, 0.124, 0.0115, 'z'), 0.15 - y); d = min(d, smax(hypot(y - 0.13, z + 0.008) - 0.047, abs(ax - 0.108) - 0.019, 0.012)); return semCamisa ? d : min(d, caps(x, y, z, -0.105, 0.1, 0.01, -0.04, 0.05, 0.115, 0.0032), esf(x, y, z, -0.037, 0.049, 0.117, 0.0085)); };
  const Oc = (x, y, z) => { if (!oculos || semCamisa) return 9; const ax = abs(x), L = 0.1035 - ax * 0.12; const aro = max(abs(cx(ax, y, 0, 0.033, 0.141, 0, 0.0245, 0.019, 1, 0.009)) - 0.0021, abs(z - L) - 0.0024); return min(aro, caps(x, y, z, -0.009, 0.147, 0.103, 0.009, 0.147, 0.103, 0.0018), caps(ax, y, z, 0.057, 0.148, 0.095, 0.092, 0.146, 0.0, 0.0018)); };
  const Bg = (x, y, z) => bigode ? smin(caps(abs(x), y, z, 0.004, 0.088, 0.102, 0.045, 0.076, 0.082, 0.013, 0.005), 9, 0.01) + cacho(x, y, z, 70, 0.006) : 9;
  const Bo = (x, y, z) => boina ? min(max(elip(x, y, z, 0, 0.215, -0.005, 0.118, 0.045, 0.128), 0.196 - y) + cacho(x, y, z, 12, 0.006), elip(x, y, z, 0, 0.202, 0.095, 0.07, 0.009, 0.05)) : 9;
  const Or = (x, y, z) => { if (!orelhas) return 9; const ax = abs(x), X = ax - 0.07, Y = y - 0.262; return max(abs(X) * 0.86 + Y * 0.5 - 0.022, -Y - 0.022, abs(z + 0.012) - 0.009); };
  const OX = semCamisa ? 0.0345 : 0.0325, ol = (x, y, z) => esf(abs(x), y, z, OX, 0.14, 0.0795, 0.0165);
  const cabeca = (x, y, z) => min(rosto(x, y, z), cab(x, y, z), Fo(x, y, z), Oc(x, y, z), Bg(x, y, z), Bo(x, y, z), Or(x, y, z), ol(x, y, z));
  const corC = (x, y, z) => {
    const e = 0.0014, ax = abs(x);
    if (Oc(x, y, z) < e) return mat([0.03, 0.03, 0.035], CAM.LISO, 0.2);
    if (semCamisa && Fo(x, y, z) < e) return ax > 0.12 && hypot(y - 0.13, z + 0.008) < 0.0115 ? mat([0.75, 0.8, 0.1], CAM.LISO, 0.4) : mat(fone, CAM.LISO, 0.36);
    if (Fo(x, y, z) < e) return abs(abs(ax - 0.127)) < 0.004 && abs(hypot(y - 0.13, z + 0.008) - 0.03) < 0.006 ? mat(foneLuz, CAM.LISO, 0.3, 1) : mat(fone, CAM.LISO, 0.32);
    if (Or(x, y, z) < e) return z > -0.01 && abs(ax - 0.07) < 0.012 && y < 0.265 ? mat([1, 0.6, 0.8], CAM.LISO, 0.5, 1) : mat(fone, CAM.LISO, 0.4);
    if (Bo(x, y, z) < e) return mat([0.24, 0.22, 0.2], CAM.TECIDO, 0.9);
    if (ol(x, y, z) < e) { const r = hypot(ax - OX - (semCamisa ? 0.0012 : 0), y - (semCamisa ? 0.1385 : 0.14)); if (semCamisa) return r < 0.0042 ? mat([0.015, 0.012, 0.01], CAM.LISO, 0.1) : r < 0.0094 ? mat([0.17, 0.095, 0.05], CAM.LISO, 0.16) : mat([0.62, 0.58, 0.56], CAM.LISO, 0.3); return r < 0.0038 ? mat([0.01, 0.01, 0.01], CAM.LISO, 0.05) : r < 0.0078 ? mat(olhosCor, CAM.LISO, 0.1) : mat([0.86, 0.84, 0.82], CAM.LISO, 0.15); }
    if (semCamisa && cab(x, y, z) < 0.0018) { const q = passo(-0.5, 0.6, fbm(x * 60, y * 38, z * 60) * 1.6 + sin((x + z) * 210 + fbm(x * 20, y * 20, z * 20) * 9) * 0.25); return mat(mix(corCab.map((v) => v * 0.62), corCab.map((v) => v * 1.3), q), CAM.LISO, 0.62); }
    if (min(cab(x, y, z), Bg(x, y, z)) < 0.0018) return mat(mix(corCab, corCab.map((q) => q * 0.45), 0.5 + ruido(x * 70, y * 70, z * 70) * 0.7), CAM.LISO, 0.5);
    let c = mix(pele, pele.map((q, i) => q * [0.92, 0.8, 0.78][i]), 0.4 + fbm(x * 20, y * 20, z * 20)); if (semCamisa) { if (z > 0.06) c = mix(c, [0.6, 0.33, 0.3], 0.6 * (1 - passo(0.55, 1.15, hypot(ax / 0.024, (y - 0.0685) / 0.0105)))); if (z > 0.08 && ax < 0.021) c = mix(c, [0.24, 0.11, 0.1], 0.7 * (1 - passo(0.0008, 0.003, abs(y - 0.0692 - 0.0016 * (ax / 0.02) ** 2)))); } else if (abs(y - 0.069) < 0.01 && ax < 0.023 && z > 0.07) c = mix(c, [0.62, 0.3, 0.28], 0.7); if (!semCamisa && abs(y - 0.164) < 0.0055 && ax > 0.012 && ax < 0.05 && z > 0.06) c = mix(corCab, c, 0.1);
    if (semCamisa && z > 0.05) { const s = y - (0.1655 + 0.006 * sin(min(1, max(0, (ax - 0.012) / 0.044)) * 2.2) - 0.003); const lg = 0.0052 * (1 - 0.4 * passo(0.03, 0.058, ax)); c = mix(c, corCab.map((v) => v * 0.36), 0.92 * (1 - passo(lg * 0.6, lg * 1.5, abs(s))) * passo(0.009, 0.014, ax) * (1 - passo(0.053, 0.062, ax))); if (hypot(ax - 0.0325, y - 0.147) < 0.021 && abs(y - 0.1432) < 0.0024) c = mix(c, [0.1, 0.065, 0.05], 0.75); }
    if (barba && z > 0.0 && y < 0.1 && y > 0.0) { const b = passo(0.098, 0.07, y) * passo(0.0, 0.03, z) * (abs(y - 0.069) < 0.009 && ax < 0.022 ? 0.2 : 1); c = mix(c, [0.36, 0.26, 0.22], b * (0.36 + 0.1 * ruido(x * 120, y * 120, z * 120))); }
    if (y < 0.05 && ax < 0.05 && cabelo === 'cacheado') c = mix(c, [0.3, 0.24, 0.2], 0.12);
    return mat(c, CAM.LISO, 0.52);
  };
  const COTO = [0.262, 0.215, 0.165], PULSO = [0.114, 0.532, 0.15];
  const punho = (x0, y0, z0) => { const x = x0 + 0.014, y = y0 - 0.032, z = z0 + 0.035; let d = elip(x, y, z, 0.098, 0.545, 0.172, 0.031, 0.04, 0.026); for (let i = 0; i < 4; i++) d = smin(d, caps(x, y, z, 0.094 - i * 0.002, 0.576 - i * 0.0175, 0.19, 0.062, 0.57 - i * 0.0165, 0.176, 0.0092, 0.0084), 0.004); d = smin(d, caps(x, y, z, 0.112, 0.56, 0.158, 0.078, 0.586, 0.166, 0.0105, 0.0088), 0.008); return smin(d, caps(x, y, z, 0.128, 0.5, 0.185, 0.108, 0.528, 0.178, 0.025, 0.027), 0.014); };
  // Sem camisa: tronco magro, clavículas, bermuda
  const nu = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 0.36, 0, 0.158, 0.205, 0.098); d = smin(d, elip(x, y, z, 0, 0.12, 0.012, 0.14, 0.17, 0.105), 0.08); d = smin(d, caps(ax, y, z, 0.045, 0.515, -0.012, 0.178, 0.468, -0.006, 0.043, 0.056), 0.045);
    d = smin(d, elip(ax, y, z, 0.066, 0.415, 0.062, 0.072, 0.05, 0.034), 0.07); d = smin(d, caps(ax, y, z, 0.022, 0.486, 0.062, 0.13, 0.5, 0.03, 0.008, 0.007), 0.02); d = smax(d, -esf(x, y, z, 0, 0.17, 0.122, 0.009), 0.01);
    d = smin(d, x * tatuagem > 0 ? smin(caps(ax, y, z, 0.196, 0.45, 0, ...COTO, 0.046, 0.038), caps(ax, y, z, ...COTO, ...PULSO, 0.04, 0.025), 0.022) : smin(caps(ax, y, z, 0.196, 0.45, 0, 0.245, 0.21, 0.1, 0.046, 0.037), caps(ax, y, z, 0.245, 0.21, 0.1, 0.16, 0.224, 0.36, 0.038, 0.026), 0.022), 0.028); return d + fbm(x * 7, y * 7, z * 7) * 0.004;
  };
  const bermuda = (x, y, z) => { const ax = abs(x); let d = caps(ax, y, z, 0.085, 0.03, 0.05, 0.12, 0.04, 0.42, 0.086, 0.074); d = smin(d, elip(x, y, z, 0, 0.03, 0.02, 0.165, 0.085, 0.13), 0.05); return d + sin(z * 40 + x * 22 + fbm(x * 8, y * 8, z * 8) * 8) * 0.0025; };
  const corNu = (x, y, z) => {
    if (bermuda(x, y, z) < nu(x, y, z)) return mat([0.06, 0.065, 0.09], CAM.TECIDO, 0.92); const ax = abs(x); let c = mix(pele, pele.map((q, i) => q * [0.95, 0.82, 0.78][i]), 0.35 + fbm(x * 14, y * 14, z * 14) * 0.9);
    if (hypot(ax - 0.078, y - 0.383) < 0.0105 && z > 0.05) c = mix(c, [0.6, 0.38, 0.32], 0.45);
    return mat(c, CAM.LISO, 0.52);
  };
  // Tatuagem preta: ramo com folhas na frente do antebraço e duas faixas no punho
  const tinta = (x, y, z) => {
    const [ox, oy, oz] = [x - COTO[0], y - COTO[1], z - COTO[2]], [dx, dy, dz] = [0, 1, 2].map((i) => PULSO[i] - COTO[i]), L = hypot(dx, dy, dz), t = (ox * dx + oy * dy + oz * dz) / (L * L), px = ox - dx * t, pz = oz - dz * t, u = (atan2(px + 0.35 * pz * 0, pz) + 0.25) * 0.032, v = t * L; if (t < 0.02 || t > 0.97) return 0;
    if (abs(v - 0.283) < 0.0075 || abs(v - 0.266) < 0.0034) return 1; if (v > 0.255 || v < 0.03) return 0; const eixo = 0.005 * sin(v * 34); const macio = (d) => 1 - passo(-0.0012, 0.0018, d); let c = macio(abs(u - eixo) - 0.0022);
    for (let k = 0; k < 7; k++) { const v0 = 0.04 + k * 0.03, l = k % 2 ? 1 : -1, qx = (u - eixo) * l, qy = v - v0, a = qx * 0.72 + qy * 0.69, b = -qx * 0.69 + qy * 0.72; if (a > -0.002 && a < 0.044) c = max(c, macio(abs(b) - 0.0092 * sin(Math.PI * min(1, max(0, a / 0.042))) ** 0.7)); }
    return c;
  };
  const braco = (x, y, z) => smin(caps(x, y, z, ...COTO, ...PULSO, 0.0402, 0.0252), punho(x, y, z), 0.012);
  const corBraco = (x, y, z) => mat(mix(mix(pele, pele.map((q, i) => q * [0.95, 0.82, 0.78][i]), 0.35 + fbm(x * 14, y * 14, z * 14) * 0.9), [0.05, 0.055, 0.065], tinta(x, y, z) * 0.9), CAM.LISO, 0.52);
  const corrente = (x, y, z) => { const ax = abs(x), el = 0.452 + 0.075 * (x / 0.07) ** 2; return z < 0.015 ? 9 : max(hypot(nu(x, y, z) - 0.0012, (y - el) * 0.8) - 0.0021, ax - 0.074); };
  // Armação fina: barra grossa em cima, aro fino embaixo, hastes até o fone
  const armacao = (x, y, z) => { const ax = abs(x), X = (ax - 0.0345) / 0.0275, Y = (y - 0.1375) / 0.0205, r = (X ** 4 + Y ** 4) ** 0.25, zl = 0.1045 - ax * ax * 3.1, borda = abs(r - 1) * 0.0215, esp = Y > 0.35 ? 0.0024 : 0.0015; return min(max(borda - esp, abs(z - zl) - 0.0019), caps(x, y, z, -0.0075, 0.1455, 0.1045, 0.0075, 0.1455, 0.1045, 0.0016), caps(ax, y, z, 0.061, 0.149, 0.0925, 0.097, 0.143, 0.004, 0.0021)); };
  const tr = (x, y, z) => {
    if (semCamisa) return min(nu(x, y, z), bermuda(x, y, z)); const ax = abs(x); let d = elip(x, y, z, 0, 0.36, 0, 0.18, 0.21, 0.115); d = smin(d, elip(x, y, z, 0, 0.1, 0.02, 0.165, 0.16, 0.13), 0.08); d = smin(d, caps(ax, y, z, 0.05, 0.51, -0.01, 0.185, 0.465, -0.005, 0.055, 0.062), 0.05);
    d = smin(d, smin(caps(ax, y, z, 0.2, 0.45, 0, 0.25, 0.2, 0.1, 0.057, 0.047), caps(ax, y, z, 0.25, 0.2, 0.1, 0.16, 0.225, 0.36, 0.045, 0.036), 0.03), 0.03);
    d = smin(d, caps(ax, y, z, 0.09, 0.03, 0.05, 0.12, 0.04, 0.42, 0.082, 0.066), 0.05); // pernas
    d = smin(d, max(toro(x, y, z, 0, 0.535, -0.03, 0.085, 0.036), -z * 0.6 - 0.09), 0.03); // capuz caído
    return d + fbm(x * 8, y * 7, z * 8) * 0.018 + sin(y * 42 + x * 16 + fbm(x * 6, y * 5, z * 6) * 9) * 0.0028;
  };
  const mo = (x, y, z) => { if (semCamisa && x > 0) return 9; const ax = abs(x); let d = elip(ax, y, z, 0.145, 0.222, 0.405, 0.036, 0.018, 0.05); for (let i = 0; i < 4; i++) d = smin(d, caps(ax, y, z, 0.12 + i * 0.0165, 0.224, 0.43, 0.112 + i * 0.018, 0.206, 0.495 - abs(i - 1.4) * 0.006, 0.0088, 0.0068), 0.007); return smin(d, caps(ax, y, z, 0.115, 0.217, 0.39, 0.092, 0.206, 0.44, 0.0095, 0.007), 0.012); };
  // Pálpebras: meia bola na frente de cada olho. Fechadas, aparecem; abertas, o jogo esconde
  const RP = semCamisa ? 0.0196 : 0.0186, palp = (x, y, z) => smax(esf(abs(x), y, z, OX, 0, 0, RP), 0.001 - z, 0.002);
  const corPalp = (x, y, z) => { const ax = abs(x) - OX, cil = abs(y + 0.0062 + 0.35 * ax * ax / RP); return z > 0.003 && cil < 0.0017 ? mat([0.035, 0.022, 0.02], CAM.LISO, 0.6) : mat(mix(pele, [pele[0] * 0.62, pele[1] * 0.46, pele[2] * 0.46], 0.35 + 0.4 * passo(0.004, 0.012, y)), CAM.LISO, 0.5); };
  return [
    { nome: 'palpebras', pai: 'cabeca', em: [0, 0.14, 0.0795], f: palp, c: corPalp, de: [-0.058, -0.022, -0.003], ate: [0.058, 0.022, 0.023], passo: 0.0011 },
    { nome: 'tronco', em: [0, 0, 0], f: (x, y, z) => min(tr(x, y, z), mo(x, y, z)), c: (x, y, z) => semCamisa && mo(x, y, z) >= tr(x, y, z) ? corNu(x, y, z) : mo(x, y, z) < tr(x, y, z) ? mat(pele, CAM.LISO, 0.52) : y < 0.13 && z > 0.05 ? mat([0.1, 0.11, 0.15], CAM.TECIDO, 0.9) : mat(mix(blusa, blusa2, passo(0.1, 0.3, fbm(x * 5, y * 5, z * 5))), CAM.TECIDO, 0.92), de: [-0.34, -0.09, -0.2], ate: [0.34, 0.62, 0.53], passo: semCamisa ? 0.0082 : 0.0125 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 0.585, 0.0], f: cabeca, c: corC, de: [-0.15, -0.2, -0.17], ate: [0.15, 0.31, 0.15], passo: semCamisa ? 0.0036 : 0.0048 },
    ...(semCamisa ? [{ nome: 'braco', pai: 'tronco', em: [0, 0, 0], f: braco, c: corBraco, de: [0.03, 0.15, 0.08], ate: [0.32, 0.67, 0.225], passo: 0.003 }, { nome: 'corrente', pai: 'tronco', em: [0, 0, 0], f: corrente, c: () => mat([0.75, 0.72, 0.66], CAM.LISO, 0.18), de: [-0.08, 0.435, 0.01], ate: [0.08, 0.55, 0.13], passo: 0.002 }] : []),
    ...(semCamisa && oculos ? [{ nome: 'oculos', pai: 'cabeca', em: [0, 0, 0], f: armacao, c: (x, y, z) => mat([0.02, 0.02, 0.024], CAM.METAL ?? CAM.LISO, 0.28), de: [-0.106, 0.105, -0.015], ate: [0.106, 0.17, 0.125], passo: 0.00165 }] : []),
  ];
}

const zetti = () => pessoa({ pele: [0.86, 0.68, 0.58], blusa: [0.05, 0.05, 0.065], blusa2: [0.085, 0.07, 0.12], cabelo: 'ondulado', corCab: [0.34, 0.238, 0.155], fone: [0.03, 0.03, 0.035], foneLuz: [0.2, 0.21, 0.03], oculos: true, semCamisa: true, tatuagem: 1, barba: true });
const mari = () => pessoa({ pele: [0.62, 0.42, 0.32], blusa: [0.9, 0.55, 0.72], blusa2: [0.96, 0.75, 0.85], cabelo: 'longo', corCab: [0.5, 0.1, 0.32], fone: [0.95, 0.9, 0.95], foneLuz: [1, 0.4, 0.75], orelhas: true });
const vovo = () => pessoa({ pele: [0.8, 0.6, 0.5], blusa: [0.32, 0.36, 0.2], blusa2: [0.42, 0.32, 0.2], cabelo: 'calvo', corCab: [0.82, 0.82, 0.82], fone: [0.18, 0.12, 0.08], foneLuz: [1, 0.6, 0.2], bigode: true, boina: true, oculos: true, olhosCor: [0.2, 0.35, 0.5] });


// ──────────────────────────── O SÍNDICO ────────────────────────────
// Regata encardida, calça de pijama, chinelo, um molho de chaves e duas lanternas enfiadas no lugar dos olhos.
function sindico() {
  const pele = (x, y, z) => { const v = abs(ruido(x * 27, y * 27, z * 27)); let c = mix([0.66, 0.5, 0.42], [0.42, 0.29, 0.26], 0.42 + fbm(x * 10, y * 10, z * 10) * 1.5); return v < 0.06 ? mix(c, [0.32, 0.16, 0.2], (0.06 - v) * 9) : c; };
  const regata = (x, y, z) => { const m = fbm(x * 6 + 9, y * 6, z * 6, 4); return mix(mix([0.68, 0.66, 0.6], [0.42, 0.36, 0.24], 0.35 + m * 1.6), [0.24, 0.1, 0.05], passo(0.16, 0.34, m + (1.12 - y) * 0.12)); };
  const pijama = (x, y, z) => mix(abs(((x * 26 + 40) % 1) - 0.5) < 0.16 ? [0.42, 0.44, 0.5] : [0.13, 0.17, 0.3], [0.08, 0.06, 0.05], 0.25 + fbm(x * 8, y * 8, z * 8) * 1.2);
  const corte = 0.078, OX = 0.049, OY = 0.172;
  const casco = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 0.175, -0.005, 0.107, 0.14, 0.124); d = smin(d, elip(x, y, z, 0, 0.062, 0.035, 0.098, 0.072, 0.09), 0.05); // papada
    d = smin(d, elip(ax, y, z, 0.066, 0.115, 0.07, 0.034, 0.028, 0.032), 0.03); d = smin(d, caps(x, y, z, 0, 0.165, 0.112, 0, 0.118, 0.14, 0.013, 0.023), 0.018); // narigão
    d = smin(d, elip(ax, y, z, 0.112, 0.15, -0.005, 0.014, 0.036, 0.024), 0.012); d = smin(d, caps(ax, y, z, 0.018, 0.213, 0.108, 0.088, 0.206, 0.07, 0.013), 0.02);
    return d + fbm(x * 34, y * 24, z * 34) * 0.003 + abs(ruido(x * 12, y * 60, z * 12)) * 0.0016 * passo(0.2, 0.25, y);
  };
  const tubo = (x, y, z, r, a, b) => smax(hypot(abs(x) - OX, y - OY) - r, max(a - z, z - b), 0.004);
  const boca = (x, y, z) => elip(x, y, z, 0, 0.066, 0.06, 0.074, 0.046, 0.074);
  const dentesS = (x, y, z, cima) => { let d = 9; const P = 0.0155, i0 = floor(x / P); for (let i = i0 - 1; i <= i0 + 2; i++) { const tx = (i + 0.5) * P; if (abs(tx) > 0.07) continue; const zz = 0.036 + 0.088 * sqrt(max(0, 1 - (tx / 0.086) ** 2)) - 0.008, h = 0.022 + 0.012 * ruido(i * 3.3, cima ? 4 : 8, 0), y0 = corte + (cima ? 0.008 : -0.012), y1 = y0 + (cima ? -h : h); d = min(d, cx(x, y, z, tx, (y0 + y1) / 2, zz, 0.0042, h / 2, 0.0016, 0.001), cx(x, y, z, tx + 0.004, y1 + (cima ? 0.005 : -0.005), zz, 0.004, 0.0022, 0.0015, 0.0008)); } return d; }; // dentes de chave
  const bigode = (x, y, z) => { const ax = abs(x); return smin(caps(ax, y, z, 0.0, 0.1, 0.135, 0.046, 0.092, 0.116, 0.014, 0.012), caps(ax, y, z, 0.046, 0.092, 0.116, 0.074, 0.062, 0.088, 0.012, 0.004), 0.012) + sin(x * 520 + y * 60) * 0.0016 + ruido(x * 90, y * 40, z * 90) * 0.002; };
  const cabelo = (x, y, z) => max(casco(x, y, z) - 0.007 - 0.004 * ruido(x * 80, y * 20, z * 80), z - 0.02 - 0.03 * ruido(x * 30, y * 30, 0), abs(y - 0.13) - 0.062, 0.05 - abs(x) - max(0, -z) * 1.4);
  const cabeca = (x, y, z) => {
    let d = max(casco(x, y, z), corte + 0.003 - y); if (z < 0) d = min(d, casco(x, y, z) + 0.003); d = smax(d, -boca(x, y, z), 0.005); d = smax(d, -tubo(x, y, z, 0.037, 0.05, 0.3), 0.01);
    const lente = min(tubo(x, y, z, 0.031, 0.02, 0.128), smax(tubo(x, y, z, 0.0365, 0.02, 0.148), -tubo(x, y, z, 0.029, 0.1, 0.3), 0.002)); d = min(d, lente);
    return min(d, dentesS(x, y, z, true), bigode(x, y, z), cabelo(x, y, z), caps(x, y, z, 0, -0.1, -0.025, 0, 0.07, -0.015, 0.07, 0.074) + fbm(x * 24, y * 24, z * 24) * 0.003);
  };
  const corCab = (x, y, z) => {
    const r = hypot(abs(x) - OX, y - OY);
    if (r < 0.0292 && z > 0.1 && tubo(x, y, z, 0.031, 0.02, 0.128) < 0.002) return mat(mix([1, 0.93, 0.7], [1, 0.72, 0.34], passo(0.008, 0.029, r)), CAM.LISO, 0.08, 1);
    if (r < 0.039 && tubo(x, y, z, 0.0365, 0.02, 0.148) < 0.002) return mat(mix([0.2, 0.19, 0.18], [0.3, 0.12, 0.06], passo(0, 0.35, fbm(x * 40, y * 40, z * 40))), CAM.METAL, 0.3);
    if (min(dentesS(x, y, z, true), dentesS(x, y, z, false)) < 0.0013) return mat(mix([0.72, 0.55, 0.24], [0.4, 0.38, 0.36], 0.5 + ruido(x * 60, y * 30, 3) * 0.7), CAM.METAL, 0.24);
    if (y > 0.05 && bigode(x, y, z) < 0.0016) return mat(mix([0.42, 0.4, 0.38], [0.16, 0.14, 0.13], 0.5 + ruido(x * 120, y * 30, z * 60) * 0.8), CAM.PANO, 0.8);
    if (cabelo(x, y, z) < 0.0012) return mat(mix([0.34, 0.33, 0.32], [0.14, 0.13, 0.12], 0.5 + ruido(x * 90, y * 24, z * 90) * 0.8), CAM.PANO, 0.85);
    if (boca(x, y, z) < 0.003) return mat([0.13, 0.02, 0.025], CAM.LISO, 0.2);
    let c = pele(x, y, z); if (z > 0) c = mix(c, [0.17, 0.05, 0.05], passo(0.062, 0.036, r)); if (y < 0.1) c = mix(c, [0.3, 0.25, 0.23], 0.4 + ruido(x * 160, y * 160, z * 160) * 0.4); // barba por fazer
    return mat(c, CAM.PELE, 0.4);
  };
  const mand = (x, y, z) => { let d = max(casco(x, y, z), y - corte + 0.003, -z - 0.005); d = smax(d, -boca(x, y, z), 0.005); return min(d, dentesS(x, y, z, false)); };
  const corpoS = (x, y, z) => {
    const ax = abs(x); let d = elip(x, y, z, 0, 1.36, -0.02, 0.225, 0.215, 0.15); d = smin(d, elip(x, y, z, 0, 1.08, 0.065, 0.235, 0.205, 0.205), 0.08); // barriga
    d = smin(d, caps(ax, y, z, 0.05, 1.53, -0.03, 0.235, 1.47, -0.02, 0.085, 0.076), 0.07); d = smin(d, elip(x, y, z, 0, 0.9, 0.0, 0.2, 0.13, 0.15), 0.06); return smin(d, elip(x, y, z, 0, 1.56, -0.07, 0.12, 0.075, 0.09), 0.06); // cangote
  };
  const naRegata = (x, y, z) => { const ax = abs(x), gola = z > 0 ? 1.47 : 1.52; return min(1.6 - y, y - 0.955, max(gola - y - max(0, 0.09 - ax) * 0.9, min(0.155 - ax, ax - 0.078)), 0.235 - ax * (y > 1.32 ? 1 + (y - 1.32) * 2.2 : 0.8)); };
  const tronco = (x, y, z) => { const v = naRegata(x, y, z), k = passo(-0.004, 0.006, v); return corpoS(x, y, z) - 0.007 * k + (fbm(x * 9, y * 6, z * 9) * 0.013 + sin(y * 44 + x * 15 + fbm(x * 5, y * 5, z * 5) * 9) * 0.0028) * k + (y < 0.955 ? sin(y * 60 + x * 30) * 0.0022 - 0.012 : 0) + fbm(x * 30, y * 30, z * 30) * 0.0016; };
  const corTr = (x, y, z) => { if (y < 0.958) return y > 0.925 ? mat([0.06, 0.045, 0.04], CAM.COURO, 0.5) : mat(pijama(x, y, z), CAM.PANO, 0.9); if (naRegata(x, y, z) > 0) return mat(regata(x, y, z), CAM.PANO, 0.88); const pelo = z > 0.05 && abs(x) < 0.12 && ruido(x * 110, y * 90, z * 40) > 0.25; return mat(pelo ? [0.24, 0.2, 0.18] : pele(x, y, z), CAM.PELE, 0.45); };
  const braco = (x, y, z) => smin(caps(x, y, z, 0, 0.02, 0, 0, -0.32, 0, 0.068, 0.05), elip(x, y, z, 0, -0.13, 0.01, 0.063, 0.11, 0.06), 0.03) + fbm(x * 22, y * 16, z * 22) * 0.004;
  const ante = (s) => { const m = mao(s, 0.17, 0.5, 1.38), f = (x, y, z) => smin(smin(caps(x, y, z, 0, 0.01, 0, 0, -0.34, 0, 0.05, 0.032), elip(x, y, z, 0, -0.09, 0.005, 0.055, 0.1, 0.052), 0.03), m.d(x, y + 0.34, z), 0.024) + fbm(x * 30, y * 22, z * 30) * 0.0028; return { f, c: (x, y, z) => mat(ruido(x * 130, y * 60, z * 130) > 0.35 && y > -0.36 ? [0.26, 0.2, 0.18] : mix(pele(x, y, z), [0.09, 0.06, 0.05], m.ponta(y + 0.34)), CAM.PELE, 0.44), fundo: -0.34 + m.fundo }; };
  const coxa = (x, y, z) => caps(x, y, z, 0, 0.03, 0, 0, -0.44, 0.01, 0.108, 0.088) + fbm(x * 8, y * 6, z * 8) * 0.024 + sin(y * 34 + x * 18) * 0.003;
  const barra = (x, y, z) => max(caps(x, y, z, 0, 0.0, 0, 0, -0.24, 0, 0.09, 0.094), -0.21 + 0.02 * ruido(x * 30, 0, z * 30) - y) + fbm(x * 9, y * 8, z * 9) * 0.022, sola = (x, y, z) => cx(x, y, z, 0, -0.438, 0.055, 0.052, 0.013, 0.138, 0.012);
  const pe = (x, y, z) => { let d = smin(caps(x, y, z, 0, -0.1, -0.01, 0, -0.37, -0.01, 0.045, 0.036), elip(x, y, z, 0, -0.4, 0.045, 0.043, 0.034, 0.108), 0.04); for (let i = 0; i < 5; i++) d = smin(d, caps(x, y, z, (i - 2) * 0.0175, -0.41, 0.13, (i - 2) * 0.021, -0.416, 0.166 - abs(i - 1) * 0.006, 0.0115, 0.01), 0.007); return max(d, -0.43 - y); };
  const tira = (x, y, z) => min(caps(abs(x), y, z, 0.05, -0.425, 0.03, 0.004, -0.366, 0.115, 0.0075), caps(x, y, z, 0, -0.366, 0.115, 0, -0.43, 0.128, 0.006));
  const canela = (x, y, z) => min(barra(x, y, z), sola(x, y, z), pe(x, y, z), tira(x, y, z));
  const corCan = (x, y, z) => { const q = pe(x, y, z); if (barra(x, y, z) < min(q, 0.003)) return mat(pijama(x, y, z), CAM.PANO, 0.9); return min(sola(x, y, z), tira(x, y, z)) < min(q, 0.002) ? mat(y < -0.436 ? [0.05, 0.05, 0.05] : [0.1, 0.16, 0.34], CAM.LISO, 0.6) : mat(mix(pele(x, y, z), [0.1, 0.07, 0.05], passo(-0.36, -0.44, y) * 0.7), CAM.PELE, 0.5); };
  const LISTA = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * PI * 1.5 - PI * 1.25, l = 0.075 + 0.03 * ((i * 7) % 5) / 5, w = a + 0.22 * sin(i * 5); return [cos(a) * 0.052, -0.05 + sin(a) * 0.052, 0.012 * sin(i * 3), cos(w) * l, sin(w) * l - 0.03, 0.02 * sin(i * 4)]; });
  const chaves = (x, y, z) => { let d = toro(x, y, z, 0, -0.05, 0, 0.052, 0.0042, 'z'); for (const [a, b, c, u, v, w] of LISTA) { const q = hypot(u, v, w); d = min(d, max(hypot(x - a - u * 0.24, y - b - v * 0.24) - 0.0165, abs(z - c - w * 0.24) - 0.0028), caps(x, y, z, a + u * 0.35, b + v * 0.35, c + w * 0.35, a + u, b + v, c + w, 0.0038), caps(x, y, z, a + u * 0.96, b + v * 0.96, c + w, a + u * 0.96 - (v / q) * 0.015, b + v * 0.96 + (u / q) * 0.015, c + w, 0.0034)); } return d; };
  const A = ante(1), B = ante(-1);
  return [
    { nome: 'tronco', em: [0, 0, 0], f: tronco, c: corTr, de: [-0.36, 0.72, -0.27], ate: [0.36, 1.68, 0.33], passo: 0.0125 },
    { nome: 'cabeca', pai: 'tronco', em: [0, 1.6, 0.0], f: cabeca, c: corCab, de: [-0.15, -0.11, -0.16], ate: [0.15, 0.34, 0.18], passo: 0.0048 },
    { nome: 'mandibula', pai: 'cabeca', em: [0, 0, 0], f: mand, c: corCab, de: [-0.12, -0.04, -0.03], ate: [0.12, 0.13, 0.15], passo: 0.0044 },
    { nome: 'bracoD', pai: 'tronco', em: [0.275, 1.465, -0.02], f: braco, c: (x, y, z) => mat(pele(x, y + 1.4, z), CAM.PELE, 0.45), de: [-0.1, -0.4, -0.1], ate: [0.1, 0.12, 0.1], passo: 0.0115 },
    { nome: 'anteD', pai: 'bracoD', em: [0, -0.32, 0], ...A, de: [-0.15, A.fundo - 0.02, -0.08], ate: [0.15, 0.08, 0.23], passo: 0.0066 },
    { nome: 'chaves', pai: 'anteD', em: [0, -0.44, 0.05], f: chaves, c: (x, y, z) => mat(mix([0.7, 0.54, 0.25], [0.45, 0.44, 0.43], 0.5 + ruido(x * 26, y * 26, z * 26) * 1.6), CAM.METAL, 0.22), de: [-0.18, -0.2, -0.05], ate: [0.18, 0.08, 0.05], passo: 0.0032 },
    { nome: 'bracoE', pai: 'tronco', em: [-0.275, 1.465, -0.02], f: braco, c: (x, y, z) => mat(pele(x, y + 1.4, z), CAM.PELE, 0.45), de: [-0.1, -0.4, -0.1], ate: [0.1, 0.12, 0.1], passo: 0.0115 },
    { nome: 'anteE', pai: 'bracoE', em: [0, -0.32, 0], ...B, de: [-0.15, B.fundo - 0.02, -0.08], ate: [0.15, 0.08, 0.23], passo: 0.0066 },
    { nome: 'coxaD', pai: 'tronco', em: [0.105, 0.89, 0], f: coxa, c: (x, y, z) => mat(pijama(x, y, z), CAM.PANO, 0.9), de: [-0.15, -0.56, -0.15], ate: [0.15, 0.16, 0.15], passo: 0.014 },
    { nome: 'canelaD', pai: 'coxaD', em: [0, -0.44, 0.01], f: canela, c: corCan, de: [-0.13, -0.47, -0.13], ate: [0.13, 0.11, 0.21], passo: 0.0085 },
    { nome: 'coxaE', pai: 'tronco', em: [-0.105, 0.89, 0], f: coxa, c: (x, y, z) => mat(pijama(x, y, z), CAM.PANO, 0.9), de: [-0.15, -0.56, -0.15], ate: [0.15, 0.16, 0.15], passo: 0.014 },
    { nome: 'canelaE', pai: 'coxaE', em: [0, -0.44, 0.01], f: canela, c: corCan, de: [-0.13, -0.47, -0.13], ate: [0.13, 0.11, 0.21], passo: 0.0085 },
  ];
}

export const PERSONAGENS = { lurker, entregador, moderadora, lag, sindico, zetti, mari, vovo };

// ─────────────────────────── Enfeites esculpidos ───────────────────────────
export const ENFEITES = {
  capivara: { // pelúcia de capivara (mascote da prateleira)
    f(x, y, z) { const ax = abs(x); let d = elip(x, y, z, 0, 0.075, -0.03, 0.062, 0.068, 0.095); d = smin(d, cx(x, y, z, 0, 0.15, 0.06, 0.036, 0.035, 0.055, 0.032), 0.03); d = smin(d, elip(ax, y, z, 0.03, 0.19, 0.028, 0.009, 0.013, 0.008), 0.006); for (const q of [0.03, -0.09]) d = smin(d, caps(ax, y, z, 0.036, 0.05, q, 0.038, 0.01, q + 0.01, 0.02, 0.018), 0.015); d = min(d, esf(ax, y, z, 0.034, 0.164, 0.076, 0.0065)); return d + fbm(x * 90, y * 90, z * 90) * 0.0035; },
    c(x, y, z) { if (esf(abs(x), y, z, 0.034, 0.164, 0.076, 0.0065) < 0.002) return mat([0.02, 0.02, 0.02], 0, 0.1); if (z > 0.105 && y > 0.14) return mat([0.2, 0.11, 0.07], 0, 0.7); return mat(mix([0.55, 0.33, 0.17], [0.4, 0.22, 0.11], 0.5 + fbm(x * 30, y * 30, z * 30)), 0, 0.95); },
    de: [-0.09, -0.02, -0.15], ate: [0.09, 0.22, 0.14], passo: 0.0065,
  },
  urso: {
    f(x, y, z) { const ax = abs(x); let d = elip(x, y, z, 0, 0.1, 0, 0.085, 0.1, 0.075); d = smin(d, esf(x, y, z, 0, 0.24, 0.01, 0.072), 0.02); d = smin(d, elip(x, y, z, 0, 0.222, 0.07, 0.03, 0.024, 0.025), 0.012); d = smin(d, elip(ax, y, z, 0.055, 0.3, 0.0, 0.026, 0.026, 0.014), 0.008); d = smin(d, caps(ax, y, z, 0.075, 0.15, 0.02, 0.11, 0.08, 0.07, 0.028, 0.026), 0.015); d = smin(d, caps(ax, y, z, 0.05, 0.03, 0.03, 0.08, 0.03, 0.12, 0.036, 0.034), 0.015); d = min(d, esf(ax, y, z, 0.026, 0.255, 0.073, 0.007), esf(x, y, z, 0, 0.231, 0.094, 0.0085)); return d + fbm(x * 80, y * 80, z * 80) * 0.004; },
    c(x, y, z) { if (min(esf(abs(x), y, z, 0.026, 0.255, 0.073, 0.007), esf(x, y, z, 0, 0.231, 0.094, 0.0085)) < 0.002) return mat([0.02, 0.02, 0.02], 0, 0.15); return mat(elip(x, y, z, 0, 0.1, 0.05, 0.05, 0.06, 0.05) < 0 ? [0.95, 0.85, 0.88] : [0.92, 0.6, 0.74], 0, 0.95); },
    de: [-0.16, -0.02, -0.1], ate: [0.16, 0.35, 0.18], passo: 0.0075,
  },
  gato: {
    f(x, y, z) { const ax = abs(x); let d = elip(x, y, z, 0, 0.08, 0, 0.075, 0.07, 0.14); d = smin(d, esf(x, y, z, 0.01, 0.13, 0.13, 0.05), 0.03); const X = abs(x - 0.01) - 0.028; d = smin(d, max(abs(X) + (y - 0.18) * 0.5 - 0.012, 0.165 - y, abs(z - 0.125) - 0.008), 0.005); d = smin(d, caps(x, y, z, 0.03, 0.05, -0.13, 0.11, 0.03, 0.02, 0.018, 0.013), 0.02); d = smin(d, caps(ax, y, z, 0.035, 0.03, 0.12, 0.03, 0.02, 0.2, 0.018, 0.015), 0.02); return d + fbm(x * 70, y * 70, z * 70) * 0.004; },
    c(x, y, z) { return mat(sin(z * 60 + fbm(x * 10, y * 10, z * 10) * 6) > 0.35 ? [0.22, 0.12, 0.06] : [0.72, 0.42, 0.18], 0, 0.95); },
    de: [-0.14, -0.01, -0.18], ate: [0.17, 0.22, 0.24], passo: 0.008,
  },
};
