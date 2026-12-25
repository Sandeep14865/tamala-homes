// The plaster model of the city: lanes, houses with their water tanks, trees, the railway, and in the south the house that
// is the name (homes.js), with its forecourt and its pool. A model, not a survey: the lanes are made up, the big roads and
// the places keep their real order along the way north. Metres; x east, z south.
import { K, Mesher, rng } from './mesher.js';
import { AT, FLOORS } from './places.js';
import { homes } from './homes.js';
import { person } from './garden.js';
export { AT };

const SPINE = [[16, 310], [16, 200], [6, 110], [-6, 20], [-12, -72], [-22, -200], [-16, -330], [-70, -470], [-128, -600], [-150, -720], [-210, -860], [-300, -1010]];
const BASE_ROADS = [
  { w: 15, p: SPINE }, { w: 13, p: [[-620, 176], [-250, 188], [16, 192], [260, 186], [640, 168]] },
  { w: 18, p: [[640, 120], [430, -60], [350, -220], [350, -480], [430, -760], [560, -1010]] },
  { w: 14, p: [[-640, -330], [-420, -430], [-250, -492], [-60, -500], [150, -496], [350, -470]] },
  { w: 13, p: [[16, AT.pool[3] + 12], [10, AT.pool[3] + 56], [-20, AT.pool[3] + 160]] }, { w: 12, p: [[-262, 188], [-268, 360], [-250, AT.pool[3] + 26], [-20, AT.pool[3] + 36], [262, AT.pool[3] + 28], [272, 360], [262, 186]] },
];
// how far it is from a spot to the edge of the nearest big road. Asked for every plot and every tree, so the roads are laid out for it piece by piece
const PIECES = BASE_ROADS.flatMap(r => r.p.slice(1).map((b, i) => { const a = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1]; return { x: a[0], z: a[1], dx, dz, dd: dx * dx + dz * dz, half: r.w / 2 }; }));
export const roadGap = (x, z) => {
  let d = 1e9;
  for (const s of PIECES) { const t = Math.min(1, Math.max(0, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.dd)), u = x - s.x - s.dx * t, v = z - s.z - s.dz * t, q = u * u + v * v, near = d + s.half; if (near > 0 && q < near * near) d = Math.sqrt(q) - s.half; }
  return d;
};
// ground kept free of houses: [x, z, half width, half depth]
const FREE = [[AT.letters[0], (292 + AT.pool[3] + 74) / 2, 214, (AT.pool[3] - 216) / 2], [AT.arundelpet[0], AT.arundelpet[1], 36, 36], [AT.amaravati[0], AT.amaravati[1], 65, 49], [AT.gorantla[0] + 8, AT.gorantla[1] - 8, 91, 83],
  [-74, -54, 66, 14], [0, -76, 900, 9], [AT.hospital[0], AT.hospital[1], 44, 34], [-190, 70, 34, 28]];
const free = (x, z, pad = 0) => FREE.some(f => Math.abs(x - f[0]) < f[2] + pad && Math.abs(z - f[1]) < f[3] + pad) || ((x - AT.lake[0]) / (104 + pad)) ** 2 + ((z - AT.lake[1]) / (74 + pad)) ** 2 < 1;
// how many floors a house may have so that every flat of our towers can still be seen over it, from whichever side
const OURS = [[AT.arundelpet[0] + 4, AT.arundelpet[1]], [AT.amaravati[0] - 23, AT.amaravati[1] - 4], [AT.amaravati[0] + 25, AT.amaravati[1] - 4]];
const lowBeside = (x, z) => Math.max(1, Math.floor((0.2 * Math.min(...OURS.map(o => Math.hypot(x - o[0], z - o[1]))) - 1.8) / 3.05));
const DU = 50, DV = 41;
const warp = (u, v) => [u + 15 * Math.sin(v * 0.0065 + 0.8) + 6 * Math.sin(v * 0.019 + u * 0.004), v + 13 * Math.sin(u * 0.0071 + 2) + 5 * Math.sin(u * 0.017 + v * 0.003)];

