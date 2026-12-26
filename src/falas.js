// Chat e donates. Os nomes daqui são inventados (sorteados por partes). As pessoas de verdade ficam em reais.js, só com mensagens que elas mandaram mesmo.
import { LOCAL } from './regras.js';
import { CHAT_REAL, COMUNS, CORTES } from './reais.js';
export { CORTES };
const R = Math.random, um = (a) => a[(R() * a.length) | 0];
const A = ['pudim', 'capiva', 'juquinha', 'zecaneta', 'nandoca', 'tatu', 'farofa', 'pinguim', 'xicara', 'biscoito', 'tamandua', 'soneca', 'pastel', 'gengibre', 'lagartixa', 'cuscuz', 'moranga', 'abajur', 'paçoca', 'ornitorrinco', 'chinelo', 'mingau', 'jabuti', 'tapioca', 'sabugo', 'goiaba', 'trovao', 'vagalume'];
const B = ['_br', 'zin', '_tv', 'zera', '777', '_off', '2k', 'gamer', '_x', 'da_noite', '_real', '404', 'zao', '__', '_sem_sono', '99', '_insone', '3am'];
const CORES = ['#ff6b8a', '#6bd5ff', '#ffd166', '#8aff9e', '#c49bff', '#ff9f5a', '#5affd8', '#ff7ae0', '#a9c4ff', '#e2ff6b'];
const elenco = Array.from({ length: 46 }, () => ({ n: um(A) + um(B), c: um(CORES), s: R() < 0.22 }));
export const alguem = () => um(elenco);
export const daPessoa = (m) => ({ l: 3, q: { n: m.n, c: CORES[[...m.n].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length], s: true }, t: m.t });

const jaFoi = []; // mensagens reais que já apareceram há pouco
export function real(q) { // uma mensagem real que combina com o momento
  const v = CHAT_REAL.filter((m) => m.q === q && !jaFoi.includes(m)); if (!v.length) return null;
  const m = um(v); jaFoi.push(m); if (jaFoi.length > CHAT_REAL.length * 0.4) jaFoi.shift(); return daPessoa(m);
}
// As mensagens mais mandadas do chat dele: quanto mais repetida nas lives, mais aparece aqui (com um freio, senão era só "kkkkk")
const roleta = []; { let s = 0; for (const m of COMUNS) roleta.push((s += m.c ** 0.7)); } let ultima = '';
export function comum() { let i; do { const x = R() * roleta[roleta.length - 1]; i = roleta.findIndex((s) => x < s); } while (COMUNS[i].t.toLowerCase() === ultima); ultima = COMUNS[i].t.toLowerCase(); return daPessoa({ n: um(COMUNS[i].n), t: COMUNS[i].t }); }
const RISOS = COMUNS.filter((m) => /^k{5,}$/i.test(m.t));
export const risada = () => { const m = um(RISOS); return daPessoa({ n: um(m.n), t: m.t }); };
const ouReal = (q, k, f) => (R() < k && real(q)) || f();

export const CANAIS = [
  { nome: 'VovoDo101', titulo: 'crochê e resenha com o vovô (natal atrasado)', tag: 'VOVÔ', cor: '#ffb35a', v: 312, cat: 'Só Na Conversa' },
  { nome: 'mari_do_203', titulo: 'até dormir hihi ♡ !redes', tag: 'MARI', cor: '#ff7ab8', v: 1204, cat: 'Só Na Conversa' },
  { nome: 'CamDoCorredor', titulo: 'câmera do 3º andar 24h (assombrado??)', tag: 'CORREDOR', cor: '#7affb0', v: 87, cat: 'IRL' },
  { nome: '1zetti', titulo: 'mds, só saio às 6h · META: 300 LIVES EM 2027', tag: 'ZETTI', cor: '#b48cff', v: 530, cat: 'Só Na Conversa' },
];

