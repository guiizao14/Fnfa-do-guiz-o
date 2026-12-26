// Motor gráfico: carrega os dados assados, monta a cena e desenha tudo em poucas chamadas.
import * as THREE from 'three';
import * as SH from './shaders.js';
import { DESLOC, TELA, PORTA, PERSIANA, VENTILADOR, CAMERAS, GRUPOS, ASSENTO } from './layout.js';

const V3 = THREE.Vector3;
export const CAMADA = { TUDO: 0, SO_CAMERA: 1, SO_OLHO: 2 };

function abrir(buf) { // [u32 tamanho][json][blocos]
  const n = new DataView(buf).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = Math.ceil((4 + n) / 4) * 4;
  return [j, (T, off, len) => new T(buf, base + off, len)];
}
const cru = (vertexShader, fragmentShader, uniforms, extra = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, toneMapped: false, ...extra });

export class Motor {
  constructor(canvas, { cena, modelos, texturas }, opc = {}) {
    this.canvas = canvas;
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }));
    r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.shadowMap.enabled = false;
    this.gl = r.getContext();
    this.cena = new THREE.Scene(); this.cena.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.03, 16); this.cam.layers.enable(CAMADA.SO_OLHO);
    this.t = 0; this.escala = 1; this.salas = {}; this.pessoas = {};
    this._texturas(texturas); this._luzes(); this._salas(cena); this._modelos(modelos); this._extras(); this._alvos(); this._pos();
    this.qualidade(opc.qualidade || 'alto');
  }

  _texturas({ dados, tam, camadas }) {
    const t = new THREE.DataArrayTexture(dados, tam, tam, camadas);
    t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    this.tex = t; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; // libera a RAM depois de subir
  }

  _luzes() {
    const depth = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.rtSombra = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: depth, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.camSombra = new THREE.PerspectiveCamera(74, 1, 0.12, 9);
    this.matSombra = cru(SH.SOMBRA_V, SH.SOMBRA_F, {}, { colorWrite: false, side: THREE.DoubleSide });
    this.u = { uTempo: { value: 0 }, uCam: { value: new V3() }, uTex: { value: this.tex }, uFl: { value: new THREE.Vector4(0, 0, 0, 0) }, uFd: { value: new V3(0, 0, -1) }, uFm: { value: new THREE.Matrix4() }, uSomb: { value: depth }, uRelevo: { value: 1 } };
  }

  _salas(buf) {
    const [cab, ler] = abrir(buf); this.cab = cab;
    for (const [nome, s] of Object.entries(cab.salas)) {
      const g = new THREE.BufferGeometry(), at = (T, o, k, n) => new THREE.BufferAttribute(ler(T, o, s.n * k), k, n);
      g.setAttribute('position', at(Int16Array, s.P, 4, true)); g.setAttribute('normal', at(Int8Array, s.N, 4, true)); g.setAttribute('uv', at(Int16Array, s.U, 2, false)); g.setAttribute('aCor', at(Uint8Array, s.C, 4, true)); g.setAttribute('aMat', at(Uint8Array, s.M, 4, true));
      const ib = new THREE.InterleavedBuffer(ler(Uint8Array, s.G, s.n * 16), 16); for (let k = 0; k < 4; k++) g.setAttribute('aL' + k, new THREE.InterleavedBufferAttribute(ib, 4, k * 4, true));
      g.setIndex(new THREE.BufferAttribute(ler(Uint32Array, s.I, s.ni), 1)); g.boundingSphere = new THREE.Sphere(new V3(), 1.75);
      const gr = GRUPOS[nome], u = { ...this.u, uG: { value: Array.from({ length: 5 }, () => new V3()) }, uE: { value: [0, 0, 0, 0, 0] }, uMx: { value: s.mxs }, uGP: { value: gr.map((q) => new THREE.Vector4(...q.p, 1)) } };
      const m = new THREE.Mesh(g, cru(SH.CENA_V, SH.CENA_F, u)); m.position.set(s.c[0] + DESLOC[nome], s.c[1], s.c[2]); m.scale.setScalar(s.esc); m.matrixAutoUpdate = false; m.updateMatrix();
      this.cena.add(m); this.salas[nome] = { mesh: m, uG: u.uG, uE: u.uE, uGP: u.uGP, uGA: { value: gr.map((q) => new THREE.Vector2(q.I, q.a)) } };
    }
    this.objetos = {}; for (const [nome, o] of Object.entries(cab.objetos)) this.objetos[nome] = this._malhaViva(o, ler, this._matVivo('quarto', { uvE: 1.1 }));
    // Porta do Vovô e da Mari: fica aberta para dentro da cozinha escura e só aparece quando alguém manda trancar
    this.portasLive = [['vovo', 41.55, Math.PI * 1.5, Math.PI], ['mari', 78.45, -Math.PI / 2, 0]].map(([sala, x, aberta, fechada]) => { const o = cab.objetos.porta, g = this._malhaViva(o, ler, this._matVivo(sala, { uvE: 1.1 })); g.position.set(x, 0, 3.0); g.scale.set(0.985, 0.985, 1); g.rotation.y = aberta; g.visible = false; g.userData.giro = [aberta, fechada]; g.traverse((q) => q.layers.set(CAMADA.SO_CAMERA)); this.cena.add(g); return g; });
    this.luzLive = [1, 1]; this.zoomLive = [0, 0];
  }

  _matVivo(sala, { uvE = 2.6 } = {}) {
    const s = this.salas[sala];
    return cru(SH.VIVO_V, SH.VIVO_F, { ...this.u, uG: { value: s.uG.value }, uGP: { value: s.uGP.value }, uGA: { value: s.uGA.value }, uEsc: { value: new THREE.Vector4(0, 0, 0, 1) }, uGl: { value: 0 }, uOlho: { value: 1 }, uUvE: { value: uvE }, uSome: { value: 0 }, uBrilho: { value: 1 } });
  }
  mudarSala(mat, sala) { const s = this.salas[sala], u = mat.uniforms; u.uG.value = s.uG.value; u.uGP.value = s.uGP.value; u.uGA.value = s.uGA.value; }

  _malhaViva(o, ler, mat) {
    const g = new THREE.BufferGeometry(), at = (T, q, k) => new THREE.BufferAttribute(ler(T, q, o.n * k), k, true);
    g.setAttribute('position', at(Int16Array, o.P, 4)); g.setAttribute('normal', at(Int8Array, o.N, 4)); g.setAttribute('aCor', at(Uint8Array, o.C, 4)); g.setAttribute('aMat', at(Uint8Array, o.M, 4)); g.setIndex(new THREE.BufferAttribute(ler(o.i32 ? Uint32Array : Uint16Array, o.I, o.ni), 1)); g.boundingSphere = new THREE.Sphere(new V3(), 1.75);
    const m = new THREE.Mesh(g, mat), grupo = new THREE.Group(); m.position.set(...o.c); m.scale.setScalar(o.esc); grupo.add(m); grupo.malha = m; m.userData.esc = [...o.c, o.esc];
    m.onBeforeRender = () => { const e = mat.uniforms.uEsc; if (e) { e.value.set(...m.userData.esc); mat.uniformsNeedUpdate = true; } };
    return grupo;
  }

  _modelos(buf) {
    const [cab, ler] = abrir(buf);
    for (const [quem, partes] of Object.entries(cab)) {
      const sala = { zetti: 'quarto', mari: 'mari', vovo: 'vovo' }[quem] || 'quarto', mat = this._matVivo(sala), raiz = new THREE.Group(), P = {};
      for (const p of partes) { const g = this._malhaViva(p, ler, mat); g.position.set(...p.em); g.userData.em = p.em; P[p.nome] = g; } for (const p of partes) (p.pai ? P[p.pai] : raiz).add(P[p.nome]);
      raiz.visible = false; this.cena.add(raiz); this.pessoas[quem] = { raiz, P, mat, sala };
    }
    const { zetti, mari, vovo } = this.pessoas; const camOnly = (o) => o.traverse((q) => q.layers.set(CAMADA.SO_CAMERA));
    for (const [p, x] of [[zetti, 0], [mari, 80], [vovo, 40]]) { p.raiz.position.set(x, ASSENTO, 0); p.raiz.rotation.y = Math.PI; p.raiz.visible = true; camOnly(p.raiz); }
  }

  _extras() {
    const { porta, gaveta, cadeira, helice, lanterna } = this.objetos, c = this.cena;
    this.cabos = [this.objetos.cabo_solto, this.objetos.cabo_ligado]; for (const q of this.cabos) c.add(q); this.cabo(false, 1);
    this.gaveta = gaveta; if (gaveta) { gaveta.position.set(-0.92, 0.365, 2.846); c.add(gaveta); }
    this.persiana = this.objetos.persiana; this.persiana.position.set(...PERSIANA.p); c.add(this.persiana);
    this.porta = porta; porta.position.set(PORTA.x, 0, PORTA.z); porta.rotation.y = PORTA.aberta; c.add(porta);
    this.cadeira = cadeira; cadeira.position.set(0, ASSENTO, 0); cadeira.traverse((q) => q.layers.set(CAMADA.SO_CAMERA)); c.add(cadeira);
    const v = new THREE.Group(); v.position.set(...VENTILADOR.p); v.rotation.y = VENTILADOR.ry; v.add(helice); this.helice = helice; helice.position.z = 0.012; c.add(v);
    this.lanterna = lanterna; lanterna.traverse((q) => q.layers.set(CAMADA.SO_OLHO)); c.add(lanterna); lanterna.visible = false;
    const vazio = () => { const t = new THREE.Texture(); return t; };
    // tela
    this.uT = { uLives: { value: null }, uLive: { value: null }, uUi: { value: vazio() }, uChat: { value: vazio() }, uInfo: { value: vazio() }, uRetInfo: { value: new THREE.Vector4() }, uAlerta: { value: vazio() }, uCheia: { value: vazio() }, uTempo: this.u.uTempo, uBug: { value: 0 }, uLigada: { value: 1 }, uPerto: { value: 0 }, uAberta: { value: new THREE.Vector4(-1, 0, 0, 0) }, uGrade: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uRetLive: { value: new THREE.Vector4() }, uRetChat: { value: new THREE.Vector4() }, uRetAl: { value: new THREE.Vector4() }, uCursor: { value: new V3(0.4, 0.5, 0) }, uTrava: { value: new THREE.Vector4() }, uCheiaMix: { value: new THREE.Vector2() }, uGanho: { value: new THREE.Vector4(1, 1, 1, 1) }, uAlOn: { value: 0 }, uSos: { value: new THREE.Vector2(-1, 0) } };
    const t = new THREE.Mesh(new THREE.PlaneGeometry(TELA.w, TELA.h), cru(SH.TELA_V, SH.TELA_F, this.uT)); t.position.set(...TELA.c); t.layers.set(CAMADA.SO_OLHO); c.add(t); this.tela = t;
    // poeira e feixe
    const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 4.4 - 2.2; p[i * 3 + 1] = Math.random() * 2.5; p[i * 3 + 2] = Math.random() * 4.6 - 1.4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.uP = { ...this.u, uEscala: { value: 1000 }, uCor: { value: new V3(0.3, 0.26, 0.3) } };
    const ad = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false };
    this.poeira = new THREE.Points(g, cru(SH.POEIRA_V, SH.POEIRA_F, this.uP, ad)); this.poeira.frustumCulled = false; this.poeira.layers.set(CAMADA.SO_OLHO); c.add(this.poeira);
    const co = new THREE.ConeGeometry(1.35, 5, 28, 1, true); co.translate(0, -2.5, 0); co.rotateX(Math.PI / 2); this.uFx = { uI: { value: 0 }, uTempo: this.u.uTempo };
    this.feixe = new THREE.Mesh(co, cru(SH.FEIXE_V, SH.FEIXE_F, this.uFx, { ...ad, side: THREE.DoubleSide, depthTest: true })); this.feixe.layers.set(CAMADA.SO_OLHO); this.feixe.frustumCulled = false; this.feixe.visible = false; c.add(this.feixe);
  }

  // Cabo do nobreak: solto no chão ou na tomada. brilho = luzinha da tomada (estoura na faísca)
  cabo(ligado, brilho) { const [a, b] = this.cabos; a.visible = !ligado; b.visible = ligado; (ligado ? b : a).malha.material.uniforms.uOlho.value = brilho; }

  mancha(raio) { const m = new THREE.Mesh((this._gm ||= new THREE.PlaneGeometry(1, 1)), cru(SH.MANCHA_V, SH.MANCHA_F, { uF: { value: 0.72 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.scale.setScalar(raio * 2); m.visible = false; this.cena.add(m); return m; }

  _alvos() {
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false };
    this.rtLives = new THREE.WebGLRenderTarget(1024, 576, o); this.rtLive = new THREE.WebGLRenderTarget(960, 540, { ...o, samples: 2 });
    this.uT.uLives.value = this.rtLives.texture; this.uT.uLive.value = this.rtLive.texture;
    this.camsLive = CAMERAS.map((q) => { const c = new THREE.PerspectiveCamera(q.f, 16 / 9, 0.12, 13); c.position.set(...q.p); c.lookAt(...q.a); c.layers.enable(CAMADA.SO_CAMERA); c.updateMatrixWorld(); return c; });
    this.vez = 0; this.proxLive = 0;
  }

  _pos() {
    this.camPos = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.cenaPos = new THREE.Scene(); this.cenaPos.add(this.quad); const sd = { depthTest: false, depthWrite: false };
    this.mBr = cru(SH.CHEIO_V, SH.BRILHO_F, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uEs: { value: new THREE.Vector2(1, 1) }, uCorte: { value: 0 } }, sd);
    this.mSo = cru(SH.CHEIO_V, SH.SOBE_F, { uT: { value: null }, uB: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 0.9 } }, sd);
    this.uF = { uT: { value: null }, uBr: { value: null }, uEs: { value: new THREE.Vector2(1, 1) }, uRes: { value: new THREE.Vector2(1, 1) }, uTempo: this.u.uTempo, uOlhos: { value: 0 }, uAb: { value: 0.006 }, uVin: { value: 1 }, uExp: { value: 1 }, uTremor: { value: 0 }, uEstatica: { value: 0 }, uCongela: { value: 0 }, uVerm: { value: 0 }, uGrao: { value: 0.055 }, uTinta: { value: new V3(1.03, 0.98, 1.04) } };
    this.mFi = cru(SH.CHEIO_V, SH.FINAL_F, this.uF, sd);
  }

  qualidade(q) {
    this.q = q; const c = { leve: { px: 1280 * 720, am: 0, min: 0.6 }, medio: { px: 1920 * 1080, am: 2, min: 0.55 }, alto: { px: 2560 * 1440, am: 4, min: 0.5 } }[q] || {}; this.cfg = c; this.tamanho();
  }
  tamanho(w = innerWidth, h = innerHeight) {
    w = Math.max(2, w); h = Math.max(2, h); const dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(this.cfg.px / (w * h * dpr * dpr))) * dpr; this.W = Math.max(2, Math.round(w * k)); this.H = Math.max(2, Math.round(h * k));
    this.r.setPixelRatio(1); this.r.setSize(this.W, this.H, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const t of [this.rt, ...(this.br || []), ...(this.bs || [])]) t?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(this.W, this.H, { ...o, depthBuffer: true, samples: this.cfg.am }); this.br = []; this.bs = []; for (let i = 0; i < 4; i++) { const d = 4 << i, a = Math.max(2, Math.round(this.W / d)), b = Math.max(2, Math.round(this.H / d)); this.br.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i < 3) this.bs.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); }
    this.uP.uEscala.value = this.H; this.sujo = true;
  }

  // Luz de cada grupo: cor × intensidade. L = estado da casa (0..1 cada)
  iluminar({ casa = 1, pc = 1, led = 1, lua = 1, porta = 0, corPc = null, alerta = 0, corredor = 1, natal = 1 }) {
    const { quarto, corredor: co, vovo, mari } = this.salas, s = (g, i, r, gg, b, k) => g.uG.value[i].set(r * k, gg * k, b * k), ab = 1 - porta * 0.985, poe = (v, ...x) => { for (let i = 0; i < 5; i++) v[i] = x[i]; };
    const pr = corPc || [0.5, 0.55, 1], a = alerta;
    s(quarto, 0, pr[0] + a * 0.5, pr[1] * (1 - a * 0.6), pr[2] * (1 - a * 0.6), 0.5 * pc); s(quarto, 1, 0.5, 0.17, 1, 0.52 * led); s(quarto, 2, 1, 0.52, 0.2, 0.62 * casa); s(quarto, 3, 0.42, 0.56, 1, 0.34 * lua); s(quarto, 4, 1, 0.8, 0.5, 0.6 * corredor * ab);
    s(co, 0, 0.5, 0.55, 1, 0.5 * pc * ab); s(co, 1, 0.5, 0.17, 1, 0.52 * led * ab); s(co, 2, 1, 0.52, 0.2, 0.6 * casa * ab); s(co, 3, 0.42, 0.56, 1, 0.3 * lua * ab + 0.02); s(co, 4, 1, 0.82, 0.55, 0.62 * corredor);
    poe(quarto.uE.value, 0.9 * pc, 2.4 * led, 1.5 * casa, 0.55 * lua, 3 * corredor); poe(co.uE.value, 0, 0, 0, 0, 3.4 * corredor + 0.01);
    const n = 0.75 + 0.25 * Math.sin(this.t * 3.1); s(vovo, 0, 0.6, 0.68, 1, 0.55 + 0.08 * Math.sin(this.t * 13)); s(vovo, 1, 1, 0.45, 0.3, 0.9 * n * natal); s(vovo, 2, 1, 0.6, 0.28, 0.5); s(vovo, 3, 0.4, 0.5, 1, 0.6); s(vovo, 4, 0.7, 0.85, 1, 0.12); poe(vovo.uE.value, 0.8 + 0.3 * Math.sin(this.t * 23) * Math.sin(this.t * 7), 2.6 * n * natal, 1.6, 0.3, 0.6);
    s(mari, 0, 1, 0.86, 0.92, 0.5); s(mari, 1, 1, 0.25, 0.6, 0.55); s(mari, 2, 1, 0.68, 0.38, 0.6); s(mari, 3, 0.4, 0.5, 1, 0.6); s(mari, 4, 0.8, 0.85, 1, 0.1); poe(mari.uE.value, 0.8, 3, 2.6, 0.3, 0.6);
    [vovo, mari].forEach((q, k) => { const l = this.luzLive[k]; if (l !== 1) for (let i = 0; i < 5; i++) { q.uG.value[i].multiplyScalar(l); q.uE.value[i] *= l; } });
  }

  _passe(mat, alvo) { this.quad.material = mat; this.r.setRenderTarget(alvo); this.r.render(this.cenaPos, this.camPos); }

  _live(i, alvo, x, y, w, h) {
    const r = this.r, cl = this.camsLive[i], fov = CAMERAS[i].f * (1 - 0.24 * (this.zoomLive[i] || 0)); if (Math.abs(cl.fov - fov) > 0.01) { cl.fov = fov; cl.updateProjectionMatrix(); } this.u.uCam.value.copy(this.camsLive[i].position); alvo.viewport.set(x, y, w, h); alvo.scissor.set(x, y, w, h); alvo.scissorTest = true; r.setRenderTarget(alvo); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(this.cena, this.camsLive[i]);
  }

  // desenha um quadro. aberta = live em tela cheia no PC (-1 = grade); mostraLives = o monitor está ligado
  desenhar(dt, { aberta = -1, mostraLives = true, noPc = false } = {}) {
    const r = this.r, u = this.u; this.t += dt; u.uTempo.value = this.t % 600; r.info.reset(); const fl = u.uFl.value.w, porAberta = this.porta.rotation.y < PORTA.fechada - 0.02;
    this.cena.updateMatrixWorld(); this.cena.matrixWorldAutoUpdate = false;
    const { quarto, corredor, vovo, mari } = this.salas;
    if (fl > 0) { corredor.mesh.visible = porAberta; vovo.mesh.visible = mari.mesh.visible = false; const c = this.camSombra; c.position.copy(u.uFl.value); const d = u.uFd.value; c.up.set(0, 1, 0); c.lookAt(c.position.x + d.x, c.position.y + d.y, c.position.z + d.z); c.updateMatrixWorld(); u.uFm.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.cena.overrideMaterial = this.matSombra; r.setRenderTarget(this.rtSombra); r.clear(true, true, false); r.render(this.cena, c); this.cena.overrideMaterial = null; }
    vovo.mesh.visible = mari.mesh.visible = quarto.mesh.visible = corredor.mesh.visible = true;
    if (mostraLives) {
      this.proxLive -= dt; // uma live por quadro, no máximo: nunca pesa
      if (aberta >= 0) { if (this.proxLive <= 0) { this._live(aberta, this.rtLive, 0, 0, 960, 540); this.proxLive = 1 / 24; } }
      else if (this.proxLive <= 0) { const i = this.vez; this.vez = (this.vez + 1) % 4; this._live(i, this.rtLives, (i & 1) * 512, (1 - (i >> 1)) * 288, 512, 288); this.proxLive = noPc ? 1 / 56 : 1 / 28; }
    }
    corredor.mesh.visible = porAberta; vovo.mesh.visible = mari.mesh.visible = false; u.uCam.value.copy(this.cam.position);
    const w = Math.max(2, Math.round(this.W * this.escala)), h = Math.max(2, Math.round(this.H * this.escala)); this.rt.viewport.set(0, 0, w, h); this.rt.scissor.set(0, 0, w, h); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(this.cena, this.cam);
    this.cena.matrixWorldAutoUpdate = true;
    const es = this.uF.uEs.value.set(w / this.W, h / this.H), b = this.mBr.uniforms; b.uT.value = this.rt.texture; b.uEs.value.copy(es); b.uPx.value.set(1 / this.W, 1 / this.H); b.uCorte.value = 0.55; this._passe(this.mBr, this.br[0]); b.uEs.value.set(1, 1); b.uCorte.value = 0;
    for (let i = 1; i < 4; i++) { b.uT.value = this.br[i - 1].texture; b.uPx.value.set(0.75 / this.br[i - 1].width, 0.75 / this.br[i - 1].height); this._passe(this.mBr, this.br[i]); }
    const s = this.mSo.uniforms; let ant = this.br[3]; for (let i = 2; i >= 0; i--) { s.uT.value = ant.texture; s.uB.value = this.br[i].texture; s.uPx.value.set(1 / ant.width, 1 / ant.height); this._passe(this.mSo, this.bs[i]); ant = this.bs[i]; }
    this.uF.uT.value = this.rt.texture; this.uF.uBr.value = this.bs[0].texture; this.uF.uRes.value.set(this.W, this.H); this._passe(this.mFi, null);
  }

  // Compila tudo e desenha cada bicho uma vez, para não engasgar no primeiro susto
  aquecer() {
    const vis = Object.values(this.pessoas).map((p) => [p.raiz, p.raiz.visible]); vis.forEach(([o]) => { o.visible = true; }); this.lanterna.visible = this.feixe.visible = true; this.u.uFl.value.w = 1;
    for (const p of Object.values(this.pessoas)) p.raiz.traverse((q) => { q.frustumCulled = false; });
    for (let i = 0; i < 5; i++) { this.proxLive = 0; this.desenhar(0.016, { aberta: i === 4 ? 3 : -1 }); }
    for (const p of Object.values(this.pessoas)) p.raiz.traverse((q) => { q.frustumCulled = true; });
    vis.forEach(([o, v]) => { o.visible = v; }); this.lanterna.visible = this.feixe.visible = false; this.u.uFl.value.w = 0; this.proxLive = 0; this.gl.finish();
  }
  subir(tex) { this.r.initTexture(tex); }
}

