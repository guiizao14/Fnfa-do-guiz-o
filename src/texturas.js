// Todas as texturas são desenhadas por código, na hora de carregar. RGB = cor, A = relevo.
import { CAM, N_CAMADAS } from './camadas.js';

const N = 512, N2 = N * N;
let R0, R1, R2; // ruídos que se repetem sem emenda

function ruidoTile(base, oct, seed) {
  const out = new Float32Array(N2); let s = seed; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return ((s >>> 8) & 0xffff) / 65535; };
  let amp = 0.5, f = base;
  for (let o = 0; o < oct; o++) {
    const g = new Float32Array(f * f).map(r), k = f / N;
    for (let y = 0; y < N; y++) {
      const Y = y * k, j = Y | 0, a = Y - j, v = a * a * (3 - 2 * a), j0 = (j % f) * f, j1 = ((j + 1) % f) * f;
      for (let x = 0; x < N; x++) { const X = x * k, i = X | 0, b = X - i, u = b * b * (3 - 2 * b), i0 = i % f, i1 = (i + 1) % f, p = g[j0 + i0], q = g[j1 + i0]; out[y * N + x] += amp * (p + (g[j0 + i1] - p) * u + ((q + (g[j1 + i1] - q) * u) - (p + (g[j0 + i1] - p) * u)) * v); }
    }
    amp *= 0.5; f = Math.min(N, f * 2);
  }
  return out;
}
const am = (R, x, y) => R[((y | 0) & 511) * N + ((x | 0) & 511)];
const passo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function tela() { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d', { willReadFrequently: true })]; }
const FONTE = '"Arial Black", Impact, "Segoe UI Black", sans-serif';

const PINTURAS = {
  POSTER1(g) { // "MADRUGADA" – filme de terror inventado
    let q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, '#12051f'); q.addColorStop(0.55, '#5b1140'); q.addColorStop(1, '#0a0208'); g.fillStyle = q; g.fillRect(0, 0, N, N);
    g.fillStyle = '#f2d9a0'; g.beginPath(); g.arc(256, 190, 92, 0, 7); g.fill(); g.fillStyle = 'rgba(90,20,60,.35)'; for (const [x, y, r] of [[230, 160, 18], [285, 200, 26], [240, 225, 12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#05020a'; g.beginPath(); g.moveTo(0, 340); for (let x = 0; x <= N; x += 16) g.lineTo(x, 330 - 40 * Math.abs(Math.sin(x * 0.03)) - 16 * Math.sin(x * 0.11)); g.lineTo(N, N); g.lineTo(0, N); g.fill();
    g.beginPath(); g.moveTo(228, 330); g.lineTo(236, 200); g.quadraticCurveTo(256, 150, 276, 200); g.lineTo(284, 330); g.fill(); g.strokeStyle = '#05020a'; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 18, 225); g.quadraticCurveTo(256 + s * 70, 260, 256 + s * 52, 335); g.stroke(); }
    g.fillStyle = '#ff3355'; for (const s of [-1, 1]) { g.beginPath(); g.arc(256 + s * 8, 194, 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#ffe9c9'; g.textAlign = 'center'; g.font = `62px ${FONTE}`; g.fillText('MADRUGADA', 256, 432, 440); g.font = '700 20px Arial'; g.fillText('NINGUÉM DESLIGA A LIVE', 256, 464); g.fillStyle = 'rgba(255,233,201,.5)'; g.font = '11px Arial'; g.fillText('UM FILME PARA NÃO VER SOZINHO · EM CARTAZ NA SUA CASA', 256, 490);
  },
  POSTER2(g) { // Capivara Kart
    let q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, '#1fb6c9'); q.addColorStop(0.6, '#ffd166'); q.addColorStop(1, '#ef6f3a'); g.fillStyle = q; g.fillRect(0, 0, N, N); g.save(); g.translate(256, 300); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(420, -30); g.lineTo(420, 30); g.fill(); } g.restore();
    g.fillStyle = '#c0392b'; g.beginPath(); g.roundRect(120, 330, 270, 60, 26); g.fill(); g.fillStyle = '#222'; for (const x of [160, 350]) { g.beginPath(); g.arc(x, 395, 34, 0, 7); g.fill(); g.fillStyle = '#ddd'; g.beginPath(); g.arc(x, 395, 13, 0, 7); g.fill(); g.fillStyle = '#222'; }
    g.fillStyle = '#8a5a30'; g.beginPath(); g.ellipse(235, 290, 80, 62, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(255, 200, 110, 74, 28); g.fill(); g.beginPath(); g.ellipse(275, 200, 13, 17, 0, 0, 7); g.fill(); g.fillStyle = '#4a2c14'; g.beginPath(); g.roundRect(335, 214, 32, 46, 12); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(310, 224, 7, 0, 7); g.fill(); g.fillStyle = '#ffcf33'; g.beginPath(); g.ellipse(296, 190, 54, 26, -0.1, Math.PI, 0); g.fill();
    g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#3a1a5a'; g.fillStyle = '#fff'; g.font = `64px ${FONTE}`; g.strokeText('CAPIVARA', 256, 96, 440); g.fillText('CAPIVARA', 256, 96, 440); g.font = `54px ${FONTE}`; g.strokeText('KART', 256, 154); g.fillStyle = '#ffe14d'; g.fillText('KART', 256, 154);
  },
  POSTER3(g) { // mapa / "não grita"
    g.fillStyle = '#0b0f14'; g.fillRect(0, 0, N, N); g.strokeStyle = 'rgba(80,255,170,.18)'; for (let i = 0; i < N; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); }
    g.fillStyle = '#e8ecef'; g.beginPath(); g.ellipse(256, 215, 110, 138, 0, 0, 7); g.fill(); g.fillStyle = '#0b0f14'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 44, 190, 24, 34, s * 0.15, 0, 7); g.fill(); } g.beginPath(); g.ellipse(256, 285, 22, 42, 0, 0, 7); g.fill(); g.strokeStyle = '#0b0f14'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(180 + i * 25, 90); g.lineTo(190 + i * 22 + Math.sin(i * 9) * 12, 135); g.stroke(); }
    g.textAlign = 'center'; g.fillStyle = '#50ffaa'; g.font = `52px ${FONTE}`; g.fillText('SE GRITAR', 256, 420, 430); g.fillStyle = '#fff'; g.font = `38px ${FONTE}`; g.fillText('ELE ESCUTA', 256, 466, 400);
  },
  POSTER4(g) { // banda fictícia
    g.fillStyle = '#e9dcc3'; g.fillRect(0, 0, N, N); g.fillStyle = '#7a3fd0'; g.beginPath(); g.arc(256, 230, 160, 0, 7); g.fill(); g.fillStyle = '#e9dcc3'; for (let i = 0; i < 7; i++) g.fillRect(80, 250 + i * 19, 360, 3 + i * 1.6); g.fillStyle = '#1b1024'; for (const [x, h, w] of [[120, 150, 50], [178, 210, 44], [230, 175, 58], [296, 235, 46], [350, 165, 52]]) { g.fillRect(x, 390 - h, w, h); g.fillStyle = '#ffd166'; for (let y = 400 - h; y < 380; y += 18) for (let k = 6; k < w - 8; k += 13) if (Math.sin(x * y + k * 7) > 0.2) g.fillRect(x + k, y, 6, 8); g.fillStyle = '#1b1024'; }
    g.textAlign = 'center'; g.font = `50px ${FONTE}`; g.fillText('LAJE CÓSMICA', 256, 444, 430); g.font = '700 18px Arial'; g.fillText('TURNÊ DO TERRAÇO · SÓ HOJE', 256, 474);
  },
  QUADRO(g) {
    g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, N, N); g.fillStyle = 'rgba(60,60,110,.05)'; for (let i = 0; i < 14; i++) g.fillRect(Math.sin(i * 7) * 200 + 200, i * 38, 180, 16);
    const f = (t, x, y, s, c, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.font = `700 ${s}px "Segoe Print","Comic Sans MS","Bradley Hand",cursive`; g.fillText(t, 0, 0); g.restore(); };
    f('META:', 26, 84, 50, '#c0202a', -0.03); f('300 LIVES', 170, 86, 58, '#26262e', -0.02); f('EM 2027', 230, 142, 44, '#26262e', -0.02); g.strokeStyle = '#c0202a'; g.lineWidth = 5; g.beginPath(); g.moveTo(172, 160); g.quadraticCurveTo(300, 150, 440, 164); g.stroke();
    g.strokeStyle = '#7a3fd0'; g.lineWidth = 4; for (let k = 0; k < 9; k++) { const x = 34 + (k % 5) * 92, y = 196 + ((k / 5) | 0) * 62; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + i * 15, y); g.lineTo(x + i * 15 - 3, y + 44); g.stroke(); } if (k < 8) { g.beginPath(); g.moveTo(x - 9, y + 38); g.lineTo(x + 56, y + 6); g.stroke(); } }
    f('- beber água', 30, 366, 30, '#1f5fa8'); f('- trancar a porta!!', 30, 410, 30, '#1f5fa8', -0.01); f('- não olhar pra ele', 30, 456, 30, '#c0202a', 0.015); f('ass: guizão', 330, 494, 20, '#777', -0.05);
    g.strokeStyle = '#26262e'; g.lineWidth = 4; g.beginPath(); g.ellipse(420, 380, 42, 54, 0, 0, 7); g.stroke(); g.fillStyle = '#26262e'; for (const s of [-1, 1]) { g.beginPath(); g.arc(420 + s * 16, 368, 8, 0, 7); g.fill(); } g.beginPath(); g.moveTo(392, 396); for (let i = 0; i < 9; i++) g.lineTo(392 + i * 7, 396 + (i % 2 ? 10 : 0)); g.stroke();
  },
  JANELA(g) {
    let q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, '#0a1130'); q.addColorStop(0.6, '#27305c'); q.addColorStop(1, '#4a3a5c'); g.fillStyle = q; g.fillRect(0, 0, N, N); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + (i % 5) * 0.12; g.fillRect((i * 197) % N, (i * 83) % 260, 1.6, 1.6); } g.globalAlpha = 1;
    q = g.createRadialGradient(150, 130, 10, 150, 130, 120); q.addColorStop(0, 'rgba(210,225,255,.55)'); q.addColorStop(1, 'rgba(210,225,255,0)'); g.fillStyle = q; g.fillRect(0, 0, N, 300); g.fillStyle = '#eef3ff'; g.beginPath(); g.arc(150, 130, 28, 0, 7); g.fill();
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 2; k++) for (let x = -20; x < N; ) { const w = 46 + r() * 52, h = (k ? 110 : 180) + r() * 110; g.fillStyle = k ? '#0a0c18' : '#141a33'; g.fillRect(x, N - h, w, h); for (let yy = N - h + 12; yy < N - 8; yy += 17) for (let xx = x + 7; xx < x + w - 9; xx += 13) if (r() > 0.76) { g.fillStyle = r() > 0.35 ? '#ffc87a' : '#9fc4ff'; g.globalAlpha = 0.45 + r() * 0.5; g.fillRect(xx, yy, 6, 8); g.globalAlpha = 1; } x += w + 3; }
    g.strokeStyle = '#05060c'; g.lineWidth = 2; for (const y of [250, 268]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(256, y + 44, N, y - 8); g.stroke(); }
  },
  GABINETE(g) {
    g.fillStyle = '#08080c'; g.fillRect(0, 0, N, N); g.fillStyle = '#14141c'; g.fillRect(40, 30, 330, 330); g.strokeStyle = '#2b2b3a'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(50 + i * 12, 40); g.lineTo(50 + i * 12, 90 + (i * 53) % 240); g.lineTo(80 + i * 11, 340); g.stroke(); }
    const vent = (x, y, r, c) => { const q = g.createRadialGradient(x, y, r * 0.55, x, y, r * 1.25); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.62, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8); g.fillStyle = 'rgba(190,150,255,.3)'; for (let i = 0; i < 7; i++) { g.save(); g.translate(x, y); g.rotate(i * 0.9); g.beginPath(); g.ellipse(r * 0.45, 0, r * 0.36, r * 0.13, 0.5, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#c9a8ff'; g.beginPath(); g.arc(x, y, r * 0.16, 0, 7); g.fill(); };
    vent(200, 150, 62, '#b060ff'); for (const y of [90, 230, 370]) vent(446, y, 52, '#8a4dff'); g.fillStyle = '#1c1c26'; g.fillRect(60, 270, 300, 66); g.fillStyle = '#b070ff'; g.fillRect(70, 284, 220, 5); g.fillStyle = '#e9ddff'; g.font = `24px ${FONTE}`; g.fillText('ZETTI', 84, 322); for (let i = 0; i < 4; i++) { g.fillStyle = '#b88cff'; g.fillRect(296 + i * 15, 60, 6, 130); g.fillStyle = '#ff7ad0'; g.fillRect(296 + i * 15, 60, 6, 40); }
    g.fillStyle = '#101016'; g.fillRect(0, 410, N, 102); g.fillStyle = 'rgba(170,110,255,.5)'; g.fillRect(0, 406, N, 4);
  },
  TECLADO(g) {
    g.fillStyle = '#2a1746'; g.fillRect(0, 0, N, N); const L = [['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '←'], ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '´', '['], ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç', '~', '↵'], ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', ';', 'SHIFT'], ['CTRL', 'WIN', 'ALT', '', 'ALT', 'FN', 'CTRL']];
    g.textAlign = 'center'; L.forEach((lin, j) => { const peso = lin.map((k) => (k === '' ? 6 : k.length > 2 ? 1.6 : 1)), tot = peso.reduce((a, b) => a + b); let x = 12; const y = 14 + j * 98; lin.forEach((k, i) => { const w = (peso[i] / tot) * 488; const w2 = 'WASD'.includes(k) && k.length === 1; g.fillStyle = '#0c0c10'; g.beginPath(); g.roundRect(x + 2, y + 4, w - 4, 88, 7); g.fill(); g.fillStyle = w2 ? '#5a2fa0' : '#1d1d24'; g.beginPath(); g.roundRect(x + 5, y + 6, w - 10, 72, 6); g.fill(); g.fillStyle = '#dcc8ff'; g.font = `700 ${k.length > 2 ? 10 : 20}px Arial`; g.save(); g.translate(x + w / 2, y + 46); g.scale(1, 2.2); g.fillText(k, 0, 6); g.restore(); x += w; }); });
  },
  PLACAS(g) {
    g.fillStyle = '#ccc'; g.fillRect(0, 0, N, N); const C = 128, cel = (i, f) => { g.save(); g.translate((i % 4) * C, ((i / 4) | 0) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); f(); g.restore(); }, num = (t) => () => { g.fillStyle = '#c9a24a'; g.fillRect(0, 0, C, C); g.strokeStyle = '#5a4010'; g.lineWidth = 5; g.strokeRect(9, 9, 110, 110); g.fillStyle = '#2a1c08'; g.textAlign = 'center'; g.font = '700 52px Georgia'; g.fillText(t, 64, 82); };
    cel(0, num('301')); cel(1, num('302')); cel(2, num('303')); cel(3, num('304'));
    cel(4, () => { g.fillStyle = '#c01820'; g.fillRect(0, 0, C, C); g.fillStyle = '#fff'; g.fillRect(8, 8, 112, 112); g.fillStyle = '#c01820'; g.fillRect(14, 14, 100, 100); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(50, 42, 28, 56, 8); g.fill(); g.fillRect(58, 28, 12, 14); g.fillRect(66, 30, 24, 7); });
    cel(5, () => { g.fillStyle = '#140400'; g.fillRect(0, 0, C, C); g.fillStyle = '#ff5a1e'; g.textAlign = 'center'; g.font = '700 96px "Courier New"'; g.fillText('3▲', 64, 96, 110); });
    cel(6, () => { g.fillStyle = '#efe9da'; g.fillRect(0, 0, C, C); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = '700 16px Arial'; g.fillText('AVISO', 64, 24); g.font = '10px Arial'; ['NÃO RECEBER', 'ENTREGAS APÓS', 'A MEIA-NOITE.', '', 'NÃO É ELE.', '', 'A SÍNDICA'].forEach((t, i) => g.fillText(t, 64, 44 + i * 12)); });
    cel(7, () => { g.fillStyle = '#7a3fd0'; g.fillRect(0, 0, C, C); }); cel(8, () => { g.fillStyle = '#d9b98a'; g.fillRect(0, 0, C, C); g.strokeStyle = g.fillStyle = '#b02a1e'; g.lineWidth = 4; g.beginPath(); g.arc(64, 60, 46, 0, 7); g.stroke(); g.textAlign = 'center'; g.font = `28px ${FONTE}`; g.fillText('PIZZA', 64, 60); g.font = '700 12px Arial'; g.fillText('DA MADRUGA', 64, 80); });
    cel(9, () => { const q = g.createLinearGradient(0, 0, C, C); q.addColorStop(0, '#101018'); q.addColorStop(1, '#6a28c8'); g.fillStyle = q; g.fillRect(0, 0, C, C); g.fillStyle = '#c8ff3e'; g.save(); g.translate(64, 74); g.rotate(-0.22); g.textAlign = 'center'; g.font = `italic 30px ${FONTE}`; g.fillText('TURBO', 0, 0); g.font = '700 10px Arial'; g.fillText('NÃO DORME', 0, 16); g.restore(); g.beginPath(); g.moveTo(74, 14); g.lineTo(52, 48); g.lineTo(66, 48); g.lineTo(56, 60); g.lineTo(86, 34); g.lineTo(70, 34); g.fill(); });
    cel(10, () => { g.fillStyle = '#c9a24a'; g.fillRect(0, 0, C, C); g.fillStyle = '#2a1c08'; g.textAlign = 'center'; g.font = '700 52px Georgia'; g.fillText('305', 64, 82); }); cel(11, () => { g.fillStyle = '#0a5a34'; g.fillRect(0, 0, C, C); g.fillStyle = '#d6ffe8'; g.textAlign = 'center'; g.save(); g.translate(64, 64); g.scale(1, 2); g.font = '700 34px Arial'; g.fillText('SAÍDA', 0, 12); g.restore(); });
    cel(12, () => { const q = g.createLinearGradient(0, 0, 0, C); q.addColorStop(0, '#f2a65a'); q.addColorStop(0.55, '#c85a5a'); q.addColorStop(1, '#2a2440'); g.fillStyle = q; g.fillRect(0, 0, C, C); g.fillStyle = '#231a30'; for (const [x, h] of [[30, 46], [52, 56], [76, 42], [98, 50]]) { g.beginPath(); g.arc(x, 118 - h, 9, 0, 7); g.fill(); g.fillRect(x - 11, 126 - h, 22, h); } g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(92, 34, 12, 0, 7); g.fill(); });
    const post = (cor, ls) => () => { g.fillStyle = cor; g.fillRect(0, 0, C, C); g.fillStyle = '#2a2430'; g.font = '700 21px "Segoe Print","Comic Sans MS",cursive'; ls.forEach((t, i) => g.fillText(t, 10, 34 + i * 27, 110)); }; cel(13, post('#ffe76a', ['NÃO', 'ABRE A', 'PORTA', 'PRA ELE'])); cel(14, post('#ff9ecb', ['olho', 'FECHADO', 'se ela', 'cantar']));
    cel(15, () => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, C, C); g.strokeStyle = '#2a2018'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i / 6) * Math.PI; g.beginPath(); g.moveTo(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); g.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); g.stroke(); } g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(98, 64); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 18); g.stroke(); });
  },
};

