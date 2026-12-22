// Makes the brochures people download (public/brochures/*.pdf): eight pages each, one for every project and one for the
// company. The pictures are taken from the live model and the words come from content.js and data.js, so a changed fact or
// plan only needs another run. The page is A5: it prints at A4 without changing shape, and on a phone the type is large
// enough to read. The look is in brochure.css. Needs `npm run dev` running (PORT=5174 if it is on another port).
// Run: node scripts/brochures.mjs            all four, about a minute
//      node scripts/brochures.mjs gorantla   just that one, sooner
// Links point at SITE_URL, or at the GitHub Pages address.
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { browser } from './chrome.mjs';
import { PAGES, ORDER, STAGES, AMENITIES, HOURS } from '../src/content.js';
import { PLANS, MAP } from '../src/data.js';

const root = resolve(import.meta.dirname, '..'), OUT = resolve(root, 'public/brochures'), PAPER = [241, 242, 236];
const SITE = (process.env.SITE_URL || 'https://sandeep14865.github.io/tamala-homes').replace(/\/+$/, '');
const uri = (buf, type = 'image/jpeg') => `data:${type};base64,${buf.toString('base64')}`;

/* ---------- pictures ---------- */
// where the camera stands for each: the same words the page's own camera script uses (src/scripts.js)
const A = { x: 62, y: 15, z: 34, r: 90, tilt: 0.45, thick: 620, near: 1, birds: 1 };
const B = { x: 66, y: 23, z: -334, r: 120, rest: 1, tilt: 0.45, thick: 620, near: 1 };
const G = { x: -16, y: 22, z: -712, r: 150, tilt: 0.45, thick: 620, near: 1, build: 1 };
const PAGE = [1240, 1754], BAND = [1240, 700], HALF = [1240, 960];
// for each project: the cover, the band over its facts, the back page at night, and its page in the company's brochure
const SHOTS = {
  arundelpet: [
    [PAGE, { ...A, yaw: -40, pitch: 9, w: 58, sy: 0.13, hour: 'r1.5' }], [BAND, { ...A, yaw: -20, pitch: 13, w: 92, sy: 0.02, hour: 'r2.6' }],
    [PAGE, { ...A, yaw: -28, pitch: 7, w: 62, sy: 0.08, hour: 's1.1', birds: 0 }], [HALF, { ...A, yaw: 34, pitch: 9, w: 82, sy: 0.04, hour: 's-1.6' }]],
  'amaravati-road': [
    [PAGE, { ...B, yaw: -24, pitch: 11, w: 126, sy: 0.275, hour: 's-1.4' }], [BAND, { ...B, yaw: -10, pitch: 13, w: 152, sy: 0.02, hour: 'n-1' }],
    [PAGE, { ...B, yaw: -28, pitch: 7, w: 114, sy: 0.16, hour: 's1.1', avail: 1 }, { free: 'amaravati-road' }], [HALF, { ...B, yaw: -44, pitch: 9, w: 140, sy: 0.06, hour: 'n-1.6' }]],
  gorantla: [
    [PAGE, { ...G, yaw: -24, pitch: 8, w: 154, sy: 0.27, hour: 's-0.9', kites: 1 }], [BAND, { ...G, x: -20, y: 1.5, z: -651, yaw: 21, pitch: 17, w: 58, r: 60, hour: 's-1.5', thick: 420, kites: 1 }],
    [PAGE, { ...G, yaw: -28, pitch: 7, w: 148, sy: 0.08, hour: 's1.1', avail: 1 }, { free: 'gorantla' }], [HALF, { ...G, yaw: 22, pitch: 12, w: 182, sy: 0.05, hour: 's-1.3', kites: 1 }]],
};
const TOWN = { x: 22, y: 0, z: -268, yaw: 0, pitch: 62, w: 1110, way: 1, hour: 's0.62', r: 640, tilt: 0.3, thick: 900, near: 0.9 };
const NAME = { x: 4, z: 422, fov: 44, w: 530, pitch: 62, r: 420, tilt: 0.35 };
const FLAT = { yaw: 0, pitch: 80, w: 16.1, sy: -0.012, out: 1, study: 1, r: 12, tilt: 0, hour: 'n0.4' };
const DAY = [8, 12.5, 16.5], MAY = '2026-05-15T12:00';