// Resolução dinâmica: mede o tempo dos quadros e troca nitidez por fluidez, sem recriar nada.
export class Fluidez {
  constructor(motor) { this.m = motor; this.am = []; this.alvo = 1000 / 60; this.melhor = 1000 / 60; this.bom = 0; this.espera = 60; this.fps = 60; this.auto = true; }
  quadro(ms) {
    if (ms > 120 || ms < 1) return; this.am.push(ms); if (this.am.length < 30) return;
    const o = this.am.slice().sort((a, b) => a - b), med = o[15], p80 = o[24]; this.fps = 1000 / (this.am.reduce((a, b) => a + b) / this.am.length); this.am.length = 0; if (!this.auto) return;
    this.melhor = Math.min(this.melhor, Math.max(med, 1000 / 240)); const meta = Math.max(this.melhor, 1000 / 165);
    if (this.espera > 0) { this.espera -= 30; return; }
    const lento = Math.max(16.9, meta * 1.3), min = this.m.cfg.min;
    if (p80 > lento && this.m.escala > min) { this.m.escala = Math.max(min, this.m.escala - (p80 > lento * 1.35 ? 0.14 : 0.07)); this.bom = 0; this.teto = this.m.escala + 0.07; }
    else if (p80 < lento * 0.93) { if (++this.bom > 10 && this.m.escala < Math.min(1, this.teto ?? 1)) { this.m.escala = Math.min(1, this.m.escala + 0.05); this.bom = 0; } else if (this.bom > 60) { this.teto = 1; this.bom = 0; } }
  }
}