// Materiais por pixel: devolvem [r,g,b,relevo] em 0..1 dentro de P
const P = new Float32Array(4);
const cz = (v, h) => { P[0] = P[1] = P[2] = v; P[3] = h; };
const MATERIAIS = {
  LISO: (x, y) => cz(0.93 + (am(R2, x, y) - 0.5) * 0.09, 0.5 + (am(R2, x * 2, y * 2) - 0.5) * 0.12),
  REBOCO: (x, y) => { const g = am(R1, x, y), m = am(R0, x, y), f = am(R2, x, y); cz(0.92 + (m - 0.5) * 0.16 + (f - 0.5) * 0.06, 0.45 + (g - 0.5) * 0.55 + (f - 0.5) * 0.35); },
  PISO: (x, y) => { const t = (x / 64) | 0, off = (t * 197) % 512, yy = (y + off) & 511, corte = yy < 256 ? 0 : 1, id = t * 2 + corte, fx = x & 63, fy = yy & 255; const veio = am(R1, x * 2.3 + id * 71, y * 0.22 + id * 131), fino = am(R2, x * 3 + id * 11, y * 0.35), no = am(R0, x * 1.4 + id * 91, y * 0.5); const v = 0.72 + ((id * 0.618) % 1) * 0.17 + (veio - 0.5) * 0.4 + (fino - 0.5) * 0.16 - passo(0.62, 0.72, no) * 0.2; const j = Math.min(passo(0, 2.5, fx), passo(0, 2.5, 63 - fx), passo(0, 2, fy), passo(0, 2, 255 - fy)); P[0] = v * (0.45 + 0.55 * j) * 1.05; P[1] = v * (0.42 + 0.58 * j) * 0.97; P[2] = v * (0.4 + 0.6 * j) * 0.88; P[3] = 0.2 + 0.55 * j + (fino - 0.5) * 0.12; },
  MADEIRA: (x, y) => { const w = am(R0, x * 0.35, y * 1.2), veio = Math.sin((y * 0.16 + w * 26) * 1.0) * 0.5 + 0.5, f = am(R2, x * 0.3, y * 3), g = am(R1, x * 0.4, y * 2.2); const v = 0.72 + veio * 0.12 + (f - 0.5) * 0.28 + (g - 0.5) * 0.25; P[0] = v * 1.05; P[1] = v; P[2] = v * 0.93; P[3] = 0.5 + (f - 0.5) * 0.35 - veio * 0.08; },
  TECIDO: (x, y) => { const a = ((x >> 2) + (y >> 2)) & 1, u = (x & 3) / 3 - 0.5, v = (y & 3) / 3 - 0.5, t = a ? 1 - u * u * 2.4 : 1 - v * v * 2.4, m = am(R1, x, y); cz(0.78 + t * 0.12 + (m - 0.5) * 0.18, t * 0.55 + (m - 0.5) * 0.3 + 0.1); },
  TAPETE: (x, y) => { const f = am(R2, x * 1.7 + am(R1, x, y) * 60, y * 1.7), m = am(R1, x, y), g = am(R0, x * 2, y * 2); const v = passo(0.25, 0.75, f); cz(0.5 + v * 0.42 + (m - 0.5) * 0.3 + (g - 0.5) * 0.2, v * 0.8 + (m - 0.5) * 0.5); },
  CERAMICA: (x, y) => { const tx = x >> 7, ty = y >> 7, fx = x & 127, fy = y & 127, j = Math.min(passo(0, 4, fx), passo(0, 4, 127 - fx), passo(0, 4, fy), passo(0, 4, 127 - fy)), k = ((tx * 5 + ty * 3) % 7) / 7, g = am(R2, x * 2, y * 2), m = am(R0, x, y), pint = g > 0.63 ? -0.25 : g < 0.36 ? 0.09 : 0; const v = (0.84 + k * 0.08 + pint * 0.6 + (m - 0.5) * 0.2); const s = 0.38 + 0.62 * j; P[0] = v * s; P[1] = v * s * 0.985; P[2] = v * s * 0.95; P[3] = 0.25 + 0.5 * j; },
  COURO: (x, y) => { const a = am(R2, x, y), b = am(R1, x * 3, y * 3), c = Math.abs(b - 0.5) * 2; cz(0.86 + (a - 0.5) * 0.12, passo(0.02, 0.25, c) * 0.7 + (a - 0.5) * 0.2); },
  METAL: (x, y) => { const f = am(R2, x * 0.12, y * 3), a = am(R1, x, y), r = passo(0.66, 0.72, am(R2, x * 0.5 + y * 0.3, y * 0.5 - x * 0.2)); cz(0.86 + (f - 0.5) * 0.18 + (a - 0.5) * 0.08 - r * 0.06, 0.5 + (f - 0.5) * 0.16 - r * 0.2); },
  VELHA: (x, y) => { const m = am(R0, x, y), g = am(R1, x, y), f = am(R2, x, y), esc = am(R0, x * 3.0, y * 0.35 + 90), desc = passo(0.655, 0.685, am(R1, x * 0.7 + 200, y * 0.7) * 0.6 + m * 0.4), trinca = 1 - passo(0, 0.02, Math.abs(am(R1, x * 0.6 + 40, y * 0.6 + 70) - 0.5)); let v = 0.88 + (m - 0.5) * 0.4 - passo(0.55, 0.8, esc) * 0.25 + (f - 0.5) * 0.08 - trinca * 0.22; P[0] = v + desc * 0.06; P[1] = v * 0.985 - desc * 0.02; P[2] = v * 0.94 - desc * 0.1; P[3] = 0.6 + (g - 0.5) * 0.35 + (f - 0.5) * 0.2 - desc * 0.35 - trinca * 0.3; },
  FLORAL: (x, y) => { const cx = ((x + ((y >> 7) & 1) * 64) & 127) - 64, cy = (y & 127) - 64, r = Math.hypot(cx, cy), a = Math.atan2(cy, cx), pet = 26 + 11 * Math.cos(a * 5), fl = r < pet, mi = r < 9, folha = Math.abs(Math.hypot(Math.abs(cx) - 40, cy - 34) - 15) < 6 && !fl, lis = (x & 63) < 2, m = am(R0, x, y), f = am(R2, x, y); let c = [0.72, 0.66, 0.48]; if (lis) c = [0.6, 0.52, 0.34]; if (folha) c = [0.42, 0.48, 0.3]; if (fl) c = [0.64, 0.33, 0.27]; if (mi) c = [0.8, 0.62, 0.3]; const v = 0.95 + (m - 0.5) * 0.35 + (f - 0.5) * 0.1; P[0] = c[0] * v; P[1] = c[1] * v; P[2] = c[2] * v; P[3] = 0.5 + (fl ? 0.08 : 0) + (f - 0.5) * 0.25; },
  LISTRAS: (x, y) => { const l = (x & 127) < 64, cx = (x & 63) - 32, cy = ((y + ((x >> 6) & 1) * 64) & 127) - 64, X = cx / 11, Y = -cy / 11, co = (X * X + Y * Y - 1) ** 3 - X * X * Y * Y * Y < 0, f = am(R2, x, y), v = 0.97 + (f - 0.5) * 0.08; const c = co ? [0.98, 0.62, 0.74] : l ? [0.98, 0.86, 0.9] : [0.95, 0.76, 0.83]; P[0] = c[0] * v; P[1] = c[1] * v; P[2] = c[2] * v; P[3] = 0.5 + (f - 0.5) * 0.25; },
  LIVROS: (x, y) => { const v = y / 512, fa = (v > 0.1 && v < 0.125) || (v > 0.84 && v < 0.865) || (v > 0.16 && v < 0.17), ti = v > 0.26 && v < 0.62 && x > 170 && x < 342 && Math.sin(y * 0.21) + Math.sin(y * 0.083 + 2) > -0.3, f = am(R2, x, y), b = passo(0, 60, Math.min(x, 511 - x)); const k = (0.55 + 0.45 * b) * (0.92 + (f - 0.5) * 0.2); P[0] = k; P[1] = k; P[2] = k; if (fa || ti) { P[0] = P[1] = P[2] = Math.min(1, k * 1.6); } P[3] = 0.4 + b * 0.3 + (fa ? 0.1 : 0); },
  CROCHE: (x, y) => { const cx = (x & 31) - 16, cy = (y & 31) - 16, r = Math.hypot(cx, cy), an = Math.sin(Math.atan2(cy, cx) * 8) * 2, furo = passo(3.5, 6, r), bor = Math.sin((r + an) * 1.1) * 0.5 + 0.5, f = am(R2, x * 2, y * 2), gx = Math.floor(x / 128) + Math.floor(y / 128); const v = (0.62 + 0.3 * bor) * (0.45 + 0.55 * furo) + (f - 0.5) * 0.12; const c = gx % 3 === 0 ? [0.98, 0.95, 0.86] : gx % 3 === 1 ? [0.92, 0.74, 0.55] : [0.8, 0.86, 0.78]; P[0] = c[0] * v * 1.1; P[1] = c[1] * v * 1.1; P[2] = c[2] * v * 1.1; P[3] = furo * (0.4 + bor * 0.5); },
  PELE: (x, y) => { const p = am(R2, x * 2.2, y * 2.2), m = am(R0, x * 2, y * 2), v = Math.abs(am(R1, x, y) - 0.5) * 2, ve = 1 - passo(0, 0.09, v); P[0] = 0.9 + (m - 0.5) * 0.3 - ve * 0.16; P[1] = 0.88 + (m - 0.5) * 0.36 - ve * 0.2; P[2] = 0.88 + (m - 0.5) * 0.3 - ve * 0.1; P[3] = 0.4 + (p - 0.5) * 0.9 - ve * 0.08; },
  PANO: (x, y) => { const a = ((x >> 2) + (y >> 2)) & 1, t = a ? 0.85 : 1, m = am(R0, x, y), g = am(R1, x, y), man = passo(0.56, 0.7, m); const v = 0.86 * t + (g - 0.5) * 0.3 - man * 0.35; P[0] = v; P[1] = v * 0.97; P[2] = v * 0.93; P[3] = t * 0.4 + (g - 0.5) * 0.7; },
  ESPUMA: (x, y) => { const fx = Math.abs((x & 127) - 64) / 64, fy = Math.abs((y & 127) - 64) / 64, h = 1 - Math.max(fx, fy), f = am(R2, x * 2, y * 2); cz(0.42 + h * 0.52 + (f - 0.5) * 0.14, h * 2.4 + (f - 0.5) * 0.2); },
};

