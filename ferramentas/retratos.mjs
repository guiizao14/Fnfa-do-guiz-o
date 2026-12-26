// Tira a foto de cada bicho dentro do próprio jogo, para a tela "Como jogar". Uso: npm run build && npm run retratos && npm run build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { abrir, espera } from '../testes/navegador.mjs';
const raiz = new URL('../', import.meta.url), pasta = fileURLToPath(new URL('dados/retratos/', raiz)), W = 640, H = 760; mkdirSync(pasta, { recursive: true });
// b = onde o bicho fica [x, y, z, giro, sala], c = câmera, a = para onde ela olha, f = zoom, l = lanterna (força), t = instante da pose
const FOTOS = {
  entregador: { b: [1.16, 0, 3.5, Math.PI, 'corredor'], c: [0.98, 1.3, 1.35], a: [1.17, 1.52, 3.5], f: 34, l: 0.5, t: 0.6, casa: 0.8 },
  lurker: { b: [-0.55, 0.42, 2.3, Math.PI - 0.12, 'quarto'], c: [-0.2, 0.95, 0.85], a: [-0.53, 0.5, 2.3], f: 35, l: 0.75, t: 1.1, casa: 0.35 },
  moderadora: { b: [0.35, -0.25, 2.2, Math.PI + 0.1, 'quarto'], c: [0.2, 1.35, 0.35], a: [0.37, 1.6, 2.2], f: 49, l: 0.55, t: 2.1, casa: 0.6 },
  lag: { b: [0.1, 0, 2.3, Math.PI - 0.1, 'quarto'], c: [0.25, 1.35, 0.45], a: [0.08, 1.3, 2.3], f: 46, l: 0.5, t: 3.6, casa: 0.7 },
  sindico: { b: [1.14, 0, 3.4, Math.PI, 'quarto'], c: [0.95, 1.35, 1.35], a: [1.15, 1.42, 3.4], f: 36, l: 0.32, t: 1.4, casa: 0.45, giro: 0.12 },
};
const n = await abrir(pathToFileURL(fileURLToPath(new URL('index.html', raiz))).href + '#debug', { w: W, h: H });
await n.ate("window.__jogo && __jogo.estado==='aviso'", 60000); await n.js("window.j=__jogo; j.menu(); j.tela('foto'); j.manual=true; j.el.parar(); document.querySelectorAll('.tela,#hud').forEach(e=>e.style.display='none'); 1"); await espera(200);
for (const [id, q] of Object.entries(FOTOS)) {
  await n.js(`(()=>{ const q=${JSON.stringify(q)}, m=j.m, u=m.u, F=m.uF; j.el.parar(); for(const c of Object.values(j.el.chao)) c.visible=false; j.el.exibir('${id}',...q.b.slice(0,4),q.b[4],q.t); const p=j.el.p('${id}'), M=p.mat.uniforms; M.uSome.value=0; M.uGl.value='${id}'==='lag'?0.45:0; M.uOlho.value='${id}'==='sindico'?2.2:1.5; M.uBrilho.value=1.15; if(q.giro!=null) p.P.cabeca.rotation.y=q.giro;
    m.luzLive=[1,1]; m.iluminar({ casa:q.casa, pc:0.7, led:0.8, lua:1, corredor:1, porta:0 }); m.porta.rotation.y=Math.PI/2+0.1; m.lanterna.visible=m.feixe.visible=false; m.poeira.visible=false; m.tela.visible=false;
    const c=m.cam; c.fov=q.f; c.aspect=${W}/${H}; c.position.set(...q.c); c.up.set(0,1,0); c.lookAt(...q.a); c.updateProjectionMatrix(); c.updateMatrixWorld(); const d=[0,1,2].map(i=>q.a[i]-q.c[i]), L=Math.hypot(...d); u.uFl.value.set(q.c[0]-0.35,q.c[1]+0.25,q.c[2],q.l); u.uFd.value.set(d[0]/L+0.12,d[1]/L-0.08,d[2]/L).normalize();
    F.uOlhos.value=0; F.uTremor.value=0; F.uEstatica.value=0; F.uVerm.value=0; F.uExp.value=1.25; F.uGrao.value=0.02; F.uAb.value=0.002; m.t=${q.t}; for(let i=0;i<3;i++) m.desenhar(0.016,{mostraLives:false}); return 1; })()`);
  await n.foto(pasta + id + '.jpg', 0.6); console.log(id, (readFileSync(pasta + id + '.jpg').length / 1e3).toFixed(0) + ' kB');
}
if (n.erros.length) console.log(n.erros); await n.fechar();
