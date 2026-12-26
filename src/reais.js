// Chat e voz de verdade do Zetti. Vazio até ele mandar o material (e autorizar o uso).
// CHAT_REAL: mensagens que as pessoas mandaram mesmo: { n: 'nick', t: 'mensagem' }
// CORTES: ele lendo uma mensagem na live. O corte n usa ferramentas/vozes/corteN.mp3 (corte0.mp3, corte1.mp3...): { n: 'nick', t: 'mensagem lida' }
// Depois de mexer aqui: npm run sons && npm run build
export const CHAT_REAL = [];
export const CORTES = [];
