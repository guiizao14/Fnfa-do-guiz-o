// Índice de cada textura dentro do "texture array" (uma só textura para o jogo inteiro).
const nomes = [
  'LISO', 'REBOCO', 'PISO', 'MADEIRA', 'TECIDO', 'TAPETE', 'CERAMICA', 'COURO', 'METAL', 'VELHA',
  'FLORAL', 'LISTRAS', 'TECLADO', 'LIVROS', 'CROCHE', 'PELE', 'PANO', 'POSTER1', 'POSTER2', 'POSTER3',
  'POSTER4', 'QUADRO', 'ESPUMA', 'PLACAS', 'JANELA', 'GABINETE',
];
export const CAM = Object.fromEntries(nomes.map((n, i) => [n, i]));
export const N_CAMADAS = nomes.length;
export const NOMES_CAMADAS = nomes;
