// Иконки сайта и картинка для превью в поиске/соцсетях: node deploy-site/brand/make.mjs (нужен Chrome)
import { spawn } from 'node:child_process'; import { writeFileSync, readFileSync } from 'node:fs'; import { pathToFileURL, fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const D = dirname(fileURLToPath(import.meta.url)), port = 9399, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${process.env.TEMP}/brand-chrome`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
let v; for (let i = 0; i < 40 && !v; i++) { await sleep(250); try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch {} }
const shot = async (url, w, h, out, transparent) => {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const P = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && P.has(m.id)) { P.get(m.id)(m.result); P.delete(m.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; P.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  if (transparent) await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send('Page.navigate', { url }); await sleep(url.includes('og.html') ? 4000 : 600);
  const s = await send('Page.captureScreenshot', { format: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: 88, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(join(D, out), Buffer.from(s.data, 'base64')); ws.close();
};
const wrap = (n, f = 'icon.svg') => pathToFileURL(join(D, 'wrap.html')).href + '?' + n + '&' + f;
// apple-touch (180) — без скругления: телефон скругляет сам, иначе чёрные углы
for (const n of [16, 32, 48, 192, 512]) await shot(wrap(n), n, n, `icon-${n}.png`, true);
await shot(wrap(180, 'icon-full.svg'), 180, 180, 'icon-180.png', true);
await shot(pathToFileURL(join(D, 'og.html')).href, 1200, 630, 'og.jpg');
ch.kill();
// favicon.ico — PNG внутри ICO (16, 32, 48)
const imgs = [16, 32, 48].map((n) => [n, readFileSync(join(D, `icon-${n}.png`))]);
const head = Buffer.alloc(6 + 16 * imgs.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
let off = head.length; imgs.forEach(([n, b], i) => { const o = 6 + 16 * i; head[o] = n; head[o + 1] = n; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length; });
writeFileSync(join(D, 'favicon.ico'), Buffer.concat([head, ...imgs.map(([, b]) => b)]));
console.log('✓ иконки и og.jpg готовы');
