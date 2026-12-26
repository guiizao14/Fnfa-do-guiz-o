// Constantes compartilhadas entre a lógica, os gráficos, o áudio e as ferramentas.
// Convenção de ângulo: yaw 0 = olhando para o monitor (-Z); positivo = girar para a direita (+X).

export const LIVES = ['vovo', 'mari', 'corredor', 'zetti'];
export const LOCAL = { FORA: -1, VOVO: 0, MARI: 1, CORREDOR: 2, QUARTO: 3 };

export const CABECA = [0, 1.2, 0];
export const PORTA_POS = [1.18, 1.25, 3.3];

// Esconderijos do Lurker: posição do ROSTO e giro do corpo (radianos, 0 = virado para +Z)
export const ESCONDERIJOS = [
  { id: 'guarda-roupa', pos: [1.6, 1.42, 1.22], onde: 'no guarda-roupa' },
  { id: 'cortina', pos: [-1.98, 1.36, 1.12], onde: 'atrás da cortina' },
  { id: 'cama', pos: [-1.62, 1.02, 2.35], onde: 'em cima da cama' },
  { id: 'canto', pos: [1.98, 1.12, 2.72], onde: 'no canto da porta' },
  { id: 'teto', pos: [-0.35, 2.12, 2.75], onde: 'no teto' },
];

export const HORA_SEG = 50; // segundos reais por hora do jogo
export const HORAS = 6;

export const BICHOS = {
  entregador: {
    nome: 'O ENTREGADOR',
    regra: 'Feche a porta antes de ele chegar.',
    dica: 'Ouviu botas no corredor? Sai do PC, vira pra porta e FECHA. Só abre quando os passos forem embora.',
    faz: 'FECHE A PORTA', tecla: 'E', toque: 'PORTA', sinal: 'botas pesadas no corredor', ate: 'Só abra quando os passos forem embora.',
    morte: 'SEU PEDIDO CHEGOU',
  },
  lurker: {
    nome: 'O LURKER',
    regra: 'Ache no escuro e meta a lanterna na cara dele.',
    dica: 'Ele respira perto. Segue o som no fone, acha os olhos no escuro e segura a lanterna no rosto dele.',
    faz: 'LUZ NA CARA', tecla: 'CLIQUE', toque: 'LUZ', sinal: 'respiração dentro do quarto', ate: 'Segure a luz no rosto até ele fugir.',
    morte: 'ELE SÓ ESTAVA ASSISTINDO',
  },
  moderadora: {
    nome: 'A MODERADORA',
    regra: 'Feche os olhos até o canto parar.',
    dica: 'Se ouvir a mulher cantarolando, fecha os olhos. Só abre quando o canto sumir por completo.',
    faz: 'FECHE OS OLHOS', tecla: 'ESPAÇO', toque: 'OLHOS', sinal: 'uma mulher cantarolando', ate: 'Só abra quando o canto parar.',
    morte: 'VOCÊ FOI BANIDO',
  },
  lag: {
    nome: 'O LAG',
    regra: 'Não olhe e não mexa em NADA.',
    dica: 'Se tudo começar a travar, solta o mouse e o teclado. Nem um pixel. Espera destravar.',
    faz: 'NÃO SE MEXA', tecla: 'SOLTE TUDO', toque: 'SOLTE A TELA', sinal: 'tudo começa a travar', ate: 'Nem mouse, nem teclado, até destravar.',
    morte: 'CONEXÃO PERDIDA',
  },
  sindico: {
    nome: 'O SÍNDICO',
    regra: 'Apague TUDO antes de ele olhar.',
    dica: 'Molho de chaves e chinelo arrastando no corredor? Aperta R e fica no escuro, sem lanterna, até a luz dele ir embora.',
    faz: 'APAGUE TUDO', tecla: 'R', toque: 'APAGAR', sinal: 'chaves e chinelo arrastando', ate: 'Fique no escuro, sem lanterna, até ele sair.',
    morte: 'MULTA POR LUZ ACESA',
  },
  inacio: {
    nome: 'LUIZ INÁCIO',
    regra: 'Feche TUDO em 3 segundos e aguente ele falar.',
    dica: 'Ouviu a voz dele na rua ou numa donate? São 3 segundos: apague tudo, feche a janela, feche a porta e feche os olhos. Só volte ao normal quando ele parar de falar.',
    faz: 'FECHE TUDO EM 3 S', tecla: 'R · E · E · ESPAÇO', toque: 'APAGAR · JANELA · PORTA · OLHOS', sinal: 'a voz dele na rua ou numa donate', ate: 'Só volte ao normal quando ele parar de falar e a estrela sumir.',
    passos: [['R', 'APAGAR', 'apaga tudo'], ['E', 'JANELA', 'vire à esquerda e feche a janela'], ['E', 'PORTA', 'continue virando e feche a porta'], ['ESPAÇO', 'OLHOS', 'segure os olhos fechados']],
    morte: 'VOCÊ FEZ O L',
  },
};