const WASH = ['#f3efe5', '#f3efe5', '#f0ebdf', '#ece6d7', '#ece6d7', '#e9dfc8', '#dfe5d8', '#e8d8c6', '#dbe3e0', '#efe4c4', '#f3efe5'];
const TANK = ['#2c302f', '#2c302f', '#e9ebe8', '#7ea6b4'];

// one ring drawn in (or out, below zero) by d metres, corners kept sharp
export function inset(ring, d) {
  const n = ring.length, s = Math.sign(ring.reduce((q, p, i) => { const r = ring[(i + 1) % n]; return q + p[0] * r[1] - r[0] * p[1]; }, 0));
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n];
    let e0 = [p[0] - a[0], p[1] - a[1]], e1 = [b[0] - p[0], b[1] - p[1]]; const l0 = Math.hypot(...e0) || 1, l1 = Math.hypot(...e1) || 1;
    e0 = [e0[0] / l0, e0[1] / l0]; e1 = [e1[0] / l1, e1[1] / l1];
    const m = [-(e0[1] + e1[1]), e0[0] + e1[0]], q = Math.max(0.35, 1 + e0[0] * e1[0] + e0[1] * e1[1]);
    return [p[0] + (m[0] / q) * d * s, p[1] + (m[1] / q) * d * s];
  });
}

