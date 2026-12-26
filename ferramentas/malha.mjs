// Construtor de malhas: caixas chanfradas, cilindros, tubos, superfícies... tudo subdividido
// para receber a iluminação assada por vértice.
import { CAM } from '../src/camadas.js';

export const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; // 3 colunas + translação (linha-major 3x4)

function mul(a, b) {
  const r = new Array(12);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
  return r;
}
export const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];

export function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Malha {
  constructor() {
    this.pos = []; this.nor = []; this.uv = []; this.cor = []; this.mat = []; this.bk = []; this.idx = []; this.fan = [];
    this.m = ID.slice(); this.pilha = [];
    this.e = { c: [0.8, 0.8, 0.8], l: CAM.LISO, r: 0.8, m: 0, em: 0, uv: 1, res: 0.12, fan: 0, var: 0 };
    this.rand = rng(7);
  }
  get n() { return this.pos.length / 3; }
  // material: cor, camada, rugosidade, metal, emissão (grupo de luz), escala do uv, resolução
  mt(o) { this.e = { c: [0.8, 0.8, 0.8], l: CAM.LISO, r: 0.8, m: 0, em: 0, uv: 1, res: 0.12, fan: 0, var: 0, ...o }; if (typeof this.e.c === 'number') this.e.c = hex(this.e.c); return this; }
  em(...ms) { this.pilha.push(this.m); for (const m of ms) this.m = mul(this.m, m); return this; }
  fim() { this.m = this.pilha.pop(); return this; }
  dentro(ms, f) { this.em(...ms); f(this); return this.fim(); }

  v(p, n, u, w, bk) {
    const m = this.m, e = this.e;
    const P = (q) => [m[0] * q[0] + m[1] * q[1] + m[2] * q[2] + m[3], m[4] * q[0] + m[5] * q[1] + m[6] * q[2] + m[7], m[8] * q[0] + m[9] * q[1] + m[10] * q[2] + m[11]];
    const w0 = P(p);
    // normal: assume rotação + escala por eixo simples
    const sx = m[0] ** 2 + m[4] ** 2 + m[8] ** 2, sy = m[1] ** 2 + m[5] ** 2 + m[9] ** 2, sz = m[2] ** 2 + m[6] ** 2 + m[10] ** 2;
    const q = [n[0] / sx, n[1] / sy, n[2] / sz];
    const N = norm([m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[4] * q[0] + m[5] * q[1] + m[6] * q[2], m[8] * q[0] + m[9] * q[1] + m[10] * q[2]]);
    const b = P(bk || p);
    this.pos.push(...w0); this.nor.push(...N); this.uv.push(u, w);
    this.bk.push(b[0] + N[0] * 0.004, b[1] + N[1] * 0.004, b[2] + N[2] * 0.004);
    this.cor.push(e.c[0], e.c[1], e.c[2]); this.mat.push(e.l, e.r, e.m, e.em);
    return this.n - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); this.fan.push(this.e.fan); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  // Plano: canto o, eixos U e V (vetores com o tamanho), normal = U x V
  plano(o, U, V, { uv01 = false, res = this.e.res, off = [0, 0] } = {}) {
    const lu = Math.hypot(...U), lv = Math.hypot(...V), nu = Math.max(1, Math.round(lu / res)), nv = Math.max(1, Math.round(lv / res));
    const n = norm(cross(U, V)), base = this.n, e = this.e, R = uv01 === true ? [0, 0, 1, 1] : uv01; // recorte da textura
    const iu = Math.min(0.014 / lu, 0.2), iv = Math.min(0.014 / lv, 0.2);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, a2 = Math.min(1 - iu, Math.max(iu, a)), b2 = Math.min(1 - iv, Math.max(iv, b));
      const f = (s, t) => [o[0] + U[0] * s + V[0] * t, o[1] + U[1] * s + V[1] * t, o[2] + U[2] * s + V[2] * t];
      this.v(f(a, b), n, R ? R[0] + (R[2] - R[0]) * a : (a * lu + off[0]) * e.uv, R ? R[3] + (R[1] - R[3]) * b : (b * lv + off[1]) * e.uv, f(a2, b2));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; this.quad(k, k + 1, k + nu + 2, k + nu + 1); }
    return this;
  }

  // Caixa com quinas arredondadas. (x,y,z) = centro da BASE se base=true, senão centro.
  caixa(x, y, z, w, h, d, { r = 0.006, res = this.e.res, base = true, sem = '', uv01 = '' } = {}) {
    const H = [w / 2, h / 2, d / 2], cy = base ? y + h / 2 : y;
    r = Math.min(r, H[0] * 0.98, H[1] * 0.98, H[2] * 0.98);
    const lista = (a) => {
      const inn = a - r, n = Math.max(1, Math.round((2 * inn) / res)), L = [];
      if (r > 0.0015) L.push(-a, -(inn + r * 0.414));
      for (let i = 0; i <= n; i++) L.push(-inn + (2 * inn * i) / n);
      if (r > 0.0015) L.push(inn + r * 0.414, a);
      return L;
    };
    const Ls = H.map(lista), giro = this.rand() * 7;
    const faces = [['+x', 2, 1, 0, 1, -1], ['-x', 2, 1, 0, -1, 1], ['+y', 0, 2, 1, 1, -1], ['-y', 0, 2, 1, -1, 1], ['+z', 0, 1, 2, 1, 1], ['-z', 0, 1, 2, -1, -1]];
    for (const [nome, ua, va, na, s, us] of faces) {
      if (sem.includes(nome)) continue;
      const Lu = Ls[ua], Lv = Ls[va], base0 = this.n, longo = H[va] > H[ua] * 1.05 && this.e.l === CAM.MADEIRA;
      for (const vv of Lv) for (const uu0 of Lu) {
        const uu = uu0 * us, q = [0, 0, 0]; q[ua] = uu; q[va] = vv; q[na] = s * H[na];
        const cl = q.map((k, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, k)));
        const dd = sub(q, cl), l = Math.hypot(...dd) || 1, nn = dd.map((k) => k / l);
        const p = [x + cl[0] + nn[0] * r, cy + cl[1] + nn[1] * r, z + cl[2] + nn[2] * r];
        const b = p.slice(), ax = [x, cy, z];
        for (const ia of [ua, va]) { const lim = H[ia] - Math.min(0.012, H[ia] * 0.4); b[ia] = ax[ia] + Math.max(-lim, Math.min(lim, b[ia] - ax[ia])); }
        let U = (uu0 + H[ua]) * this.e.uv + giro, V = (vv + H[va]) * this.e.uv + giro * 0.37;
        if (longo) [U, V] = [V, U];
        if (uv01.includes(nome)) { U = (uu0 + H[ua]) / (2 * H[ua]); V = 1 - (vv + H[va]) / (2 * H[va]); }
        this.v(p, nn, U, V, b);
      }
      const nu = Lu.length;
      for (let j = 0; j < Lv.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
        const k = base0 + j * nu + i;
        // conferir orientação pela normal
        this.quadN(k, k + 1, k + nu + 1, k + nu);
      }
    }
    return this;
  }
  // quad que se orienta pela normal do primeiro vértice
  quadN(a, b, c, d) {
    const P = (i) => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]];
    const n = cross(sub(P(b), P(a)), sub(P(d), P(a))), i = a * 3;
    if (n[0] * this.nor[i] + n[1] * this.nor[i + 1] + n[2] * this.nor[i + 2] >= 0) this.quad(a, b, c, d); else this.quad(a, d, c, b);
  }

  // Superfície paramétrica f(u,v) -> [x,y,z]; vira = inverte a normal
  sup(f, nu, nv, { vira = false, uvE = [1, 1], uvf = null } = {}) {
    const base = this.n, h = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v);
      const a = u + h > 1 ? sub(p, f(u - h, v)) : sub(f(u + h, v), p), b = v + h > 1 ? sub(p, f(u, v - h)) : sub(f(u, v + h), p);
      let n = cross(a, b); if (Math.hypot(...n) < 1e-14) n = [0, v < 0.5 ? -1 : 1, 0]; n = norm(n); if (vira) n = n.map((k) => -k);
      const t = uvf ? uvf(u, v) : [u * uvE[0], v * uvE[1]];
      this.v(p, n, t[0], t[1]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; if (vira) this.quad(k, k + nu + 1, k + nu + 2, k + 1); else this.quad(k, k + 1, k + nu + 2, k + nu + 1); }
    return this;
  }

  // Perfil girado em torno de Y: lista de [raio, y] de baixo para cima
  torno(x, y, z, perfil, seg = 20, { liso = true } = {}) {
    const e = this.e; let ac = 0;
    for (let k = 0; k < perfil.length - 1; k++) {
      const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1], L = Math.hypot(r1 - r0, y1 - y0) || 1e-6;
      const nr = (y1 - y0) / L, ny = -(r1 - r0) / L, base = this.n, np = Math.max(1, Math.round(L / e.res));
      for (let j = 0; j <= np; j++) for (let i = 0; i <= seg; i++) {
        const t = j / np, a = (i / seg) * Math.PI * 2, r = r0 + (r1 - r0) * t, c = Math.cos(a), s = Math.sin(a);
        this.v([x + c * r, y + y0 + (y1 - y0) * t, z - s * r], [c * nr, ny, -s * nr], (i / seg) * 6.28 * Math.max(r0, r1) * e.uv, (ac + L * t) * e.uv);
      }
      ac += L;
      for (let j = 0; j < np; j++) for (let i = 0; i < seg; i++) { const q = base + j * (seg + 1) + i; this.quad(q, q + 1, q + seg + 2, q + seg + 1); }
    }
    return this;
  }
  cil(x, y, z, r, h, { r2 = r, seg = 18, ch = Math.min(0.004, r * 0.3, h * 0.3) } = {}) {
    return this.torno(x, y, z, [[0, 0], [r - ch, 0], [r, ch], [r2, h - ch], [r2 - ch, h], [0, h]], seg);
  }
  esfera(x, y, z, r, { seg = 18, sy = 1 } = {}) {
    return this.sup((u, v) => { const t = v * Math.PI, a = u * Math.PI * 2; return [x + Math.sin(t) * Math.cos(a) * r, y - Math.cos(t) * r * sy, z - Math.sin(t) * Math.sin(a) * r]; }, seg, Math.ceil(seg * 0.6), { uvE: [6 * r * this.e.uv, 3 * r * this.e.uv] });
  }
  // Tubo por uma lista de pontos
  tubo(pts, r, { seg = 8, sub: ns = 4, fecha = false } = {}) {
    const P = [], n = pts.length, g = (i) => fecha ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    const tot = fecha ? n : n - 1;
    for (let i = 0; i < tot; i++) for (let k = 0; k < ns; k++) {
      const t = k / ns, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      P.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
    P.push(fecha ? P[0].slice() : pts[n - 1].slice());
    let up = [0, 1, 0]; const base = this.n; let ac = 0;
    for (let i = 0; i < P.length; i++) {
      const tg = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
      let s = cross(tg, up); if (Math.hypot(...s) < 0.05) s = cross(tg, [1, 0, 0]); s = norm(s); up = norm(cross(s, tg));
      if (i) ac += Math.hypot(...sub(P[i], P[i - 1]));
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * Math.PI * 2, nn = [0, 1, 2].map((q) => s[q] * Math.cos(a) + up[q] * Math.sin(a));
        this.v([0, 1, 2].map((q) => P[i][q] + nn[q] * r), nn, (k / seg) * 0.2, ac * this.e.uv);
      }
    }
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < seg; k++) { const q = base + i * (seg + 1) + k; this.quadN(q, q + 1, q + seg + 2, q + seg + 1); }
    return this;
  }
  // Almofada / travesseiro
  almofada(x, y, z, w, h, d, { n = 18, amassa = 0.01, seed = 1 } = {}) {
    const f = (sinal) => (u, v) => {
      const a = u * 2 - 1, b = v * 2 - 1, q = Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), 0.42);
      const puxa = 1 - 0.07 * (1 - Math.abs(a)) * Math.abs(b) - 0.07 * (1 - Math.abs(b)) * Math.abs(a);
      const rug = Math.sin(a * 5 + seed) * Math.sin(b * 6 + seed * 2.1) * amassa + Math.sin(a * 11 + b * 7 + seed) * amassa * 0.4;
      return [x + a * (w / 2) * puxa, y + sinal * (q * h / 2 + rug * q), z + b * (d / 2) * puxa];
    };
    this.sup(f(1), n, n, { vira: true, uvE: [w * this.e.uv, d * this.e.uv] });
    return this.sup(f(-1), n, n, { uvE: [w * this.e.uv, d * this.e.uv] });
  }
  // Junta uma malha esculpida {pos,nor,cor,idx,mat}
  cola(o, { l = CAM.LISO, r = 0.9, uv = 3 } = {}) {
    const b = this.n, ant = this.e;
    for (let i = 0; i < o.pos.length / 3; i++) {
      const p = [o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]], n = [o.nor[i * 3], o.nor[i * 3 + 1], o.nor[i * 3 + 2]];
      this.e = { ...ant, c: [o.cor[i * 3], o.cor[i * 3 + 1], o.cor[i * 3 + 2]], l, r, em: 0, m: 0 };
      const k = Math.abs(n[1]) > 0.6 ? [p[0], p[2]] : Math.abs(n[0]) > 0.6 ? [p[2], p[1]] : [p[0], p[1]];
      this.v(p, n, k[0] * uv, k[1] * uv);
    }
    this.e = { ...ant };
    for (let i = 0; i < o.idx.length; i += 3) this.tri(b + o.idx[i], b + o.idx[i + 1], b + o.idx[i + 2]);
    return this;
  }
}