// Bicho atacando o Vovô ou a Mari: a mensagem certa salva, "cuidado" só ganha tempo.
export const AVISOS = { cuidado: 'CUIDADO', luz: 'LUZ ATRÁS', olho: 'FECHA O OLHO', parado: 'NÃO SE MEXE', porta: 'TRANCA A PORTA' };
export const SALVA = { entregador: 'porta', lurker: 'luz', moderadora: 'olho', lag: 'parado' };

// Nível de cada bicho por noite (0 a 20) e quanto ele sobe por hora.
export const NOITES = [
  { nome: 'NOITE 1', sub: 'só mais uma live', meta: 18, n: { entregador: 5, lurker: 5, moderadora: 1, lag: 0, sindico: 1, inacio: 1 }, sobe: { entregador: 0.5, lurker: 0.5, moderadora: 1.2, lag: 0, sindico: 0.3 } },
  { nome: 'NOITE 2', sub: 'que calor é esse', meta: 20, n: { entregador: 9, lurker: 9, moderadora: 6, lag: 5, sindico: 7, inacio: 4 }, sobe: { entregador: 0.5, lurker: 0.5, moderadora: 0.6, lag: 0.8, sindico: 0.5 } },
  { nome: 'NOITE 3', sub: 'tem alguém no corredor', meta: 22, n: { entregador: 11, lurker: 11, moderadora: 10, lag: 9, sindico: 10, inacio: 7 }, sobe: { entregador: 0.6, lurker: 0.6, moderadora: 0.6, lag: 0.6, sindico: 0.5 } },
  { nome: 'NOITE 4', sub: 'o chat sabe de alguma coisa', meta: 24, n: { entregador: 14, lurker: 14, moderadora: 13, lag: 12, sindico: 13, inacio: 11 }, sobe: { entregador: 0.6, lurker: 0.6, moderadora: 0.6, lag: 0.6, sindico: 0.5 } },
  { nome: 'NOITE 5', sub: 'a última live', meta: 25, n: { entregador: 17, lurker: 16, moderadora: 16, lag: 15, sindico: 16, inacio: 17 }, sobe: { entregador: 0.5, lurker: 0.6, moderadora: 0.6, lag: 0.6, sindico: 0.5 } },
  { nome: 'NOITE 6', sub: 'pesadelo', meta: 26, n: { entregador: 20, lurker: 20, moderadora: 19, lag: 19, sindico: 20, inacio: 20 }, sobe: { entregador: 0, lurker: 0, moderadora: 0.2, lag: 0.2, sindico: 0 } },
];