const IN_PAGE = `(() => { const s = window.__stage, e = s.engine; if (!s.direct) return false;
  // the page's own sun slider plays by itself while the flat is in view; here the size, the day and the hour are ours alone
  const set = { bhk: 3, hour: null, date: null }; for (const k in set) Object.defineProperty(s.study, k, { get: () => set[k], set() {} });
  window.__look = async (shot, o) => {
    const d = await import('/src/data.js'); s.way = { from: o.from ?? 0, pick: -1 }; s.study.plan = !!o.plan; s.study.room = null; Object.assign(set, { bhk: o.bhk || 3, hour: o.hour ?? null, date: o.date ? new Date(o.date) : null });
    if (o.free) { e.M.status.show(o.free, d.flatsFor(o.free)); s.avail = { key: o.free, flat: null, index: -1, bhk: 0 }; }
    s.direct(() => [{ beat: 'hero', t: 0, ...shot }], s.key);
  };
  // a flat on plain paper: everything but the flat is put away, the ground becomes the colour of the page, and nothing glows
  window.__alone = ([r, g, b]) => {
    e.E.gl.setClearColor({ isColor: true, r: r / 255, g: g / 255, b: b / 255 }, 1); e.E.fin.grain.value = 0; Object.defineProperty(e.E.fin.bloom, 'value', { get: () => 0, set() {} });
    e.E.scene.children.forEach(x => { if (x !== e.M.drawer) Object.defineProperty(x, 'visible', { get: () => false, set() {} }); });
  };
  return true; })()`;
