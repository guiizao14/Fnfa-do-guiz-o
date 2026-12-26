// Onde ficam as coisas no mundo (precisa bater com ferramentas/comodos.mjs).
export const DESLOC = { quarto: 0, corredor: 0, vovo: 40, mari: 80 };
export const TELA = { c: [0, 1.14, -1.1215], w: 0.92, h: 0.5175 };
export const ASSENTO = 0.48;
export const PORTA = { x: 1.61, z: 3.32, aberta: Math.PI / 2 + 0.1, fechada: Math.PI };
export const VENTILADOR = { p: [-1.72, 1.12, -0.8], ry: 1.05 };

// p = posição, a = alvo, f = campo de visão vertical
export const CAMERAS = [
  { p: [40.04, 1.36, -1.12], a: [40.06, 1.0, 1.5], f: 55 },
  { p: [80.0, 1.36, -1.12], a: [79.96, 1.02, 1.5], f: 55 },
  { p: [3.02, 1.9, 4.42], a: [-1.6, 0.92, 4.12], f: 56 },
  { p: [0.0, 1.49, -1.1], a: [0.0, 1.06, 1.5], f: 64 },
];

// Luzes aproximadas de cada sala, para iluminar o que se mexe: p = posição, I = intensidade, a = ambiente
export const GRUPOS = {
  quarto: [{ p: [0, 1.15, -1.0], I: 1.1, a: 0.05 }, { p: [0, 2.5, -1.1], I: 0.55, a: 0.12 }, { p: [-0.92, 0.85, 3.0], I: 0.6, a: 0.03 }, { p: [-2.2, 1.7, 0.3], I: 0.5, a: 0.05 }, { p: [1.18, 2.1, 3.7], I: 0.7, a: 0.015 }],
  corredor: [{ p: [1.18, 1.2, 2.6], I: 0.05, a: 0 }, { p: [1.18, 2.0, 2.6], I: 0.05, a: 0 }, { p: [1.18, 1.0, 2.8], I: 0.05, a: 0 }, { p: [0, 2, 4], I: 0, a: 0.05 }, { p: [-1.9, 2.35, 4.18], I: 1.5, a: 0.22 }],
  vovo: [{ p: [40, 1.2, -1.0], I: 0.95, a: 0.05 }, { p: [41.2, 1.0, 1.6], I: 0.25, a: 0.03 }, { p: [40.35, 1.4, 2.6], I: 1.4, a: 0.08 }, { p: [40, 2.5, 1], I: 0.1, a: 0.05 }, { p: [41.2, 2.4, 3.9], I: 0.9, a: 0.03 }],
  mari: [{ p: [80, 1.3, -1.0], I: 1.4, a: 0.06 }, { p: [81.3, 1.75, 2.5], I: 0.5, a: 0.18 }, { p: [80, 2.3, 2.5], I: 0.45, a: 0.08 }, { p: [80, 2.5, 1], I: 0.1, a: 0.05 }, { p: [78.9, 2.4, 3.5], I: 0.8, a: 0.03 }],
};

// Poses dos bichos em cada live: [x, z, giro]. giro 0 = de frente para +Z; PI = de frente para a câmera da sala.
export const POSES = {
  entregador: { 0: [[41.12, 3.35, Math.PI + 0.25], [40.98, 2.25, Math.PI + 0.35]], 1: [[78.88, 3.05, Math.PI - 0.25], [79.05, 2.1, Math.PI - 0.3]], 2: [[-5.4, 4.2, Math.PI / 2], [-3.1, 4.05, Math.PI / 2]] },
  lurker: { 1: [[78.95, 2.35, Math.PI - 0.35], [80.62, 2.3, Math.PI + 0.35]], 2: [[-2.45, 4.45, Math.PI / 2 + 0.1], [-1.2, 3.85, Math.PI / 2 - 0.1]] },
  moderadora: { 0: [[40.95, 2.0, Math.PI + 0.35], [41.08, 2.6, Math.PI + 0.25]], 1: [[79.05, 1.75, Math.PI - 0.4], [80.5, 2.2, Math.PI + 0.2]] },
  lag: { 0: [[40.72, 1.55, Math.PI + 0.3], [39.3, 1.7, Math.PI - 0.3]], 1: [[80.55, 1.9, Math.PI + 0.25], [79.2, 1.5, Math.PI - 0.4]], 2: [[-1.4, 4.2, Math.PI / 2], [0.2, 4.35, Math.PI / 2]] },
};
export const SALA_DA_LIVE = ['vovo', 'mari', 'corredor', 'quarto'];
export const PERSIANA = { p: [-2.262, 2.13, 0.3], alt: 1.19 }; // origem no alto da janela: estica de cima para baixo
