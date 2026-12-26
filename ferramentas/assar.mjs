// "Assa" a iluminação global: path tracing por vértice, separado em 5 grupos de luz.
// No jogo cada grupo tem sua própria intensidade (piscar, apagão, porta fechada...) a custo quase zero.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { Malha, rng } from './malha.mjs';
import { quarto, corredor, salaVovo, quartoMari, porta, gaveta, cadeira, helice, lanterna, cabo, persiana } from './comodos.mjs';

// Peças que se mexem não têm luz assada. "node ferramentas/assar.mjs objetos" troca só elas, sem refazer a luz dos cômodos.
const OBJETOS = [['porta', (m) => porta(m, 0.86, 2.07, 0x7a5a42)], ['gaveta', gaveta], ['cadeira', cadeira], ['helice', helice], ['lanterna', lanterna], ['cabo_solto', (m) => cabo(m, false)], ['cabo_ligado', (m) => cabo(m, true)], ['persiana', persiana]];
const u8 = (x) => Math.round(Math.min(1, Math.max(0, x)) * 255);
const pilha = () => { const p = { blocos: [], off: 0, poe: (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), o = p.off; p.blocos.push(b); p.off += b.length; const r = (4 - (p.off % 4)) % 4; if (r) { p.blocos.push(Buffer.alloc(r)); p.off += r; } return o; } }; return p; };
const gravar = (cab, p) => { const j = Buffer.from(JSON.stringify(cab)), h = Buffer.alloc(4); h.writeUInt32LE(j.length); writeFileSync('dados/cena.bin', Buffer.concat([h, j, Buffer.alloc((4 - ((4 + j.length) % 4)) % 4), ...p.blocos])); };
const quant = (m) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let v = 0; v < m.n; v++) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], m.pos[v * 3 + a]); mx[a] = Math.max(mx[a], m.pos[v * 3 + a]); } const c = [0, 1, 2].map((a) => (mn[a] + mx[a]) / 2), esc = Math.max(...[0, 1, 2].map((a) => (mx[a] - mn[a]) / 2)) * 1.0001, P = new Int16Array(m.n * 4), N = new Int8Array(m.n * 4); for (let v = 0; v < m.n; v++) for (let a = 0; a < 3; a++) { P[v * 4 + a] = Math.round(((m.pos[v * 3 + a] - c[a]) / esc) * 32767); N[v * 4 + a] = Math.round(m.nor[v * 3 + a] * 127); } return { c, esc, P, N }; };
function objetos(cab, poe) {
  cab.objetos = {};
  for (const [nome, f] of OBJETOS) {
    const m = new Malha(); f(m); const n = m.n, q = quant(m), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4); for (let v = 0; v < n; v++) { for (let a = 0; a < 3; a++) C[v * 4 + a] = u8(m.cor[v * 3 + a]); C[v * 4 + 3] = 255; M[v * 4] = m.mat[v * 4]; M[v * 4 + 1] = u8(m.mat[v * 4 + 1]); M[v * 4 + 2] = m.mat[v * 4 + 3]; }
    cab.objetos[nome] = { c: q.c, esc: q.esc, n, ni: m.idx.length, i32: true, P: poe(q.P), N: poe(q.N), C: poe(C), M: poe(M), I: poe(Uint32Array.from(m.idx)) };
  }
}

const enf = JSON.parse(readFileSync('.cache/enfeites.json', 'utf8'));
const montar = () => { const q = quarto(enf), c = corredor(), v = salaVovo(enf), k = quartoMari(enf); return [{ nome: 'predio', partes: [q, c], luzes: q.luzes }, { nome: 'vovo', partes: [v], luzes: v.luzes }, { nome: 'mari', partes: [k], luzes: k.luzes }]; };

