// Controla um Chrome/Edge sem janela (perfil temporário próprio) para testar o jogo de verdade: teclado, mouse, FPS e prints.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const CAMINHOS = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export async function abrir(url, { w = 1280, h = 720, solto = false, gpu = true } = {}) {
  const exe = process.env.NAVEGADOR || CAMINHOS.find((c) => existsSync(c)); if (!exe) throw new Error('nenhum Chrome/Edge encontrado');
  const perfil = mkdtempSync(join(tmpdir(), 'zetti-teste-')), args = ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + perfil, `--window-size=${w},${h}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-networking', '--hide-scrollbars', '--allow-file-access-from-files'];
  if (solto) args.push('--disable-frame-rate-limit', '--disable-gpu-vsync'); if (gpu) args.push('--enable-gpu', '--ignore-gpu-blocklist'); else args.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  const p = spawn(exe, [...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }); const ws = await new Promise((ok, no) => { let s = ''; const t = setTimeout(() => no(new Error('navegador não abriu')), 20000); p.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } }); });
  const porta = new URL(ws).port; let alvo; for (let i = 0; i < 40 && !alvo; i++) { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((x) => x.type === 'page'); if (!alvo) await espera(100); }
  const s = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => { s.onopen = r; }); let id = 0; const pend = new Map(), erros = [];
  s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const q = pend.get(m.id); pend.delete(m.id); m.error ? q[1](new Error(m.error.message)) : q[0](m.result); } else if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) erros.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ')); };
  const cmd = (method, params = {}) => new Promise((ok, no) => { pend.set(++id, [ok, no]); s.send(JSON.stringify({ id, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await cmd('Page.navigate', { url });
  const js = async (exp) => { const r = await cmd('Runtime.evaluate', { expression: exp, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const mouse = (type, x, y, button = 'none', extra = {}) => cmd('Input.dispatchMouseEvent', { type, x, y, button, clickCount: type === 'mouseMoved' ? 0 : 1, ...extra }), COD = { Space: [' ', 32], KeyE: ['e', 69], KeyQ: ['q', 81], KeyF: ['f', 70], KeyA: ['a', 65], KeyD: ['d', 68], Escape: ['Escape', 27], KeyR: ['r', 82], KeyZ: ['z', 90], KeyX: ['x', 88], KeyC: ['c', 67], KeyV: ['v', 86], KeyB: ['b', 66], Digit1: ['1', 49], Digit2: ['2', 50], Digit3: ['3', 51], Digit4: ['4', 52] };
  const nav = { cmd, js, erros, espera, w, h, mover: (x, y) => mouse('mouseMoved', x, y), baixar: (x, y, b = 'left') => mouse('mousePressed', x, y, b), soltar: (x, y, b = 'left') => mouse('mouseReleased', x, y, b),
    async clicar(x, y, b = 'left') { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, b); await mouse('mouseReleased', x, y, b); },
    async clicarEm(sel) { const r = await js(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width]})()`); if (!r[2]) throw new Error('invisível: ' + sel); await nav.clicar(r[0], r[1]); },
    tecla: (code, tipo = 'keyDown') => cmd('Input.dispatchKeyEvent', { type: tipo, code, key: COD[code][0], windowsVirtualKeyCode: COD[code][1] }), async toque(code, ms = 60) { await nav.tecla(code); await espera(ms); await nav.tecla(code, 'keyUp'); },
    async ate(exp, ms = 30000) { const t = Date.now(); while (Date.now() - t < ms) { if (await js(exp)) return true; await espera(60); } throw new Error('tempo esgotado: ' + exp); },
    async foto(arq, escala = 1) { const r = await cmd('Page.captureScreenshot', { format: arq.endsWith('.jpg') ? 'jpeg' : 'png', ...(arq.endsWith('.jpg') ? { quality: 86 } : {}), clip: { x: 0, y: 0, width: w, height: h, scale: escala } }); writeFileSync(arq, Buffer.from(r.data, 'base64')); },
    async fechar() { try { await Promise.race([cmd('Browser.close'), espera(2500)]); } catch { /* já fechou */ } p.kill(); await espera(500); try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* o sistema limpa depois */ } } };
  return nav;
}