async function camera() {
  const b = await browser(...PAGE); await b.page('/', '.page'); if (!await b.run(IN_PAGE)) throw new Error('the camera hook is missing: is this the dev server?');
  let size = '';
  return {
    ...b,
    async look([w, h], shot, o = {}) {
      if (size !== `${w}x${h}`) { size = `${w}x${h}`; await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await b.settle(350); }
      await b.run(`__look(${JSON.stringify(shot)}, ${JSON.stringify(o)})`); await b.settle(o.wait || 700); await b.run('__stage.engine.E.scale = 1'); await b.settle(120);   // full sharpness, whatever the governor thought
      return b.picture();
    },
  };
}
const jpeg = async (png, q = 80) => uri(await sharp(png).jpeg({ quality: q, mozjpeg: true }).toBuffer());
// the lens darkens towards the corners; on paper that would show as a box, so it is taken out again
async function flatten(png) {
  const { data, info: { width: W, height: H, channels: n } } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const dark = (x, y) => 1 - ((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 0.17, gain = PAPER.map((p, c) => p / (data[(5 * W + 5) * n + c] / dark(5, 5)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = 1 / dark(x, y), i = (y * W + x) * n; for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round(data[i + c] * k * gain[c])); }
  return sharp(data, { raw: { width: W, height: H, channels: n } }).png().toBuffer();
}

// one project: its four pictures, the town with its drives lit, and where the names go on it (asked of the camera, not guessed)
async function place(cam, k) {
  const out = { pics: [] };
  for (const [size, shot, o] of SHOTS[k]) out.pics.push(await jpeg(await cam.look(size, shot, o)));
  out.town = await jpeg(await cam.look(HALF, TOWN, { from: ORDER.indexOf(k), wait: 2400 }));
  out.pins = JSON.parse(await cam.run(`(async () => { const { AT } = await import('/src/world/places.js'), e = __stage.engine, [W, H] = e.E.size2;
    const P = { arundelpet: [AT.arundelpet[0] + 4, 34, AT.arundelpet[1]], 'amaravati-road': [AT.amaravati[0], 44, AT.amaravati[1]], gorantla: [-16, 56, -716] };
    for (const k of ['station', 'hospital', 'brodipet', 'ring', 'nh16']) P[k] = [AT[k][0], 12, AT[k][1]];
    return JSON.stringify(Object.fromEntries(Object.entries(P).map(([k, p]) => { const q = e.where(p); return [k, [q[0] / W, q[1] / H]]; }))); })()`));
  return out;
}
async function places(keys) { const cam = await camera(), out = {}; try { for (const k of keys) out[k] = await place(cam, k); } finally { await cam.close(); } return out; }
// the name in buildings by day and by night, both plans, and the sun in the 3 BHK through a day
async function rest() {
  const cam = await camera(), out = { plan: {}, sun: [] };
  try {
    out.cover = await jpeg(await cam.look(PAGE, { ...NAME, sy: -0.085, hour: 'r2.35', mist: 0.35, birds: 1 }));
    out.night = await jpeg(await cam.look(PAGE, { ...NAME, w: 640, sy: 0.075, hour: 's3' }));
    // the flat has to slide out of its tower before anyone can say where it is
    await cam.look([1240, 900], { ...FLAT, x: -92, y: 25, z: -709 }, { plan: true, bhk: 2, wait: 1600 });
    const [x, y, z] = JSON.parse(await cam.run('JSON.stringify(__stage.engine.M.drawer.position.toArray())')), flat = { ...FLAT, x, y, z }; await cam.run(`__alone(${JSON.stringify(PAPER)})`);
    for (const bhk of [2, 3]) {
      const png = await cam.look([1240, 900], flat, { plan: true, bhk, wait: 2300 });
      out.plan[bhk] = { img: await jpeg(await flatten(png), 84), rooms: JSON.parse(await cam.run(`(() => { const e = __stage.engine, F = e.M.flats[${bhk}], D = e.M.drawer.position, [W, H] = e.E.size2;
        return JSON.stringify(F.rooms.filter(r => r.list !== false).map(r => { const [x, z] = F.centre(r), q = e.where([D.x + x, D.y + 0.2, D.z + z]); return { name: r.name, w: r.w, d: r.d, open: !!r.open, x: q[0] / W, y: q[1] / H }; })); })()`)) };
    }
    for (const hour of DAY) {
      const png = await cam.look([1100, 660], { ...flat, yaw: -12, pitch: 58, w: 19.6, sy: -0.05 }, { hour, date: MAY, wait: 1900 });
      out.sun.push({ hour, img: await jpeg(await flatten(png), 82), rooms: JSON.parse(await cam.run(`JSON.stringify(__stage.engine.sunIn(${hour}, new Date('${MAY}')).filter(r => r.share > 0.035).sort((a, b) => b.share - a.share).map(r => ({ name: r.name, open: !!r.open })))`)) });
    }
  } finally { await cam.close(); }
  return out;
}
const photo = async (name, width, height) => uri(await sharp(resolve(root, 'public/media/img', name)).resize({ width, height, fit: 'cover' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer());

/* ---------- pages ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), num = n => n.toLocaleString('en-IN');
const LOGO = '<span class="logo"><svg viewBox="5 5 14 14"><path d="M6 18C6 10.5 10.5 6 18 6c0 7.5-4.5 12-12 12z"/></svg>Tamala Homes</span>';
const clock = h => `${((Math.floor(h) + 11) % 12) + 1}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`), low = n => (/^(Bedroom|Bath) \d/.test(n) ? n : `the ${n.toLowerCase()}`);
const sum = (bhk, f) => num(Math.round(PLANS[bhk].rooms.filter(f).reduce((s, r) => s + r.w * r.d, 0)));
const page = (cls, body, foot) => `<section class="pg ${cls}">${body}${foot ? `<footer><span>${foot[0]}</span><span>${foot[1]}</span></footer>` : ''}</section>`;
const facts = (rows, cls = '') => `<dl class="facts ${cls}">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const cover = (img, name, sub, state, i) => page(name ? 'cover' : 'cover cover--name', `<img class="bleed" src="${img}" alt="">${name ? `${LOGO}<h1>${name}</h1>` : ''}<p class="sub">${esc(sub)}</p>${state ? `<p class="state state--${i}">${esc(state)}</p>` : ''}`);
const plan = (bhk, F, foot) => page('paper', `<h2>${PLANS[bhk].label}, ${num(PLANS[bhk].area)} sq ft</h2>
  <div class="plan"><img src="${F.plan[bhk].img}" alt="Floor plan of the ${PLANS[bhk].label} flat">${F.plan[bhk].rooms.filter(r => r.w * r.d > 70).map(r => `<span style="left:${(r.x * 100).toFixed(2)}%;top:${(r.y * 100).toFixed(2)}%"><b>${r.name}</b>${r.w} × ${r.d}</span>`).join('')}</div>
  <p class="note">North is up and the front door faces east. Room sizes are in feet.</p>
  <dl class="facts facts--3"><div><dt>Carpet</dt><dd>${sum(bhk, r => !r.open)} sq ft</dd></div><div><dt>Balconies</dt><dd>${sum(bhk, r => r.open)} sq ft</dd></div><div><dt>Super built-up</dt><dd>${num(PLANS[bhk].area)} sq ft</dd></div></dl>
  <ul class="rooms">${F.plan[bhk].rooms.map(r => `<li><span>${r.name}</span><span>${r.w} × ${r.d} ft</span></li>`).join('')}</ul>`, foot);
const sunny = s => { const inside = s.rooms.filter(r => !r.open).slice(0, 3), out = s.rooms.filter(r => r.open); return inside.length ? `Direct sun in ${list(inside.map(r => low(r.name)))}.` : out.length ? `Sun only on ${list(out.map(r => low(r.name)))}.` : 'No direct sun inside at this hour.'; };
const contact = (img, heading, lead, links) => page('night', `<img class="bleed" src="${img}" alt="">${LOGO}<h2>${esc(heading)}</h2><p class="lead">${esc(lead)}</p>
  <div class="office"><div><h3>Sales office</h3><p>Brodipet, Guntur</p></div><div><h3>Hours</h3>${HOURS.map(([d, t]) => `<p>${d}<br>${t}</p>`).join('')}</div><div><h3>On our website</h3>${links.map(([t, u]) => `<p><a href="${SITE}${u}">${t}</a></p>`).join('')}</div></div>
  <p class="small">Sizes and dates are indicative until the sale agreement. Some photographs show flats and amenities of the kind we build, not the project itself. The pictures of the buildings and the town are our own model.</p>`);

// what the grounds of the two larger projects hold (Arundelpet's are among its facts)
const MORE = { 'amaravati-road': "Lap pool, clubhouse, gym and children's play area", gorantla: "Lap pool, clubhouse, garden pavilion and children's play area" };
const PIN = ['station', 'hospital', 'brodipet', 'ring', 'nh16'];
async function projectBook(k, T, F) {
  const p = PAGES[k], i = ORDER.indexOf(k), foot = n => [p.name, n], am = (p.facts.find(([f]) => f === 'Amenities') || [, MORE[k]])[1];
  const g = await Promise.all(p.gallery.map(([src], n) => (n ? photo(src, 640, 430) : photo(src, 1240, 800))));
  const pin = (key, html, cls = '') => { const [x, y] = T[k].pins[key]; return `<span class="pin ${cls}${x > 0.62 ? ' is-left' : ''}" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%"><i></i><b>${html}</b></span>`; };
  return [
    cover(T[k].pics[0], p.short, p.title, p.status, i),
    page('paper has-band', `<img class="band" src="${T[k].pics[1]}" alt=""><h2>${esc(p.overviewH)}</h2><p class="lead">${esc(p.overviewP)}</p>${facts([...p.facts.filter(([f]) => f !== 'Amenities'), ['Amenities', am]], 'facts--end')}`, foot(2)),
    plan(3, F, foot(3)), plan(2, F, foot(4)),
    page('paper', `<h2>Where the sun falls in a 3 BHK</h2><p class="lead">Worked out for Guntur on 15 May, for a flat with nothing built in front of it.</p>${F.sun.map(s => `<div class="sun"><img src="${s.img}" alt=""><div><h3>${clock(s.hour)}</h3><p>${sunny(s)}</p></div></div>`).join('')}`, foot(5)),
    page('paper', `<h2>Inside a finished flat</h2><div class="wall">${g.map(src => `<img src="${src}" alt="">`).join('')}</div>`, foot(6)),
    page('dusk has-band', `<div class="band band--town"><img src="${T[k].town}" alt="">${ORDER.map(o => pin(o, PAGES[o].short, `pin--home${o === k ? ' is-on' : ''}`)).join('')}${MAP.landmarks.map((l, n) => pin(PIN[n], esc(l.name))).join('')}</div><h2>Getting around from ${esc(p.short)}</h2><ul class="times">${MAP.landmarks.map(l => `<li><span>${esc(l.name)}</span><span>${l.min[k]} min</span></li>`).join('')}</ul><p class="note">Drive times on a weekday morning. The town in the picture is a model, not a survey.</p>`, foot(7)),
    contact(T[k].pics[2], `Visit ${p.short} this week`, 'Tell us a day. We call to confirm a time and send a car from our office in Brodipet.', [['Book a site visit', `/projects/${k}/#visit`], ['See the flats still free', `/projects/${k}/#availability`]]),
  ];
}
async function companyBook(T, F) {
  const foot = n => ['Tamala Homes', n], some = (k, names) => names.map(n => PAGES[k].facts.find(([f]) => f === n)).filter(Boolean);
  const am = await Promise.all(AMENITIES.map(([, , src]) => photo(src, 640, 256))), st = await Promise.all(STAGES.map(([, , src]) => photo(src, 560, 400)));
  return [
    cover(F.cover, '', '2 and 3 BHK apartments in Guntur'),
    ...ORDER.map((k, i) => page('paper has-band tallband', `<img class="band" src="${T[k].pics[3]}" alt=""><p class="state state--${i}">${esc(PAGES[k].status)}</p><h1>${PAGES[k].short}</h1><p class="lead">${esc(PAGES[k].card)}</p>${facts(some(k, ['Tower', 'Towers', 'Types', 'Sizes', 'Price']))}`, foot(i + 2))),
    page('paper', `<h2>Two flats, both laid out by Vastu</h2><p class="lead">The entrance faces east, the pooja room sits in the north-east, the kitchen in the south-east and the master bedroom in the south-west.</p>${[3, 2].map(b => `<div class="pair"><img src="${F.plan[b].img}" alt="Floor plan of the ${PLANS[b].label} flat"><div><h3>${PLANS[b].label}</h3><p><b>${sum(b, r => !r.open)}</b> sq ft carpet</p><p><b>${sum(b, r => r.open)}</b> sq ft of balconies</p><p><b>${num(PLANS[b].area)}</b> sq ft super built-up</p></div></div>`).join('')}`, foot(5)),
    page('paper has-band', `<img class="band" src="${T.gorantla.pics[1]}" alt=""><h2>A garden below your windows</h2><div class="am">${AMENITIES.map(([n, t], j) => `<div><img src="${am[j]}" alt=""><h3>${esc(n)}</h3><p>${esc(t)}</p></div>`).join('')}</div>`, foot(6)),
    page('paper', `<h2>Four stages from booking to keys</h2><ol class="stages">${STAGES.map(([n, t], j) => `<li><img src="${st[j]}" alt=""><div><h3>${esc(n)}</h3><p>${esc(t)}</p></div></li>`).join('')}</ol>`, foot(7)),
    contact(F.night, 'Site visits, seven days a week', 'Tell us the project and a day. We call to confirm a time and send a car from the office in Brodipet.', [['Book a site visit', '/#visit'], ['See the three projects', '/#projects']]),
  ];
}

/* ---------- print ---------- */
const FONT = uri(readFileSync(resolve(root, 'node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2')), 'font/woff2');
const CSS = `@font-face { font-family: Anek; src: url(${FONT}) format('woff2'); font-weight: 100 800; font-stretch: 75% 125%; }\n${readFileSync(resolve(import.meta.dirname, 'brochure.css'), 'utf8')}`;
// runs in the page before it is printed: the cover's name is made as wide as the page allows, and a page that is too full says so
const SETTLE = `(async () => {
  await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  document.querySelectorAll('.cover h1').forEach(h => { h.style.display = 'inline-block'; h.style.fontSize = Math.min(118, 84 * (124 * 96 / 25.4) / h.offsetWidth) + 'pt'; h.style.display = ''; });
  return [...document.querySelectorAll('.pg')].map((p, i) => {
    const f = p.querySelector('footer'), limit = f ? f.getBoundingClientRect().top - 6 : p.getBoundingClientRect().bottom - 20;
    const low = Math.max(...[...p.querySelectorAll('*')].filter(e => !e.closest('footer, .bleed') && getComputedStyle(e).position !== 'absolute').map(e => e.getBoundingClientRect().bottom));
    return low > limit ? 'page ' + (i + 1) + ' runs over by ' + Math.round(low - limit) + ' px' : ''; }).filter(Boolean).join('; '); })()`;
async function print(books) {
  const b = await browser(560, 794);
  try {
    for (const [file, title, pages] of books) {
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${pages.join('')}</body></html>`;
      if (process.env.HTML) writeFileSync(resolve(process.env.HTML, `${file}.html`), html);
      const { frameTree } = await b.send('Page.getFrameTree'); await b.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
      const over = await b.run(SETTLE), { data } = await b.send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, generateTaggedPDF: true }), to = resolve(OUT, `${file}.pdf`);
      writeFileSync(to, Buffer.from(data, 'base64')); console.log(`brochures/${file}.pdf  ${Math.round(statSync(to).size / 1024)} KB  ${over || 'every page fits'}`);
    }
  } finally { await b.close(); }
}

mkdirSync(OUT, { recursive: true });
const want = process.argv.slice(2), all = [...ORDER, 'tamala-homes'], books = want.length ? all.filter(k => want.includes(k)) : all; if (!books.length) throw new Error(`Which one? ${all.join(', ')}`);
const [T, F] = await Promise.all([places(books.includes('tamala-homes') ? ORDER : books), rest()]);   // two browsers at once is what a small Mac can take
await print(await Promise.all(books.map(async k => (k === 'tamala-homes' ? [k, 'Tamala Homes: 2 and 3 BHK apartments in Guntur', await companyBook(T, F)] : [k, `${PAGES[k].name}: ${PAGES[k].title}`, await projectBook(k, T, F)]))));
process.exit(0);
