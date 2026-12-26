// Drives a headless Chrome on the machine's own graphics chip, for the scripts that photograph the live model
// (pictures.mjs, brochures.mjs). The dev server has to be running; PORT=5174 if it is on another port.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SITE = `http://localhost:${process.env.PORT || 5173}`;
export const wait = ms => new Promise(r => setTimeout(r, ms));

// one Chrome on the machine's own graphics chip, driven over its debugging port
export async function browser(width, height, scale = 1) {
  const profile = mkdtempSync(join(tmpdir(), 'tamala-pictures-'));
  const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--disable-component-update', '--disable-background-networking', '--hide-scrollbars', '--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/[^\s]+/); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 15000); });
  const pages = await (await fetch(`http://127.0.0.1:${new URL(address).port}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const open = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (open.has(m.id)) { open.get(m.id)(m.result); open.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
  // waits for the time and for enough drawn frames: on a busy machine frames are few, and the model only moves when it draws
  const settle = ms => run(`new Promise(done => { const t0 = performance.now(); let n = 0; const f = () => { n++; if (performance.now() - t0 >= ${ms} && n >= ${Math.ceil(ms / 50)}) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); })`);
  // the screen as a PNG; one flat colour means the model was not drawn yet, so it looks again
  const picture = async () => { for (let i = 0; i < 5; i++) { const png = Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'), { channels } = await sharp(png).stats(); if (channels.slice(0, 3).some(c => c.stdev > 4)) return png; await settle(600); } throw new Error('the picture stayed empty'); };
  return {
    run, send, settle, picture,
    async page(path, hide) {
      await send('Page.navigate', { url: `${SITE}${path}?tier=high` });
      for (let i = 0; ; i++) { await wait(200); if (i > 150) throw new Error(`${path}: the model did not start`); if (await run(`(() => { const e = window.__stage && __stage.engine; if (!e || !__stage.opened) return false; e.skip(); return !document.querySelector('.loader') && e.settled(); })()`)) break; }
      await run(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(`${hide}, :is(${hide}) * { visibility: hidden !important; }`)}; document.head.append(s); })()`); await settle(1200);
    },
    // go to a scene (how far through it) and take the picture once everything has settled
    async shot(beat, t) {
      await run(`(async () => { const e = document.querySelector('[data-beat="${beat}"]').getBoundingClientRect(), y = e.top + scrollY + ${t} * Math.max(0, e.height - innerHeight); (await import('/src/smooth.js')).scrollToY(y, { immediate: true }); })()`); await settle(1700);
      for (let i = 0; i < 60 && !(await run('__stage.engine.settled()')); i++) await settle(100); return picture();
    },
    // Chrome's profile is some 60 MB: it goes once Chrome has let go of it
    async close() { ws.close(); const gone = once(chrome, 'exit'); chrome.kill('SIGKILL'); await gone; rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); },
  };
}