const COMUM = {
  3: ['salve zetti', 'boa noiteee', 'kkkkkkkk', 'joga o que hj?', 'mds zetti vai dormir', 'esse calor ta demais', 'F', 'liga o ventilador ai', 'primeira vez aqui, salve', 'zetti cabelo ta lindinho', 'to no trampo vendo escondido', 'faz a dancinha', 'valorize sua vida', 'cade a live de terror', 'hj vai ate as 6?', 'KKKKKKKKKKK', 'zetti le o chat', 'mds os lurkers...', 'ta quieto demais isso ai', 'bebe agua', 'e a meta de 300 lives', 'tropa do zetti', 'so eu q to com medo?', 'esse quarto ta escuro em', 'uma vez alguem me disse...', 'alguem mais ouviu isso?', 'arruma essa cama pelo amor'],
  1: ['mariii', 'que quarto lindo', 'amei a tiara', 'canta uma pra gente', 'hihi', '♡♡♡', 'mari joga cmg', 'qual shampoo vc usa', 'to com sono mas nao vou dormir'],
  0: ['benção vovô', 'vovô ensina o ponto alto', 'que gato lindo', 'KKKK o vovô é mito', 'feliz natal vovô', 'a arvore ainda ta montada kkk', 'vovô liga o microfone'],
  2: ['nada aconteceu em 3 dias', 'mds que corredor feio', 'apagou a luz?', 'vi um gato', 'essa cam é fake', 'quem mora no 305?', 'alguem limpa esse chao'],
};
const ALERTA = {
  entregador: {
    0: ['VOVÔ QUEM É ESSE NA COZINHA', 'tem um motoboy parado na porta do vovo???', 'vovô vc pediu comida?', 'o cara de capacete nao se mexe'],
    1: ['MARI ATRAS DE VC', 'mari pediu comida? kkkk', 'quem é o cara de capacete', 'ele ta SORRINDO dentro do capacete'],
    2: ['TEM ALGUEM NO CORREDOR', 'o entregador ta indo pro 304', 'zetti FECHA A PORTA', 'ele ta com uma sacola pingando', 'zetti vc pediu alguma coisa??'],
  },
  lurker: {
    1: ['tem um olho ali no escuro??', 'MARI embaixo... tem alguem agachado', 'aquilo é uma pelucia né', 'ta respirando gente'],
    2: ['tem um bicho agachado no corredor', 'vi dois olhos', 'ele ta so assistindo...', 'pega a lanterna zetti'],
  },
  moderadora: {
    0: ['quem é a mulher atras do vovo', 'vovô tem uma moça ai', 'o olho dela é VERDE'],
    1: ['mari tem uma mulher ai', 'nao olha nao olha nao olha', 'ela ta cantando', 'fui banido por perguntar quem é ela'],
  },
  lag: {
    0: ['travou', 'vovô travou kkkk', 'tem um manequim ali??', 'F internet do vovo'],
    1: ['caiu a live?', 'travou tudo', 'o manequim mudou de lugar', 'mari tua net'],
    2: ['cam do corredor bugou', 'ele se mexe qnd trava', 'NAO SE MEXE QND ELE CHEGAR', 'ta carregando a cara dele'],
  },
};
const NO_QUARTO = {
  lurker: ['ZETTI TEM ALGUEM NO SEU QUARTO', 'atras de vc atras de vc', 'a lanterna zetti', 'que barulho é esse', 'NAO É O VENTILADOR'],
  moderadora: ['<mensagem apagada pela moderadora>'],
  lag: ['tra', 'travo', 'travou aq', 'F', 'zetti nao se mex'],
  entregador: ['A PORTA ZETTI A PORTA', 'ta ouvindo isso???', 'FECHA FECHA FECHA', 'ele ta batendo na porta'],
};
const ALIVIO = ['mds que susto', 'KKKKKKKKKKKKK', 'clipa isso', 'CLIPAAAA', 'ele foi embora?', 'quase morri aqui', 'to tremendo', 'zetti é brabo', 'F coração'];
const BAIXA = ['zetti tua luz ta piscando', 'olha a bateria', 'desliga a lanterna', 'vai cair a luz ai', 'apaga tudo um pouco pra recarregar', 'aperta o R zetti'];