/* ---------- a house: body, parapet, the stair cabin with its water tank, balconies on the street side ---------- */
function house(m, rnd, w, d, floors, near) {
  const seed = rnd(), h = floors * 3.05 + 0.5, wash = WASH[Math.floor(rnd() * WASH.length)], x = w / 2, z = d / 2;
  if (floors < 3 && rnd() < 0.2) {                     // an old tiled house: low walls under a pitched red roof
    const e = 2.9 + (floors - 1) * 2.6, r = e + Math.min(w, d) * 0.3, o = 0.7, along = w > d;
    m.ink(wash, K.FACADE, seed, floors).box(-x, 0, -z, x, e, z, { top: false }).ink(rnd() < 0.5 ? '#b06a52' : '#9c5b48');
    if (along) { m.quad([-x - o, e - 0.2, z + o], [x + o, e - 0.2, z + o], [x + o, r, 0], [-x - o, r, 0]).quad([x + o, e - 0.2, -z - o], [-x - o, e - 0.2, -z - o], [-x - o, r, 0], [x + o, r, 0]);
      m.ink(wash).grow(6, 6); for (const s of [1, -1]) { const a = m.v(s * x, e, s * z, s, 0, 0), b = m.v(s * x, e, -s * z, s, 0, 0), c = m.v(s * x, r - 0.1, 0, s, 0, 0); m.tri(a, b, c); } }
    else { m.quad([x + o, e - 0.2, z + o], [x + o, e - 0.2, -z - o], [0, r, -z - o], [0, r, z + o]).quad([-x - o, e - 0.2, -z - o], [-x - o, e - 0.2, z + o], [0, r, z + o], [0, r, -z - o]);
      m.ink(wash).grow(6, 6); for (const s of [1, -1]) { const a = m.v(-s * x, e, s * z, 0, 0, s), b = m.v(s * x, e, s * z, 0, 0, s), c = m.v(0, r - 0.1, s * z, 0, 0, s); m.tri(a, b, c); } }
    return;
  }
  const back = floors > 2 && rnd() < 0.35 ? d * 0.34 : 0, h1 = back ? h - 3.05 : h, p = 0.85, t = 0.18;
  const slab = (x0, z0, x1, z1, y0, y1) => {
    m.ink(wash, K.FACADE, seed, floors).box(x0, y0, z0, x1, y1 + (near ? p : 0.5), z1, { top: !near, w0: y0 });
    if (near) { const Y = y1 + p; m.ink(wash); for (const [a, b, c, e] of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1, z1 - t]]) m.quad([a, Y, e], [c, Y, e], [c, Y, b], [a, Y, b]);
      m.ink('#e3ddcf').quad([x0 + t, y1, z1 - t], [x1 - t, y1, z1 - t], [x1 - t, y1, z0 + t], [x0 + t, y1, z0 + t]);
      m.ink(wash).quad([x0 + t, y1, z0 + t], [x1 - t, y1, z0 + t], [x1 - t, Y, z0 + t], [x0 + t, Y, z0 + t]).quad([x1 - t, y1, z1 - t], [x0 + t, y1, z1 - t], [x0 + t, Y, z1 - t], [x1 - t, Y, z1 - t])
        .quad([x0 + t, y1, z1 - t], [x0 + t, y1, z0 + t], [x0 + t, Y, z0 + t], [x0 + t, Y, z1 - t]).quad([x1 - t, y1, z0 + t], [x1 - t, y1, z1 - t], [x1 - t, Y, z1 - t], [x1 - t, Y, z0 + t]); }
  };
  slab(-x, -z, x, z, 0, h1); if (back) slab(-x, -z, x, z - back, h1, h);
  // the way up to the terrace, a tank on top of it
  const cw = Math.min(3.2, w * 0.34), cx = rnd() < 0.5 ? -x + 0.4 : x - 0.4 - cw, cz = -z + 0.4;
  m.ink(wash, 0, seed).box(cx, h, cz, cx + cw, h + 2.5, cz + 3.6).ink('#e9e3d6').box(cx - 0.25, h + 2.5, cz - 0.25, cx + cw + 0.25, h + 2.66, cz + 3.85);
  if (rnd() < 0.85) m.ink(TANK[Math.floor(rnd() * TANK.length)]).cyl(cx + cw / 2, h + 2.66, cz + 1.7, 0.75, 1.3, { seg: near ? 9 : 6 });
  if (near) {
    if (rnd() < 0.55) for (let f = 1; f < floors; f++) { const y = f * 3.05, b0 = -x + w * 0.12, b1 = x - w * (rnd() < 0.5 ? 0.12 : 0.45), out = z + 1.25; m.ink(wash).box(b0, y, z, b1, y + 0.16, out, { under: true }).box(b0, y + 0.16, out - 0.1, b1, y + 1.05, out).box(b0, y + 0.16, z, b0 + 0.1, y + 1.05, out - 0.1).box(b1 - 0.1, y + 0.16, z, b1, y + 1.05, out - 0.1); }
    if (rnd() < 0.3) { m.ink('#c9c2b2'); const a = rnd() * w * 0.3; m.box(-a - 1.6, h, z * 0.1, -a + 1.4, h + 0.9, z * 0.1 + 0.1); }
  }
}
// shops on the main road: deeper, taller, a coloured board over the ground floor
function shop(m, rnd, w, d, floors) {
  house(m, rnd, w, d, floors, true);
  const c = ['#e0a526', '#2f6b52', '#b9574a', '#3f6f86', '#e0a526', '#f3efe5'][Math.floor(rnd() * 6)], x = w / 2, z = d / 2;
  m.ink('#33413b').quad([-x + 0.5, 0.1, z + 0.02], [x - 0.5, 0.1, z + 0.02], [x - 0.5, 2.7, z + 0.02], [-x + 0.5, 2.7, z + 0.02]);
  m.ink(c, K.LAMP).box(-x + 0.3, 2.75, z, x - 0.3, 3.65, z + 0.22); m.ink('#d8d0bd').box(-x + 0.3, 2.55, z, x - 0.3, 2.7, z + 1.5, { under: true });
}

