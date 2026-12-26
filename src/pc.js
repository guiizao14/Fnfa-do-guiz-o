// Interface do "MULTILIVE": o programa em que o Zetti vigia as 4 lives. Desenhada em canvas e usada como textura.
import * as THREE from 'three';
import { CANAIS } from './falas.js';
import { clamp, AVISOS } from './regras.js';

const L = 1280, A = 720, E = 1.5;
const F = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', FM = 'Consolas, "Cascadia Mono", monospace';
export const RET = { grade: [[14, 48, 462, 260], [484, 48, 462, 260], [14, 316, 462, 260], [484, 316, 462, 260]], aberta: [14, 48, 932, 528], chat: [960, 48, 306, 528], info: [0, 584, 1280, 136], alerta: [240, 70, 480, 150], fecha: [890, 56, 48, 28] };
const CAIXA = [968, 541, 290, 32]; // onde se digita no chat
const BANIR = [968, 446, 290, 90]; // mensagem amaldiçoada, no pé do chat
// Mensagens prontas, por cima da live aberta. Na câmera do corredor não mora ninguém: lá o botão acende a luz.
export const MSG = Object.entries(AVISOS).map(([id, txt], i) => ({ id, txt, k: 'ZXCVB'[i], r: [22 + i * 184, 474, 176, 50], rt: [18 + i * 185, 426, 181, 98] })); // rt: maior, para o dedo
const LUZ = [22, 474, 330, 50], LUZT = [18, 438, 420, 86];
const norm = (r) => new THREE.Vector4(r[0] / L, r[1] / A, r[2] / L, r[3] / A);
const dentro = (r, x, y) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];

function folha(w, h, e = E, alfa = false) {
  const c = document.createElement('canvas'); c.width = Math.round(w * e); c.height = Math.round(h * e); const g = c.getContext('2d', { alpha: alfa }); g.scale(e, e);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.premultiplyAlpha = false; return { c, g, t, w, h };
}
const cx = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const tx = (g, s, x, y, f, c, al = 'left', max) => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y, max); };

export class PC {
  constructor(motor, op) {
    this.m = motor; this.op = op; const u = (this.u = motor.uT);
    this.ui = folha(L, A, E, true); this.chat = folha(306, 528); this.info = folha(L, 136); this.al = folha(480, 150, E, true);
    u.uUi.value = this.ui.t; u.uChat.value = this.chat.t; u.uInfo.value = this.info.t; u.uAlerta.value = this.al.t;
    RET.grade.forEach((r, i) => u.uGrade.value[i].copy(norm(r))); u.uRetLive.value.copy(norm(RET.aberta)); u.uRetChat.value.copy(norm(RET.chat)); u.uRetInfo.value.copy(norm(RET.info)); u.uRetAl.value.copy(norm(RET.alerta)); u.uGanho.value.set(1.05, 0.72, 1.25, 1.75);
    this.cheias = this._cheias(); u.uCheia.value = this.cheias.azul; this.zerar(); this._ui(); this._chat(); this._info({}); this._alerta({ n: 'pudim_br', v: 5, t: 'salve' });
    for (const t of [this.ui.t, this.chat.t, this.info.t, this.al.t, ...Object.values(this.cheias)]) motor.subir(t);
  }
  zerar() { this.aberta = -1; this.msgs = []; this.cur = [0.42, 0.5]; this.alT = 0; this.alDur = 0; this.trava = [0, 0, 0, 0]; this.travaFixa = 0; this.bugT = 0; this.bugF = 0; this.cheiaT = 0; this.view = 530; this.vendo = 530; this.pico = 530; this.total = 0; this.mal = null; this.baniu = false; this.ped = null; this.digita = null; this.pInfo = 0; this.pChat = 0; this.sujoChat = true; this.sobre = -2; this.fora = []; this.aviso = null; this.mudoT = 0; this.sos = null; this.feito = null; this.luzT = 0; this.u.uSos.value.set(-1, 0); this.u.uAlOn.value = 0; this.u.uCheiaMix.value.set(0, 0); this.u.uBug.value = 0; this.u.uAberta.value.x = -1; this._ui(); }