export async function criarTexturas(progresso = () => {}) {
  R0 = ruidoTile(4, 6, 11); R1 = ruidoTile(16, 5, 77); R2 = ruidoTile(64, 4, 303); progresso(0.15); await 0;
  const dados = new Uint8Array(N2 * 4 * N_CAMADAS), nomes = Object.keys(CAM);
  for (let k = 0; k < nomes.length; k++) {
    const nome = nomes[k], o = CAM[nome] * N2 * 4;
    if (PINTURAS[nome]) { const [c, g] = tela(); PINTURAS[nome](g); const im = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N2; i++) { const q = i * 4; dados[o + q] = im[q]; dados[o + q + 1] = im[q + 1]; dados[o + q + 2] = im[q + 2]; dados[o + q + 3] = nome === 'TECLADO' ? (im[q] + im[q + 2]) >> 2 : 128; } c.width = 0; }
    else { const f = MATERIAIS[nome]; let q = o; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, q += 4) { f(x, y); for (let c = 0; c < 4; c++) { const v = P[c] * 255; dados[q + c] = v < 0 ? 0 : v > 255 ? 255 : v; } } }
    if (k % 4 === 3) { progresso(0.15 + (0.85 * k) / nomes.length); await new Promise((r) => setTimeout(r)); }
  }
  R0 = R1 = R2 = null;
  return { dados, tam: N, camadas: N_CAMADAS };
}
