// Mede o tempo real de cada quadro em cada situação. Uso: node testes/fps.mjs [url] [largura] [altura] [freio de CPU] [solto]
import { abrir, espera } from './navegador.mjs';
const [url = 'http://localhost:5180/#debug', w = 1920, h = 1080, freio = 1, solto = ''] = process.argv.slice(2);
const n = await abrir(url, { w: +w, h: +h, solto: !!solto });
try {
  await n.ate("window.__jogo?.estado==='aviso' && !!document.querySelector('#t-aviso.on')", 60000);
  await n.js("window.j=__jogo; j.som.ligar(); j.sv.vistos={entregador:9,lurker:9,moderadora:9,lag:9}; j.quieto=()=>{ for(const b of Object.values(j.p.bichos)){ b.prox=1e9; b.pronto=false; } j.p.proxBug=j.p.proxDonate=1e9; j.cenas=[]; }; j.chama=(id)=>{ const b=j.p.bichos[id]; j.p.respiro=0; b.fase='longe'; b.local=id==='moderadora'?1:2; j.p._entrar(b); }; window.mede=(s)=>new Promise(r=>{const a=[];let u=performance.now();const f0=u;requestAnimationFrame(function q(t){const x=performance.now();a.push(x-u);u=x;if(x-f0<s*1000)requestAnimationFrame(q);else{a.shift();a.sort((p,q)=>p-q);r({fps:+(1000*a.length/a.reduce((p,q)=>p+q)).toFixed(1),p50:+a[a.length>>1].toFixed(1),p99:+a[(a.length*.99)|0].toFixed(1),pior:+a.at(-1).toFixed(1),acima20ms:a.filter(v=>v>20).length,quadros:a.length,escala:+j.m.escala.toFixed(2)})}})}); 1");
  if (+freio > 1) await n.cmd('Emulation.setCPUThrottlingRate', { rate: +freio });
  console.log(`${w}x${h} cpu/${freio} ${solto ? 'sem limite' : 'com vsync'}`);
  const casos = [['menu', "j.menu()"], ['PC: 4 lives', "j.comecar(2); j.quieto()"], ['PC: live aberta', "j.menu(); j.comecar(2); j.quieto(); j.pc.aberta=2"], ['quarto olhando a porta', "j.menu(); j.comecar(2); j.quieto(); j.sairPc(); j.yaw=2.7"], ['quarto + lanterna', "j.menu(); j.comecar(2); j.quieto(); j.sairPc(); j.yaw=-1.7; j.lant=true"], ['Moderadora perto', "j.menu(); j.comecar(2); j.quieto(); j.sairPc(); j.yaw=2.7; j.chama('moderadora'); j.lant=true"], ['Lag travando', "j.menu(); j.comecar(2); j.quieto(); j.sairPc(); j.yaw=1; j.chama('lag')"]];
  for (const [nome, prep] of casos) { await n.js(prep + '; 1'); await espera(700); console.log(nome.padEnd(24), JSON.stringify(await n.js('mede(3)'))); }
} finally { await n.fechar(); }
