// Draws the few Telugu words the site sets large as outlines, so nobody downloads a 140 KB font for three words.
// Run: node scripts/telugu.mjs
import * as fontkit from 'fontkit';
import { writeFileSync } from 'node:fs';
const font = fontkit.openSync('node_modules/@fontsource-variable/anek-telugu/files/anek-telugu-telugu-standard-normal.woff2').getVariation({ wght: 600, wdth: 100 });
const WORDS = { morning: 'శుభోదయం', night: 'శుభ రాత్రి', guntur: 'గుంటూరు' };
const out = {};
for (const [k, text] of Object.entries(WORDS)) {
  const run = font.layout(text); let x = 0, d = '', x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const n = v => Math.round(v);
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i], ox = x + p.xOffset, oy = p.yOffset;
    for (const { command, args: a } of g.path.commands) {
      const q = []; for (let j = 0; j < a.length; j += 2) { const X = a[j] + ox, Y = -(a[j + 1] + oy); q.push(`${n(X)} ${n(Y)}`); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      d += { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }[command] + q.join(' ');
    }
    x += p.xAdvance;
  });
  out[k] = { text, box: [n(x0) - 8, n(y0) - 8, n(x1 - x0) + 16, n(y1 - y0) + 16], d };
}
writeFileSync('src/telugu.json', JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k} ${v.box.slice(2)} ${v.d.length} chars`).join('\n'));
