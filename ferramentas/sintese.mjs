// Peças de síntese: tudo roda antes, fora do jogo, então pode ser caro e caprichado.
export const SR = 44100;
const PI2 = Math.PI * 2, { sin, cos, exp, abs, max, min, tanh, floor } = Math;

export function sorte(s) { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; }; } // -1..1
export const buf = (s) => new Float32Array(Math.round(s * SR));
export const passo = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const nota = (n) => 440 * 2 ** ((n - 69) / 12);
export const pico = (b) => { let m = 0; for (const v of b) m = max(m, abs(v)); return m; };
export const norm = (b, p = 0.9) => { const m = pico(b) || 1; for (let i = 0; i < b.length; i++) b[i] *= p / m; return b; };
export const mix = (b, a, em = 0, g = 1) => { const o = Math.round(em * SR); for (let i = max(0, -o); i < a.length && o + i < b.length; i++) b[o + i] += a[i] * g; return b; };
export const mapa = (b, f) => { for (let i = 0; i < b.length; i++) b[i] = f(b[i], i / SR, i); return b; };
export const gera = (s, f) => mapa(buf(s), (_, t, i) => f(t, i));
export const pontas = (b, a = 0.003, z = 0.02) => { const n = b.length, na = Math.round(a * SR), nz = Math.round(z * SR); for (let i = 0; i < na && i < n; i++) b[i] *= i / na; for (let i = 0; i < nz && i < n; i++) b[n - 1 - i] *= i / nz; return b; };
export const curva = (pts) => (t) => { let i = 0; while (i < pts.length - 1 && t >= pts[i + 1][0]) i++; if (i === pts.length - 1) return pts[i][1]; const [a, x] = pts[i], [b, y] = pts[i + 1]; return x + (y - x) * passo(a, b, max(a, t)); };

