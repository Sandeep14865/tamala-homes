// Photographs the live model. Two uses: the stills that stand in where the model can't run (public/media/day), and the
// pictures a shared link shows (public/share*.jpg). Run it again after the model or a camera script changes.
// Needs `npm run dev` running (PORT=5174 if it is on another port). Run: node scripts/pictures.mjs [stills|share]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SITE = `http://localhost:${process.env.PORT || 5173}`, pub = resolve(import.meta.dirname, '../public'), only = process.argv[2];
const wait = ms => new Promise(r => setTimeout(r, ms));

// one Chrome on the machine's own graphics chip, driven over its debugging port
async function browser(width, height) {
  const profile = mkdtempSync(join(tmpdir(), 'tamala-pictures-'));
  const chrome = spawn(CHROME, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars', '--use-angle=metal', '--ignore-gpu-blocklist', `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/[^\s]+/); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Chrome did not start')), 15000); });
  const pages = await (await fetch(`http://127.0.0.1:${new URL(address).port}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const open = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (open.has(m.id)) { open.get(m.id)(m.result); open.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    run,
    async page(path, hide) {
      await send('Page.navigate', { url: `${SITE}${path}?tier=high` });
      for (let i = 0; ; i++) { await wait(200); if (i > 150) throw new Error(`${path}: the model did not start`); if (await run(`(() => { const e = window.__stage && __stage.engine; if (!e || !__stage.opened) return false; e.skip(); return !document.querySelector('.loader') && e.settled(); })()`)) break; }
      await run(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(`${hide} { visibility: hidden !important; }`)}; document.head.append(s); })()`); await wait(1200);
    },
    // go to a scene (how far through it) and take the picture once everything has settled
    async shot(beat, t) {
      await run(`(async () => { const e = document.querySelector('[data-beat="${beat}"]').getBoundingClientRect(), y = e.top + scrollY + ${t} * Math.max(0, e.height - innerHeight); (await import('/src/smooth.js')).scrollToY(y, { immediate: true }); })()`); await wait(1700);
      return Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
    },
    close() { ws.close(); chrome.kill('SIGKILL'); try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still be letting go of it */ } },
  };
}

const HOME = [['hero', 0], ['dive', 0.36], ['p0', 0.5], ['p1', 0.5], ['p2', 0.5], ['build', 0.97], ['flat', 0.6], ['life', 0.17], ['town', 0.6], ['visit', 0.4], ['foot', 0.92]], PROJECTS = ['arundelpet', 'amaravati-road', 'gorantla'];
async function stills(kind, width, height) {
  const b = await browser(width, height), dir = resolve(pub, 'media/day'); mkdirSync(dir, { recursive: true });
  const save = async (name, png) => { const o = await sharp(png).webp({ quality: 74, effort: 5 }).toFile(resolve(dir, `${name}-${kind}.webp`)); console.log(`media/day/${name}-${kind}.webp  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); for (const [beat, t] of HOME) await save(beat, await b.shot(beat, t));
    for (const [i, k] of PROJECTS.entries()) { await b.page(`/projects/${k}`, '.page'); await save(`night${i}`, await b.shot('avail', 0.5)); }
  } finally { b.close(); }
}
async function share() {
  const b = await browser(1200, 630), save = async (name, png) => { const o = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(resolve(pub, name)); console.log(`${name}  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); await save('share.jpg', await b.shot('hero', 0));
    for (const k of PROJECTS) { await b.page(`/projects/${k}`, '.nav, .side__go'); await save(`share-${k}.jpg`, await b.shot('phero', 0)); }
  } finally { b.close(); }
}
await Promise.all([...(only === 'share' ? [] : [stills('w', 1600, 1000), stills('t', 800, 1600)]), ...(only === 'stills' ? [] : [share()])]);
process.exit(0);
