// Writes the loader into index.html (vite.config.js calls it, in development and in the build): its few styles, the Telugu word, and the
// script that draws the muggu (src/doorstep.js). It is there with the first bytes of the page, so it shows before anything else has loaded.
import { readFileSync } from 'node:fs';
import { transform } from 'esbuild';
import { PLAZA } from '../src/world/muggu.js';
import { hand, begin } from '../src/doorstep.js';

const TE = JSON.parse(readFileSync(new URL('../src/telugu.json', import.meta.url), 'utf8')).welcome;
// how long a line of curves is, in its own units: the pen has to know, to draw a part of it
function long(d) {
  const n = d.match(/-?\d*\.?\d+/g).map(Number); let [x, y] = n, all = 0;
  for (let i = 2; i + 5 < n.length; i += 6) { const [a, b, c, e, X, Y] = n.slice(i, i + 6); let px = x, py = y; for (let s = 1; s <= 48; s++) { const t = s / 48, u = 1 - t, qx = u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * X, qy = u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * Y; all += Math.hypot(qx - px, qy - py); px = qx; py = qy; } x = X; y = Y; }
  return +all.toFixed(3);
}
// it stands as tall as the model behind it (100lvh), so the drawing lies exactly where the plaza's muggu will be. Not quite solid (.999):
// what a browser cannot see through it does not paint, and then the page would be painted in the very moment the loader begins to fade
const STYLE = `html{background:#0c241e}body{margin:0}.loader{opacity:.999;position:fixed;inset:0 0 auto;height:100vh;height:100lvh;z-index:60;background:#0c241e;color:#f7f4eb;pointer-events:none}.loader canvas{position:absolute;left:50%;top:44%;translate:-50% -50%}.loader svg{position:absolute;left:50%;bottom:calc(clamp(30px,7vh,72px) + 100lvh - 100svh);translate:-50% 0;height:30px;width:auto;fill:currentColor;overflow:visible}`;

export async function doorstep(parts) {
  const data = { dots: PLAZA.dots, paths: PLAZA.paths.map(d => [d, long(d)]), parts };
  const { code } = await transform(`(()=>{const hand=${hand};(${begin})(hand,${JSON.stringify(data)})})()`, { minify: true, target: 'es2020' });
  return {
    style: `<style>${STYLE}</style>`,
    body: `<div class="loader" aria-hidden="true"><canvas></canvas><svg viewBox="${TE.box.join(' ')}"><path d="${TE.d}"/></svg></div>\n<script>${code.trim()}</script>`,
  };
}