/* ---------- all of it ---------- */
export async function buildCity({ dense = 1, breathe = async () => {} } = {}) {
  const rnd = rng(11), chunks = new Map(), bin = new Mesher(4000), ground = new Mesher(26000), trees = [], palms = [], lamps = [];
  const chunk = (x, z) => { const k = `${Math.floor(x / 240)},${Math.floor(z / 240)}`; if (!chunks.has(k)) chunks.set(k, new Mesher(18000)); return chunks.get(k); };

  /* ground: earth, lanes, roads */
  ground.ink('#d5cdb9', K.GROUND).quad([-2600, 0, 2400], [2600, 0, 2400], [2600, 0, -2900], [-2600, 0, -2900]);
  const strip = (pts, w, y, col, kind, skip) => { ground.ink(col, kind); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (skip && skip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; const n = q => { const u = pts[Math.max(0, q - 1)], v = pts[Math.min(pts.length - 1, q + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l * w / 2, (v[0] - u[0]) / l * w / 2]; }; const p = n(i), q = n(i + 1); ground.quad([a[0] - p[0], y, a[1] - p[1]], [a[0] + p[0], y, a[1] + p[1]], [b[0] + q[0], y, b[1] + q[1]], [b[0] - q[0], y, b[1] - q[1]]); } };
  const U0 = -12, U1 = 12, V0 = -25, V1 = 15;
  for (let i = U0; i <= U1; i++) { const p = []; for (let v = V0 * DV; v <= V1 * DV; v += 20) p.push(warp(i * DU, v)); strip(p, 6.4, 0.05, '#c6bfae', K.ROAD, (x, z) => free(x, z, 2)); }
  for (let j = V0; j <= V1; j++) { const p = []; for (let u = U0 * DU; u <= U1 * DU; u += 20) p.push(warp(u, j * DV)); strip(p, 6.4, 0.07, '#c6bfae', K.ROAD, (x, z) => free(x, z, 2)); }
  const smooth = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(p[p.length - 1]); return o; };
  const paths = BASE_ROADS.map(r => ({ w: r.w, p: smooth(r.p) }));
  paths.forEach((r, i) => { strip(r.p, r.w + 5, 0.1 + i * 0.004, '#ddd6c5', K.PLAIN); strip(r.p, r.w, 0.14 + i * 0.006, '#b7b1a2', K.ROAD);
    ground.ink('#f1ede2'); for (let k = 0; k < r.p.length - 1; k += 2) { const a = r.p[k], b = r.p[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 0.12, nz = (b[0] - a[0]) / l * 0.12, y = 0.2 + i * 0.006, f = 0.55; ground.quad([a[0] - nx, y, a[1] - nz], [a[0] + nx, y, a[1] + nz], [a[0] + (b[0] - a[0]) * f + nx, y, a[1] + (b[1] - a[1]) * f + nz], [a[0] + (b[0] - a[0]) * f - nx, y, a[1] + (b[1] - a[1]) * f - nz]); }
    for (let k = 0, d = 0; k < r.p.length - 1; k++) { const a = r.p[k], b = r.p[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d += l; if (d > 27) { d = 0; for (const s of [-1, 1]) { const x = a[0] - (b[1] - a[1]) / l * (r.w / 2 + 1.4) * s, z = a[1] + (b[0] - a[0]) / l * (r.w / 2 + 1.4) * s; if (Math.abs(x) < 620) { lamps.push([x, z, 13, 1]); if (Math.abs(x) < 330) { const m = chunk(x, z).at(x, z, Math.atan2(-(b[1] - a[1]) * s, -(b[0] - a[0]) * s) + Math.PI / 2); m.ink('#6d736c').cyl(0, 0, 0, 0.13, 6.6, { seg: 5, r1: 0.08, cap: false }).box(-0.05, 6.5, 0, 0.05, 6.62, 1.7).ink('#ffd58a', K.LAMP).box(-0.16, 6.4, 1.1, 0.16, 6.52, 1.9, { under: true }); } } } } } });
  await breathe();

  /* the railway, west to east */
  ground.ink('#a79f8e', K.ROAD).quad([-900, 0.24, -70], [900, 0.24, -70], [900, 0.24, -82], [-900, 0.24, -82]).ink('#6e6a60');
  for (const z of [-73, -74.4, -78, -79.4]) ground.box(-900, 0.24, z - 0.06, 900, 0.44, z + 0.06);

  /* houses, lane by lane */
  for (let i = U0; i < U1; i++) {
    for (let j = V0; j < V1; j++) {
      const mid = warp((i + 0.5) * DU, (j + 0.5) * DV), far = Math.abs(mid[0]) > 300 || mid[1] < -860;
      const cols = 3 + Math.floor(rnd() * 2), w = (DU - 8) / cols, d = (DV - 8) / 2;
      for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
        const u = i * DU + 4 + (c + 0.5) * w, v = j * DV + 4 + (r + 0.5) * d, [x, z] = warp(u, v), q = warp(u + 1, v), yaw = -Math.atan2(q[1] - z, q[0] - x), gap = roadGap(x, z), pad = Math.max(w, d) * 0.5;
        const roll = rnd();
        if (free(x, z, pad)) continue;
        if (gap < pad + 2.5) { if (gap > 3 && rnd() < 0.6) trees.push([x, 0, z, 0.8 + rnd() * 0.6, rnd()]); continue; }
        if (roll < 0.09 || (far && rnd() > dense)) { const n = 2 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) (rnd() < 0.35 ? palms : trees).push([x + (rnd() - 0.5) * w * 0.7, 0, z + (rnd() - 0.5) * d * 0.7, 0.7 + rnd() * 0.6, rnd()]); continue; }
        const main = gap < 24, mw = w - 0.5 - rnd() * 1.8, md = d - 1.2 - rnd() * 3.4, fl = Math.max(1, Math.round(1.2 + rnd() * 2.1 + (main ? 1.5 : 0) + (Math.hypot(x, z - 30) < 260 ? 0.6 : 0)));
        const make = main && rnd() < 0.7 ? shop : house, near = !far && dense > 0.6, m = chunk(x, z).at(x, z, yaw + (r ? 0 : Math.PI)), top = lowBeside(x, z);
        // too tall for its place: a lower one is built, and the tall one goes into the bin, so that the dice fall the same way for the rest of the town
        if (fl > top) { make(bin.empty(), rnd, mw, md, fl, near); make(m, rng(i * 97 + j * 13 + c), mw, md, top, near); } else make(m, rnd, mw, md, fl, near);
        if (rnd() < 0.34) { const o = md / 2 + 1.7, s = r ? 1 : -1; (rnd() < 0.24 ? palms : trees).push([x + Math.sin(yaw) * o * s + (rnd() - 0.5) * w, 0, z + Math.cos(yaw) * o * s, 0.55 + rnd() * 0.5, rnd()]); }
      }
    }
    if (i % 4 === 0) await breathe();
  }

  /* the house that is the name, with a paved forecourt, the muggu at its doorstep and a long pool in front */
  const g = ground, [lx, lz] = AT.letters, [px, pz0, pw, pz1] = AT.pool, frontTrees = [], frontPalms = [], front = new Mesher(26000);
  g.ink('#6b9468', K.GRASS).quad([lx - 205, 0.16, pz1 + 6], [lx + 205, 0.16, pz1 + 6], [lx + 205, 0.16, 296], [lx - 205, 0.16, 296]);
  g.ink('#ddd4c1').quad([lx - 112, 0.22, pz0 - 1], [lx + 112, 0.22, pz0 - 1], [lx + 112, 0.22, 314], [lx - 112, 0.22, 314]);
  g.ink('#c9bfa9'); for (let k = -7; k <= 7; k++) if (Math.abs(lx + k * 15 - AT.plaza[0]) > 26) g.quad([lx + k * 15 - 0.16, 0.235, pz0 - 1.4], [lx + k * 15 + 0.16, 0.235, pz0 - 1.4], [lx + k * 15 + 0.16, 0.235, lz + 4], [lx + k * 15 - 0.16, 0.235, lz + 4]);
  g.at(AT.plaza[0], AT.plaza[1]).ink('#e7e1d2').cyl(0, 0, 0, 25, 0.3, { seg: 64 }).ink('#5a4f42', K.MUGGU).cyl(0, 0.3, 0, 21.5, 0.08, { seg: 64 }).at(0, 0);
  // the pool's kerb, and its floor, which shows where the water thins out
  front.at(0, 0).ink('#f6f1e6').box(px - pw - 1.4, 0, pz0 - 1.5, px + pw + 1.4, 0.42, pz0).box(px - pw - 1.4, 0, pz1, px + pw + 1.4, 0.42, pz1 + 1.4).box(px - pw - 1.4, 0, pz0, px - pw, 0.42, pz1).box(px + pw, 0, pz0, px + pw + 1.4, 0.42, pz1);
  const big = homes({ floors: FLOORS, lite: dense < 0.7, at: AT.letters, trees: frontTrees, lamps });
  // globes on posts along the water, benches between them, people out for the evening
  const PEOPLE = ['#e0a526', '#2f6b52', '#f1ece0', '#b85a48', '#4a6f7c', '#c9594a', '#e7e0d0', '#7a4a63'];
  for (let k = -7; k <= 7; k++) { const x = lx + k * 13.6 + 5; front.at(x, pz0 - 3).ink('#59615a').cyl(0, 0.2, 0, 0.11, 3.9, { seg: 6, r1: 0.07, cap: false }).ink('#ffe0a8', K.LAMP).ball(0, 4.4, 0, 0.42, { seg: 9, rings: 7 }); lamps.push([x, pz0 - 3, 11, 1.1]); if (k % 2) front.at(x + 6.4, pz0 - 4).ink('#8d5b33').box(-1.1, 0.62, -0.26, 1.1, 0.7, 0.26).ink('#59615a').box(-0.95, 0.22, -0.2, -0.85, 0.62, 0.2).box(0.85, 0.22, -0.2, 0.95, 0.62, 0.2); }
  for (let k = 0; k < 46; k++) { const x = lx + (rnd() * 2 - 1) * 74, z = lz + 6 + rnd() * 48; if (Math.hypot(x - AT.plaza[0], z - AT.plaza[1]) < 23) continue; const yaw = rnd() * 6.3, two = rnd() < 0.5; person(front, x, z, yaw, 0.22, { cloth: PEOPLE[Math.floor(rnd() * 8)] }); if (two) person(front, x + 0.7, z + 0.25, yaw + 0.6, 0.22, { cloth: PEOPLE[Math.floor(rnd() * 8)], s: rnd() < 0.4 ? 0.66 : 0.96 }); }
  // the one who drew the muggu, still bent over its edge, and two children watching
  person(front, AT.plaza[0] + 13, AT.plaza[1] + 18.6, 2.5, 0.12, { cloth: '#c9594a', sit: true }); person(front, AT.plaza[0] + 15.4, AT.plaza[1] + 18, -2.3, 0.3, { cloth: '#e0a526', s: 0.66 }); person(front, AT.plaza[0] + 16.2, AT.plaza[1] + 17.2, -2.2, 0.3, { cloth: '#4a6f7c', s: 0.72 });
  // tall palms to the left and the right, a green edge behind them; low trees behind the house
  for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) frontPalms.push([lx + s * (66 + (k % 4) * 7.5 + rnd() * 3), 0.2, lz + 2 + Math.floor(k / 4) * 17 + rnd() * 9, 1.15 + rnd() * 0.55, rnd()]); for (let k = 0; k < 34; k++) frontTrees.push([lx + s * (68 + rnd() * 62), 0.2, lz - 8 + rnd() * 58, 0.8 + rnd() * 0.75, rnd()]); }
  for (let k = 0; k < 420 * dense; k++) { const x = lx + (rnd() * 2 - 1) * 196, z = 297 + rnd() * (Math.abs(x - lx) > 118 ? pz1 - 300 : 17); if (Math.abs(x - 16) < 9 && z < 320) continue; if (Math.abs(x - px) < pw + 4 && z > pz0 - 4) continue; (rnd() < 0.24 ? palms : trees).push([x, 0.15, z, 0.62 + rnd() * 0.75, rnd()]); }
  await breathe();

  /* water, the station, the hospital, a temple tower */
  const lake = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2, r = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); lake.push([AT.lake[0] + Math.cos(a) * 92 * r, AT.lake[1] + Math.sin(a) * 62 * r]); }
  g.ink('#cfc6b0').prism(inset(lake, -5), [], 0, 0.35).ink('#4f7f7a', K.WATER).prism(lake, [], 0.36, 0.36, { walls: false });
  for (let k = 0; k < 40; k += 1) if (rnd() < 0.75) { const p = inset(lake, -9)[k]; (rnd() < 0.55 ? palms : trees).push([p[0], 0.2, p[1], 0.8 + rnd() * 0.5, rnd()]); }
  const st = chunk(...AT.station).at(...AT.station);
  st.ink('#e8dcc2', K.FACADE, 0.31, 2).box(-52, 0, -7, 52, 6.6, 7, { top: false }).ink('#ab6650').quad([-53, 6.4, 8], [53, 6.4, 8], [53, 9.4, 0], [-53, 9.4, 0]).quad([53, 6.4, -8], [-53, 6.4, -8], [-53, 9.4, 0], [53, 9.4, 0]);
  st.ink('#efe6d2', K.FACADE, 0.7, 4).box(-6, 0, 3, 6, 13.4, 11).ink('#efe6d2').box(-3, 13.4, 4, 3, 19, 10).ink('#fdfcf6', K.LAMP).cyl(0, 14.6, 0, 0.01, 0.01).ink('#2f6b52').quad([-3.4, 19, 10.4], [3.4, 19, 10.4], [0, 22.4, 7], [0, 22.4, 7]).quad([3.4, 19, 3.6], [-3.4, 19, 3.6], [0, 22.4, 7], [0, 22.4, 7]).quad([3.4, 19, 10.4], [3.4, 19, 3.6], [0, 22.4, 7], [0, 22.4, 7]).quad([-3.4, 19, 3.6], [-3.4, 19, 10.4], [0, 22.4, 7], [0, 22.4, 7]);
  st.ink('#d9d2c1').box(-60, 0, -16, 60, 1, -9.6); st.ink('#9fb3a5'); for (let x = -54; x <= 54; x += 12) st.cyl(x, 1, -12.6, 0.14, 3.6, { seg: 5, cap: false }); st.quad([-58, 4.6, -10], [58, 4.6, -10], [58, 5, -16], [-58, 5, -16]);
  const ho = chunk(...AT.hospital).at(...AT.hospital, 0.05);
  ho.ink('#f2efe6', K.FACADE, 0.12, 5).box(-34, 0, -9, 34, 15.8, 9).box(-9, 0, 9, 9, 12.7, 24).ink('#f2efe6').box(-7, 15.8, -5, 7, 19, 5).ink('#c8452f', K.LAMP).box(-1, 16.2, 5, 1, 18.8, 5.3).box(-2.6, 17, 5, 2.6, 18, 5.3);
  const te = chunk(-190, 70).at(-190, 70);
  te.ink('#efe7d3').box(-22, 0, -18, 22, 3.2, -17).box(-22, 0, 17, 22, 3.2, 18).box(-22, 0, -17, -21, 3.2, 17).box(21, 0, -17, 22, 3.2, 17);
  for (let k = 0; k < 9; k++) { const w = 7.4 - k * 0.62, d = 5 - k * 0.42, y = 4 + k * 1.75; te.ink(k % 2 ? '#e9d7a8' : '#f1e8d2').box(-w, k ? y : 0, 12 - d, w, y + 1.3, 12 + d).ink('#d9b45a').box(-w + 0.3, y + 1.3, 12 - d + 0.3, w - 0.3, y + 1.75, 12 + d - 0.3); }
  te.ink('#e0a526'); for (let k = -2; k <= 2; k++) te.cyl(k * 0.9, 21.3, 12, 0.3, 1.3, { seg: 6, r1: 0.05 });

  return { ground, chunks: [...chunks.values()], house: big, front, frontTrees, frontPalms, trees, palms, lamps, paths };
}