export const foraDoAr = new Set(); // lives que caíram: o chat delas também some
export function falaComum(live) { let l = live >= 0 ? live : R() < 0.62 ? 3 : (R() * 3) | 0; if (foraDoAr.has(l)) l = 3; if (l === 3) { const x = R(), m = x < 0.4 ? comum() : x < 0.88 && real(); if (m) return m; } const q = alguem(); return { l, q, t: um(COMUM[l]) }; }
export function falaBicho(id, local) { if (local === LOCAL.QUARTO) return ouReal({ lurker: 'quarto', lag: 'travou' }[id] || '-', 0.45, () => ({ l: 3, q: alguem(), t: um(NO_QUARTO[id]), apagada: id === 'moderadora' })); const x = foraDoAr.has(local) ? null : ALERTA[id]?.[local]; return x ? { l: local, q: alguem(), t: um(x) } : null; }
const PED = {
  janela: ['ilumina a janela rapidao', 'joga a lanterna na janela aí', 'tem alguem na janela?? ilumina'], armario: ['mostra dentro do guarda-roupa', 'lanterna no guarda-roupa, confia', 'o guarda-roupa mexeu, ilumina ele'],
  olhos: ['desafio: 5 segundos de olho fechado', 'fecha o olho e conta ate 5'], porta: ['fecha a porta um pouco, ta me dando agonia', 'desafio: 4 segundos com a porta fechada'],
  costas: ['fica 6 segundos encarando a porta', 'vira de costas pro pc e olha a porta'], live: ['da um raid ali do lado', 'olha a live do vizinho um pouco'], gaveta: ['o que tem na gaveta?', 'abre a gaveta do criado-mudo', 'escutei algo na gaveta'],
};
export const falaPedido = (id) => ({ l: 3, q: alguem(), t: um(PED[id]) });
export const falaCobra = () => ouReal('ignora', 0.7, () => ({ l: 3, q: alguem(), t: um(['aff ignorou', 'nem leu o chat', 'vou sair dessa live', 'ata, valeu ai', 'streamer nem ai pro chat']) }));
export const maldita = () => ({ n: um(['usuario_apagado', '█████████', 'conta_de_2009', 'ninguem', '1zetti_', 'zetti_de_baixo_da_cama']), t: um(['deixa eu entrar', 'eu to ouvindo voce respirar', 'nao olha pra gaveta', 'abre a porta', 'voce nao esta sozinho na call', 'ja estou no andar', 'faltam 4 passos', 'para de fingir que nao me viu']) });
// Títulos das noites: alguns são títulos que o Zetti usou de verdade nas lives dele
const TITULOS = ['mds, só saio às 6h · META DE SUBS', 'que calor é esse', 'uma vez alguem me disse...', 'seila', 'valorize sua vida, é a unica que você vai ter...', 'irl tropa? (não dá pra sair)', 'passeando ebaa'];
export const tituloDaNoite = (n) => { CANAIS[3].titulo = TITULOS[n] ?? TITULOS[0]; };
export const voce = (t) => ({ l: 3, q: { n: '1zetti', c: '#c49bff', s: true }, t });
export const resposta = (l) => ({ l: 3, q: alguem(), t: um(l) });
// O que acontece quando você digita no próprio chat
export const SEGREDOS = [
  [/304|entregador|ifood|pizza/, 'entregador'], [/lurker/, 'lurker'], [/moderador|\bmod\b/, 'moderadora'], [/\blag\b|travou/, 'lag'], [/3:?33/, 'hora'], [/2009|vovo/, 'vovo'], [/socorro|ajuda|help/, 'socorro'], [/\bluz\b|lanterna/, 'luz'], [/quem (e|ta|esta)|tem alguem/, 'quem'], [/zetti/, 'zetti'], [/^(oi+|ola|salve|eai|e ai|boa noite)/, 'oi'],
];
export const RESP = {
  zetti: ['ZETTI', 'ZETTI ZETTI ZETTI', 'zettiiii', 'ZETTI ♡'], oi: ['salve zetti', 'boa noiteee', 'oi oi', 'salveee', 'eae meu bom'], socorro: ['kkkkk ator', 'chama a policia', 'ninguem consegue subir ai', 'a porta da rua ta trancada', 'oscar pra ele'], quem: ['eu', 'eu', 'eu', 'eu'], luz: ['para de piscar a luz', 'foi vc que mexeu na luz?', 'eita'], outro: ['?', 'kkkk', 'oloko', 'leu o chat finalmente', 'zetti digitou sozinho', 'suas maos tavam no colo', 'quem digitou isso?'],
};
export const BILHETES = ['“Se a porta abrir sozinha, não é o vento.”', '“Aluguel barato porque o último inquilino sumiu numa live.”', '“Eles só entram se tiver gente assistindo.”', '“Apartamento 304 nunca pediu comida.”', '“A Moderadora já teve um canal. Baniram ela primeiro.”', '“O vovô do 101 morreu em 2009. Quem está ao vivo?”', '“3:33. Olha para o neon.”', '“Não leia o nome dele em voz alta.”'];
export const falaPorta = () => ({ l: R() < 0.5 ? 2 : 3, q: alguem(), t: um(NO_QUARTO.entregador) });
// Síndico na ronda, e bicho em cima de outro streamer
const RONDA = ['que barulho de chave é esse', 'o sindico ta subindo??', 'APAGA TUDO ZETTI', 'desliga o pc', 'tem uma luz no corredor', 'apaga a luz apaga a luz', 'ele tem a chave de todo mundo'];
const INACIO = ['que voz é essa', 'ELE TA VINDO', 'fecha tudo zetti', 'APAGA TUDO', 'faz o L não', 'a janela a janela', 'fecha o olho', 'mano essa voz', 'corre zetti', 'não abre o olho'];
export const falaInacio = () => ({ l: 3, q: alguem(), t: um(INACIO) });
export const falaRonda = () => ({ l: 3, q: alguem(), t: um(RONDA) });
const PANICO = { 0: ['ALGUEM AVISA O VOVO', 'zetti manda mensagem pro vovo', 'vovô olha pra tras pelo amor', 'ele ta chegando perto do vovo', 'O VOVO NAO TA VENDO'], 1: ['ALGUEM AVISA A MARI', 'zetti manda mensagem pra mari', 'MARIII', 'ta chegando mais perto dela', 'ela nao percebeu'] };
export const falaPanico = (id, live) => (R() < 0.5 && falaBicho(id, live)) || { l: live, q: alguem(), t: um(PANICO[live]) };
const REAGE = {
  0: { certo: ['eita, tinha gente aqui mesmo. deus te abençoe, meu filho', 'foi embora. que susto, zetti', 'obrigado, meu filho. quase'], tempo: ['cuidado com o quê, meu filho?', 'hein? tem alguém aqui?'], errado: ['não entendi, meu filho', 'isso não adiantou, ele tá mais perto'], nada: ['tá tudo bem por aqui, zetti', 'oi zetti! quer um cachecol?'] },
  1: { certo: ['MDS tinha alguém mesmo. te devo uma', 'zetti vc me salvou', 'foi embora... to tremendo'], tempo: ['cuidado com oq??', 'pera, tem alguém aqui??'], errado: ['q? isso não ajudou', 'zetti ele chegou mais perto'], nada: ['oi zetti! ta tudo bem aqui', 'kkkk para de me assustar'] },
};
export const falaStreamer = (live, deu) => ({ l: live, q: { n: CANAIS[live].nome, c: CANAIS[live].cor, s: true }, t: um(REAGE[live][deu]) });
export const voceEm = (live, t) => ({ ...voce(t), l: live });
export const falaLevou = (live) => ({ l: 3, q: alguem(), t: um(live ? ['CADE A MARI', 'a live da mari caiu', 'ela gritou e caiu', 'zetti vc viu aquilo??', 'agora eles vem pra ca'] : ['CADE O VOVO', 'a live do vovo caiu', 'ele gritou e caiu', 'zetti vc viu aquilo??', 'agora eles vem pra ca']) });
export const falaCorredor = () => ({ l: 2, q: alguem(), t: um(['quem acendeu a luz', 'a luz acendeu sozinha', 'boa zetti', 'tinha uma coisa ali']) });
export const falaAlivio = () => ouReal('susto', 0.7, () => ({ l: 3, q: alguem(), t: um(ALIVIO) }));
export const falaBaixa = () => ouReal('luz', 0.6, () => ({ l: 3, q: alguem(), t: um(BAIXA) }));

