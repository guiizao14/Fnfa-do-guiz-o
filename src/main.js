// ZETTI: A ÚLTIMA LIVE — junta motor, regras, tela do PC, som e controles.
import { Motor, Fluidez } from './motor.js';
import { criarTexturas } from './texturas.js';
import { Elenco } from './personagens.js';
import { PC } from './pc.js';
import { Som } from './audio.js';
import { carregar } from './dados.js';
import { Partida, entradaVazia, olhandoPorta, IDS } from './logica.js';
import { BICHOS, NOITES, ESCONDERIJOS, GAVETA_POS, JANELA_POS, LOCAL, PORTA_POS, CABECA, HORA_SEG, lerp, clamp, difAng, anguloAte } from './regras.js';
import { PORTA, TELA } from './layout.js';
import * as F from './falas.js';

const $ = (s) => document.querySelector(s), R = Math.random, S = Math.sin, C = Math.cos;
const MON = [0, 1.14, -1.1], CORR = 4.1, DEBUG = location.hash.includes('debug');
const suave = (t) => t * t * (3 - 2 * t);
const PADRAO = { segredo: false, noite: 0, vol: 0.8, sens: 1, qual: 'alto', flashes: false, legendas: true, mus: true, voz: true, fps: false, vistos: {}, recorde: 0, niveis: { entregador: 10, lurker: 10, moderadora: 10, lag: 10 } };

const GIRO = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 };
const NEON = [0, 1.8, -1.468], T333 = HORA_SEG * 3.55;
const NOMES_LIVE = ['VOVODO101', 'MARI', 'CORREDOR'];
const PEDIDO_TXT = { janela: () => 'Lanterna na JANELA', armario: () => 'Lanterna no GUARDA-ROUPA', olhos: () => 'Olhos fechados por 5 s', porta: () => 'Porta FECHADA por 4 s', costas: () => 'Encare a PORTA por 6 s', live: (q) => 'Abra a live ' + NOMES_LIVE[q.live], gaveta: () => 'Abra a GAVETA do criado-mudo' };
const ITENS = { pilha: ['uma pilha', 'Uma <b>pilha</b>! Bateria do PC +22%.'], sal: ['um saco de sal grosso', '<b>Sal grosso</b>. Vai te salvar uma vez.'], chave: ['uma chave', 'A <b>chave da porta</b>. Ela não abre mais sozinha nesta noite.'], bilhete: ['um bilhete', ''], foto: ['uma foto', 'Uma foto sua, de criança. Tem <b>quatro pessoas</b> atrás de você.'], celular: ['um celular tocando', 'Número desconhecido. Do outro lado, só <b>respiração</b>.'], vazia: ['gaveta vazia', ''], mao: ['', ''] };
// Salvo estragado ou de versão antiga não pode impedir o jogo de abrir
function arruma(v) {
  const o = {}, num = (x, a, b, p) => (Number.isFinite(x) ? clamp(x, a, b) : p); for (const [k, p] of Object.entries(PADRAO)) o[k] = typeof v[k] === typeof p && v[k] !== null ? v[k] : p;
  o.noite = Math.round(num(o.noite, 0, NOITES.length, 0)); o.vol = num(o.vol, 0, 1, PADRAO.vol); o.sens = num(o.sens, 0.05, 5, 1); if (!['leve', 'medio', 'alto'].includes(o.qual)) o.qual = PADRAO.qual; o.recorde = num(o.recorde, 0, 1e9, 0);
  o.niveis = Object.fromEntries(IDS.map((id) => [id, num(o.niveis[id], 0, 20, PADRAO.niveis[id])])); o.vistos = Object.fromEntries(IDS.map((id) => [id, num(o.vistos[id], 0, 1e6, 0)])); return o;
}