  _ui() {
    const { g } = this.ui; g.clearRect(0, 0, L, A); g.fillStyle = '#0e0c16'; g.fillRect(0, 0, L, A); g.fillStyle = '#17142a'; g.fillRect(0, 0, L, 38);
    cx(g, 12, 9, 20, 20, 5, '#8b4dff'); g.fillStyle = '#fff'; for (const [x, y] of [[16, 13], [23, 13], [16, 20], [23, 20]]) g.fillRect(x, y, 5, 5); tx(g, 'MULTILIVE', 40, 25, `800 15px ${F}`, '#efeaff'); tx(g, '4 canais · condomínio Vista Negra', 134, 25, `13px ${F}`, '#8d86a8');
    for (const [x, c] of [[1200, '#4a4560'], [1226, '#4a4560'], [1252, '#d0304a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 19, 6, 0, 7); g.fill(); }
    const rot = (r, i, gr) => { const c = CANAIS[i], [x, y, w, h] = r, s = gr ? 1.25 : 1, caiu = this.fora.includes(i), pede = this.sos?.live === i; g.clearRect(x, y, w, h);
      if (caiu) { g.fillStyle = '#08070d'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.045)'; for (let k = 0; k < 260; k++) g.fillRect(x + ((k * 7919) % 997) / 997 * w, y + ((k * 104729) % 991) / 991 * h, 14, 1.5); tx(g, 'TRANSMISSÃO ENCERRADA', x + w / 2, y + h * 0.46, `800 ${19 * s}px ${F}`, '#c9c2dd', 'center'); tx(g, 'ninguém avisou a tempo', x + w / 2, y + h * 0.46 + 24 * s, `${13 * s}px ${F}`, '#ff5a70', 'center'); }
      const sl = this.feito?.live === i && !caiu ? this.feito : null; if (sl) { const f = `800 ${14 * s}px ${F}`; g.font = f; const lw = Math.min(w - 170 * s, g.measureText(sl.t).width + 26 * s); cx(g, x + w / 2 - lw / 2, y + 8, lw, 27 * s, 5, sl.c); tx(g, sl.t, x + w / 2, y + 8 + 19 * s, f, '#fff', 'center', lw - 12); }
      if (pede && !sl) { const lw = 190 * s; cx(g, x + w / 2 - lw / 2, y + 8, lw, 24 * s, 5, '#ff1f3d'); tx(g, 'PEDINDO SOCORRO', x + w / 2, y + 8 + 17 * s, `800 ${13.5 * s}px ${F}`, '#fff', 'center'); }
      if (!caiu) cx(g, x + 8, y + 8, 62 * s, 19 * s, 4, '#e0203c'); g.fillStyle = '#fff'; g.beginPath(); if (!caiu) g.arc(x + 17 * s, y + 17.5 * s, 3.4 * s, 0, 7); g.fill(); tx(g, caiu ? '' : 'AO VIVO', x + 24 * s, y + 21.7 * s, `700 ${10.5 * s}px ${F}`, '#fff');
      const b = 34 * s; g.fillStyle = 'rgba(8,6,16,.72)'; g.fillRect(x, y + h - b, w, b); g.fillStyle = c.cor; g.fillRect(x, y + h - b, 3.5, b); tx(g, c.nome, x + 12, y + h - b + 14.5 * s, `700 ${13 * s}px ${F}`, '#fff'); tx(g, c.titulo, x + 12, y + h - b + 28 * s, `${10.5 * s}px ${F}`, '#bdb6d4', 'left', w - 24); g.strokeStyle = '#2b2542'; g.lineWidth = 1.5; g.strokeRect(x - 0.7, y - 0.7, w + 1.4, h + 1.4); };
    if (this.aberta < 0) RET.grade.forEach((r, i) => { rot(r, i, false); if (this.sobre === i) { g.strokeStyle = '#a56bff'; g.lineWidth = 3; g.strokeRect(r[0], r[1], r[2], r[3]); } });
    else { rot(RET.aberta, this.aberta, true); const q = RET.fecha; cx(g, q[0], q[1], q[2], q[3], 5, this.sobre === 9 ? '#a56bff' : 'rgba(20,16,34,.9)'); tx(g, '⊞ 4', q[0] + 24, q[1] + 19, `700 14px ${F}`, '#fff', 'center'); this._mensagens(g); }
    this.ui.t.needsUpdate = true;
  }
  selo(live, t, c) { this.feito = { live, t, c, T: 2.6 }; this._ui(); } // resultado da mensagem, em cima da live
  temMsg() { return this.aberta >= 0 && this.aberta < 3 && !this.fora.includes(this.aberta); }
  _mensagens(g) {
    if (!this.temMsg()) return; const mudo = this.mudoT > 0, bt = (r, k, t, cod, off) => { const [x, y, w, h] = r, em = this.sobre === cod && !off; cx(g, x, y, w, h, 7, off ? 'rgba(24,20,38,.86)' : em ? '#a56bff' : 'rgba(74,38,140,.93)'); g.strokeStyle = off ? '#3a3352' : em ? '#fff' : '#b48cff'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, w, h, 7); g.stroke(); cx(g, x + 8, y + 14, 22, 22, 4, off ? '#2b2542' : 'rgba(0,0,0,.38)'); tx(g, k, x + 19, y + 30, `800 14px ${FM}`, off ? '#6f6890' : '#e6d8ff', 'center'); tx(g, t, x + 35, y + 31, `800 14.5px ${F}`, off ? '#6f6890' : '#fff', 'left', w - 45); };
    if (this.toque) { const dedo = (r, t, off) => { const [x, y, w, h] = r, p = r === LUZT ? [t] : t.match(/^(\S+(?: SE)?)\s?(.*)$/).slice(1).filter(Boolean); cx(g, x, y, w, h, 12, off ? 'rgba(24,20,38,.88)' : 'rgba(92,48,170,.95)'); g.strokeStyle = off ? '#3a3352' : '#c7a6ff'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x, y, w, h, 12); g.stroke(); p.forEach((s, i) => tx(g, s, x + w / 2, y + h / 2 + 9 + (i - (p.length - 1) / 2) * 31, `800 27px ${F}`, off ? '#6f6890' : '#fff', 'center', w - 14)); }; if (this.aberta === 2) dedo(LUZT, this.luzT > 0 ? `LUZ EM ${Math.ceil(this.luzT)} s` : 'ACENDER A LUZ', this.luzT > 0); else MSG.forEach((m) => dedo(m.rt, m.txt, mudo)); return; }
    if (this.aberta === 2) bt(LUZ, 'X', this.luzT > 0 ? `LUZ DO CORREDOR EM ${Math.ceil(this.luzT)} s` : 'ACENDER A LUZ DO CORREDOR', 30, this.luzT > 0); else MSG.forEach((m, i) => bt(m.r, m.k, m.txt, 30 + i, mudo));
  }
  mensagem(i) { if (!this.temMsg() || (this.aberta === 2 && i !== 1) || this.mudoT > 0) return false; this.aviso = MSG[i].id; return true; }
  _chat() {
    const { g } = this.chat; g.fillStyle = '#13111f'; g.fillRect(0, 0, 306, 528); g.fillStyle = '#1b1830'; g.fillRect(0, 0, 306, 30); const f = this.aberta >= 0 ? CANAIS[this.aberta] : null; tx(g, f ? 'CHAT · ' + f.nome : 'CHAT · TODOS OS CANAIS', 153, 20, `700 12px ${F}`, '#cfc6ee', 'center');
    const mal = this.mal; let y = mal ? 392 : 482; const ms = this.msgs.filter((m) => !f || m.l === this.aberta || m.sis); g.save(); g.beginPath(); g.rect(0, 32, 306, 460); g.clip();
    for (let i = ms.length - 1; i >= 0 && y > 20; i--) {
      const m = ms[i], c = CANAIS[m.l], pre = m.sis ? '' : m.q.n + ': ', tag = f || m.sis ? 0 : 1; g.font = `700 13px ${F}`; let x0 = 10; const wt = tag ? g.measureText(c.tag).width * 0.74 + 12 : 0, wn = g.measureText(pre).width + (m.q?.s ? 15 : 0); g.font = `13px ${F}`; const pal = m.t.split(' ').flatMap((p) => (p.length > 26 ? p.match(/.{1,26}/g) : p)), ls = []; let l = '', larg = 286 - wt - wn;
      for (const p of pal) { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > larg && l) { ls.push(l); l = p; larg = 286; } else l = t; } ls.push(l); y -= ls.length * 17 + 4; let yy = y + 15;
      if (m.sis) { g.fillStyle = m.cor || '#3a1430'; g.fillRect(0, y, 306, ls.length * 17 + 5); }
      if (m.lida) { g.fillStyle = '#3d2672'; g.fillRect(0, y, 306, ls.length * 17 + 5); g.fillStyle = '#c49bff'; g.fillRect(0, y, 3, ls.length * 17 + 5); } // a que o Zetti está lendo em voz alta
      if (tag) { cx(g, x0, yy - 11, wt - 5, 14, 3, c.cor + '38'); tx(g, c.tag, x0 + 4, yy - 0.5, `700 9.5px ${F}`, c.cor); x0 += wt; } if (m.q?.s) { cx(g, x0, yy - 10, 11, 11, 2.5, '#8b4dff'); tx(g, '★', x0 + 1.6, yy - 1, `9px ${F}`, '#fff'); x0 += 15; }
      if (!m.sis) { tx(g, pre, x0, yy, `700 13px ${F}`, m.q.c); x0 = 10 + wt + wn; } ls.forEach((s, k) => { tx(g, s, k ? 10 : x0, yy, `${m.apagada || m.sis ? 'italic ' : ''}13px ${F}`, m.apagada ? '#5fae83' : m.sis ? '#ffb3d0' : '#e9e6f5'); yy += 17; });
    }
    g.restore(); if (mal) { const b = Math.floor(performance.now() / 260) % 2; cx(g, 8, 398, 290, 90, 7, b ? '#5a0414' : '#38030e'); g.strokeStyle = '#ff2040'; g.lineWidth = 2; g.strokeRect(9, 399, 288, 88); tx(g, mal.n, 18, 418, `700 13px ${F}`, '#ff5a70'); tx(g, mal.t, 18, 438, `700 14px ${F}`, '#fff', 'left', 270); cx(g, 18, 450, 270, 28, 6, this.sobre === 20 ? '#ff4a62' : '#c01830'); tx(g, 'BANIR', 153, 470, `800 15px ${F}`, '#fff', 'center'); g.fillStyle = '#ff2040'; g.fillRect(9, 484, 288 * clamp(1 - mal.k), 4); }
    cx(g, 8, 496, 290, 25, 6, '#231f38'); const dg = this.digita; if (dg !== null) { g.strokeStyle = '#a56bff'; g.lineWidth = 2; g.strokeRect(9, 497, 288, 23); } tx(g, dg === null ? 'Enviar mensagem' : dg + '|', 18, 513, `${dg === null ? 12 : 13}px ${F}`, dg === null ? '#6f6890' : '#fff', 'left', 270); this.chat.t.needsUpdate = true;
  }
  _info(d) {
    const { g } = this.info, Y = -584, bat = Math.ceil(d.bateria ?? 100), baixa = bat <= 20, pisca = Math.floor(performance.now() / 420) % 2 === 0; g.fillStyle = '#0e0c16'; g.fillRect(0, 0, L, 136);
    cx(g, 14, 588 + Y, 610, 86, 8, '#16132400'); cx(g, 14, 588 + Y, 302, 86, 8, baixa && pisca ? '#4a0d18' : '#17142a'); tx(g, 'NOBREAK · BATERIA DO PC', 28, 608 + Y, `700 11px ${F}`, '#9a92ba');
    const cor = bat > 50 ? '#5affa0' : bat > 20 ? '#ffc94a' : '#ff3b52'; g.strokeStyle = '#4a4368'; g.lineWidth = 2; g.strokeRect(28, 618 + Y, 172, 26); g.fillStyle = '#4a4368'; g.fillRect(201, 626 + Y, 5, 10); g.fillStyle = cor; for (let i = 0; i < 20; i++) if (i < bat / 5) g.fillRect(31 + i * 8.35, 621 + Y, 6.6, 20); tx(g, bat + '%', 216, 641 + Y, `800 26px ${FM}`, cor);
    if (baixa) tx(g, pisca ? '● A LUZ DA CASA VAI CAIR' : '○ A LUZ DA CASA VAI CAIR', 28, 664 + Y, `800 13px ${F}`, '#ff5068'); else if (d.cabo?.ligado) tx(g, '⚡ CABO NA TOMADA: RECARREGANDO', 28, 664 + Y, `800 12px ${F}`, '#5affa0'); else if (bat <= 50 && !(d.gasto < 0)) tx(g, d.cabo?.t > 0 ? `TOMADA QUENTE (${Math.ceil(d.cabo.t)} s). R RECARREGA JÁ` : 'LIGUE O CABO NA TOMADA, À DIREITA', 28, 664 + Y, `800 12px ${F}`, '#ffd166'); else tx(g, 'GASTO ' + '▮'.repeat(clamp(Math.ceil((d.gasto ?? 0) * 2.6), d.gasto > 0 ? 1 : 0, 6)) + (d.gasto < 0 ? 'recarregando ⚡' : ''), 28, 664 + Y, `700 11px ${F}`, d.gasto < 0 ? '#5affa0' : '#9a92ba');
    cx(g, 326, 588 + Y, 302, 86, 8, '#17142a'); tx(g, 'SUA LIVE', 340, 608 + Y, `700 11px ${F}`, '#9a92ba'); g.fillStyle = '#ff4060'; g.beginPath(); g.arc(346, 632 + Y, 5, 0, 7); g.fill(); tx(g, Math.round(this.vendo).toLocaleString('pt-BR'), 358, 640 + Y, `800 24px ${FM}`, '#ff8a9a'); tx(g, 'assistindo', 358, 658 + Y, `11px ${F}`, '#8d86a8'); const sb = d.subs ?? 0, mt = d.meta ?? 10; tx(g, `META DE SUBS  ${sb}/${mt}`, 470, 628 + Y, `700 11px ${F}`, sb >= mt ? '#5affa0' : '#cfc6ee'); cx(g, 470, 635 + Y, 144, 10, 5, '#2b2542'); cx(g, 470, 635 + Y, Math.max(5, 144 * clamp(sb / mt)), 10, 5, sb >= mt ? '#5affa0' : '#8b4dff'); tx(g, 'donates hoje: R$ ' + this.total.toFixed(2).replace('.', ','), 470, 662 + Y, `11px ${F}`, '#8d86a8');
    if (this.ped) { const q = this.ped, ur = q.k > 0.65 && pisca; cx(g, 638, 588 + Y, 308, 86, 8, ur ? '#4a2a08' : '#2c1c52'); tx(g, 'PEDIDO DO CHAT  +3 SUBS', 652, 608 + Y, `700 11px ${F}`, '#ffd166'); tx(g, q.txt, 652, 634 + Y, `800 17px ${F}`, '#fff', 'left', 282); cx(g, 652, 648 + Y, 280, 8, 4, '#17142a'); cx(g, 652, 648 + Y, Math.max(8, 280 * clamp(1 - q.k)), 8, 4, ur ? '#ff5068' : '#ffd166'); if (q.f > 0) cx(g, 652, 660 + Y, Math.max(6, 280 * clamp(q.f)), 6, 3, '#5affa0'); } else { cx(g, 638, 588 + Y, 308, 86, 8, '#17142a'); tx(g, 'BLOCO DE NOTAS', 652, 608 + Y, `700 11px ${F}`, '#9a92ba'); ['passos no corredor = fecha a porta', 'olhos no escuro = lanterna na cara', 'mulher cantando = fecha os olhos', 'tudo travou = NÃO SE MEXE', 'chaves no corredor = R, APAGA TUDO'].forEach((s, i) => tx(g, s, 652, 622 + i * 12 + Y, `11.5px ${FM}`, i === 4 ? '#ffd166' : '#d9d2ee')); }
    cx(g, 960, 588 + Y, 306, 86, 8, '#17142a'); tx(g, d.hora ?? '00:00', 1113, 640 + Y, `800 40px ${FM}`, d.extra && pisca ? '#ff5068' : '#efeaff', 'center'); tx(g, d.extra ? 'sem bater a meta, não amanhece' : 'a live acaba às 06:00', 1113, 662 + Y, `11px ${F}`, '#8d86a8', 'center');
    g.fillStyle = '#110f1c'; g.fillRect(0, 684 + Y, L, 36); cx(g, 12, 690 + Y, 24, 24, 6, '#8b4dff'); tx(g, 'Z', 24, 708 + Y, `800 16px ${F}`, '#fff', 'center'); ['#ff7ab8', '#5ac8ff', '#ffd166'].forEach((c, i) => cx(g, 48 + i * 32, 691 + Y, 22, 22, 5, c + '99')); tx(g, 'bateria: cabo na tomada ou R  ·  botão direito ou Q: sair do PC', 1262, 707 + Y, `12px ${F}`, '#7c7598', 'right'); this.info.t.needsUpdate = true;
  }
  _alerta(d) {
    const { g } = this.al; g.clearRect(0, 0, 480, 150); cx(g, 4, 4, 472, 142, 14, d.mau ? 'rgba(20,2,6,.96)' : 'rgba(26,18,48,.96)'); g.strokeStyle = d.mau ? '#ff2040' : '#a56bff'; g.lineWidth = 3; g.beginPath(); g.roundRect(4, 4, 472, 142, 14); g.stroke();
    tx(g, d.n, 240, 40, `800 23px ${F}`, d.mau ? '#ff4a62' : '#c9a5ff', 'center', 440); tx(g, 'mandou ' + 'R$ ' + d.v.toFixed(2).replace('.', ','), 240, 68, `700 18px ${F}`, '#ffe08a', 'center'); const p = d.t.split(' '); let l = '', y = 98; g.font = `600 18px ${F}`; for (const w of p) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > 430) { tx(g, l, 240, y, `600 18px ${F}`, '#fff', 'center'); l = w; y += 24; } else l = t; } tx(g, l, 240, y, `600 18px ${F}`, '#fff', 'center'); this.al.t.needsUpdate = true;
  }
  _cheias() {
    const f = (d) => { const q = folha(1024, 576, 1); d(q.g); return q.t; };
    return {
      azul: f((g) => { g.fillStyle = '#0a2a8a'; g.fillRect(0, 0, 1024, 576); tx(g, ':(', 90, 180, `120px ${F}`, '#fff'); tx(g, 'ZETTI.EXE parou de funcionar.', 90, 260, `30px ${F}`, '#fff'); tx(g, 'Estamos coletando informações sobre você.', 90, 310, `22px ${F}`, '#cfe0ff'); tx(g, 'Não olhe para trás. 66% concluído', 90, 345, `22px ${F}`, '#cfe0ff'); tx(g, 'CÓDIGO: ELE_JA_ESTA_NO_QUARTO', 90, 440, `16px ${FM}`, '#a8c4ff'); }),
      sinal: f((g) => { g.fillStyle = '#07060c'; g.fillRect(0, 0, 1024, 576); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(512, 240, 44, 0.4, 5.2); g.stroke(); tx(g, 'RECONECTANDO…', 512, 350, `700 30px ${F}`, '#fff', 'center'); tx(g, 'não se mexa', 512, 388, `17px ${F}`, '#5c5870', 'center'); }),
      cara: f((g) => { g.fillStyle = '#020104'; g.fillRect(0, 0, 1024, 576); let q = g.createRadialGradient(512, 270, 40, 512, 300, 330); q.addColorStop(0, '#cfc3b8'); q.addColorStop(0.55, '#6e5a5a'); q.addColorStop(1, '#020104'); g.fillStyle = q; g.beginPath(); g.ellipse(512, 290, 225, 300, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { q = g.createRadialGradient(512 + s * 96, 210, 6, 512 + s * 96, 210, 84); q.addColorStop(0, '#000'); q.addColorStop(0.75, '#100608'); q.addColorStop(1, 'rgba(16,6,8,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(512 + s * 96, 210, 84, 96, s * 0.2, 0, 7); g.fill(); g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(512 + s * 92, 216, 9, 0, 7); g.fill(); } g.fillStyle = '#0c0204'; g.beginPath(); g.moveTo(320, 350); g.quadraticCurveTo(512, 440, 704, 350); g.quadraticCurveTo(650, 590, 512, 590); g.quadraticCurveTo(374, 590, 320, 350); g.fill(); g.fillStyle = '#d8cba0'; for (let i = 0; i < 17; i++) { const x = 340 + i * 21.5, k = (x - 512) / 192, y = 352 + 44 * (1 - k * k); g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.lineTo(x + Math.sin(i * 5) * 4, y + 44 + Math.sin(i * 3) * 14); g.fill(); g.beginPath(); g.moveTo(x - 8, 572 - Math.abs(k) * 150); g.lineTo(x + 8, 572 - Math.abs(k) * 150); g.lineTo(x, 525 - Math.abs(k) * 120); g.fill(); } }),
      atras: f((g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 576); for (let i = 0; i < 26; i++) tx(g, 'ATRÁS DE VOCÊ', 512 + Math.sin(i * 7) * 380, 30 + i * 22, `800 ${16 + (i * 7) % 40}px ${F}`, `rgba(255,${20 + (i * 13) % 40},50,${0.25 + (i % 4) * 0.2})`, 'center'); }),
    };
  }

  diz(m) { if (!m) return; this.msgs.push(m); if (this.msgs.length > 60) this.msgs.splice(0, 20); this.sujoChat = true; }
  sistema(t, cor) { this.diz({ sis: true, l: 3, t, cor }); }
  apagarChat() { for (const m of this.msgs) if (!m.sis) { m.t = '<mensagem apagada pela moderadora>'; m.apagada = true; } this.sujoChat = true; }
  donate(d) { this._alerta(d); this.alT = 0; this.alDur = 5.2; this.alMau = d.mau; this.total += d.mau ? 0 : d.v; this.diz({ sis: true, l: 3, t: `${d.n} mandou R$ ${d.v.toFixed(2).replace('.', ',')}: ${d.t}`, cor: d.mau ? '#4a0814' : '#2c1c52' }); }
  bug(f = 0.6, dur = 0.5) { this.bugF = Math.max(this.bugF, f); this.bugT = Math.max(this.bugT, dur); }
  cheia(nome, dur) { this.u.uCheia.value = this.cheias[nome]; this.cheiaT = dur; this.cheiaN = nome; }
  travar(i, f = 1) { if (i >= 0) this.trava[i] = Math.max(this.trava[i], f); }
  abrir(i) { if (i === this.aberta) i = -1; this.aberta = i; this.u.uAberta.value.x = i; this.m.proxLive = 0; this._ui(); this.sujoChat = true; }
  alvo() { const x = this.cur[0] * L, y = this.cur[1] * A; if (this.mal && dentro(BANIR, x, y)) return 20; if (dentro(CAIXA, x, y)) return 21; if (this.temMsg()) { if (this.aberta === 2) { if (dentro(this.toque ? LUZT : LUZ, x, y)) return 30; } else { const i = MSG.findIndex((m) => dentro(this.toque ? m.rt : [m.r[0] - 4, m.r[1] - 6, 184, 60], x, y)); if (i >= 0) return 30 + i; } } if (this.aberta < 0) return RET.grade.findIndex((r) => dentro(r, x, y)); return dentro(RET.fecha, x, y) || dentro(RET.aberta, x, y) ? 9 : -1; }
  clicar() { const a = this.alvo(); if (a >= 30) { this.mensagem(this.aberta === 2 ? 1 : a - 30); return true; } if (a === 20) { this.baniu = true; return true; } if (a === 21) { this.digita ??= ''; this.sujoChat = true; return true; } if (this.digita !== null) { this.digita = null; this.sujoChat = true; } if (a === 9) { this.abrir(-1); return true; } if (a >= 0) { this.abrir(a); return true; } return false; }

  atualizar(dt, { noPc, partida, horaTxt, lag = 0, reduz = false }) {
    const u = this.u, ag = performance.now(); u.uPerto.value = noPc ? 1 : 0; u.uCursor.value.set(this.cur[0], this.cur[1], noPc ? 1 : 0);
    if (noPc) { const s = this.alvo(); if (s !== this.sobre) { this.sobre = s; this._ui(); } }
    if (this.feito && (this.feito.T -= dt) <= 0) { this.feito = null; this._ui(); }
    { const so = partida?.perigo, sl = so ? so.live : -1; if ((this.sos?.live ?? -1) !== sl) { this.sos = so ? { live: sl } : null; this._ui(); } u.uSos.value.set(sl, so ? clamp(so.t / so.dur) : 0); const m = this.mudoT > 0, lz = Math.ceil(this.luzT); this.mudoT = partida ? partida.mudez : 0; this.luzT = partida ? Math.max(0, partida.luzCorr) : 0; if (this.temMsg() && (this.aberta === 2 ? Math.ceil(this.luzT) !== lz : m !== this.mudoT > 0)) this._ui(); }
    this.bugT -= dt; if (this.bugT <= 0) this.bugF = Math.max(0, this.bugF - dt * 4); u.uBug.value = Math.max(this.bugF * (reduz ? 0.5 : 1), lag * 0.35);
    for (let i = 0; i < 4; i++) { this.trava[i] = Math.max(0, this.trava[i] - dt * 0.9); u.uTrava.value.setComponent(i, Math.max(this.trava[i], this.travaFixa === i + 1 ? 0.8 : 0, lag)); }
    if (this.cheiaT > 0) { this.cheiaT -= dt; u.uCheiaMix.value.set(1, this.cheiaN === 'cara' ? 0.1 : 0.02); } else u.uCheiaMix.value.set(0, 0);
    if (this.alDur > 0) { this.alT += dt; const k = this.alT; u.uAlOn.value = clamp(k * 5) * clamp((this.alDur - k) * 3); if (k > this.alDur) { this.alDur = 0; u.uAlOn.value = 0; } }
    this.view = Math.max(12, this.view + (Math.random() - 0.44) * dt * 26); this.vendo = partida ? this.view * (0.004 + 0.996 * partida.publico) : this.view; this.pico = Math.max(this.pico, this.vendo);
    // no máximo um envio de textura por quadro
    const mal = partida?.maldita, q = partida?.pedido; if (this.mal) { if (mal) this.mal.k = mal.t / mal.dur; else this.mal = null; this.sujoChat = true; } if (this.ped) { if (q) { this.ped.k = q.t / q.dur; this.ped.f = q.seg ? q.feito / q.seg : 0; this.pInfo = Math.min(this.pInfo, this.pInfoU + 200); } else { this.ped = null; this.pInfo = 0; } }
    if (this.sujoChat && ag > this.pChat) { this.pChat = ag + 260; this.sujoChat = false; this._chat(); } else if (ag > this.pInfo) { const b = partida?.bateria ?? 100; this.pInfo = ag + (b <= 20 ? 420 : 1000); this.pInfoU = ag; this._info({ bateria: b, cabo: partida?.cabo, gasto: partida?.gasto, hora: horaTxt, subs: partida?.subs, meta: partida?.meta, extra: partida?.extra }); }
  }
}