const DON = [
  [2, 'compra um ventilador novo'], [5, 'manda salve pra minha vó que ta assistindo'], [3.5, 'zetti fala que o meu time é ruim'], [10, 'hoje vc bate a meta'], [1, 'era pra ser cem mas sou pobre'], [7.77, 'se vc ler isso tem alguem atras de vc. brincadeira'], [5, 'vai arrumar essa cama'], [4, 'qual foi a última vez que vc dormiu'], [20, 'pro lanche. só não pede de madrugada'], [2.5, 'que barulho foi esse no seu microfone'], [3, 'da um grito ai'], [6, 'eu tb ouvi'], [12, 'valorize sua vida, é a única que você tem'],
];
const DON_BICHO = {
  entregador: { n: ['Entregador_304', 'SEU PEDIDO', 'motoca_sem_rosto'], v: 6.66, t: ['tô chegando', 'já estou no seu andar', 'seu pedido saiu para entrega', 'deixa a porta aberta', 'tem alguém em casa?'] },
  lurker: { n: ['lurker0', 'so_assistindo', '_____'], v: 0.01, t: ['eu vejo você daqui', 'apaga a luz', 'eu assisto você todo dia', 'não liga a lanterna'] },
  moderadora: { n: ['MODERADORA', 'mod_da_casa'], v: 13.13, t: ['olha pra mim', 'você quebrou as regras', 'abre os olhos', 'vim te visitar'] },
  sindico: { n: ['SINDICO_VISTA_NEGRA', 'adm_do_predio'], v: 150, t: ['multa por luz acesa', 'apaga essa luz', 'passo aí daqui a pouco', 'eu tenho a chave do seu apartamento'] },
  lag: { n: ['l̷a̷g̷', 'USUARIO_INVALIDO', 'NaN'], v: 404, t: ['você vai se me me me mexer', 'não pisca', 'recon necta ndo', 'estou no seu quarto quarto quarto'] },
};
export const N_DONATES = DON.length;
export const donateComum = () => { const [v, t] = um(DON); return { n: alguem().n, v, t, mau: false, voz: DON.findIndex((d) => d[1] === t) }; };
export const donateBicho = (id) => { const d = DON_BICHO[id]; return { n: um(d.n), v: d.v, t: um(d.t), mau: true, id }; };
export const reais = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
