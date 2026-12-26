// Photographs the live model. Two uses: the stills that stand in where the model can't run (public/media/day), and the
// pictures a shared link shows (public/share*.jpg). Run it again after the model or a camera script changes.
// Needs `npm run dev` running (PORT=5174 if it is on another port). Run: node scripts/pictures.mjs [stills|share]
// or only some of the stills: node scripts/pictures.mjs stills hero dive
// The samples on the finishes card (public/media/finish) come from the finishes' own code: node scripts/pictures.mjs finishes
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { browser } from './chrome.mjs';

const pub = resolve(import.meta.dirname, '../public'), only = process.argv[2], some = process.argv.slice(3), want = name => !some.length || some.includes(name);
const HOME = [['hero', 0], ['dive', 0.75], ['p0', 0.5], ['p1', 0.5], ['p2', 0.5], ['build', 0.65], ['flat', 0.6], ['life', 0.17], ['town', 0.6], ['visit', 0.4], ['foot', 0.92]], PROJECTS = ['arundelpet', 'amaravati-road', 'gorantla'];
async function stills(kind, width, height, scale) {
  const b = await browser(width, height, scale), dir = resolve(pub, 'media/day'); mkdirSync(dir, { recursive: true });
  const save = async (name, png) => { const o = await sharp(png).webp({ quality: 74, effort: 5 }).toFile(resolve(dir, `${name}-${kind}.webp`)); console.log(`media/day/${name}-${kind}.webp  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); for (const [beat, t] of HOME) if (want(beat)) await save(beat, await b.shot(beat, t));
    // on a project's page: its towers at dusk, with no flat picked (a still can't follow the board), the view from a balcony, and once the living room the finishes are chosen in.
    // Amaravati Road is shown finished where its flats are chosen, so its last scene has a picture of its own, as the site is now
    for (const [i, k] of PROJECTS.entries()) { const list = [[`night${i}`, 'avail', 0.5], [`view${i}`, 'sight', 0.45], ...(k === 'gorantla' ? [['finish', 'finish', 0.4]] : []), ...(k === 'amaravati-road' ? [['visit1', 'visit', 0.4]] : [])].filter(l => want(l[0])); if (!list.length) continue; await b.page(`/projects/${k}`, '.page'); for (const [name, beat, t] of list) { if (beat === 'avail') await b.run('void (__stage.avail = { ...__stage.avail, flat: null, near: false })'); await save(name, await b.shot(beat, t)); } }
  } finally { await b.close(); }
}
async function share() {
  const b = await browser(1200, 630), save = async (name, png) => { const o = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(resolve(pub, name)); console.log(`${name}  ${Math.round(o.size / 1024)} KB`); };
  try {
    await b.page('/', '.page'); await save('share.jpg', await b.shot('hero', 0));
    for (const k of PROJECTS) { await b.page(`/projects/${k}`, '.nav, .side__go'); await save(`share-${k}.jpg`, await b.shot('phero', 0)); }
  } finally { await b.close(); }
}
async function finishes() {
  const b = await browser(400, 300), dir = resolve(pub, 'media/finish'); mkdirSync(dir, { recursive: true });
  try { await b.page('/projects/gorantla', '.page'); for (const [name, url] of await b.run(`import('/src/world/swatches.js').then(m => m.swatches())`)) { const o = await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 82, effort: 5 }).toFile(resolve(dir, `${name}.webp`)); console.log(`media/finish/${name}.webp  ${Math.round(o.size / 1024)} KB`); } } finally { await b.close(); }
}
if (only === 'finishes') { await finishes(); process.exit(0); }
// the wide ones are 1600 by 1000 too, but taken in a small laptop's window: words take more of it, and the buildings stand clear of them
await Promise.all([...(only === 'share' ? [] : [stills('w', 1280, 800, 1.25), stills('t', 800, 1600)]), ...(only === 'stills' ? [] : [share()])]);
process.exit(0);