class Jogo {
  async iniciar() {
    this.sv = { ...PADRAO }; try { Object.assign(this.sv, JSON.parse(localStorage.getItem('zetti-ultima-live') || '{}')); } catch { /* navegador sem armazenamento */ } this.sv = arruma(this.sv);
    const barra = $('#barra i'), txt = $('#carga'), prog = (a, t) => { barra.style.width = Math.round(a * 100) + '%'; if (t) txt.textContent = t; };
    prog(0.05, 'abrindo a live…'); this.som = new Som(); this.som.vol = this.sv.vol; this.som.musica = this.sv.mus;
    const [cena, modelos] = await Promise.all([carregar('cena'), carregar('modelos')]); prog(0.3, 'arrumando o quarto…');
    const texturas = await criarTexturas((k) => prog(0.3 + 0.3 * k)); prog(0.62, 'testando o microfone…'); await this.som.preparar((k) => prog(0.62 + 0.28 * k)); prog(0.92, 'ligando as luzes…'); await new Promise((r) => setTimeout(r, 30));
    this.m = new Motor($('#tela'), { cena, modelos, texturas }, { qualidade: this.sv.qual }); this.el = new Elenco(this.m); this.pc = new PC(this.m); this.fl = new Fluidez(this.m);
    this.e = entradaVazia(); this.estado = 'aviso'; this.zerarVista(); this.luzes(0); this.m.aquecer(); this._entradas(); this._menus();
    addEventListener('resize', () => this.m.tamanho()); $('#tela').addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.pausar(); this.estado = 'caiu'; this.som.pausar(true); txt.textContent = 'A placa de vídeo reiniciou. Recarregando… Se demorar, aperte F5.'; this.tela('carga'); }); $('#tela').addEventListener('webglcontextrestored', () => location.reload()); prog(1); this.tela('aviso'); this.ult = performance.now(); requestAnimationFrame((t) => this.quadro(t));
  }
  salvar() { try { localStorage.setItem('zetti-ultima-live', JSON.stringify(this.sv)); } catch { /* sem armazenamento */ } }
  zerarVista() { Object.assign(this, { yaw: 0, pitch: 0, pcK: 1, noPc: false, olhosK: 0, olhos: false, portaK: 0, lant: false, lantK: 0, lantYaw: 0, lantPitch: 0, tremor: 0, casa: 1, queda: 0, congela: 0, susto: null, cenas: [], loops: {}, passoN: -1, tChat: 1, tBicho: 3, tBipe: 0, tt: 0, dicaT: 0, clarao: 0, mexeu: 0, portaBotao: false, noiteT: 0, balanco: 0, fimT: 0, estatica: 0, apagaoVisto: false, gavetaBotao: false, gavetaK: 0, gavetaT: 0, tVulto: 38 + R() * 30, tGrito: 48 + R() * 40, tCasa: 9, tCorte: 9, lidos: [], leDepois: null, vozZ: null, balancaPorta: 0, tres: -1, neonN: 0, neonT: 0, tOlhos: 0, bafou: false, mudo: 0, legs: [], teclas: [], fontes: new Set(), gira: 0, _live: -1, _quem: null }); }

  // ---------- fluxo ----------
  // Volume, sensibilidade e gráficos são os mesmos controles nas Opções e na pausa: mudam de lugar conforme a tela
  tela(id) { if (id === 'pausa' || id === 'opcoes') { const aj = ['#o-vol', '#o-sens', '#o-qual'].map((q) => $(q).closest('label')); id === 'pausa' ? $('#p-aj').append(...aj) : $('#t-opcoes .linhas').prepend(...aj); } this._sair = false; $('#p-menu').textContent = 'Sair para o menu'; for (const x of document.querySelectorAll('.tela')) x.classList.toggle('on', x.id === 't-' + id); $('#hud').classList.toggle('on', !id); document.body.classList.toggle('jogando', !id); }
  limpaTela() { for (const q of ['#queda', '#segura', '#ped']) $(q).classList.remove('on'); this._pd = false; this.filaDica = []; this.licaoT = 0; this.dica(''); this.pc.digita = null; this._foco(); }
  comecar(noite, niveis = null) {
    this.limpaTela();
    this.som.ligar(); this.som.calar(); this.som.porta(false); this.som.noPc(true); this.som.olhos(0); this.som.gaguejar(false); this.noite = noite; this.niveis = niveis; this.zerarVista(); this.el.parar(); F.tituloDaNoite(niveis ? 6 : noite); this.pc.zerar(); this.p = new Partida({ noite, niveis, emitir: (n, d) => this.evento(n, d) }); this.e = entradaVazia(); this.noPc = true;
    const n = niveis ? { nome: 'NOITE PERSONALIZADA', sub: 'você que pediu' } : NOITES[noite]; $('#abre b').textContent = n.nome; $('#abre span').textContent = n.sub; $('#abre').classList.remove('on'); void $('#abre').offsetWidth; $('#abre').classList.add('on');
    this.estado = 'jogando'; this.tela(null); this._hudT = 0; this.legenda(''); this.dica(''); this.travarMouse(); this.ambiente();
    for (let i = 0; i < 9; i++) this.pc.diz(F.falaComum(-1)); this.pc.sistema('Você está AO VIVO. Boa sorte.', '#2c1c52'); for (let i = 0; i < 3; i++) this.em(1.2 + i * 0.9, () => this.pc.diz(F.real('inicio'))); this.momento('inicio', 4.5);
    if (noite === 0 && !niveis) { this.em(2.6, () => this.licao('<b>BOTÃO DIREITO</b> ou <b>Q</b>: sair do PC. Fora dele a bateria recarrega, mas a live vai <b>esvaziando</b>.', 7)); this.em(11, () => this.licao('Clique numa live para ver de perto. O chat avisa quando tem algo errado.', 7)); this.em(19.5, () => this.licao('Fora do PC: <b>CLIQUE</b> segura a lanterna · <b>ESPAÇO</b> fecha os olhos · <b>E</b> na porta', 8)); this.em(29, () => this.licao(`Bata a <b>meta de ${this.p.meta} subs</b> até as 6h: cumpra o que o chat pede. Sem a meta, a live não acaba.`, 8)); }
  }
  ambiente() { const s = this.som; this.loops = { amb: s.tocar('musicaNoite', { bus: 'mus', loop: true, vol: 0.5 }), t1: s.tocar('terror1', { bus: 'mus', loop: true, vol: 0 }), t2: s.tocar('terror2', { bus: 'mus', loop: true, vol: 0 }), ten: s.tocar('tensao', { bus: 'amb', loop: true, vol: 0 }), vento: s.tocar('ventoinha', { pos: [0.75, 0.5, -0.85], loop: true, vol: 0.13, seco: true }), helice: s.tocar('ventilador', { pos: [-1.72, 1.12, -0.8], loop: true, vol: 0.16, seco: true }) }; }
  menu() { this.limpaTela(); this.som.calar(); this.estado = 'menu'; this.p = null; this.zerarVista(); this.el.parar(); this.pc.zerar(); this.menuBicho = null; this.menuT = 2; this.soltarMouse(); this.tela('menu'); this.som.porta(false); this.som.noPc(false); this.som.olhos(0); this._pintarMenu(); if (this.som.ok) { this.loops = { amb: this.som.tocar('musicaMenu', { bus: 'mus', loop: true, vol: 1 }) }; } }
  // O letreiro sai de cena na pausa: senão ele repetia ao voltar e parecia que a noite tinha recomeçado
  pausar() { if (this.estado !== 'jogando') return; $('#abre').classList.remove('on'); this.pc.digita = null; this.pc.sujoChat = true; this._foco(); this.estado = 'pausa'; this.som.pausar(true); this.tela('pausa'); this.apagarLuz(); this.olhos = false; this.soltarMouse(); }
  voltar() { if (this.estado !== 'pausa') return; this.som.pausar(false); this.estado = 'jogando'; this.mexeu = 0; this.tela(null); this.travarMouse(); }
  em(t, f) { this.cenas.push([this.noiteT + t, f]); }

  // ---------- eventos da partida ----------
  arrasta(pos) { const h = this.tocar('vestido', { pos, loop: true, corredor: true, vol: 0.9 }); for (let k = 1; k < 5; k++) this.em(k, () => h.pos(pos[0] + k * 0.55, pos[1], pos[2])); this.em(5, () => h.parar(1.4)); }
  // Bicho num apartamento vizinho: só um barulho baixo, do lado de lá da parede. Nenhum deles fala.
  vizinho(id, de, para) {
    const x = para === LOCAL.MARI ? 3.4 : -3.6, o = { corredor: true, vol: 0.55 };
    if (id === 'entregador') { if (de < 0) { this.tocar('moto', { pos: [-3.4, -1.5, 0.3], vol: 0.75 }); this.legenda('uma moto parou lá embaixo', [-3, 0, 0.3]); } else this.tocar('portaLonge', { ...o, pos: [x, 1.2, 4.4] }); }
    else if (id === 'lurker') this.tocar('garras', { ...o, pos: [x, 0.1, 2] }); else if (id === 'lag') this.tocar('manequim' + ((R() * 3) | 0), { ...o, pos: [x, 1, 2] });
  }
  assinatura(id) { const [n, o] = { entregador: ['moto', { pos: [-3.4, -1.5, 0.3], vol: 1 }], lurker: ['dentes', { pos: [0.5, 1.3, 1.1], vol: 1 }], moderadora: ['sininho', { pos: [1.2, 1.5, 4], vol: 0.8 }], lag: ['manequim2', { pos: [-0.8, 1.2, 1.2], vol: 1 }] }[id]; this.tocar(n, o); }
  tocar(n, o = {}) { return this.som.tocar(n, o); }
  evento(n, d) {
    const s = this, pc = this.pc;
    switch (n) {
      case 'moveu': {
        pc.travar(d.para, 1); if (d.de >= 0) pc.travar(d.de, 0.8); if (s.noPc) s.tocar('glitch' + ((R() * 3) | 0), { bus: 'pc', vol: 0.16 });
        s.em(0.9 + R() * 1.6, () => { if (s.p?.bichos[d.id].local === d.para) pc.diz(F.falaBicho(d.id, d.para)); }); if (R() < 0.55) s.em(3 + R() * 2, () => { if (s.p?.bichos[d.id].local === d.para) pc.diz(F.falaBicho(d.id, d.para)); });
        if (d.para === LOCAL.CORREDOR) { if (d.id === 'entregador') { s.tocar('portaLonge', { pos: [-6.6, 1.2, CORR + 0.8], corredor: true, vol: 0.95 }); for (let i = 0; i < 4; i++) s.tocar('bota' + (i & 3), { pos: [-6.4 + i * 0.4, 0.1, CORR], corredor: true, vol: 0.85, atraso: 2.7 + i * 0.66 }); s.legenda('uma porta rangeu no fim do corredor', [-5, 0, CORR]); s.em(2.7, () => s.legenda('passos pesados, longe', [-5, 0, CORR])); } if (d.id === 'lurker') { s.tocar('garras', { pos: [-2.4, 0.1, CORR], corredor: true, vol: 0.7 }); s.legenda('unhas correndo no corredor', [-2.4, 0, CORR]); } if (d.id === 'lag') { s.tocar('manequim' + ((R() * 3) | 0), { pos: [-1, 1.2, CORR], corredor: true, vol: 0.8 }); s.tocar('glitch1', { pos: [-1, 1.4, CORR], corredor: true, vol: 0.5, atraso: 0.7 }); s.legenda('plástico estalando no corredor', [-1, 0, CORR]); } if (d.id === 'moderadora') { s.arrasta([-2.8, 0.2, CORR]); s.legenda('um vestido arrastando', [-2.8, 0, CORR]); } }
        else s.vizinho(d.id, d.de, d.para);
        if (s.noPc && R() < 0.3) s.momento(d.id === 'moderadora' ? 'ela' : d.id === 'entregador' && R() < 0.5 ? 'pizza' : 'quem', 2.6);
        if (d.id === 'moderadora') { s.tocar('sininho', { pos: [R() < 0.5 ? -2.6 : 2.2, 1.6, 4], corredor: true, vol: 0.3 }); }
        if (R() < (d.para === LOCAL.CORREDOR || (d.id === 'moderadora' && d.para === LOCAL.MARI) ? 0.4 : 0.1)) s.em(1.5 + R() * 2.5, () => s.donate(F.donateBicho(d.id)));
        break; }
      case 'entregadorVem': s.vozZ?.parar(0.12); pc.digita = null; pc.sujoChat = true; s._foco(); s.passoN = -1; s.loops.cap?.parar(0.1); s.loops.cap = s.tocar('capacete', { pos: [-6.4, 1.6, CORR], loop: true, corredor: true, vol: 0.9, ref: 1.1 }); s.ensina('entregador', d.dur * 0.02); s.legenda('BOTAS VINDO PELO CORREDOR', [-3, 0, CORR], 4); for (let i = 0; i < 3; i++) s.em(0.6 + i * 1.1, () => pc.diz(F.falaPorta())); break;
      case 'bateu': s.legenda('batendo na porta', PORTA_POS, 3); for (let t = 0; t < d.dur - 0.6; t += 1.7) s.em(t, () => { s.tocar('porrada', { pos: [1.2, 1.3, 3.45], vol: 1.15 }); s.tremor = 0.55; }); s.em(1.2, () => s.tocar('macaneta', { pos: [0.85, 1, 3.45], vol: 0.9 })); if (d.dur > 3.6) s.em(2.7, () => s.tocar('forcaPorta', { pos: [1.2, 1.4, 3.4], vol: 1 })); break;
      case 'entregadorEntrou': s.tocar(s.portaK > 0.5 ? 'portaArromba' : 'bota0', { pos: PORTA_POS, vol: 1.2 }); s.tremor = 0.8; break;
      case 'entrou': s.vozZ?.parar(0.12); pc.digita = null; pc.sujoChat = true; s._foco(); // bicho no quarto: larga o teclado
        s.ensina(d.id, 0.35);
        if (d.id === 'lurker') { const p = ESCONDERIJOS[d.esc].pos; s.lp = p; s.tocar('garras', { pos: p, vol: 1 }); s.tocar(ESCONDERIJOS[d.esc].id === 'guarda-roupa' ? 'armario' : 'estalo', { pos: p, vol: 0.8, atraso: 0.9 }); s.tDentes = 2.6; s.loops.resp = s.tocar('respira', { pos: p, loop: true, vol: 0.95, ref: 1.5 }); s.legenda('respiração no quarto', p, 4); s.em(1.5, () => pc.diz(F.falaBicho('lurker', LOCAL.QUARTO))); s.em(3.2, () => pc.diz(F.falaBicho('lurker', LOCAL.QUARTO))); }
        else if (d.id === 'moderadora') { s.loops.canto = s.tocar('canto', { pos: [1.2, 1.6, 3], loop: true, vol: 0.9, ref: 1.6 }); s.loops.unhas = s.tocar('unhas', { pos: [1.2, 1.6, 3], loop: true, vol: 0, ref: 1.2 }); s.loops.pano = s.tocar('vestido', { pos: [1.2, 0.2, 3], loop: true, vol: 0.8, ref: 1.2 }); s.tocar('sininho', { pos: [1.2, 1.5, 3.4], vol: 0.6 }); s.legenda('uma mulher cantarolando', PORTA_POS, 4); pc.apagarChat(); pc.diz({ sis: true, l: 3, t: 'A MODERADORA entrou no chat.', cor: '#0f3a24' }); }
        else { s.tocar('manequim2', { pos: [1.2, 1.2, 3.2], vol: 1 }); s.loops.lag = s.tocar('lagado', { bus: 'susto', loop: true, vol: 0.32 }); s.som.gaguejar(true); s.legenda('tudo está travando', null, 4); pc.diz(F.falaBicho('lag', LOCAL.QUARTO)); s.em(0.5, () => pc.diz(F.falaBicho('lag', LOCAL.QUARTO))); }
        break;
      case 'moderadoraPerto': s.loops.unhas?.vol(1, 0.4); s.queda = 0.5; break;
      case 'lagPerto': s.tocar('salto', { bus: 'susto', vol: 0.3 }); pc.cheia('sinal', d.dur); break;
      case 'lagSalto': { const b = s.p.bichos.lag; s.tocar('salto', { pos: [S(b.ang) * (1.7 - d.n * 0.35), 1.3, -C(b.ang) * (1.7 - d.n * 0.35)], vol: 0.8 }); s.tocar('manequim' + (d.n % 3 | 0), { pos: [S(b.ang) * 1.4, 0.9, -C(b.ang) * 1.4], vol: 0.9 }); break; }
      case 'saiu':
        if (d.id === 'entregador') { s.loops.cap?.parar(1.2); s.tocar('portaLonge', { pos: [-6.6, 1.2, CORR + 0.8], corredor: true, vol: 0.6, atraso: 4.4 }); for (let i = 0; i < 7; i++) s.tocar('bota' + (i & 3), { pos: [0.7 - i * 0.95, 0.1, CORR], corredor: true, vol: 1, atraso: 0.3 + i * 0.55 }); s.legenda('os passos foram embora', [-3, 0, CORR]); }
        if (d.id === 'lurker') { s.loops.resp?.parar(0.05); s.tocar('guincho', { pos: s.lp, vol: 0.95 }); s.tocar('garras', { pos: [0.9, 0.2, 3.6], vol: 0.6, atraso: 0.5 }); s.legenda('ele fugiu', s.lp); }
        if (d.id === 'moderadora') { s.loops.canto?.parar(0.7); s.loops.unhas?.parar(0.4); s.loops.pano?.parar(1.6); s.tocar('sininho', { pos: [1.2, 1.5, 4.4], vol: 0.5, atraso: 0.6 }); s.legenda('o canto parou'); }
        if (d.id === 'lag') { s.loops.lag?.parar(0.05); s.som.gaguejar(false); s.tocar('reconectou', { bus: 'ui', vol: 0.6 }); pc.cheiaT = 0; s.legenda('a conexão voltou'); }
        s.sv.vistos[d.id] = (s.sv.vistos[d.id] || 0) + 1; s.salvar(); pc.view += 40 + R() * 90; for (let i = 0; i < 3; i++) s.em(0.7 + i * 0.6, () => pc.diz(F.falaAlivio())); if (R() < 0.65) s.momento(d.id === 'lag' ? 'lag' : 'susto', 3); break;
      case 'porta': s.som.porta(d.fechada); s.tocar(d.fechada ? 'portaFecha' : 'portaAbre', { pos: [1.2, 1.2, 3.3], vol: d.fechada ? 1 : 0.8 }); if (d.fechada) s.tremor = Math.max(s.tremor, 0.12); break;
      case 'hora': s.tocar('hora', { bus: 'ui', vol: 0.8 }); $('#hora').classList.remove('pulsa'); void $('#hora').offsetWidth; $('#hora').classList.add('pulsa'); if (R() < 0.7) s.momento('hora', 2.2); break;
      case 'bateriaBaixa': s.tBipe = 0; pc.diz(F.falaBaixa()); s.em(2, () => pc.diz(F.falaBaixa())); s.momento('luz', 3.6); s.queda = 0.7; s.tocar('zumbido', { bus: 'sala', vol: 0.5 }); if (!s.noPc) s.dica('O PC está apitando: <b>a luz da casa vai cair</b>. ' + (s.p.bichos.entregador.fase === 'longe' ? 'Solte a lanterna, abra a porta e fique fora do PC.' : 'Solte a lanterna, mas <b>NÃO abra a porta</b> até ele ir embora.'), 5); break;
      case 'publicoBaixo': for (const a of [0, 0.22, 0.44]) s.tocar('bipe', { pos: MON, vol: 0.7, rate: 0.7, atraso: a }); s.dica('<b>A live está esvaziando!</b> Volte para o PC antes que só sobre um assistindo.', 5); break;
      case 'apagao': s.sairPc(); pc.ped = pc.mal = null; $('#segura').classList.remove('on'); s.filaDica = []; for (const k of Object.keys(s.loops)) s.loops[k]?.parar(0.3); s.loops = {}; s.som.gaguejar(false); s.tocar('apagao', { bus: 'susto', vol: 0.9 }); s.pc.u.uLigada.value = 0; s.apagarLuz(); s.portaK > 0.5 && s.tocar('portaAbre', { pos: PORTA_POS }); s.som.porta(false); $('#queda').classList.add('on'); s.em(4.4, () => $('#queda').classList.remove('on')); s.dica(''); break;
      case 'apagaoPassos': for (let i = 0; i < 6; i++) s.tocar('bota' + (i & 3), { pos: [-4 + i, 0.1, CORR], vol: 1, atraso: i * 0.5 }); s.em(3.1, () => { s.apagaoVisto = true; s.loops.cap = s.tocar('capacete', { pos: [1.2, 1.7, 3.2], loop: true, vol: 0.7 }); s.loops.cx = s.tocar('caixinha', { pos: [1.2, 1.5, 3.2], loop: true, vol: 0.85 }); s.legenda('uma caixinha de música na porta', PORTA_POS, 5); }); break;
      case 'subs': s.tocar('sub', { bus: s.noPc ? 'ui' : 'sala', pos: s.noPc ? null : MON, vol: 0.6 }); pc.sistema(d.por === 'ban' ? 'Usuário banido. +1 sub' : `+${d.n} sub${d.n > 1 ? 's' : ''}`, '#1c4030'); if (d.bateu) { s.dica('<b>META BATIDA!</b> Agora é aguentar até as 6h.', 5); for (let i = 0; i < 4; i++) s.em(0.3 + i * 0.4, () => pc.diz(F.falaAlivio())); } break;
      case 'horaExtra': s.dica(`<b>São 6h e a meta não bateu.</b> Faltam ${d.faltam} subs. Enquanto não bater, não amanhece.`, 7); s.queda = 1; s.tocar('apagao', { bus: 'susto', vol: 0.5 }); break;
      case 'pedido': pc.diz(F.falaPedido(d.id)); pc.ped = { txt: PEDIDO_TXT[d.id](d), k: 0, f: 0 }; pc.pInfo = 0; s.tocar('pedido', { bus: s.noPc ? 'ui' : 'sala', pos: s.noPc ? null : MON, vol: 0.55 }); if (!s.ensinou?.ped) { s.ensinou = { ...s.ensinou, ped: 1 }; s.licao('O chat pediu uma coisa. Cumpra a tempo para ganhar <b>subs</b>: sem bater a meta, a noite não acaba.', 7); } break;
      case 'pedidoFeito': break;
      case 'pedidoFalhou': s.tocar('falhou', { bus: s.noPc ? 'ui' : 'sala', pos: s.noPc ? null : MON, vol: 0.6 }); for (let i = 0; i < 3; i++) s.em(i * 0.5, () => pc.diz(F.falaCobra())); s.momento('ignora', 2.4); s.legenda('o chat se irritou', MON, 2.6, 0); break;
      case 'maldita': pc.mal = { ...F.maldita(), k: 0 }; pc.bug(0.5, 0.3); s.tocar('maldita', { bus: s.noPc ? 'pc' : 'sala', pos: s.noPc ? null : MON, vol: 0.9 }); s.legenda('mensagem estranha no chat', MON); if (!s.ensinou?.mal) { s.ensinou = { ...s.ensinou, mal: 1 }; s.licao('Mensagem <b>amaldiçoada</b> no chat do PC. Clique em <b>BANIR</b> antes que ela chame alguém.', 6); } break;
      case 'baniu': pc.mal = null; pc.sujoChat = true; break;
      case 'malditaPegou': pc.bug(1, 0.8); s.queda = 1; s.tremor = 0.3; s.tocar('glitch2', { pos: MON, vol: 1 }); s.tocar('rangido0', { pos: [-5.5, 1.2, CORR], corredor: true, vol: 1 }); s.legenda('a mensagem chamou alguém', [-4, 0, CORR]); break;
      case 'gaveta': s.achou(d.item); break;
      case 'portaSozinha': s.som.porta(d.fechada); s.tocar(d.fechada ? 'portaFecha' : 'rangido1', { pos: [1.2, 1.2, 3.3], vol: 1 }); s.legenda(d.fechada ? 'a porta bateu sozinha' : 'a porta abriu sozinha', PORTA_POS); if (d.perigo) s.queda = 0.8; if (d.fechada) s.tremor = 0.25; break;
      case 'forcou': s.tocar('forcaPorta', { pos: [1.2, 1.4, 3.4], vol: 1.3 }); s.tocar('porrada', { pos: [1.2, 1.4, 3.4], vol: 1.1 }); s.tremor = 0.9; s.balancaPorta = 1; $('#segura span').innerHTML = s.toque ? 'olhe para ela e toque em PORTA' : 'olhe para ela e aperte <b>E</b>'; $('#segura').classList.add('on'); break;
      case 'segurou': s.balancaPorta = 0; $('#segura').classList.remove('on'); s.tocar('portaFecha', { pos: [1.2, 1.2, 3.3], vol: 1.1 }); s.tremor = 0.4; s.legenda('você segurou', PORTA_POS); break;
      case 'salvou': $('#segura').classList.remove('on'); s.balancaPorta = 0; s.queda = 1; s.tremor = 1.2; s.tocar('susto_' + d.id, { bus: 'susto', vol: 0.7 }); s.tocar('guincho', { pos: [0.8, 1.4, 2], vol: 1 }); s.dica('O <b>sal grosso</b> queimou no chão. Dessa vez passou.', 5); break;
      case 'bug': s.bug(d.forte); break;
      case 'donate': { const vai = () => (s.vozZ?.vivo ? s.em(1.5, vai) : s.donate(F.donateComum())); vai(); break; } // uma voz de cada vez
      case 'morte': s.morrer(d.por); break;
      case 'vitoria': s.vencer(); break;
    }
  }
  // ---------- easter eggs ----------
  olhaNeon() { return !this.noPc && anguloAte(this.yaw, this.pitch, NEON) < 0.17; }
  _segredos(dt) {
    const p = this.p; this.neonT -= dt; this.mudo -= dt;
    if (this.tres === -1 && p.t >= T333 && p.t < T333 + 9 && !p.exclusivo && p.energia) { this.tres = 5; this.queda = 1; this.tocar('hora', { bus: 'ui', vol: 1, rate: 0.5 }); this.tocar('maldita', { bus: 'susto', vol: 0.5, rate: 0.7 }); this.pc.bug(0.8, 0.6); for (let i = 0; i < 12; i++) this.em(i * 0.28, () => this.pc.diz({ ...F.resposta(['3:33', '3:33', 'olha o neon', '3:33']) })); }
    if (this.tres > 0) { this.tres = Math.max(0, this.tres - dt); if (this.olhaNeon()) { this.tres = 0; p._ganha(3, 'segredo'); this.queda = 1; this.neonT = 2; this.tocar('zumbido', { pos: NEON, vol: 0.9 }); this.em(0.7, () => this.tocar('bafo', { pos: [-0.35, 1.25, 0.3], vol: 1.1, seco: true })); this.dica('<b>Segredo das 3:33.</b> O neon apagou o seu nome. Alguém acendeu de volta. <b>MODO 3:33</b> liberado na noite personalizada.', 7); this.sv.segredo = true; this.salvar(); } }
    if (this.olhos) { this.tOlhos += dt; if (!this.bafou && this.tOlhos > 2.4 && R() < dt * 0.5) { this.bafou = true; const l = R() < 0.5 ? -1 : 1; this.tocar('bafo', { pos: [l * 0.3, 1.25, 0.12], vol: 1, seco: true }); this.legenda('alguém respirou no seu ouvido', [l, 1.2, 0]); } } else { this.tOlhos = 0; if (this.bafou && R() < 0.02) this.bafou = false; }
  }
  mexeNeon() { this.neonN++; this.neonT = 1; this.queda = 0.9; this.tocar('zumbido', { pos: NEON, vol: 0.8 }); if (this.neonN === 1) this.pc.diz(F.resposta(['para de brincar com o neon', 'o neon piscou'])); if (this.neonN === 4) { this.tremor = 0.6; this.em(0.35, () => { this.el.vulto('lag', 0, 0, -1.02, 0, 0.45, 'quarto'); this.tocar('donateSusto', { bus: 'susto', vol: 0.7 }); }); } }
  _foco() { const d = this.estado === 'jogando' && this.noPc && this.pc.digita !== null; if (d === !!this._dg) return; this._dg = d; const t = $('#txt'); if (d) { t.value = ''; t.focus({ preventScroll: true }); } else t.blur(); }
  _escrita() { // campo de texto de verdade, invisível: acentos, AltGr e teclado do celular funcionam
    const t = $('#txt'), pc = this.pc, fecha = () => { pc.digita = null; pc.sujoChat = true; this._foco(); };
    t.addEventListener('input', () => { if (pc.digita === null) return; pc.digita = t.value.slice(0, 40); pc.sujoChat = true; this.mexeu += 0.6; this.tocar('mouse', { bus: 'ui', vol: 0.5, rate: 1.1 + R() * 0.3 }); });
    t.addEventListener('keydown', (ev) => { ev.stopPropagation(); this.mexeu += 0.3; if (ev.key === 'Enter' && !ev.isComposing) { const q = (pc.digita || '').trim(); fecha(); if (q) this.fala(q); } else if (ev.key === 'Escape') fecha(); else if (ev.key === 'Tab') ev.preventDefault(); });
    t.addEventListener('blur', () => { if (pc.digita !== null && this._dg) fecha(); });
  }
  fala(t) {
    const pc = this.pc; if (this.mudo > 0) { pc.sistema('Você foi silenciado pela moderadora.', '#4a0814'); return; } pc.diz(F.voce(t)); const q = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), s = F.SEGREDOS.find(([r]) => r.test(q))?.[1] ?? 'outro', diz = (l, n) => { for (let i = 0; i < n; i++) this.em(0.8 + i * 0.45 + R() * 0.3, () => pc.diz(F.resposta(l))); };
    if (s === 'entregador') this.em(1.6, () => { pc.donate({ n: 'Entregador_304', v: 3.04, t: 'obrigado por confirmar o endereço', mau: true }); this.tocar('donateMau', { bus: 'pc', vol: 0.9 }); this.em(1.5, () => this.tocar('rangido0', { pos: [-5, 1.2, CORR], corredor: true, vol: 1 })); });
    else if (s === 'lurker') { this.em(1.2, () => pc.diz({ l: 3, q: { n: 'lurker0', c: '#8d86a8' }, t: 'oi' })); this.em(2.6, () => pc.diz({ l: 3, q: { n: 'lurker0', c: '#8d86a8' }, t: 'você nunca tinha falado comigo' })); }
    else if (s === 'moderadora') this.em(0.9, () => { pc.apagarChat(); pc.sistema('Você foi silenciado por 15 segundos.', '#4a0814'); this.mudo = 15; this.tocar('sininho', { pos: [-1.2, 1.5, 1.6], vol: 0.8 }); });
    else if (s === 'lag') this.em(0.8, () => { pc.bug(1, 1.1); for (let i = 0; i < 4; i++) pc.travar(i, 1); this.tocar('glitch2', { bus: 'pc', vol: 0.9 }); });
    else if (s === 'hora') { diz(['ainda não', 'espera dar a hora', 'olha pro neon na hora certa'], 2); }
    else if (s === 'vovo') this.em(1.2, () => { pc.cheia('atras', 0.45); pc.bug(1, 0.5); this.tocar('sustinho', { bus: 'susto', vol: 0.6 }); pc.diz({ l: 0, q: { n: 'VovoDo101', c: '#ffb35a', s: true }, t: 'quem contou?' }); });
    else { if (s === 'luz') this.queda = 1; diz(F.RESP[s], s === 'zetti' ? 7 : s === 'quem' ? 4 : 2); }
  }

  // ---------- gaveta, vultos e gritos ----------
  olhaGaveta() { return !this.noPc && anguloAte(this.yaw, this.pitch, GAVETA_POS) < 0.27; }
  achou(item) {
    this.gavetaT = 2.6; this.gavetaItem = item; this.tocar('gavetaAbre', { pos: GAVETA_POS, vol: 0.9 }); const [leg, txt] = ITENS[item]; if (item === 'mao') { this.em(0.45, () => { this.tocar('donateSusto', { bus: 'susto', vol: 0.9 }); this.tremor = 1.6; this.dica(''); this.el.vulto(this.livre('lurker'), -0.27, 0.74, 0.86, 2.84, 0.8, 'quarto'); this.queda = 1; }); return; }
    this.em(0.4, () => { if (leg) this.legenda(leg, GAVETA_POS); const b = item === 'bilhete' ? '<i>' + F.BILHETES[(R() * F.BILHETES.length) | 0] + '</i>' : txt; if (b) this.dica(b, item === 'bilhete' ? 7 : 4.5); if (item === 'celular') { this.tocar('celular', { pos: GAVETA_POS, vol: 0.8 }); this.em(1.6, () => this.tocar('respira', { bus: 'ui', vol: 0.7 })); } });
  }
  _medo(dt, per) { // vulto na porta quando você vira, e a donate que grita
    this.tVulto -= dt; if (this.tVulto <= 0 && !this.noPc && per < 0.1 && !this.olhos && !this.p.portaFechada && this.olhaPorta()) { this.tVulto = 42 + R() * 45; this.el.vulto(this.livre('entregador', 'moderadora', 'lag'), 1.12, 0, 4.12, Math.PI, 0.55, 'corredor'); this.tocar('vultoSting', { bus: 'susto', vol: 0.55 }); this.em(0.5, () => { this.queda = 1; }); this.momento('quem', 1.8); }
    this.tGrito -= dt; if (this.tGrito <= 0 && per < 0.1 && this.p.energia && !this.p.exclusivo) { this.tGrito = lerp(80, 42, clamp(this.noite / 5)) + R() * 40; this.grito(); }
  }
  livre(...ids) { const v = ids.filter((i) => { const b = this.p.bichos[i]; return b.local < LOCAL.QUARTO && b.fase === 'longe'; }); return v[(R() * v.length) | 0] ?? ids[0]; } // boneco que não está sendo usado num ataque de verdade
  grito() {
    this.pc.donate({ n: ['NAO_OLHA', 'quem_ta_ai', '6 6 6', 'SEU_NOME'][(R() * 4) | 0], v: 6.66, t: ['AAAAAAAAAAAAAAAA', 'OLHA PRA TRÁS', 'ACORDA', 'EU TE ACHEI'][(R() * 4) | 0], mau: true }); if (!this.sv.flashes) this.queda = 1; this.pc.cheia('cara', this.sv.flashes ? 0.3 : 0.8); this.pc.bug(1, 0.9); this.tremor = 1.1; this.tocar('donateSusto', { bus: 'susto', vol: 1.25 });
  }

  ensina(id, atraso) { if ((this.sv.vistos[id] || 0) >= 2) return; const t = { entregador: '<b>O ENTREGADOR</b> está vindo! Saia do PC, vire para a <b>porta</b> (atrás de você, à direita) e aperte <b>E</b>.', lurker: '<b>O LURKER</b> entrou. Siga a respiração no fone e segure a <b>LANTERNA</b> na cara dele.', moderadora: '<b>A MODERADORA</b> está cantando. Segure <b>ESPAÇO</b> e só abra os olhos quando o canto sumir.', lag: '<b>O LAG</b>. Solte tudo. <b>NÃO MEXA EM NADA.</b>' }[id]; this.em(atraso, () => this.dica(t, id === 'lag' ? 4 : 6)); }
  donate(d) { this.pc.donate(d); this.tocar(d.mau ? 'donateMau' : 'donate', { bus: this.noPc ? 'ui' : 'sala', pos: this.noPc ? null : MON, vol: d.mau ? 0.75 : 0.5 }); if (d.mau) { this.pc.bug(0.7, 0.35); this.queda = Math.max(this.queda, 0.4); } const fala = !d.mau && this.sv.voz; if (d.mau) this.em(1.6, () => this.assinatura(d.id)); else if (fala) this.em(1.3, () => this.tocar('voz' + d.voz, { bus: this.noPc ? 'ui' : 'sala', pos: this.noPc ? null : MON, vol: 0.55 })); if (d.mau || fala) this.legenda(`donate: “${d.t}”`, MON, 2.6, 0); }
  bug(forte) {
    const pc = this.pc; pc.bug(forte ? 1 : 0.6, forte ? 0.7 : 0.4); this.tocar('glitch' + ((R() * 3) | 0), { pos: MON, vol: this.noPc ? 0.8 : 0.45 }); if (!forte || !this.noPc) return;
    const q = R(); if (q < 0.42) { this.em(0.35, () => { if (!this.noPc) return; pc.cheia('cara', this.sv.flashes ? 0.25 : 0.5); this.tocar('sustinho', { bus: 'susto', vol: 0.8 }); this.tremor = 0.5; }); } else if (q < 0.72) { pc.cheia('azul', 2.4); this.tocar('zumbido', { bus: 'pc', vol: 1 }); } else { pc.cheia('atras', 0.6); this.tocar('dentes', { pos: [0.3, 1.35, 0.9], vol: 1 }); }
  }

  // ---------- PC, porta, morte, vitória ----------
  entrarPc() { if (this.noPc || !this.p?.energia || this.estado !== 'jogando') return; this.el.vt = null; this.noPc = true; this.apagarLuz(); this.yaw = difAng(this.yaw, 0); this.som.noPc(true); this.tocar('mouse', { bus: 'ui' }); const d = this.leDepois; this.leDepois = null; if (d) this.em(1.1, () => { if (this.noPc && this.noiteT < d[1] + 1.1) this._le(d[0]); else this.lidos = this.lidos.filter((x) => x !== d[0]); }); }
  sairPc() { if (!this.noPc) return; this.noPc = false; this.pc.digita = null; this.pc.sujoChat = true; this._foco(); this.yaw = 0; this.pitch = 0; this.som.noPc(false); this.tocar('mouse', { bus: 'ui' }); this._lives(-1); }
  _lives(i) { const s = this.loops, quem = i >= 0 && i < 3 && this.p ? ['entregador', 'moderadora', 'lurker', 'lag'].find((id) => this.p.bichos[id].local === i) || null : null; if (quem !== this._quem || this._live !== i) { this._quem = quem; s.l2?.parar(0.3); delete s.l2; if (quem) { const [n, v] = { entregador: ['capacete', 0.8], moderadora: ['canto', 0.45], lurker: ['respira', 0.5], lag: ['lagado', 0.2] }[quem]; s.l2 = this.tocar(n, { bus: 'pc', loop: true, vol: v }); } }
    if (this._live === i) return; this._live = i; s.l1?.parar(0.1); delete s.l1; if (i === 0) s.l1 = this.tocar('falaVovo', { bus: 'pc', loop: true, vol: 0.5 }); if (i === 1) s.l1 = this.tocar('falaMari', { bus: 'pc', loop: true, vol: 0.4 }); if (i === 2) s.l1 = this.tocar('zumbido', { bus: 'pc', loop: true, vol: 0.35 }); }
  morrer(id) {
    const noPc = this.noPc || Math.abs(difAng(this.yaw, 0)) < 0.85, alvo = noPc ? this.yaw + (R() < 0.5 ? 1 : -1) * Math.PI : this.yaw; this.susto = { id, t: 0, de: this.yaw, para: alvo }; if (this.noPc) this.sairPc(); this.yaw = this.susto.de; this.estado = 'susto'; this.olhos = false; this.apagarLuz(); this.pc.cheiaT = 0; this.dica(''); this.legenda('');
    $('#queda').classList.remove('on'); this.som.calar(); this.loops = {}; this.som.noPc(false); this.som.olhos(0); this.tocar('susto_' + id, { bus: 'susto', vol: 1.1 }); this.el.atacar(id, alvo); this.tremor = 1.4;
  }
  _telaMorte() {
    const b = BICHOS[this.susto.id], p = this.p, vazia = p.fim?.motivo === 'vazia'; this.estado = 'fim'; this.el.parar(); this.soltarMouse(); $('#m-t').textContent = this.p.apagao ? 'A ENERGIA CAIU' : vazia ? 'SÓ ELE FICOU ASSISTINDO' : b.morte; $('#m-q').textContent = b.nome; $('#m-d').textContent = this.p.apagao ? 'Lanterna, porta fechada e tempo no PC gastam o nobreak. Fora do PC, com tudo desligado, ele recarrega.' : vazia ? 'Longe do PC a live esvazia. Saia só quando precisar e volte logo para o monitor.' : b.dica; $('#m-s').textContent = `Aguentou até ${this.horaTxt(p.t)} · ${p.subs}/${p.meta} subs · pico de ${Math.round(this.pc.pico).toLocaleString('pt-BR')} viewers`;
    this.som.tocar('estatica', { bus: 'susto', vol: 0.5 }); this.som.tocar('morte', { bus: 'susto', vol: 0.75 }); this.tela('morte');
  }
  vencer() {
    if (this.noPc) this.sairPc(); this.estado = 'fim'; this.som.calar(); this.loops = {}; this.som.noPc(false); this.som.olhos(0); this.tocar('amanhecer', { bus: 'ui', vol: 1 }); this.soltarMouse(); this.amanhece = 0.001; this.olhos = false; this.apagarLuz(); $('#queda').classList.remove('on');
    if (!this.niveis) { this.sv.noite = Math.max(this.sv.noite, Math.min(NOITES.length, this.noite + 1)); } this.sv.recorde = Math.max(this.sv.recorde, Math.round(this.pc.pico)); this.salvar(); const ult = !this.niveis && this.noite === 4; $('#v-t').textContent = ult ? 'VOCÊ SOBREVIVEU À ÚLTIMA LIVE' : 'A LIVE ACABOU'; $('#v-s').textContent = `${this.p.subs} subs · pico de ${Math.round(this.pc.pico).toLocaleString('pt-BR')} viewers · R$ ${this.pc.total.toFixed(2).replace('.', ',')} em donates`; $('#v-x').textContent = this.niveis || this.noite >= NOITES.length - 1 ? 'Você venceu tudo. Boa noite, Zetti.' : ult ? 'Noite 6 e noite personalizada liberadas.' : 'Amanhã tem mais.'; $('#v-prox').hidden = !!this.niveis || this.noite >= NOITES.length - 1; this.tela('vitoria');
  }
  horaTxt(t) { if (this.tres > 0) return '03:33'; if (this.p?.extra) return '05:59'; const m = (t / HORA_SEG) * 60; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor((m % 60) / 10) * 10).padStart(2, '0'); }

  // ---------- textos na tela ----------
  licao(h, dur) { if (this.dicaT > 0) this.filaDica.push([h, dur]); else { this.dica(h, dur); this.licaoAt = [h, dur]; } } // ensina sem atropelar: espera a dica atual terminar
  dica(h, dur = 5) { if (h && this.licaoAt && this.dicaT > 1.5) this.filaDica.unshift(this.licaoAt); this.licaoAt = null; const d = $('#dica'); if (h && this.toque) for (const [a, b] of [['<b>BOTÃO DIREITO</b> ou <b>Q</b>', '<b>PC</b>'], ['aperte <b>E</b>', 'toque em <b>PORTA</b>'], ['Segure <b>ESPAÇO</b>', 'Segure <b>OLHOS</b>'], ['<b>ESPAÇO</b> fecha', '<b>OLHOS</b> fecha'], ['<b>CLIQUE</b> segura', '<b>LUZ</b> segura'], ['<b>E</b> na porta', '<b>PORTA</b> abre e fecha'], ['a <b>LANTERNA</b>', '<b>LUZ</b>'], ['Clique numa', 'Toque numa']]) h = h.replace(a, b); if (h) d.innerHTML = h; d.classList.toggle('on', !!h); this.dicaT = h ? dur : 0; }
  // Até duas legendas ao mesmo tempo. pri 0 (donate) nunca tira um aviso de bicho da tela.
  legenda(t, pos = null, dur = 2.6, pri = 1) { if (!t || !this.sv.legendas) this.legs = []; else { this.legs = this.legs.filter((l) => l.t !== t); this.legs.push({ t, pos, T: dur, pri }); if (this.legs.length > 2) { const i = this.legs.findIndex((l) => l.pri === 0); this.legs.splice(Math.max(0, i), 1); } } this._seta(); }
  _seta() {
    const n = this.legs.map((l) => [l.pos ? Math.round((difAng(Math.atan2(l.pos[0], -l.pos[2]), this.noPc ? 0 : this.yaw) / Math.PI) * 180) : null, l.t]), k = n.join('|'); if (k === this._legA) return; this._legA = k; const q = $('#leg'); q.classList.toggle('on', n.length > 0); if (!n.length) return;
    q.replaceChildren(...n.map(([g, t]) => { const p = document.createElement('p'), s = document.createElement('span'); if (g !== null) { const i = document.createElement('i'); i.textContent = '↑'; i.style.transform = `rotate(${g}deg)`; p.append(i); } s.textContent = '[ ' + t + ' ]'; p.append(s); return p; }));
  }

  // ---------- controles ----------
  soltarMouse() { if (document.pointerLockElement) { this.soltei = true; document.exitPointerLock(); } }
  // Logo depois de um Esc o navegador recusa prender o mouse por cerca de 1 s: tenta mais uma vez
  travarMouse(dnv = false) { if (this.toque) return; const c = $('#tela'); try { const r = c.requestPointerLock?.({ unadjustedMovement: false }); r?.catch?.(() => { this.semTrava = true; clearTimeout(this._tr); if (!dnv) this._tr = setTimeout(() => { if (this.estado === 'jogando' && !document.pointerLockElement) this.travarMouse(true); }, 1400); }); } catch { this.semTrava = true; } }
  _entradas() {
    const jog = () => this.estado === 'jogando';
    document.addEventListener('mousemove', (ev) => { if (!jog() || this.toque) return; if (this.semTrava && !document.pointerLockElement) { this.mx = ev.clientX / innerWidth; this.my = ev.clientY / innerHeight; } this.mover(ev.movementX, ev.movementY, ev); });
    document.addEventListener('mousedown', (ev) => { if (!jog() || this.toque || ev.target.closest?.('.tela.on')) return; if (!document.pointerLockElement && (!this.semTrava || this.jaTravou)) this.travarMouse(); this.mexeu += 0.4; if (ev.button === 2) this.noPc ? this.sairPc() : this.entrarPc(); else if (ev.button === 0) this.clique(); });
    document.addEventListener('mouseup', (ev) => { if (ev.button === 0) this.lanterna(false); }); document.addEventListener('contextmenu', (ev) => ev.preventDefault());
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { this.semTrava = false; this.jaTravou = true; if (!jog()) this.soltarMouse(); } else if (this.soltei) { this.soltei = false; if (jog()) this.travarMouse(); } else if (jog() && this.jaTravou) this.pausar(); });
    document.addEventListener('pointerlockerror', () => { this.semTrava = true; });
    document.addEventListener('keydown', (ev) => {
      const k = ev.code; if (this.estado === 'pausa' && k === 'KeyP' && !ev.repeat && $('#t-pausa.on')) { this.voltar(); return; } if (!jog()) return; if (['Space', 'KeyF', 'KeyE', 'KeyQ', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Tab', 'KeyS', 'KeyW'].includes(k)) ev.preventDefault(); if (ev.repeat) return; if (k === 'Escape' || k === 'KeyP') { this.pausar(); return; } this.mexeu += 0.5;
      if (k === 'Space') this.fecharOlhos(true); else if (k === 'KeyF') this.lanterna(true, 'f'); else if (k === 'KeyE') this.usar(); else if (k === 'KeyQ' || k === 'Tab') this.noPc ? this.sairPc() : this.entrarPc(); else if (GIRO[k]) { this.teclas.push(k); this.gira = GIRO[k]; } else if (/^Digit[1-4]$/.test(k) && this.noPc) { this.pc.abrir(+k[5] - 1); this.tocar('mouse', { bus: 'ui' }); }
    });
    document.addEventListener('keyup', (ev) => { const k = ev.code; if (k === 'Space') this.fecharOlhos(false); if (k === 'KeyF') this.lanterna(false, 'f'); if (GIRO[k]) { this.teclas = this.teclas.filter((q) => q !== k); this.gira = GIRO[this.teclas.at(-1)] || 0; } });
    addEventListener('blur', () => { this.olhos = false; this.apagarLuz(); this.teclas = []; this.gira = 0; if (!DEBUG) this.pausar(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !DEBUG) this.pausar(); });
    this._toque(); this._escrita();
  }
  _toque() {
    let id = null, ux = 0, uy = 0; const jog = () => this.estado === 'jogando'; addEventListener('touchstart', () => { if (!this.toque) { this.toque = true; document.body.classList.add('toque'); } }, { passive: true, capture: true });
    const t = $('#tela'); t.addEventListener('touchstart', (e) => { if (!jog()) return; const q = e.changedTouches[0]; id = q.identifier; ux = q.clientX; uy = q.clientY; if (this.noPc) { const r = this.telaPx(); if (r) { this.pc.cur = [clamp((ux - r[0]) / r[2]), clamp((uy - r[1]) / r[3])]; this.clique(); } } e.preventDefault(); }, { passive: false });
    t.addEventListener('touchend', () => this._foco()); $('#b-banir').addEventListener('pointerdown', (e) => { e.preventDefault(); this.mexeu += 0.4; if (jog() && this.pc.mal) this.pc.baniu = true; });
    t.addEventListener('touchmove', (e) => { for (const q of e.changedTouches) if (q.identifier === id && jog()) { this.mover((q.clientX - ux) * 1.9, (q.clientY - uy) * 1.9); ux = q.clientX; uy = q.clientY; } e.preventDefault(); }, { passive: false });
    const b = (s, on, off) => { const el = $(s); el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.mexeu += 0.4; if (jog()) on(); }); if (off) for (const x of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(x, off); };
    b('#b-luz', () => this.lanterna(true), () => this.lanterna(false)); b('#b-olho', () => this.fecharOlhos(true), () => this.fecharOlhos(false)); b('#b-porta', () => { if (this.olhaGaveta() || this.olhaPorta()) this.usar(); else this.dica('Vire para a <b>porta</b> primeiro: ela fica atrás de você, à direita.', 2.5); }); b('#b-pc', () => (this.noPc ? this.sairPc() : this.entrarPc())); b('#b-pausa', () => this.pausar());
  }
  telaPx() { const v = this.m.cam, d = v.position.z - TELA.c[2]; if (d < 0.05) return null; const h = innerHeight / (2 * d * Math.tan((v.fov * Math.PI) / 360)), W = TELA.w * h, H = TELA.h * h; return [innerWidth / 2 - W / 2, innerHeight / 2 - H / 2, W, H]; }
  mover(dx, dy) { if (!dx && !dy) return; this.mexeu += (Math.abs(dx) + Math.abs(dy)) / 120; if (this.noPc) { const r = this.telaPx(); if (this.semTrava && !document.pointerLockElement && !this.toque && r) this.pc.cur = [clamp((this.mx * innerWidth - r[0]) / r[2]), clamp((this.my * innerHeight - r[1]) / r[3])]; else if (r) this.pc.cur = [clamp(this.pc.cur[0] + (dx / r[2]) * this.sv.sens), clamp(this.pc.cur[1] + (dy / r[3]) * this.sv.sens)]; } else { this.yaw += dx * 0.0021 * this.sv.sens; this.pitch = clamp(this.pitch - dy * 0.0019 * this.sv.sens, -0.95, 1.0); } }
  clique() { if (this.noPc) { if (this.pc.clicar()) this.tocar('mouse', { bus: 'ui' }); if (!this.toque) setTimeout(() => this._foco()); } else this.lanterna(true); }
  apagarLuz() { this.fontes.clear(); this.lant = false; }
  lanterna(on, fonte = 'mouse') { if (on && (this.noPc || !this.p?.energia || this.estado !== 'jogando')) return; if (on) this.fontes.add(fonte); else this.fontes.delete(fonte); on = this.fontes.size > 0; if (this.lant !== on) this.tocar('clique', { bus: 'ui', vol: 0.7 }); this.lant = on; }
  fecharOlhos(on) { this.olhos = on; this.som.olhos(on ? 1 : 0); }
  foco() { // um só lugar decide o que o E faz, e a mira mostra o mesmo
    if (this.noPc) return null; const pt = this.olhaPorta(); if (pt && this.p?.bichos.entregador.fase !== 'longe') return 'porta'; if (this.olhaGaveta()) return 'gaveta'; if (this.olhaNeon()) return 'neon'; return pt ? 'porta' : this.olhaPc() ? 'pc' : null;
  }
  usar() { const f = this.foco(); if (f === 'gaveta') this.gavetaBotao = true; else if (f === 'neon') this.mexeNeon(); else if (f === 'porta') this.portaBotao = true; else if (f === 'pc') this.entrarPc(); }
  olhaPorta() { return olhandoPorta({ modo: this.noPc ? 'pc' : 'quarto', yaw: this.yaw, pitch: this.pitch }); }
  olhaPc() { return !this.noPc && anguloAte(this.yaw, this.pitch, MON) < 0.4; }

  // ---------- quadro ----------
  quadro(agora) {
    requestAnimationFrame((t) => this.quadro(t)); const ms = agora - this.ult; if (ms <= 0) return; this.ult = agora; if (this.manual) return; this.fl.quadro(ms); this.avancar(ms);
  }
  avancar(ms) { const dt = Math.min(ms / 1000, 0.05); this.tt += dt;
    if (this.estado === 'pausa') { this.m.desenhar(0, { mostraLives: false }); return; }
    if (this.estado === 'jogando') this.jogar(dt); else if (this.estado === 'susto') { this.susto.t += dt; if (this.susto.t > 1.45) this._telaMorte(); }
    this.vista(dt); this.luzes(dt); const p = this.p; this.el.atualizar(dt, this.estado === 'jogando' || (this.estado === 'susto') ? p : null, this.estado === 'menu' || this.estado === 'aviso' ? 0 : this.yaw, this.m.cam.position); if (this.estado === 'menu' || this.estado === 'aviso') this._cenaMenu(dt);
    if (p && !p.energia && this.apagaoVisto && this.estado === 'jogando') this.el.naPorta(this.tt);
    const lag = p?.bichos.lag.local === LOCAL.QUARTO ? 1 : 0; this.pc.atualizar(dt, { noPc: this.noPc && this.pcK > 0.8, partida: p, horaTxt: p ? this.horaTxt(p.t) : '00:00', lag, reduz: this.sv.flashes });
    this.m.desenhar(dt, { aberta: this.pc.aberta, mostraLives: this.pc.u.uLigada.value > 0.1 && this.estado !== 'susto', noPc: this.noPc }); this._hud(dt);
  }
  jogar(dt) {
    const p = this.p, e = this.e; this.noiteT += dt; for (let i = this.cenas.length - 1; i >= 0; i--) if (this.cenas[i][0] <= this.noiteT) { const f = this.cenas[i][1]; this.cenas.splice(i, 1); f(); if (this.estado !== 'jogando') return; }
    if (this.gira && !this.noPc) { this.yaw += this.gira * dt * 2.5; this.mexeu += dt * 2; } if (this.semTrava && !document.pointerLockElement && !this.toque && !this.noPc && p.exclusivo !== 'lag' && this.mx !== undefined) { const b = this.mx < 0.13 ? (this.mx - 0.13) / 0.13 : this.mx > 0.87 ? (this.mx - 0.87) / 0.13 : 0; this.yaw += b * dt * 2.4; }
    e.modo = this.noPc ? 'pc' : 'quarto'; e.live = this.noPc ? this.pc.aberta : -1; e.yaw = this.noPc ? 0 : this.yaw; e.pitch = this.noPc ? 0 : this.pitch; e.lanterna = this.lant; e.olhos = this.olhos; e.mexeu = this.mexeu; e.porta = this.portaBotao; e.gaveta = this.gavetaBotao; e.banir = this.pc.baniu; this.mexeu = 0; this.portaBotao = this.gavetaBotao = this.pc.baniu = false;
    if (this.invencivel) { p.bichos.lag.visto = 0; p.bichos.moderadora.visto = 0; } p.passo(dt, e); if (p.fim) return;
    this._lives(this.noPc ? this.pc.aberta : -1); this._sons(dt); this._chat(dt);
  }
  _sons(dt) {
    const p = this.p, b = p.bichos, l = this.loops, en = b.entregador; if (en.fase === 'andando') { const k = en.t / en.dur, n = Math.floor(k * 13); if (n !== this.passoN) { this.passoN = n; const x = lerp(-6.4, 1.18, Math.min(1, k * 1.06)); this.tocar('bota' + (n & 3), { pos: [x, 0.1, lerp(CORR, 3.86, clamp((k - 0.9) * 10))], corredor: true, vol: lerp(0.95, 1.3, k), rate: 0.96 + R() * 0.08 }); if (n % 3 === 1) this.tocar('sacola' + (n & 1), { pos: [x, 0.8, CORR], corredor: true, vol: 0.5 }); if (k > 0.6) this.tremor = Math.max(this.tremor, 0.07 * k); } }
    if (b.moderadora.local === LOCAL.QUARTO && this.el.modAng) { const [x, z] = this.el.modAng; l.canto?.pos(x, 1.5, z); l.unhas?.pos(x * 0.6, 1.3, z * 0.6); l.pano?.pos(x, 0.2, z); }
    if (en.fase === 'andando') l.cap?.pos(lerp(-6.4, 1.18, Math.min(1, (en.t / en.dur) * 1.06)), 1.65, CORR); if (b.lurker.local === LOCAL.QUARTO && (this.tDentes -= dt) <= 0) { this.tDentes = 3.2 + R() * 3; this.tocar('dentes', { pos: this.lp, vol: 0.9 }); }
    if (b.lurker.local === LOCAL.QUARTO) { l.resp?.rate(1 + clamp(b.lurker.t / b.lurker.dur) * 0.45); }
    const per = Math.max(en.fase === 'andando' ? en.t / en.dur : en.fase === 'batendo' ? 0.8 : 0, b.lurker.local === 3 ? 0.35 + (b.lurker.t / b.lurker.dur) * 0.6 : 0, p.exclusivo ? 0.8 : 0); l.ten?.vol(per * 0.42, 0.6);
    this.tCasa = (this.tCasa ?? 14) - dt; if (this.tCasa <= 0) { this.tCasa = lerp(13, 6, clamp((this.noite + p.hora / 6) / 5)) + R() * 8; if (per < 0.3) { const [n, pos, vol] = [['rangido0', [-5, 1.2, CORR], 0.9], ['rangido2', [1.7, 1.2, 1.2], 0.6], ['passosTeto', [R() * 3 - 1.5, 2.7, R() * 3], 0.9], ['passosTeto', [R() * 3 - 1.5, 2.7, 2.5], 0.8], ['batidaJanela', [-2.3, 1.5, 0.3], 0.8], ['arranha', [2.3, 1.2, 0.2], 0.7], ['quedaLonge', [-4.5, 0.4, 2], 0.8], ['estalo', [-1.9, 2.3, 2.4], 0.5], ['estalo', [2, 0.1, 1.8], 0.45], ['cano', [2.3, 2.2, -1.2], 0.6], ['vento', [-2.3, 1.5, 0.3], 0.8], ['elevador', [-4.5, 1, 6], 0.7]][(R() * 12) | 0]; this.tocar(n, { pos, vol }); } } // a casa também faz barulho
    const hr = clamp((p.hora + (p.t % HORA_SEG) / HORA_SEG) / 5); l.t1?.vol((0.12 + hr * 0.5) * (1 - per * 0.3), 2); this._segredos(dt); l.t2?.vol(p.extra ? 0.8 : clamp(hr * 1.6 - 0.7) * 0.5 + per * 0.22, 1.5); this._medo(dt, per);
    this.tCor = (this.tCor || 0) - dt; if (per > 0.45 && this.tCor <= 0) { this.tCor = lerp(1.05, 0.62, per); this.tocar('coracao', { bus: 'ui', vol: 0.35 * per + 0.1 }); }
    if (p.energia && p.bateria <= 20) { this.tBipe -= dt; if (this.tBipe <= 0) { this.tBipe = lerp(1.0, 2.3, p.bateria / 20); this.tocar('bipe', { pos: [0.6, 0.9, -0.9], vol: 0.7 }); { this.queda = Math.max(this.queda, lerp(1, 0.72, p.bateria / 20)); this.tocar('zumbido', { pos: [0, 2.5, 1], vol: 0.35 }); } } }
  }
  // O Zetti lê em voz alta a mesma mensagem que acabou de aparecer no chat. Voz dele, tirada das lives.
  corte(i) {
    const c = F.CORTES[i], m = F.daPessoa(c); this.pc.diz(m); this.tCorte = 24 + R() * 22;
    this.em(1, () => { if (!this.calmo() || !this.p.energia) return; m.lida = true; this.pc.sujoChat = true; this.vozZ = this.tocar('corte' + i, { bus: 'ui', vol: 0.85 }); this.legenda('você lê: “' + c.t + '”', null, c.r ? c.rd + 0.3 : c.d + 0.5, 0);
      if (c.r) this.em(c.rd, () => { if (!this.vozZ?.vivo) return; this.legenda('você responde: “' + c.r + '”', null, c.d - c.rd + 1.2, 0); this.em(c.d - c.rd + 0.3, () => { if (this.calmo()) this.pc.diz(F.risada()); }); }); // o chat ri da resposta
      this.em(c.d + 0.4, () => { m.lida = false; this.pc.sujoChat = true; }); });
  }
  calmo() { return !!this.p && !this.p.exclusivo && IDS.every((i) => this.p.bichos[i].local !== LOCAL.QUARTO) && this.p.bichos.entregador.fase === 'longe'; } // nunca por cima de um barulho que decide a partida
  _le(i) {
    if (!this.noPc && this.p?.energia) this.leDepois = [i, this.noiteT + 15]; // longe do PC ninguém lê o chat: fica para quando voltar
    else if (this.calmo() && this.p.energia && !(this.pc.alDur > 0) && !this.vozZ?.vivo) this.corte(i); else this.lidos = this.lidos.filter((x) => x !== i);
  }
  momento(q, atraso = 0) { // trecho que combina com o que acabou de acontecer; sem repetir na mesma noite
    if (!this.sv.voz) return false; const v = F.CORTES.map((c, i) => i).filter((i) => F.CORTES[i].q === q && !this.lidos.includes(i)); if (!v.length) return false;
    const i = v[(R() * v.length) | 0]; this.lidos.push(i);
    this.em(atraso, () => this._le(i)); return true;
  }
  _chat(dt) {
    if ((this.tCorte -= dt) <= 0) { this.tCorte = 5; if (this.noPc && !this.momento()) { if (!F.CORTES.some((c, i) => !c.q && !this.lidos.includes(i))) this.lidos = this.lidos.filter((i) => F.CORTES[i].q); } }
    this.tChat -= dt; if (this.tChat <= 0) { this.tChat = 0.7 + R() * 2; if (!this.p.exclusivo) this.pc.diz(F.falaComum(this.pc.aberta >= 0 && R() < 0.6 ? this.pc.aberta : -1)); }
    this.tBicho -= dt; if (this.tBicho <= 0) { this.tBicho = 3 + R() * 4; const v = IDS.filter((i) => { const b = this.p.bichos[i]; return b.local >= 0 && !(i === 'moderadora' && b.local === 3) && !(i === 'lag' && b.local === 3); }); if (v.length) { const i = v[(R() * v.length) | 0]; this.pc.diz(F.falaBicho(i, this.p.bichos[i].local)); } }
  }
  vista(dt) {
    const cam = this.m.cam, menu = this.estado === 'menu' || this.estado === 'aviso', t = this.tt, uF = this.m.uF; cam.layers.disable(1);
    const alvo = this.noPc ? 1 : 0; this.pcK += clamp(alvo - this.pcK, -dt * 4.4, dt * 4.4); const k = suave(this.pcK), asp = cam.aspect, meia = Math.tan((25 * Math.PI) / 180), dTela = Math.max(TELA.h * 0.5 * 1.07 / meia, (TELA.w * 0.5 * 1.04) / (meia * asp));
    if (this.noPc && !this.susto) { this.yaw *= Math.max(0, 1 - dt * 9); this.pitch *= Math.max(0, 1 - dt * 9); } let yaw = this.yaw, pitch = this.pitch; if (this.susto) { const q = suave(clamp(this.susto.t / 0.17)); yaw = this.yaw = lerp(this.susto.de, this.susto.para, q); this.pitch = pitch = this.pitch * (1 - q) + 0.02 * q; }
    this.tremor = Math.max(0, this.tremor - dt * (this.susto ? 0.5 : 1.8)); const tr = this.tremor * (this.sv.flashes ? 0.4 : 1), fr = this.congela ? 0 : 1, res = S(t * 1.1) * 0.0035 * fr;
    if (menu) { cam.layers.enable(1); cam.position.set(1.12 + S(t * 0.13) * 0.12, 1.52 + S(t * 0.17) * 0.04, 2.35 + S(t * 0.09) * 0.1); cam.fov = asp < 1 ? 74 : 52; cam.rotation.set(-0.1, 0.4 + S(t * 0.11) * 0.05, 0, 'YXZ'); cam.updateProjectionMatrix(); }
    else { const yy = this.noPc ? lerp(yaw, 0, k) : yaw, pp = this.noPc ? lerp(pitch, 0, k) : pitch * (1 - k); cam.position.set(CABECA[0], lerp(CABECA[1] + res, TELA.c[1], k), lerp(CABECA[2], TELA.c[2] + dTela, k)); cam.fov = lerp(asp < 1 ? 78 : 62, 50, k); cam.rotation.set(pp + S(t * 47) * 0.012 * tr, -yy + S(t * 53) * 0.014 * tr, S(t * 39) * 0.016 * tr + S(t * 0.6) * 0.002 * fr, 'YXZ'); cam.updateProjectionMatrix(); }
    this.olhosK += clamp((this.olhos ? 1 : 0) - this.olhosK, -dt * 6, dt * 7.5); uF.uOlhos.value = this.olhosK; const pf = this.p?.portaFechada ? 1 : 0; this.portaK += clamp(pf - this.portaK, -dt * 2.2, dt * 6.5); this.gavetaT -= dt; this.gavetaK += clamp((this.gavetaT > 0 ? 1 : 0) - this.gavetaK, -dt * 2.5, dt * 5); if (this.m.gaveta) this.m.gaveta.position.z = 2.846 - 0.24 * suave(this.gavetaK); this.balancaPorta = Math.max(0, this.balancaPorta - dt * 0.4); const bat = this.p?.bichos.entregador.fase === 'batendo' ? S(t * 90) * 0.012 * this.tremor : 0; this.m.porta.rotation.y = lerp(PORTA.aberta, PORTA.fechada, suave(this.portaK)) - Math.abs(bat) - (this.p?.bichos.entregador.forcando > 0 ? 0.09 + Math.abs(S(t * 31)) * 0.07 : 0); this.m.helice.rotation.z -= dt * 21 * (this.p && !this.p.energia ? Math.max(0, 1 - this.p.apagao.t * 0.4) : 1);
    // lanterna na mão, com um leve atraso
    const on = this.lant && this.estado === 'jogando', mao = !menu && !this.noPc && this.estado === 'jogando' && this.p?.energia; this.lantK += clamp((on ? 1 : 0.0) - this.lantK, -dt * 5, dt * 9); this.lantYaw += difAng(yaw, this.lantYaw) * Math.min(1, dt * 17); this.lantPitch += (pitch - this.lantPitch) * Math.min(1, dt * 17);
    const ly = this.lantYaw, lp = this.lantPitch, L = this.m.lanterna; L.visible = mao && this.pcK < 0.5; const u = this.m.u, cx = S(ly), cz = -C(ly), rx = C(ly), rz = S(ly), sobe = lerp(-0.34, -0.185, suave(this.lantK)), cp = C(lp), sp = S(lp), fre = 0.4, lado = 0.21;
    const o = [cam.position.x + cx * cp * fre + rx * lado - cx * sp * sobe, cam.position.y + sp * fre + cp * sobe, cam.position.z + cz * cp * fre + rz * lado - cz * sp * sobe]; const a = [cam.position.x + S(yaw) * C(pitch) * 3 - o[0], cam.position.y + S(pitch) * 3 - o[1], cam.position.z - C(yaw) * C(pitch) * 3 - o[2]], q = Math.hypot(...a); L.position.set(...o); L.lookAt(o[0] - a[0], o[1] - a[1], o[2] - a[2]);
    let w = 0; if (on) { w = 5.6; if (this.p.bateria < 20 && S(t * 31) * S(t * 7.3) > 0.72) w *= 0.35; if (this.p.bichos.lag.local === 3 && R() < 0.3) w *= 0.2; } u.uFl.value.set(o[0] + (a[0] / q) * 0.13, o[1] + (a[1] / q) * 0.13, o[2] + (a[2] / q) * 0.13, w); u.uFd.value.set(a[0] / q, a[1] / q, a[2] / q);
    if (this.susto) { u.uFl.value.set(cam.position.x + rx * 0.16, cam.position.y - 0.13, cam.position.z + rz * 0.16, 1.15 + 0.35 * S(t * 60) * (this.sv.flashes ? 0 : 1)); u.uFd.value.set(S(yaw), 0.05, -C(yaw)).normalize(); }
    const fx = this.m.feixe; fx.visible = w > 0; if (fx.visible) { fx.position.copy(u.uFl.value); fx.lookAt(o[0] - a[0] * 2, o[1] - a[1] * 2, o[2] - a[2] * 2); this.m.uFx.uI.value = w * 0.011; }
    this.som.ouvinte(this.noPc ? 0 : yaw, this.noPc ? 0 : pitch, { x: 0, y: CABECA[1], z: 0 });
    // efeitos de lente
    const lag = this.p?.bichos.lag, noQ = lag?.local === 3 && this.estado === 'jogando'; this.congela = noQ ? 1 : 0; uF.uCongela.value = noQ ? (lag.fase === 'aviso' ? 1 : 0.35) + lag.visto * 1.6 : 0; const mod = this.p?.bichos.moderadora, lur = this.p?.bichos.lurker, perigo = this.estado !== 'jogando' ? 0 : Math.max(mod?.visto || 0, noQ ? lag.visto : 0, lur?.local === 3 ? Math.max(0, lur.t / lur.dur - 0.55) * 1.6 : 0);
    uF.uVerm.value += (perigo * 0.8 - uF.uVerm.value) * Math.min(1, dt * 6); const st = this.susto ? clamp((this.susto.t - 1.15) / 0.3) : this.estado === 'fim' && !this.amanhece ? 0.55 : 0; uF.uEstatica.value = st * (this.sv.flashes ? 0.6 : 1); uF.uAb.value = 0.006 + this.tremor * 0.02 + perigo * 0.02; uF.uVin.value = 1 + perigo * 0.5 + (this.susto ? 0.2 : 0);
    uF.uExp.value = this.estado === 'fim' && !this.amanhece ? 0.25 : 1.15;
  }
  luzes(dt) {
    const p = this.p, t = this.tt; this.queda = Math.max(0, this.queda - dt * 1.5); let casa = 1 - (S(t * 9.1) * S(t * 2.3) > 0.93 ? 0.06 : 0); if (this.queda > 0) casa *= 1 - this.queda * (this.sv.flashes ? 0.35 : 0.9) * (S(t * 43) * S(t * 29) > -0.15 ? 1 : 0.15); let pc = 1, led = 1, cor = casa, al = 0, lua = 1;
    if (p && !p.energia) { const a = p.apagao.t; casa = cor = led = a < 0.5 ? (S(a * 70) > 0.4 ? 0.7 : 0) : 0; pc = 0; lua = 1.5; } else if (p) { if (p.bateria <= 20 && Math.floor(t * 2.4) % 2 === 0) al = 0.55; if (p.exclusivo === 'moderadora') { casa *= 0.45; cor *= 0.4; led *= 0.5; } if (p.exclusivo === 'lag') { const q = Math.floor(t * 7) % 5 === 0 ? 0.3 : 1; casa *= q; pc *= q; } }
    if (this.amanhece && this.estado === 'fim') { this.yaw += difAng(-1.42, this.yaw) * Math.min(1, dt * 1.1); this.pitch *= 1 - Math.min(1, dt * 2); this.amanhece = Math.min(1, this.amanhece + dt * 0.25); lua = 1 + this.amanhece * 9; pc = 1 - this.amanhece * 0.5; } if (this.estado !== 'fim') this.amanhece = 0;
    if (this.pc.cheiaT > 0 && this.pc.cheiaN !== 'azul') pc *= 0.5; this.pc.u.uLigada.value += ((p && !p.energia ? 0 : 1) - this.pc.u.uLigada.value) * Math.min(1, dt * 14); this.m.iluminar({ casa, pc, led, lua, corredor: cor, alerta: al, porta: suave(this.portaK), corPc: this.pc.cheiaT > 0 && this.pc.cheiaN === 'azul' ? [0.15, 0.3, 1.1] : null });
  }
  _cenaMenu(dt) { this.menuT -= dt; if (this.menuT <= 0) { this.menuBicho = this.menuBicho ? null : ['entregador', 'moderadora', 'lag', 'lurker'][(R() * 4) | 0]; this.menuT = this.menuBicho ? 3.5 + R() * 3 : 2.5 + R() * 3; this.queda = 1; } const q = this.menuBicho; if (q === 'lurker') this.el.exibir(q, -1.5, 0.82, 0.9, 2.4); else if (q === 'moderadora') this.el.exibir(q, -1.05, -0.35, 0.35, 2.6); else if (q) this.el.exibir(q, -0.95, 0, 0.5, 2.5); }
  _hud(dt) {
    if (this.dicaT > 0 && (this.dicaT -= dt) <= 0) { const q = this.filaDica.shift(); this.licaoAt = null; this.dica(''); if (q) { this.dica(...q); this.licaoAt = q; } } if (this.legs.length) { for (const l of this.legs) l.T -= dt; this.legs = this.legs.filter((l) => l.T > 0); this._seta(); } if (this.p && (this.pubT = (this.pubT || 0) - dt) <= 0) { this.pubT = 0.2; const q = Math.round(this.pc.vendo).toLocaleString('pt-BR'); if (q !== this._pub) { this._pub = q; $('#pub span').textContent = q; } $('#pub').classList.toggle('baixo', this.p.publico < 0.45); const mt = this.p.subs + '/' + this.p.meta; if (mt !== this._mt) { this._mt = mt; $('#meta span').textContent = mt; $('#meta').classList.toggle('ok', this.p.subs >= this.p.meta); } const q2 = this.pc.ped; if (!!q2 !== this._pd) { this._pd = !!q2; $('#ped').classList.toggle('on', this._pd); } if (q2) { if (q2.txt !== this._pt) { this._pt = q2.txt; $('#ped b').textContent = q2.txt; } $('#ped .feito').classList.toggle('on', q2.f > 0); $('#ped .feito u').style.transform = `scaleX(${clamp(q2.f).toFixed(2)})`; $('#ped u').style.transform = `scaleX(${clamp(1 - q2.k).toFixed(2)})`; $('#ped').classList.toggle('ur', q2.k > 0.65); } if (!(this.p.bichos.entregador.forcando > 0)) $('#segura').classList.remove('on'); if (this.toque) $('#b-banir').classList.toggle('on', !!this.pc.mal); }
    if (this.estado === 'jogando') { const lk = this.p.bichos.lurker, cara = lk.fase === 'sala' && anguloAte(this.yaw, this.pitch, ESCONDERIJOS[lk.esc].pos) < 0.3, w = cara || this.el.vt ? '' : this.p.bichos.entregador.forcando > 0 && this.foco() === 'porta' ? `<b>${this.toque ? 'PORTA' : 'E'}</b> SEGURAR` : this.foco() === 'gaveta' && this.p.energia ? `<b>${this.toque ? 'PORTA' : 'E'}</b> abrir a gaveta` : this.olhaPorta() && this.p.energia ? `<b>${this.toque ? 'PORTA' : 'E'}</b> ${this.p.portaFechada ? 'abrir' : 'fechar'} a porta` : this.olhaPc() && this.p.energia ? `<b>${this.toque ? 'PC' : 'Q'}</b> entrar no PC` : ''; if (w !== this._mira) { this._mira = w; $('#mira span').innerHTML = w; $('#mira').classList.toggle('tem', !!w); } $('#mira').classList.toggle('on', !this.noPc && !this.olhos); } else if (this._mira !== null) { this._mira = null; $('#mira').classList.remove('on'); $('#leg').classList.remove('on'); }
    if (this._hudPc !== this.noPc) { this._hudPc = this.noPc; $('#hud').classList.toggle('pc', this.noPc); } this._hudT = (this._hudT || 0) - dt; if (this._hudT > 0) return; this._hudT = 0.25; if (this.p) { $('#hora').textContent = this.horaTxt(this.p.t); const b = Math.ceil(this.p.bateria), h = $('#bat'); h.querySelector('i').style.width = b + '%'; h.querySelector('span').textContent = b + '%'; h.classList.toggle('baixa', b <= 20); h.classList.toggle('carga', this.p.gasto < 0 && b < 100); } $('#fps').textContent = this.sv.fps ? `${Math.round(this.fl.fps)} fps · ${Math.round(this.m.escala * 100)}%` : '';
  }

  // ---------- menus ----------
  _pintarMenu() { const n = this.sv.noite; $('#bt-cont').hidden = n === 0; $('#bt-cont').textContent = n >= NOITES.length ? 'REPETIR NOITE 6' : `CONTINUAR · ${NOITES[n].nome}`; $('#noites').innerHTML = ''; NOITES.forEach((q, i) => { const b = document.createElement('button'); b.className = 'noite'; b.disabled = i > n; b.innerHTML = `<b>${i + 1}</b><span></span>`; b.querySelector('span').textContent = i > n ? 'bloqueada' : q.sub; b.onclick = () => this.comecar(i); $('#noites').append(b); }); $('#pers-333').hidden = !this.sv.segredo; $('#bt-pers').disabled = n < 5 && !this.sv.segredo; $('#bt-pers').title = n < 5 && !this.sv.segredo ? 'Vença a noite 5 para liberar' : ''; }
  _menus() {
    const ir = (b, f) => { $(b).onclick = () => { if (this.estado !== 'pausa') { this.som.ligar(); this.tocar('mouse', { bus: 'ui' }); } f(); }; }; ir('#bt-entrar', () => this.menu()); ir('#bt-nova', () => this.comecar(0)); ir('#bt-cont', () => this.comecar(Math.min(this.sv.noite, NOITES.length - 1))); ir('#bt-noites', () => this.tela('noites')); ir('#bt-como', () => this.tela('como')); ir('#bt-op', () => { this._op = 'menu'; this.tela('opcoes'); }); ir('#bt-pers', () => this.tela('pers')); ir('#p-volta', () => this.voltar()); ir('#p-op', () => { this._op = 'pausa'; this.tela('opcoes'); }); ir('#p-menu', () => { if (!this._sair) { this._sair = true; $('#p-menu').textContent = 'Perder esta noite e sair?'; return; } this.som.pausar(false); this.menu(); }); ir('#m-de', () => this.comecar(this.noite, this.niveis)); ir('#m-menu', () => this.menu()); ir('#v-prox', () => this.comecar(this.noite + 1)); ir('#v-menu', () => this.menu());
    for (const b of document.querySelectorAll('[data-volta]')) b.onclick = () => { this.salvar(); this.tela(this._op === 'pausa' && this.estado === 'pausa' ? 'pausa' : 'menu'); };
    const sv = this.sv, lig = (id, k, f) => { const el = $(id); if (el.type === 'checkbox') el.checked = sv[k]; else el.value = sv[k]; el.oninput = () => { sv[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; f?.(sv[k]); this.salvar(); }; }; lig('#o-vol', 'vol', (v) => this.som.volume(v)); lig('#o-sens', 'sens'); lig('#o-qual', 'qual', (v) => { this.m.qualidade(v); this.m.escala = 1; }); lig('#o-fla', 'flashes'); lig('#o-leg', 'legendas'); lig('#o-mus', 'mus', (v) => this.som.ligarMusica(v)); lig('#o-voz', 'voz', () => {}); lig('#o-fps', 'fps');
    for (const id of IDS) { const l = document.createElement('label'); l.innerHTML = `<span>${BICHOS[id].nome}</span><input type="range" min="0" max="20" step="1"><output></output>`; const i = l.querySelector('input'), o = l.querySelector('output'); i.value = sv.niveis[id]; o.textContent = i.value; i.oninput = () => { sv.niveis[id] = +i.value; o.textContent = i.value; this.salvar(); }; $('#pers-l').append(l); const c = document.createElement('div'); c.className = 'carta'; c.innerHTML = '<h3></h3><b></b><p></p>'; c.querySelector('h3').textContent = BICHOS[id].nome; c.querySelector('b').textContent = BICHOS[id].regra; c.querySelector('p').textContent = BICHOS[id].dica; $('#cartas').append(c); } ir('#pers-ir', () => this.comecar(4, { ...sv.niveis })); ir('#pers-333', () => this.comecar(5, Object.fromEntries(IDS.map((id) => [id, 20]))));
  }
}
const jogo = new Jogo(); if (DEBUG) window.__jogo = jogo;
jogo.iniciar().catch((e) => { console.error(e); $('#carga').textContent = 'Não deu para abrir o jogo: ' + (e?.message || e) + '. Tente atualizar o navegador e a placa de vídeo (precisa de WebGL 2).'; });
