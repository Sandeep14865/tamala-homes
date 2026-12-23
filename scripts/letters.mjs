// Reads the outlines of the letters in TAMALA HOMES out of the brand typeface (Anek Latin, condensed, extra bold) and
// writes them as plain polygons for the model, where they are the walls of a house (src/world/homes.js). Run: node scripts/letters.mjs
// One unit is the height of a capital; x runs right, y runs DOWN from the top of the letter.
import * as fontkit from 'fontkit';
import clip from 'polygon-clipping';
import { writeFileSync } from 'node:fs';

const font = fontkit.openSync('node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2')
  .getVariation({ wght: 800, wdth: 82 });
const cap = font.capHeight || font.layout('H').glyphs[0].bbox.maxY;
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

function outline(ch) {
  const run = font.layout(ch), g = run.glyphs[0], rings = [];
  let ring = null, at = [0, 0];
  const put = (x, y) => { const p = [x / cap, 1 - y / cap]; const l = ring[ring.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-4) ring.push(p); at = [x, y]; };
  for (const { command, args: a } of g.path.commands) {
    if (command === 'moveTo') { ring = []; rings.push(ring); put(a[0], a[1]); }
    else if (command === 'lineTo') put(a[0], a[1]);
    else if (command === 'quadraticCurveTo') { const [x0, y0] = at; for (let i = 1; i <= 7; i++) { const t = i / 7, u = 1 - t; put(u * u * x0 + 2 * u * t * a[0] + t * t * a[2], u * u * y0 + 2 * u * t * a[1] + t * t * a[3]); } }
    else if (command === 'bezierCurveTo') { const [x0, y0] = at; for (let i = 1; i <= 9; i++) { const t = i / 9, u = 1 - t; put(u ** 3 * x0 + 3 * u * u * t * a[0] + 3 * u * t * t * a[2] + t ** 3 * a[4], u ** 3 * y0 + 3 * u * u * t * a[1] + 3 * u * t * t * a[3] + t ** 3 * a[5]); } }
  }
  for (const r of rings) { const f = r[0], l = r[r.length - 1]; if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-3) r.pop(); }
  // a variable font draws a letter as overlapping strokes: join them into one outline. Strokes all turn the same way as
  // the biggest ring; a ring that turns the other way is a hole
  const big = Math.sign(area([...rings].sort((p, q) => Math.abs(area(q)) - Math.abs(area(p)))[0]));
  const poly = r => [[...r, r[0]]];
  const solid = clip.union(...rings.filter(r => Math.sign(area(r)) === big).map(poly));
  const holes = rings.filter(r => Math.sign(area(r)) !== big).map(poly);
  const shape = holes.length ? clip.difference(solid, ...holes) : solid;
  const fix = (r, sign) => { const q = r.slice(0, -1); return (Math.sign(area(q)) === sign ? q : q.reverse()).map(p => p.map(v => +v.toFixed(4))); };
  return {
    w: +(run.advanceWidth / cap).toFixed(4),
    shapes: shape.map(([o, ...hs]) => ({ outer: fix(o, 1), holes: hs.filter(h => Math.abs(area(h)) > 1e-3).map(h => fix(h, -1)) })),
  };
}
const out = {};
for (const ch of 'TAMLHOES') out[ch] = outline(ch);
writeFileSync('src/world/letters.json', JSON.stringify(out));
for (const [k, v] of Object.entries(out)) console.log(k, v.w, v.shapes.map(s => `${s.outer.length}+${s.holes.map(h => h.length)}`).join(' '));
for (const w of ['TAMALA', 'HOMES']) console.log(w, [...w].reduce((a, c) => a + out[c].w, 0).toFixed(3));