// Consumo da bateria do PC, em % por segundo.
export const GASTO = { base: 0.26, pc: 0.4, liveAberta: 0.18, lanterna: 1.1, porta: 0.9, escuro: 1.7 }; // escuro = recarga com tudo apagado
export const GASTO_NOITE = [0.42, 0.62, 0.78, 0.9, 1, 1]; // quanto do consumo vale em cada noite: a primeira é bem mais folgada
// Cabo do nobreak na tomada: recarrega (% por segundo) por um tempo, solta sozinho e a tomada precisa esfriar. Um valor por noite, em segundos.
export const CABO = { carga: 1.9, dura: [42, 34, 26, 18, 14, 12], esfria: [5, 10, 18, 28, 36, 40] };
// O Luiz Inácio é raro: quantas visitas esperar numa noite, conforme o nível dele (0,12 = uma noite em cada oito).
export const VISITAS = [[0, 0], [1, 0.12], [4, 0.35], [7, 0.7], [11, 1.5], [17, 3.5], [20, 4.6]];
export const PRAZO = 3; // segundos para fechar tudo, contados depois do aviso
export const ANUNCIO = 1.7; // a voz dele avisa; só depois começam os 3 segundos
export const N_AVISOS_LI = 3; // ferramentas/vozes/liAviso1 a liAviso3
// O que ele fala baixinho no ouvido, com a duração de cada trecho em segundos: a visita dura enquanto ele fala.
export const FALAS_LI = { liFala4: 4.2, liFala5a: 5.26, liFala5b: 9.64, liFala6a: 6.62, liFala6b: 7.42, liFala7: 2.04 };
export const ROTEIROS_LI = [['liFala7', 'liFala4'], ['liFala6a', 'liFala7'], ['liFala5a', 'liFala7'], ['liFala5a', 'liFala5b'], ['liFala6a', 'liFala6b'], ['liFala4', 'liFala7', 'liFala5a']]; // os três primeiros são os curtos
// Modo personalizado: dificuldade da noite escolhida, só com quem o jogador marcou. Quem quase não aparece naquela noite ganha um mínimo.
export const niveisPers = (dif, ids) => Object.fromEntries(Object.keys(BICHOS).map((id) => [id, !ids.includes(id) ? 0 : id === 'inacio' ? NOITES[dif].n[id] : Math.max(NOITES[dif].n[id], 4)]));
export const VOLTA = 0.4; // bicho espantado antes de atacar volta mais cedo que o normal
export const BRAVO = 0.75; // chance de o espantado voltar por fora, sem passar pelas lives
export const PERDA = 4; // subs que vão embora quando um streamer é levado

// Pontos do quarto usados nos pedidos do chat
export const JANELA_POS = [-2.3, 1.5, 0.3]; // a mesma que fecha contra o Luiz Inácio
export const ARMARIO_POS = [1.7, 1.3, 1.2];
export const TOMADA_POS = [2.29, 0.42, -0.9]; // no canto direito, embaixo do pôster
export const GAVETA_POS = [-0.92, 0.37, 2.83]; // gaveta de cima do criado-mudo
// Pedidos do chat: seg = quanto tempo precisa cumprir
export const PEDIDOS = { janela: 1.6, armario: 1.6, olhos: 5, porta: 4, costas: 6, live: 5, gaveta: 0 };
export const PRESENTES = { pilha: 24, sal: 14, bilhete: 20, foto: 12, mao: 14, chave: 10, celular: 14 }; // o que sai da gaveta, e o peso de cada um

// Segundos longe do PC até a live esvaziar (noite 1, noite 6), depois de 6 s de tolerância.
export const PLATEIA = [46, 30];

export const yawPara = (p) => Math.atan2(p[0] - CABECA[0], -(p[2] - CABECA[2]));
export const pitchPara = (p) => Math.atan2(p[1] - CABECA[1], Math.hypot(p[0] - CABECA[0], p[2] - CABECA[2]));
export const difAng = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// Ângulo entre a direção do olhar e um ponto do quarto
export function anguloAte(yaw, pitch, p) {
  const dx = p[0] - CABECA[0], dy = p[1] - CABECA[1], dz = p[2] - CABECA[2];
  const l = Math.hypot(dx, dy, dz) || 1;
  const c = Math.cos(pitch);
  const d = (Math.sin(yaw) * c * dx + Math.sin(pitch) * dy - Math.cos(yaw) * c * dz) / l;
  return Math.acos(clamp(d, -1, 1));
}