// Biquad. `mexer(f,q)` muda a frequência no meio do som.
export function filtro(tipo, f0, q0 = 0.707, db = 0) {
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const mexer = (f, q = q0) => {
    const w = (PI2 * min(max(f, 8), SR * 0.47)) / SR, al = sin(w) / (2 * q), c = cos(w); let a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
    if (tipo === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (tipo === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); } else if (tipo === 'bp') { b0 = al; b1 = 0; b2 = -al; } else { const A = 10 ** (db / 40); b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  };
  mexer(f0); const r = (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; r.mexer = mexer; return r;
}
export const passa = (b, ...fs) => mapa(b, (x) => { for (const f of fs) x = f(x); return x; });

// Corpo que ressoa: cada modo é [frequência, tempo de queda, ganho]. É o que faz madeira soar madeira e metal soar metal.
export function corpo(exc, modos, dur) {
  const b = buf(dur);
  for (const [f, t60, g] of modos) { if (f > SR * 0.46) continue; const w = (PI2 * f) / SR, r = 10 ** (-3 / (t60 * SR)), a = 2 * r * cos(w), c = r * r, k = g * sin(w); let y1 = 0, y2 = 0; for (let i = 0; i < b.length; i++) { const y = k * (i < exc.length ? exc[i] : 0) + a * y1 - c * y2; y2 = y1; y1 = y; b[i] += y; } }
  return b;
}
// Pancada: contato curto (macio = longo) com um pouco de aspereza.
export function toque(R, ms = 3, aspero = 0.3, forca = 1) { const n = Math.round((ms / 1000) * SR), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) b[i] = sin((Math.PI * i) / n) * forca; for (let i = 0; i < b.length; i++) b[i] += R() * aspero * forca * exp((-i / n) * 2.4); return b; }
export const varia = (R, modos, q = 0.02) => modos.map(([f, t, g]) => [f * (1 + R() * q), t * max(0.35, 1 + R() * q * 4), g * (1 + R() * 0.25)]);

export const MADEIRA_PORTA = [[74, 0.34, 1], [121, 0.28, 0.95], [168, 0.24, 0.8], [233, 0.19, 0.7], [318, 0.15, 0.62], [407, 0.12, 0.5], [548, 0.09, 0.42], [702, 0.075, 0.32], [933, 0.055, 0.26], [1290, 0.04, 0.17], [1830, 0.028, 0.1]];
export const MADEIRA_CHAO = [[92, 0.17, 1], [143, 0.14, 0.7], [214, 0.11, 0.55], [365, 0.075, 0.4], [590, 0.05, 0.25], [980, 0.03, 0.15], [1650, 0.018, 0.09]];
export const PISO_FRIO = [[58, 0.11, 1], [97, 0.09, 0.8], [186, 0.05, 0.4], [820, 0.02, 0.16], [2150, 0.012, 0.09]];
export const METAL_TRINCO = [[1870, 0.09, 0.6], [2630, 0.12, 1], [3420, 0.1, 0.7], [4710, 0.08, 0.6], [6230, 0.06, 0.4], [8150, 0.04, 0.25]];
export const PLASTICO = [[430, 0.035, 0.7], [960, 0.03, 1], [1640, 0.024, 0.7], [2580, 0.018, 0.5], [3900, 0.012, 0.3]];
export const OSSO = [[1450, 0.012, 0.6], [2380, 0.013, 1], [3720, 0.01, 0.8], [5600, 0.007, 0.5]];

// Atrito que agarra e solta (dobradiça, tábua, unha): um trem de estalinhos irregulares batendo num corpo.
export function atrito(R, dur, ritmo, modos, { forca = () => 1, solto = 0.12, ar = 0.05 } = {}) {
  const e = buf(dur); let ph = 1, salto = 1; for (let i = 0; i < e.length; i++) { const t = i / SR; ph += (max(0.5, ritmo(t)) * salto) / SR; if (ph >= 1) { ph -= 1; salto = 1 + R() * solto; const g = forca(t) * (0.75 + 0.25 * R()), n = 26 + floor(12 * abs(R())); for (let k = 0; k < n && i + k < e.length; k++) e[i + k] += g * exp((-k / n) * 3.2) * (k ? 1 : 0.5); } e[i] += R() * ar * forca(t); }
  return corpo(e, modos, dur);
}

// Sala: rede de 12 atrasos com perda de agudos. Devolve mono, ou [esquerda, direita] se `estereo`.
export function sala(b, { t60 = 0.6, molhado = 0.3, seco = 1, brilho = 5000, pre = 0.006, cauda = t60, tamanho = 1, estereo = false, grave = 90 } = {}) {
  const N = 12, D = [887, 1031, 1187, 1361, 1523, 1693, 1867, 2029, 2213, 2377, 2551, 2749].map((d) => Math.round(d * tamanho)), L = D.map((d) => new Float32Array(d)), P = new Int32Array(N), lp = new Float32Array(N), G = D.map((d) => 10 ** ((-3 * d) / (t60 * SR))), al = 1 - exp((-PI2 * brilho) / SR);
  const n = b.length + Math.round(cauda * SR), e = new Float32Array(n), d = estereo ? new Float32Array(n) : null, pr = Math.round(pre * SR), hp = filtro('hp', grave), o = new Float32Array(N);
  for (let i = 0; i < n; i++) {
    const x = i - pr >= 0 && i - pr < b.length ? hp(b[i - pr]) : hp(0); let s = 0; for (let k = 0; k < N; k++) { o[k] = L[k][P[k]]; lp[k] += (o[k] * G[k] - lp[k]) * al; s += lp[k]; } s *= 2 / N;
    let ye = 0, yd = 0; for (let k = 0; k < N; k++) { L[k][P[k]] = lp[k] - s + x * (k & 1 ? -0.5 : 0.5); if (++P[k] === D[k]) P[k] = 0; if (k % 2) yd += k % 4 === 1 ? o[k] : -o[k]; else ye += k % 4 ? -o[k] : o[k]; }
    const q = i < b.length ? b[i] * seco : 0; if (d) { e[i] = q + ye * molhado; d[i] = q + yd * molhado; } else e[i] = q + (ye + yd) * 0.7 * molhado;
  }
  return d ? [e, d] : e;
}

// Voz sem palavras: cordas vocais + garganta. Serve para cantarolar, gemer, rosnar e gritar.
export function garganta(R, dur, { f0, formantes, ar = 0.05, tremor = 0.01, rouco = 0, sub = 0, forca = () => 1, sopro = null, aperto = 0.55, satura = 0 }) {
  const b = buf(dur), nF = formantes(0).length, F = Array.from({ length: nF }, () => filtro('bp', 500, 8)), wob = filtro('lp', 9), wob2 = filtro('lp', 45), chiado = filtro('hp', 1400); let ph = 0, ciclo = 0, amp = 1, ant = 0;
  let G = [];
  for (let i = 0; i < b.length; i++) {
    const t = i / SR; if (i % 48 === 0) { G = formantes(t); G.forEach(([f, bw], k) => F[k].mexer(f, max(0.6, f / bw))); }
    const f = f0(t) * (1 + tremor * wob(R()) * 9 + rouco * 0.05 * wob2(R()) * 6); ph += f / SR; if (ph >= 1) { ph -= 1; ciclo++; amp = 1 + R() * (0.04 + rouco * 0.45) - (ciclo & 1 ? sub : 0); }
    const sobe = aperto * 0.66, gf = ph < sobe ? 0.5 - 0.5 * cos((Math.PI * ph) / sobe) : ph < aperto ? cos(((ph - sobe) / (aperto - sobe)) * (Math.PI / 2)) : 0, dif = ((gf - ant) * 1800) / f; ant = gf;
    const abre = 0.35 + 0.65 * gf; let x = dif * amp + R() * ar * abre * (sopro ? sopro(t) : 1); if (satura) x = tanh(x * (1 + satura)); let y = 0; for (let k = 0; k < nF; k++) y += F[k](x) * G[k][2]; b[i] = (y + chiado(R()) * ar * 0.12 * abre) * forca(t);
  }
  return b;
}
// Ar passando por uma boca ou um capacete: ruído moldado por ressonâncias que se movem.
export function sopro(R, dur, { formantes, forca, cor = 7000 }) { const nF = formantes(0).length, F = Array.from({ length: nF }, () => filtro('bp', 500, 3)), lp = filtro('lp', cor); let G = []; return gera(dur, (t, i) => { if (i % 64 === 0) { G = formantes(t); G.forEach(([f, bw], k) => F[k].mexer(f, max(0.5, f / bw))); } const x = R(); let y = 0; for (let k = 0; k < nF; k++) y += F[k](x) * G[k][2]; return lp(y) * forca(t); }); }

export const sino = (f, dur, parciais = [[1, 1, 1], [2.0, 0.45, 0.6], [2.76, 0.5, 0.45], [5.4, 0.25, 0.25], [8.93, 0.12, 0.14]], queda = 1.6, bate = 0.7) => gera(dur, (t) => { let y = 0; for (const [r, g, d] of parciais) y += (sin(PI2 * f * r * t) + 0.6 * sin(PI2 * (f * r + bate) * t)) * g * exp((-t * 6.9) / (queda * d)); return y * 0.6 * min(1, t * 1500); });
// Lâmina de caixinha de música: presa de um lado, com o estalo do pino.
export const lamina = (R, f, dur = 2.6) => { const b = gera(dur, (t) => (sin(PI2 * f * t) * exp(-t * 2.6) + sin(PI2 * f * 6.267 * t) * exp(-t * 11) * 0.16 + sin(PI2 * f * 2.01 * t) * exp(-t * 5) * 0.12) * min(1, t * 900)); mix(b, corpo(toque(R, 0.4, 0.6, 0.5), [[2900, 0.02, 0.5], [5200, 0.012, 0.5], [740, 0.03, 0.4]], 0.08), 0, 0.35); return b; };
// Corda de piano abafada (feltro): parciais esticados e martelo macio.
export const piano = (R, f, dur = 5, forca = 0.6) => { const N = min(18, floor(9000 / f)), inh = 0.00035, pa = Array.from({ length: N }, (_, k) => { const n = k + 1; return [f * n * Math.sqrt(1 + inh * n * n), (abs(sin(Math.PI * n * 0.13)) / n) * exp(-n * (0.42 - forca * 0.3)), 0.35 + 0.18 * n * (f / 220) ** 0.5, R() * 3]; }), b = gera(dur, (t) => { let y = 0; for (const [q, g, d, p] of pa) y += (sin(PI2 * q * t + p) + 0.7 * sin(PI2 * q * 1.0011 * t + p)) * g * (0.75 * exp(-t * d * 2.4) + 0.25 * exp(-t * d * 0.6)); return y * min(1, t * 260); }); return mix(b, corpo(toque(R, 5, 0.25, 0.5), MADEIRA_CHAO, 0.2), 0, 0.25 * forca); };
// Naipe de cordas desafinado: várias serras filtradas com arco irregular.
export function cordas(R, f, dur, { vozes = 5, abre = () => 900, forca = () => 1, espalha = 0.006, treme = 0 } = {}) { const V = Array.from({ length: vozes }, () => ({ d: 1 + R() * espalha, p: abs(R()), w: 4.2 + R() * 1.4, q: R() * 6 })), l1 = filtro('lp', 900, 0.8), l2 = filtro('lp', 1400), c1 = filtro('eq', 480, 1.2, 4), c2 = filtro('hp', f * 0.7); return gera(dur, (t, i) => { if (i % 64 === 0) { const q = abre(t); l1.mexer(q); l2.mexer(q * 1.7); } let y = 0; for (const v of V) { v.p += (f * v.d * (1 + 0.0028 * sin(PI2 * v.w * t + v.q))) / SR; if (v.p >= 1) v.p -= 1; y += v.p * 2 - 1; } const tr = treme ? 0.55 + 0.45 * sin(PI2 * treme * t + 2 * sin(t * 1.7)) : 1; return c2(c1(l2(l1(y / vozes + R() * 0.05)))) * forca(t) * tr; }); }

export const somar = (a, b, em = 0, g = 1) => { mix(a[0], b[0], em, g); mix(a[1], b[1], em, g); return a; };
export const estereo = (dur) => [buf(dur), buf(dur)];
export const posto = (par, mono, em, g = 1, lado = 0) => { const p = ((lado + 1) * Math.PI) / 4; mix(par[0], mono, em, g * cos(p) * 1.414); mix(par[1], mono, em, g * sin(p) * 1.414); return par; };
export const normPar = (p, v = 0.9) => { const m = max(pico(p[0]), pico(p[1])) || 1; for (const c of p) for (let i = 0; i < c.length; i++) c[i] *= v / m; return p; };
// Dobra a sobra do fim para dentro do começo: laço sem emenda.
export const enrola = (b, L) => { const n = Math.round(L * SR), o = new Float32Array(n); for (let i = 0; i < b.length; i++) o[i % n] += b[i]; return o; };
// Laço de ruído contínuo (sem ataque): cruza o fim com o começo em potência constante.
export const cruza = (b, f = 0.5) => { const n = Math.round(f * SR), o = b.slice(0, b.length - n); for (let i = 0; i < n; i++) { const k = i / n; o[i] = b[i] * Math.sqrt(k) + b[b.length - n + i] * Math.sqrt(1 - k); } return o; };
// Ajusta o som para um perfil de energia por oitava (dB): sem isso o fone não acha de onde vem o barulho.
export const OITAVAS = [45, 90, 180, 350, 700, 1400, 2800, 5600, 11000];
export const PERFIL = { passo: [-13, -7, -8, -9, -10, -11, -13, -17, -26], madeira: [-14, -8, -8, -8, -9, -11, -14, -19, -28], pesado: [-8, -7, -9, -10, -11, -13, -16, -21, -30], agudo: [-30, -24, -18, -14, -10, -7, -6, -8, -16], longe: [-14, -7, -6, -8, -11, -16, -24, -36, -50] };
export function equilibra(b, nome, limite = 16) {
  const alvo = PERFIL[nome]; for (let v = 0; v < 3; v++) { let t = 0; for (const x of b) t += x * x; const g = OITAVAS.map((f, k) => { const a = filtro('bp', f, 1.4), c = filtro('bp', f, 1.4); let e = 0; for (const x of b) { const y = c(a(x)); e += y * y; } return max(-limite, min(limite, (alvo[k] - 10 * Math.log10(e / t + 1e-12)) * 0.7)); }); passa(b, ...OITAVAS.map((f, k) => filtro('eq', f, 1.1, g[k]))); } return b;
}
