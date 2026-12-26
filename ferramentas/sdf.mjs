// Mini-biblioteca de escultura: funções de distância + "surface nets" para virar malha.
const abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot;

export const esf = (x, y, z, cx, cy, cz, r) => hyp(x - cx, y - cy, z - cz) - r;
export function elip(x, y, z, cx, cy, cz, a, b, c) {
  const X = x - cx, Y = y - cy, Z = z - cz;
  const k0 = hyp(X / a, Y / b, Z / c), k1 = hyp(X / (a * a), Y / (b * b), Z / (c * c));
  return k1 < 1e-6 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
}
export function caps(x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1) {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
  let h = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz); h = h < 0 ? 0 : h > 1 ? 1 : h;
  return hyp(px - dx * h, py - dy * h, pz - dz * h) - (r1 + (r2 - r1) * h);
}
export function cx(x, y, z, px, py, pz, hx, hy, hz, r = 0) {
  const a = abs(x - px) - hx + r, b = abs(y - py) - hy + r, c = abs(z - pz) - hz + r;
  return hyp(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
}
export function toro(x, y, z, px, py, pz, R, r, eixo = 'y') {
  const X = x - px, Y = y - py, Z = z - pz;
  return eixo === 'y' ? hyp(hyp(X, Z) - R, Y) - r : eixo === 'z' ? hyp(hyp(X, Y) - R, Z) - r : hyp(hyp(Y, Z) - R, X) - r;
}
export function smin(a, b, k) { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
export function smax(a, b, k) { return -smin(-a, -b, k); }
export const rot = (a, b, ang) => { const c = Math.cos(ang), s = Math.sin(ang); return [a * c - b * s, a * s + b * c]; };

// ruído de valor 3D
const PERM = new Float32Array(4096); { let s = 1234567; for (let i = 0; i < 4096; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; PERM[i] = ((s >>> 8) & 0xffff) / 32767.5 - 1; } }
const H3 = (i, j, k) => PERM[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & 4095];
export function ruido(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(H3(i, j, k), H3(i + 1, j, k), u), L(H3(i, j + 1, k), H3(i + 1, j + 1, k), u), v), L(L(H3(i, j, k + 1), H3(i + 1, j, k + 1), u), L(H3(i, j + 1, k + 1), H3(i + 1, j + 1, k + 1), u), v), w);
}
export const fbm = (x, y, z, o = 3) => { let a = 0, m = 0.5; for (let i = 0; i < o; i++) { a += ruido(x, y, z) * m; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; m *= 0.5; } return a; };

// f = distância, c = cor -> [r,g,b,camada,rugosidade,emissão]
export function esculpir({ f, c, de, ate, passo, luzAO = 0.05 }) {
  const nx = Math.ceil((ate[0] - de[0]) / passo) + 1, ny = Math.ceil((ate[1] - de[1]) / passo) + 1, nz = Math.ceil((ate[2] - de[2]) / passo) + 1;
  const V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cxx = de[0] + (i + B / 2) * passo, cy = de[1] + (j + B / 2) * passo, cz = de[2] + (k + B / 2) * passo;
    const d = f(cxx, cy, cz), lim = B * passo * 1.75;
    for (let c2 = k; c2 < min(nz, k + B); c2++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++)
      V[id(a, b, c2)] = abs(d) > lim ? d : f(de[0] + a * passo, de[1] + b * passo, de[2] + c2 * passo);
  }
  const vert = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const CANTOS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const ARES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const q = CANTOS.map(([a, b, d], n) => { const v = V[id(i + a, j + b, k + d)]; if (v < 0) m |= 1 << n; return v; });
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of ARES) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const t = q[a] / (q[a] - q[b]), A = CANTOS[a], C = CANTOS[b]; sx += A[0] + (C[0] - A[0]) * t; sy += A[1] + (C[1] - A[1]) * t; sz += A[2] + (C[2] - A[2]) * t; n++; }
    vert[id(i, j, k)] = pos.length / 3; pos.push(de[0] + (i + sx / n) * passo, de[1] + (j + sy / n) * passo, de[2] + (k + sz / n) * passo);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = V[id(i, j, k)] < 0;
    const quad = (a, b, d, e, vira) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (vira) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
    if (v0 !== V[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !v0);
    if (v0 !== V[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !v0);
    if (v0 !== V[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !v0);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), cor = new Float32Array(N * 3), mat = new Float32Array(N * 4), h = min(passo * 0.45, 0.0025);
  const grad = (x, y, z, e) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = hyp(a, b, d) || 1; return [a / l, b / l, d / l]; };
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], g = grad(x, y, z, passo * 0.5);
    for (let t = 0; t < 2; t++) { let d = f(x, y, z); d = max(-passo * 0.4, min(passo * 0.4, d)) * 0.8; x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    g = grad(x, y, z, h); nor[i * 3] = g[0]; nor[i * 3 + 1] = g[1]; nor[i * 3 + 2] = g[2];
    // oclusão ambiente pela própria distância
    let oc = 0, pe = 0; for (let s = 1; s <= 5; s++) { const q = luzAO * (s / 5) ** 1.3, w = 1 / s; oc += w * max(0, q - f(x + g[0] * q, y + g[1] * q, z + g[2] * q)) / q; pe += w; }
    const ao = max(0.06, 1 - (oc / pe) * 1.35), cc = c(x, y, z, g);
    cor[i * 3] = cc[0]; cor[i * 3 + 1] = cc[1]; cor[i * 3 + 2] = cc[2]; mat[i * 4] = cc[3] || 0; mat[i * 4 + 1] = cc[4] ?? 0.8; mat[i * 4 + 2] = cc[5] || 0; mat[i * 4 + 3] = ao;
  }
  return { pos: Float32Array.from(pos), nor, cor, mat, idx: Uint32Array.from(idx) };
}