class BVH {
  constructor(partes) {
    const T = [], A = [];
    for (const { m } of partes) for (let t = 0; t < m.idx.length / 3; t++) {
      if (m.fan[t]) continue;
      const v = [0, 1, 2].map((k) => m.idx[t * 3 + k]), p = v.map((i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]]);
      T.push(...p[0], p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2], p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
      A.push(...[0, 1, 2].map((c) => Math.min(0.88, 0.8 * ((m.cor[v[0] * 3 + c] + m.cor[v[1] * 3 + c] + m.cor[v[2] * 3 + c]) / 3) ** 2.2)));
    }
    this.n = A.length / 3; const n = this.n; const t = Float64Array.from(T), cen = new Float32Array(n * 3), bb = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const p = t[i * 9 + a], q = p + t[i * 9 + 3 + a], r = p + t[i * 9 + 6 + a]; bb[i * 6 + a] = Math.min(p, q, r) - 1e-5; bb[i * 6 + 3 + a] = Math.max(p, q, r) + 1e-5; cen[i * 3 + a] = (p + q + r) / 3; }
    const ord = Uint32Array.from({ length: n }, (_, i) => i); this.B = new Float32Array(n * 12 + 12); this.I = new Int32Array(n * 4 + 4); let nos = 1;
    const cons = (no, i0, i1) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], cb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let i = i0; i < i1; i++) { const o = ord[i]; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], bb[o * 6 + a]); b[3 + a] = Math.max(b[3 + a], bb[o * 6 + 3 + a]); cb[a] = Math.min(cb[a], cen[o * 3 + a]); cb[3 + a] = Math.max(cb[3 + a], cen[o * 3 + a]); } }
      for (let a = 0; a < 6; a++) this.B[no * 6 + a] = b[a];
      const folha = () => { this.I[no * 2] = i0; this.I[no * 2 + 1] = i1 - i0; };
      if (i1 - i0 <= 4) return folha();
      let mel = 1e30, me = -1, mk = 0; const NB = 12;
      for (let a = 0; a < 3; a++) {
        const w = cb[3 + a] - cb[a]; if (w < 1e-7) continue;
        const c = new Uint32Array(NB), bx = Array.from({ length: NB }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
        for (let i = i0; i < i1; i++) { const o = ord[i], k = Math.min(NB - 1, ((cen[o * 3 + a] - cb[a]) / w * NB) | 0); c[k]++; const q = bx[k]; for (let d = 0; d < 3; d++) { q[d] = Math.min(q[d], bb[o * 6 + d]); q[3 + d] = Math.max(q[3 + d], bb[o * 6 + 3 + d]); } }
        const area = (q) => { const x = q[3] - q[0], y = q[4] - q[1], z = q[5] - q[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
        for (let k = 1; k < NB; k++) { const l = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], r = l.slice(); let nl = 0, nr = 0; for (let j = 0; j < NB; j++) { const d = j < k ? l : r; if (j < k) nl += c[j]; else nr += c[j]; for (let e = 0; e < 3; e++) { d[e] = Math.min(d[e], bx[j][e]); d[3 + e] = Math.max(d[3 + e], bx[j][3 + e]); } } if (!nl || !nr) continue; const cu = area(l) * nl + area(r) * nr; if (cu < mel) { mel = cu; me = a; mk = cb[a] + (w * k) / NB; } }
      }
      if (me < 0) return folha();
      let i = i0, j = i1 - 1; while (i <= j) { if (cen[ord[i] * 3 + me] < mk) i++; else { const t2 = ord[i]; ord[i] = ord[j]; ord[j] = t2; j--; } }
      if (i === i0 || i === i1) return folha();
      const f = nos; nos += 2; this.I[no * 2] = f; this.I[no * 2 + 1] = 0; cons(f, i0, i); cons(f + 1, i, i1);
    };
    cons(0, 0, n);
    this.T = new Float32Array(n * 9); this.A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let k = 0; k < 9; k++) this.T[i * 9 + k] = t[ord[i] * 9 + k]; for (let k = 0; k < 3; k++) this.A[i * 3 + k] = A[ord[i] * 3 + k]; }
    this.pilha = new Int32Array(96); this.hit = 0; this.dist = 0;
  }
  raio(ox, oy, oz, dx, dy, dz, tmax, qualquer) {
    const { B, I, T, pilha } = this, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, achou = -1; pilha[sp++] = 0;
    while (sp) {
      const no = pilha[--sp], q = no * 6; let a = (B[q] - ox) * ix, b = (B[q + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a;
      a = (B[q + 1] - oy) * iy; b = (B[q + 4] - oy) * iy; if (a > b) { const s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b; a = (B[q + 2] - oz) * iz; b = (B[q + 5] - oz) * iz; if (a > b) { const s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b;
      if (t1 < t0 || t1 < 0 || t0 > tmax) continue;
      const k = I[no * 2 + 1], f = I[no * 2]; if (!k) { pilha[sp++] = f; pilha[sp++] = f + 1; continue; }
      for (let i = f; i < f + k; i++) {
        const t = i * 9, e1x = T[t + 3], e1y = T[t + 4], e1z = T[t + 5], e2x = T[t + 6], e2y = T[t + 7], e2z = T[t + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-12 && det < 1e-12) continue; const id = 1 / det, tx = ox - T[t], ty = oy - T[t + 1], tz = oz - T[t + 2], u = (tx * px + ty * py + tz * pz) * id; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * id; if (v < 0 || u + v > 1) continue; const d = (e2x * qx + e2y * qy + e2z * qz) * id;
        if (d > 1e-4 && d < tmax) { if (qualquer) return true; tmax = d; achou = i; }
      }
    }
    if (qualquer) return false; this.hit = achou; this.dist = tmax; return achou >= 0;
  }
}

if (!isMainThread) {
  const { spp } = workerData, cenas = montar(), bvhs = cenas.map((c) => new BVH(c.partes));
  parentPort.on('message', ({ ci, pi, a, b }) => {
    const cena = cenas[ci], bv = bvhs[ci], m = cena.partes[pi].m, out = new Float32Array((b - a) * 15), R = rng(a * 31 + ci * 7 + pi + 1), Lz = cena.luzes;
    for (const l of Lz) if (l.tipo === 'ret' && !l.n) { const c = [l.u[1] * l.v[2] - l.u[2] * l.v[1], l.u[2] * l.v[0] - l.u[0] * l.v[2], l.u[0] * l.v[1] - l.u[1] * l.v[0]], q = Math.hypot(...c); l.A = q; l.n = c.map((x) => x / q); }
    const E = new Float32Array(5);
    const direta = (px, py, pz, nx, ny, nz, s) => {
      E.fill(0);
      for (const l of Lz) {
        let dx, dy, dz, d, val;
        if (l.tipo === 'dir') { const j = l.ang; dx = -l.d[0] + (R() - 0.5) * j; dy = -l.d[1] + (R() - 0.5) * j; dz = -l.d[2] + (R() - 0.5) * j; const q = Math.hypot(dx, dy, dz); dx /= q; dy /= q; dz /= q; const c = dx * nx + dy * ny + dz * nz; if (c <= 0) continue; if (!bv.raio(px, py, pz, dx, dy, dz, 30, true)) E[l.g] += l.I * c; continue; }
        if (l.tipo === 'ret') { const u = R(), v = R(); dx = l.p[0] + l.u[0] * u + l.v[0] * v - px; dy = l.p[1] + l.u[1] * u + l.v[1] * v - py; dz = l.p[2] + l.u[2] * u + l.v[2] * v - pz; d = Math.hypot(dx, dy, dz) || 1e-3; dx /= d; dy /= d; dz /= d; const c = dx * nx + dy * ny + dz * nz; if (c <= 0) continue; let cl = -(dx * l.n[0] + dy * l.n[1] + dz * l.n[2]); if (l.dupla) cl = Math.abs(cl); if (cl <= 0) continue; val = Math.min(6, l.A * cl / Math.max(d * d, 0.004)) * l.I * c; }
        else { const a1 = R() * 6.2832, zz = R() * 2 - 1, rr = Math.sqrt(1 - zz * zz); dx = l.p[0] + rr * Math.cos(a1) * l.r - px; dy = l.p[1] + zz * l.r - py; dz = l.p[2] + rr * Math.sin(a1) * l.r - pz; d = Math.hypot(dx, dy, dz) || 1e-3; dx /= d; dy /= d; dz /= d; const c = dx * nx + dy * ny + dz * nz; if (c <= 0) continue; val = l.I * c / Math.max(d * d, 0.012); }
        if (val < 1e-5) continue; if (!bv.raio(px, py, pz, dx, dy, dz, d - 0.004, true)) E[l.g] += val;
      }
    };
    for (let vi = a; vi < b; vi++) {
      const ac = new Float64Array(15), X = m.bk[vi * 3], Y = m.bk[vi * 3 + 1], Z = m.bk[vi * 3 + 2], Nx = m.nor[vi * 3], Ny = m.nor[vi * 3 + 1], Nz = m.nor[vi * 3 + 2];
      for (let s = 0; s < spp; s++) {
        let px = X, py = Y, pz = Z, nx = Nx, ny = Ny, nz = Nz, tr = 1, tg = 1, tb = 1;
        for (let k = 0; k < 4; k++) {
          direta(px, py, pz, nx, ny, nz, s); for (let g = 0; g < 5; g++) { const e = E[g]; if (e) { ac[g * 3] += e * tr; ac[g * 3 + 1] += e * tg; ac[g * 3 + 2] += e * tb; } }
          if (k === 3) break;
          const r1 = k ? R() : (s + R()) / spp, r2 = R() * 6.28318, sr = Math.sqrt(r1), lx = sr * Math.cos(r2), ly = sr * Math.sin(r2), lz = Math.sqrt(1 - r1), sg = nz >= 0 ? 1 : -1, aa = -1 / (sg + nz), bb = nx * ny * aa;
          const dx = lx * (1 + sg * nx * nx * aa) + ly * bb + lz * nx, dy = lx * sg * bb + ly * (sg + ny * ny * aa) + lz * ny, dz = -lx * sg * nx - ly * ny + lz * nz;
          if (!bv.raio(px, py, pz, dx, dy, dz, 40, false)) break;
          const h = bv.hit, d = bv.dist, t = h * 9, T = bv.T; let gx = T[t + 4] * T[t + 8] - T[t + 5] * T[t + 7], gy = T[t + 5] * T[t + 6] - T[t + 3] * T[t + 8], gz = T[t + 3] * T[t + 7] - T[t + 4] * T[t + 6]; const q = Math.hypot(gx, gy, gz) || 1; gx /= q; gy /= q; gz /= q; if (gx * dx + gy * dy + gz * dz > 0) { gx = -gx; gy = -gy; gz = -gz; }
          px += dx * d + gx * 0.002; py += dy * d + gy * 0.002; pz += dz * d + gz * 0.002; nx = gx; ny = gy; nz = gz; tr *= bv.A[h * 3]; tg *= bv.A[h * 3 + 1]; tb *= bv.A[h * 3 + 2]; if (tr + tg + tb < 0.02) break;
        }
      }
      for (let k = 0; k < 15; k++) out[(vi - a) * 15 + k] = ac[k] / spp;
    }
    parentPort.postMessage({ ci, pi, a, out }, [out.buffer]);
  });
} else if (process.argv[2] === 'objetos') {
  const b = readFileSync('dados/cena.bin'), n = b.readUInt32LE(0), cab = JSON.parse(b.subarray(4, 4 + n)), base = Math.ceil((4 + n) / 4) * 4, fim = Math.min(...Object.values(cab.objetos).map((o) => o.P)), p = pilha(); p.poe(b.subarray(base, base + fim)); objetos(cab, p.poe); gravar(cab, p);
  console.log('cena.bin', (p.off / 1e6).toFixed(2), 'MB, cômodos intactos;', Object.entries(cab.objetos).map(([k, o]) => k + ' ' + o.ni / 3).join(', '), 'triângulos');
} else {
  const t0 = Date.now(), spp = +(process.argv[2] || 96), cenas = montar(), tarefas = [], res = {};
  cenas.forEach((c, ci) => c.partes.forEach((p, pi) => { const n = p.m.n; res[ci + ':' + pi] = new Float32Array(n * 15); for (let a = 0; a < n; a += 700) tarefas.push({ ci, pi, a, b: Math.min(n, a + 700) }); console.log(p.nome.padEnd(9), n, 'vértices', p.m.idx.length / 3, 'triângulos'); }));
  let prox = 0, feitas = 0;
  await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 1) }, () => new Promise((ok, erro) => { const w = new Worker(new URL(import.meta.url), { workerData: { spp } }); w.on('error', erro); const manda = () => { if (prox >= tarefas.length) { w.terminate(); ok(); return; } w.postMessage(tarefas[prox++]); }; w.on('message', ({ ci, pi, a, out }) => { res[ci + ':' + pi].set(out, a * 15); feitas++; if (feitas % 60 === 0) process.stdout.write(`\r${((feitas / tarefas.length) * 100).toFixed(0)}%`); manda(); }); manda(); })));

  // suaviza o ruído entre vizinhos da mesma face
  cenas.forEach((c, ci) => c.partes.forEach((p, pi) => { const L = res[ci + ':' + pi], m = p.m; for (let it = 0; it < 2; it++) { const S = new Float32Array(L.length), W = new Float32Array(m.n); const par = (a, b) => { const d = m.nor[a * 3] * m.nor[b * 3] + m.nor[a * 3 + 1] * m.nor[b * 3 + 1] + m.nor[a * 3 + 2] * m.nor[b * 3 + 2]; if (d < 0.8) return; W[a]++; W[b]++; for (let k = 0; k < 15; k++) { S[a * 15 + k] += L[b * 15 + k]; S[b * 15 + k] += L[a * 15 + k]; } }; for (let t = 0; t < m.idx.length; t += 3) { par(m.idx[t], m.idx[t + 1]); par(m.idx[t + 1], m.idx[t + 2]); par(m.idx[t + 2], m.idx[t]); } for (let v = 0; v < m.n; v++) if (W[v]) for (let k = 0; k < 15; k++) L[v * 15 + k] = L[v * 15 + k] * 0.6 + (S[v * 15 + k] / W[v]) * 0.4; } }));

  const p0 = pilha(), poe = p0.poe;
  const cab = { salas: {}, objetos: {} };
  cenas.forEach((c, ci) => c.partes.forEach((p, pi) => {
    const m = p.m, L = res[ci + ':' + pi], n = m.n, q = quant(m), U = new Int16Array(n * 2), C = new Uint8Array(n * 4), M = new Uint8Array(n * 4), G = new Uint8Array(n * 16), mxs = [0, 0, 0, 0, 0];
    for (let g = 0; g < 5; g++) { const amostra = []; for (let v = 0; v < n; v++) amostra.push(Math.max(L[v * 15 + g * 3], L[v * 15 + g * 3 + 1], L[v * 15 + g * 3 + 2])); amostra.sort((a, b) => a - b); mxs[g] = Math.min(3, Math.max(1e-4, amostra[Math.floor(n * 0.9985)])); }
    // LEDs por vértice: rgb0 r4 | rgb1 g4 | rgb2 b4 | rgb3 -
    for (let v = 0; v < n; v++) { U[v * 2] = Math.max(-32768, Math.min(32767, Math.round(m.uv[v * 2] * 1024))); U[v * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(m.uv[v * 2 + 1] * 1024))); for (let a = 0; a < 3; a++) C[v * 4 + a] = u8(m.cor[v * 3 + a]); C[v * 4 + 3] = u8(m.mat[v * 4 + 1]); M[v * 4] = m.mat[v * 4]; M[v * 4 + 1] = u8(m.mat[v * 4 + 2]); M[v * 4 + 2] = m.mat[v * 4 + 3]; const e = (g, k) => u8(Math.sqrt(L[v * 15 + g * 3 + k] / mxs[g])); for (let g = 0; g < 4; g++) { for (let k = 0; k < 3; k++) G[v * 16 + g * 4 + k] = e(g, k); if (g < 3) G[v * 16 + g * 4 + 3] = e(4, g); } }
    cab.salas[p.nome] = { c: q.c, esc: q.esc, n, ni: m.idx.length, mxs, P: poe(q.P), N: poe(q.N), U: poe(U), C: poe(C), M: poe(M), G: poe(G), I: poe(Uint32Array.from(m.idx)) };
  }));
  objetos(cab, poe); gravar(cab, p0);
  console.log(`\ncena.bin ${(p0.off / 1e6).toFixed(2)} MB em ${((Date.now() - t0) / 1000).toFixed(0)} s (${spp} amostras)`, Object.fromEntries(Object.entries(cab.salas).map(([k, v]) => [k, v.mxs.map((x) => +x.toFixed(2)).join(' ')])));
}
