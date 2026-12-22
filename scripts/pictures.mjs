// Photographs the live model. Two uses: the stills that stand in where the model can't run (public/media/day), and the
// pictures a shared link shows (public/share*.jpg). Run it again after the model or a camera script changes.
// Needs `npm run dev` running (PORT=5174 if it is on another port). Run: node scripts/pictures.mjs [stills|share]
// or only some of the stills: node scripts/pictures.mjs stills hero dive
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { browser } from './chrome.mjs';

const pub = resolve(import.meta.dirname, '../public'), only = process.argv[2], some = process.argv.slice(3), want = name => !some.length || some.includes(name);
const HOME = [['hero', 0], ['dive', 0.36], ['p0', 0.5], ['p1', 0.5], ['p2', 0.5], ['build', 0.97], ['flat', 0.6], ['life', 0.17], ['town', 0.6], ['visit', 0.4], ['foot', 0.92]], PROJECTS = ['arundelpet', 'amaravati-road', 'gorantla'];
async function stills(kind, width, height, scale) {
  const b = await browser(width, height, scale), dir = resolve(pub, 'media/day'); mkdirSync(dir, { recursive: true });
  const save = async (name, png) => { const o = await sharp(png).webp({ quality: 74, effort: 5 }).toFile(resolve(dir, `${name}-${kind}.webp`)); console.log(`media/day/${name}-${kind}.webp  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); for (const [beat, t] of HOME) if (want(beat)) await save(beat, await b.shot(beat, t));
    for (const [i, k] of PROJECTS.entries()) if (want(`night${i}`)) { await b.page(`/projects/${k}`, '.page'); await save(`night${i}`, await b.shot('avail', 0.5)); }
  } finally { await b.close(); }
}
async function share() {
  const b = await browser(1200, 630), save = async (name, png) => { const o = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(resolve(pub, name)); console.log(`${name}  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); await save('share.jpg', await b.shot('hero', 0));
    for (const k of PROJECTS) { await b.page(`/projects/${k}`, '.nav, .side__go'); await save(`share-${k}.jpg`, await b.shot('phero', 0)); }
  } finally { await b.close(); }
}
// the wide ones are 1600 by 1000 too, but taken in a small laptop's window: words take more of it, and the buildings stand clear of them
await Promise.all([...(only === 'share' ? [] : [stills('w', 1280, 800, 1.25), stills('t', 800, 1600)]), ...(only === 'stills' ? [] : [share()])]);
process.exit(0);
