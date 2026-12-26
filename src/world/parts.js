// The model as numbers: every shape in it, and the lists of where trees, lamps, cars and people stand. It needs no page and no graphics
// card, so it is worked out in a thread of its own while the page is still arriving (parts.worker.js); model.js puts the result on the
// stage. The dice (rnd, walk) are shared from the first line to the last, so the order of what is built here is part of the picture.
import { K, Mesher, rng } from './mesher.js';
import { buildCity, AT, roadGap } from './city.js';
import { FLOORS, GOR, GF, WHEN, POOL, FLAT_FLOOR, AREA } from './places.js';
import { tower, plot, crane, outline, topOf, STILT, FH } from './towers.js';
import { garden, person } from './garden.js';

function treeShape(far) {
  const m = new Mesher(900);
  m.ink('#7a6a55').cyl(0, 0, 0, 0.24, 2.7, { seg: far ? 4 : 6, r1: 0.15, cap: false }).ink('#5f8a62');
  const o = far ? { seg: 6, rings: 4, rough: 0.16 } : { seg: 7, rings: 5, rough: 0.2 };
  if (far) return m.ball(0, 4.2, 0, 2.5, { ...o, sy: 0.92 });
  return m.ball(0, 4.1, 0, 2.2, { ...o, sy: 0.86, seed: 1 }).ball(1.5, 3.7, 0.5, 1.5, { ...o, sy: 0.85, seed: 2 }).ball(-1.3, 3.9, -0.7, 1.6, { ...o, sy: 0.9, seed: 3 }).ball(0.2, 5.3, -0.3, 1.5, { ...o, seed: 4 }).ball(-0.3, 3.8, 1.5, 1.3, { ...o, seed: 5 });
}
function palmShape(far) {
  const m = new Mesher(900), H = 8.6; let px = 0;
  m.ink('#9a8b74'); const n = far ? 3 : 6;
  for (let i = 0; i < n; i++) { const a = i / n, x = Math.sin(a * 1.3) * 0.9; m.cyl(x, a * H, 0, 0.26 - 0.1 * a, H / n + 0.05, { seg: far ? 4 : 6, r1: 0.25 - 0.1 * (a + 1 / n), cap: false }); px = Math.sin(1.3) * 0.9; }
  const F = far ? 7 : 12, S = far ? 3 : 5;
  for (let k = 0; k < F; k++) {
    const a = (k / F) * Math.PI * 2 + (k % 2) * 0.2, L = 3.9 - (k % 3) * 0.35, lift = 0.95 - (k % 2) * 0.55, c = Math.cos(a), s = Math.sin(a);
    m.ink(k % 2 ? '#628f61' : '#537d56').grow((S + 1) * 3, S * 12);
    const f = m.n;
    for (let j = 0; j <= S; j++) { const t = j / S, r = L * t, y = H + 0.15 + lift * r * 0.62 - 0.3 * r * r * 0.72, w = 0.52 * Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.88)) + 0.03, sh = 0.75 + 0.25 * t;
      m.v(px + c * r - s * w, y - w * 0.42, s * r + c * w, -s * 0.35, 0.94, c * 0.35, 0, 0, sh); m.v(px + c * r, y, s * r, 0, 1, 0, 0, 0, sh); m.v(px + c * r + s * w, y - w * 0.42, s * r - c * w, s * 0.35, 0.94, -c * 0.35, 0, 0, sh); }
    for (let j = 0; j < S; j++) { const q = f + j * 3; m.tri(q, q + 3, q + 1); m.tri(q + 1, q + 3, q + 4); m.tri(q + 1, q + 4, q + 2); m.tri(q + 2, q + 4, q + 5); }
  }
  return m;
}
// [x, y, z, scale, random] rows as places for one shape (a turn, a size and a spot, as three.js wants its matrices) and a tint for each, a few
// hundred metres to a group so what is off screen is skipped. when: at which moment each of them comes up out of the ground
function cells(list, when = null, cell = 360) {
  const by = new Map(); for (const t of list) { const k = `${Math.floor(t[0] / cell)},${Math.floor(t[2] / cell)}`; (by.get(k) || by.set(k, []).get(k)).push(t); }
  return [...by.values()].map(rows => {
    const at = new Float32Array(rows.length * 16), tint = new Uint8Array(rows.length * 4), step = when && new Float32Array(rows.length * 2);
    rows.forEach((t, i) => {
      const r = t[4], y = Math.sin((r * 40) / 2), w = Math.cos((r * 40) / 2), y2 = y + y, yy = y * y2, wy = w * y2, sx = t[3] * (0.9 + 0.25 * ((r * 7) % 1)), sy = t[3] * (0.88 + 0.3 * ((r * 13) % 1)), sz = t[3] * (0.9 + 0.25 * ((r * 3) % 1));
      at.set([(1 - yy) * sx, 0, -wy * sx, 0, 0, sy, 0, 0, wy * sz, 0, (1 - yy) * sz, 0, t[0], t[1], t[2], 1], i * 16);
      const q = (r * 11) % 1; tint[i * 4] = 200 + 55 * q; tint[i * 4 + 1] = 215 + 40 * ((r * 5) % 1); tint[i * 4 + 2] = 185 + 50 * ((r * 17) % 1); tint[i * 4 + 3] = r * 255;
      if (step) step.set([when(r), -9], i * 2);
    });
    return { at, tint, step };
  });
}

// the light of the street lamps on the ground, as a map of the town with north at the bottom row's far side (half floats, as three.js takes them).
// Each lamp is [x, z, reach, strength]
function lampMap(lamps, n = 1024) {
  const sum = new Float32Array(n * n), out = new Uint16Array(n * n), bits = new Uint32Array(sum.buffer), cell = AREA.size / n, south = AREA.z0 + AREA.size, clip = v => Math.min(n - 1, Math.max(0, v));
  for (const [x, z, r, k] of lamps) for (let j = clip(Math.ceil((south - z - r) / cell - 0.5)), j1 = clip(Math.floor((south - z + r) / cell - 0.5)); j <= j1; j++) for (let i = clip(Math.ceil((x - r - AREA.x0) / cell - 0.5)), i1 = clip(Math.floor((x + r - AREA.x0) / cell - 0.5)); i <= i1; i++) {
    const d = 1 - Math.hypot(AREA.x0 + (i + 0.5) * cell - x, south - (j + 0.5) * cell - z) / r; if (d > 0) sum[j * n + i] += d * d * 0.8 * k;
  }
  for (let i = 0; i < n * n; i++) { const b = bits[i], e = b >>> 23; if (e > 112) out[i] = ((e - 112) << 10) | ((b >> 13) & 1023); }
  return out;
}
// Amaravati Road's two towers. ox: how far each stands from the middle of the plot; S: the last floor that has its slab, W: how many floors have their walls
const RISING = [{ ox: -23, S: 9, W: 5, seed: 5 }, { ox: 25, S: 7, W: 3, seed: 8 }], stands = (p, f, S, W) => ({ columns: f <= S, raft: true, slab: f <= S, wall: f < W, glass: f < W - 1, trim: f < W - 2 }[p] || false);

// step is told how far it has come, 13 times
export async function buildParts({ dense = 1, step = async () => {} } = {}) {
  const out = {}, panes = { arundelpet: [[]], 'amaravati-road': [[], []], gorantla: [[], [], []] };
  const city = await buildCity({ dense, breathe: step });
  await step();
  const H = city.house;
  Object.assign(out, { ground: city.ground.pack(), chunks: city.chunks.filter(m => m.n).map(m => m.pack()), house: { shell: H.shell.pack(), line: H.line.pack(), rooms: H.rooms.pack(), cast: H.cast.pack() }, front: city.front.pack() });

  /* people out for a walk on the forecourt, two by two, and small lamps set afloat on the pool, as it is done here in the month of Karthika */
  const walk = rng(41), WAY = [[AT.plaza[0], AT.plaza[1], 27.5, 23.4], [78, 361, 27, 17], [-37, 362, 22, 15], [104, 360, 26, 20]];
  out.walkers = ['#e0a526', '#2f6b52', '#c9594a', '#4a6f7c', '#f1ece0', '#7a4a63'].map((cloth, k) => {
    const m = new Mesher(260), at = []; person(m, 0, 0, 0, 0, { cloth });
    for (let i = 0; i < 4; i++) { const pair = (i * 6 + k) >> 1, q = (pair * 0.37) % 1; at.push({ i, w: WAY[pair % 4], a: q * 40 + (k % 2) * 0.035, v: (0.8 + 0.5 * ((pair * 0.61) % 1)) * (pair % 3 ? 1 : -1), side: k % 2 ? 0.45 : -0.45, beat: walk() * 6 }); }
    return { shape: m.pack(), at };
  });
  const [wx, wz0] = AT.pool; out.afloat = [];
  for (let g = 0; g < 4; g++) {
    const m = new Mesher(3000), gp = [], gq = [], gi = [], big = FLOORS > 8 ? 1.7 : 1;
    for (let i = 0; i < 9; i++) {
      const x = wx + (((i + 0.2 + walk() * 0.6) / 9) * 2 - 1) * 84 + (g - 1.5) * 4.6, z = wz0 + 7 + (g * 0.8 + walk()) * (FLOORS > 8 ? 40 : 17), s = (0.85 + walk() * 0.3) * big;
      m.at(x, z, walk() * 6, 0.3).ink('#4f7f58').cyl(0, 0, 0, 0.58 * s, 0.07 * s, { seg: 9, r1: 0.7 * s }); for (let k = 0; k < 8; k++) m.ink(k % 2 ? '#ec8d22' : '#e0a526').ball(Math.cos(k * 0.785) * 0.45 * s, 0.13 * s, Math.sin(k * 0.785) * 0.45 * s, 0.17 * s, { seg: 5, rings: 3 });
      m.ink('#b06a52').cyl(0, 0.07 * s, 0, 0.2 * s, 0.16 * s, { seg: 7, r1: 0.27 * s }).ink('#ffc774', K.LAMP, 0.7).ball(0, 0.44 * s, 0, 0.13 * s, { sy: 1.9, seg: 6, rings: 5 });
      const b = gp.length / 3, r = 4.2 * s; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { gp.push(x + u * r, 0.33, z + v * r); gq.push(u, v); } gi.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    out.afloat.push({ shape: m.pack(), glow: { position: new Float32Array(gp), q: new Float32Array(gq), index: gi } });
  }
  await step();

  /* ---- Arundelpet: finished and lived in ---- */
  const a = new Mesher(50000), [ax, az] = AT.arundelpet;
  plot(a, ax, az, 34, 34); tower(a, { x: ax + 4, z: az, floors: 8, seed: 3, plants: city.trees, panes: panes.arundelpet[0] });
  const rnd = rng(5); for (let i = 0; i < 9; i++) person(a, ax - 14 - rnd() * 16, az + (rnd() - 0.5) * 8, rnd() * 6, 0.3, { cloth: ['#e0a526', '#2f6b52', '#f1ece0', '#b85a48'][i % 4] });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) city.palms.push([ax - 29 + i * 6, 0.2, az + s * 7.5, 0.85, rnd()]);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; city.trees.push([ax - 26 + rnd() * 54, 0.2, az + s * (20 + rnd() * 9), 0.6 + rnd() * 0.5, rnd()]); }
  out.arundelpet = a.pack();

  /* ---- Amaravati Road: two towers going up, a crane over them. What only belongs to the work (the fence, the shed, the workers, the crane) is made apart: it
     leaves when the towers are shown finished (complete, below) ---- */
  const b = new Mesher(40000), work = new Mesher(9000), [bx, bz] = AT.amaravati;
  b.at(bx, bz).ink('#c9b592', K.GROUND).box(-62, 0, -46, 62, 0.18, 46); work.at(bx, bz);
  for (let i = 0; i < 31; i++) for (const s of [-1, 1]) work.ink(i % 3 ? '#2f6b52' : '#e0a526').box(-62 + i * 4, 0, s * 46 - 0.06, -62 + i * 4 + 3.86, 2.3, s * 46 + 0.06);
  for (let i = 0; i < 23; i++) for (const s of [-1, 1]) if (!(s < 0 && i > 8 && i < 14)) work.ink(i % 3 ? '#2f6b52' : '#e0a526').box(s * 62 - 0.06, 0, -46 + i * 4, s * 62 + 0.06, 2.3, -46 + i * 4 + 3.86);
  RISING.forEach(({ ox, S, W, seed }, i) => tower(b, { x: bx + ox, z: bz - 4, floors: 12, when: (p, f) => (stands(p, f, S, W) ? 0 : null), seed, panes: panes['amaravati-road'][i] }));
  for (const { ox, S } of RISING) { b.at(bx + ox, bz - 4, 0, topOf(S)).ink('#b98a5a'); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) b.box(-12.4 + i * 6.1 + (q % 2) * 0.3, 0, -10.4 + k * 6.8 + (q > 1) * 0.3, -12.34 + i * 6.1 + (q % 2) * 0.3, 1.25, -10.34 + k * 6.8 + (q > 1) * 0.3); }
  // scaffolding up the front of the first tower
  const poles = new Mesher(1200); poles.at(bx - 23, bz - 4).ink('#caa06a'); for (let i = 0; i <= 9; i++) for (const d of [12.4, 13.8]) poles.box(-13 + i * 2.9, 0, d - 0.05, -12.9 + i * 2.9, STILT + 9 * FH, d + 0.05, { top: false }); for (let f = 0; f <= 9; f++) poles.box(-13.2, STILT + f * FH - 0.9, 12.3, 13.3, STILT + f * FH - 0.8, 13.9, { under: true });
  out.scaffold = poles.pack();
  work.at(bx + 40, bz + 32).ink('#7ea6b4').box(-7, 0, -3, 7, 3, 3).ink('#f3efe5').box(-7.3, 3, -3.3, 7.3, 3.2, 3.3); for (let i = 0; i < 9; i++) { work.at(bx - 46 + i * 5, bz + 34 + (i % 3) * 3, i, 0.18).ink(['#b06a52', '#cfc8b8', '#a79f8e'][i % 3]).box(-1.6, 0, -1, 1.6, 0.6 + (i % 4) * 0.3, 1); }
  for (let i = 0; i < 12; i++) { person(work, bx - 50 + rnd() * 96, bz + 22 + rnd() * 18, rnd() * 6, 0.18, { cloth: i % 2 ? '#e0a526' : '#d9793a' }); work.ink('#fffdf7').ball(0, 1.7, 0, 0.17, { seg: 7, rings: 5 }); }
  const mast = new Mesher(5000), arm = new Mesher(6000); mast.at(bx + 1, bz - 22); crane(mast, arm, 60); out.amaravati = b.pack(); out.work = work.pack(); out.mast = mast.pack(); out.jib = arm.pack();
  // the floors still to come, drawn as thin lines over the ones that stand
  const more = []; for (const { ox, S } of RISING) outline({ x: bx + ox, z: bz - 4, floors: 12, from: S }, more); out.toCome = new Float32Array(more);
  await step();

  /* ---- Gorantla: drawn first, then built as the page scrolls ---- */
  const g = new Mesher(256000), lines = [], [cx, cz] = [-32, -676];
  plot(g, cx, cz, 88, 80);
  const flatHere = (f, side, s) => f === FLAT_FLOOR && (side === 'C' || (side === 'W' && s > 0) || (side === 'S' && s < 0));
  GOR.forEach(([x, z], i) => { tower(g, { x, z, floors: GF, when: WHEN(i), seed: 11 + i, open: i ? null : flatHere, plants: city.trees, panes: panes.gorantla[i] }); outline({ x, z, floors: GF }, lines); });
  await step();
  garden(g, { x: POOL[0], z: POOL[1], when: p => ({ deck: 0.78, water: 0.82, things: 0.86, people: 0.93 }[p]), trees: city.trees, palms: city.palms });
  g.step(0.76, -1).at(0, 0).ink('#e2dccd'); for (const [x0, z0, x1, z1] of [[-116, -680, 52, -675.5], [-92, -752, -88, -600], [44, -752, 48, -600], [-92, -622, 48, -618], [-22, -676, -18, -662], [-68, -700, -64, -676], [-18, -708, -14, -676], [32, -696, 36, -676]]) g.box(x0, 0.28, z0, x1, 0.36, z1);
  // clipped hedges along the paths, with gaps to walk through
  for (const [x0, z0, x1, z1] of [[-88, -680, 44, -675.5], [-88, -622, 44, -618], [-92, -752, -88, -600], [44, -752, 48, -600]]) { const flat = x1 - x0 > z1 - z0, L = flat ? x1 - x0 : z1 - z0; for (const s of [-1, 1]) for (let q = 3; q < L - 9; q += 9.5) { if (rnd() < 0.34) continue; const u = flat ? x0 + q : (s < 0 ? x0 : x1) + s * 1.3, w = flat ? (s < 0 ? z0 : z1) + s * 1.3 : z0 + q; g.at(0, 0).ink(rnd() < 0.5 ? '#4f7f58' : '#5a8a60'); flat ? g.box(u, 0.28, w - 0.5, u + 7, 1.15, w + 0.5) : g.box(u - 0.5, 0.28, w, u + 0.5, 1.15, w + 7); } }
  for (let i = 0; i < 90; i++) { const c = ['#e0a526', '#f3ead2', '#d9705a', '#e7c46a'][i % 4], q = i % 9, x = -88 + (q % 3) * 58 + rnd() * 12, z = -606 - Math.floor(q / 3) * 32 - rnd() * 7; g.at(x, z).ink(c).ball(0, 0.5, 0, 0.34 + rnd() * 0.2, { seg: 5, rings: 3 }); }
  g.at(0, 0).ink('#b7b1a2'); g.box(-114, 0.28, -600, -94, 0.34, -752 + 40); for (let i = 0; i < 22; i++) if (rnd() < 0.75) { g.ink(['#f3f0e8', '#c9cdcd', '#8c3f38', '#3d5568', '#e9e2d2'][i % 5]).box(-112, 0.55, -604 - i * 4.6, -107.8, 1.2, -605.8 - i * 4.6).ink('#2b3532').box(-111.2, 1.2, -604.1 - i * 4.6, -109, 1.72, -605.7 - i * 4.6); }
  for (let i = 0; i < 120; i++) { const e = i % 4, t = rnd() * 2 - 1, d = 0.86 + rnd() * 0.1, x = e < 2 ? t : (e === 2 ? -d : d), z = e < 2 ? (e ? -d : d) : t; if (Math.abs(z) < 0.1 && x < 0) continue; (rnd() < 0.2 ? city.palms : city.trees).push([cx + x * 88, 0.3, cz + z * 80, 0.6 + rnd() * 0.6, rnd()]); }
  for (let i = 0; i < 90; i++) { const x = cx + (rnd() - 0.5) * 160, z = cz + (rnd() - 0.5) * 146; if (GOR.some(q => Math.abs(x - q[0]) < 19 && Math.abs(z - q[1]) < 17) || (Math.abs(x - POOL[0] + 5) < 50 && Math.abs(z - POOL[1] - 8) < 26) || Math.abs(z + 678) < 6 || Math.abs(x + 90) < 5 || Math.abs(x - 46) < 5 || Math.abs(z + 620) < 5 || x < -92) continue; (rnd() < 0.15 ? city.palms : city.trees).push([x, 0.3, z, 0.55 + rnd() * 0.7, rnd()]); }
  out.gorantla = g.pack(true); out.draft = new Float32Array(lines);
  // two cranes that come with the work and leave with it
  out.cranes = [[-41, -738, 57, 0.5], [9, -736, 60, 2.4]].map(([x, z, h, turn]) => { const mast = new Mesher(5000), jib = new Mesher(6000); mast.at(0, 0); crane(mast, jib, h, 6); return { x, z, h, turn, mast: mast.pack(), jib: jib.pack() }; });
  // the two panels that let the flat through
  const panels = new Mesher(3000), front = []; tower(panels, { x: 0, z: 0, floors: GF, seed: 11, panes: front, when: (p, f) => (f === FLAT_FLOOR && ['wall', 'glass', 'trim', 'green'].includes(p) ? WHEN(0)(p, f) : null), open: (f, side, s) => !flatHere(f, side, s) }); out.hatch = panels.pack(true);
  for (const w of front) panes.gorantla[0].push({ ...w, q: w.q.map(([x, y, z]) => [x + GOR[0][0], y, z + GOR[0][1]]) });   // its windows belong to that flat like any other's
  await step();

  /* ---- trees, palms, lamps ---- */
  const near = t => roadGap(t[0], t[2]) < 46 && Math.abs(t[0]) < 190 || Math.hypot(t[0] - cx, t[2] - cz) < 130 || Math.hypot(t[0] - ax, t[2] - az) < 60;
  out.groves = [];
  for (const [list, make] of [[city.trees, treeShape], [city.palms, palmShape]]) for (const far of [false, true]) out.groves.push({ far, shape: make(far).pack(), cells: cells(list.filter(t => near(t) !== far)) });
  for (const [list, make] of [[city.frontTrees, treeShape], [city.frontPalms, palmShape]]) out.groves.push({ front: true, shape: make(false).pack(), cells: cells(list) });
  for (let i = 0; i < 26; i++) { const e = i / 26 * 6.283; city.lamps.push([cx + Math.cos(e) * 60, cz + Math.sin(e) * 52, 12, 0.7]); }
  for (const [x, z] of [[POOL[0] - 33, POOL[1] - 3], [POOL[0] + 24, POOL[1]], [ax - 20, az], [bx, bz + 20], ...GOR]) city.lamps.push([x, z, 22, 0.8]);
  out.lamps = lampMap(city.lamps);

  /* ---- things that go by: autos, cars, buses; a train; birds; kites ---- */
  const shapes = [m => m.ink('#ffffff').box(-0.7, 0.3, -1.3, 0.7, 1, 1.25).ink('#22261f').box(-0.72, 1, -1.3, 0.72, 1.75, 0.5).box(-0.6, 0, -1, -0.4, 0.4, -0.5).box(0.4, 0, -1, 0.6, 0.4, -0.5),
    m => m.ink('#ffffff').box(-0.85, 0.28, -2.1, 0.85, 0.95, 2.1).ink('#2b3532').box(-0.74, 0.95, -1.3, 0.74, 1.5, 0.9),
    m => m.ink('#ffffff').box(-1.25, 0.4, -5.2, 1.25, 3.1, 5.2).ink('#25302c').box(-1.28, 1.5, -4.9, 1.28, 2.5, 4.9)].map(f => { const m = new Mesher(300); f(m); m.ink('#fff0c0', K.LAMP).box(-0.62, 0.55, 1.26, -0.4, 0.75, 1.3).box(0.4, 0.55, 1.26, 0.62, 0.75, 1.3); return m; });
  const COL = [['#e0a526'], ['#f3f0e8', '#c9cdcd', '#f3f0e8', '#8c3f38', '#3d5568'], ['#b5463b', '#3b7a5c']];
  out.traffic = shapes.map((m, k) => {
    const n = Math.round([44, 40, 12][k] * (dense < 0.7 ? 0.6 : 1)), tint = new Uint8Array(n * 4), at = [];
    for (let i = 0; i < n; i++) { const c = COL[k][Math.floor(rnd() * COL[k].length)], r = i % 3 ? 0 : 1 + Math.floor(rnd() * (city.paths.length - 1)); at.push({ i, r, u: rnd(), v: (5.5 + rnd() * 4) * (k === 2 ? 0.8 : 1), dir: rnd() < 0.5 ? 1 : -1 }); for (let q = 0; q < 3; q++) tint[i * 4 + q] = parseInt(c.slice(1 + q * 2, 3 + q * 2), 16); }
    return { shape: m.pack(), n, tint, at };
  });
  city.paths.forEach(r => { let l = 0; r.at = r.p.map((q, i) => (l += i ? Math.hypot(q[0] - r.p[i - 1][0], q[1] - r.p[i - 1][1]) : 0)); r.len = l; }); out.paths = city.paths;
  const coach = new Mesher(400); coach.ink('#3f6d8c').box(-9.4, 1.1, -1.5, 9.4, 4.2, 1.5).ink('#dfe5e2').box(-9.4, 2.5, -1.53, 9.4, 3.3, 1.53).ink('#c9ccc6').box(-9.4, 4.2, -1.3, 9.4, 4.55, 1.3).ink('#2c302f').box(-8.6, 0.4, -1.1, 8.6, 1.1, 1.1); out.coach = coach.pack();

  // egrets: a body seen from the side and from above, and wings of two parts whose tips follow half a beat late
  const nb = 54, wing = [[.05, 0, -.24], [.05, 0, .2], [.62, 0, -.32], [.62, 0, -.32], [.05, 0, .2], [.6, 0, .1], [.62, 0, -.32], [.6, 0, .1], [1.3, 0, .1]];
  const egret = [...wing, ...[0, 2, 1, 3, 5, 4, 6, 8, 7].map(i => [-wing[i][0], 0, wing[i][2]]), [0, .02, -.78], [-.08, .01, -.05], [.08, .01, -.05], [-.08, .01, -.05], [0, .02, .95], [.08, .01, -.05], [0, .05, -.78], [0, -.13, -.1], [0, .1, -.1], [0, .1, -.1], [0, -.13, -.1], [0, .03, .95]];
  const bp = new Float32Array(nb * egret.length * 3), bq = new Float32Array(nb * egret.length * 4);
  for (let i = 0; i < nb; i++) { const r = [rnd(), rnd(), rnd(), rnd()]; egret.forEach((v, k) => { bp.set(v, (i * egret.length + k) * 3); bq.set(r, (i * egret.length + k) * 4); }); }
  out.birds = { position: bp, q: bq };

  const nk = 16, kv = [], kc = [], kq = [], KC = ['#e0a526', '#2f6b52', '#f7f3e8', '#c9594a', '#e0a526', '#4a7f8c'];
  for (let i = 0; i < nk; i++) { const c = KC[i % 6], c2 = KC[(i + 2) % 6], h = v => [1, 3, 5].map(j => parseInt(v.slice(j, j + 2), 16) / 255), r = [rnd(), rnd(), rnd(), i]; const put = (v, col) => { kv.push(...v); kc.push(...h(col)); kq.push(...r); };
    for (const s of [-1, 1]) { put([0, 1.5, 0], c); put([s * 1.15, 0.2, 0], c2); put([0, 0.2, 0.1], c); put([0, 0.2, 0.1], c); put([s * 1.15, 0.2, 0], c2); put([0, -1.5, 0], c2); }
    for (let t = 0; t < 7; t++) { const y0 = -1.5 - t * 0.5, y1 = y0 - 0.5; put([-0.09, y0, 0], c); put([0.09, y0, 0], c); put([0, y1, 0], c2); } }
  out.kites = { position: new Float32Array(kv), col: new Float32Array(kc), q: new Float32Array(kq) };

  // the windows of each tower and whose they are, four corners each
  out.panes = Object.fromEntries(Object.entries(panes).map(([k, towers]) => [k, towers.map(list => ({ corners: new Float32Array(list.flatMap(p => p.q.flat())), floor: Uint8Array.from(list, p => p.floor), unit: Uint8Array.from(list, p => p.unit.charCodeAt(0)) }))]));
  return out;
}

// What Amaravati Road still lacks: the floors, walls and balconies that are to come, and the grounds with the pool, the clubhouse and the play area. Only the page that
// sells its flats shows it, so it is worked out after the opening, in a thread of its own like the rest. Every part has its moment between 0 (as it stands today) and 1
export function complete() {
  const [bx, bz] = AT.amaravati, F = 12, rnd = rng(29);
  const towers = RISING.map(({ ox, S, W, seed }) => {
    const m = new Mesher(64000), up = f => (f - S) / (F - S), clad = f => (f - W) / (F - W);   // from what stands to the top
    tower(m, { x: bx + ox, z: bz - 4, floors: F, seed, when: (p, f) => (stands(p, f, S, W) ? null : { columns: 0.02 + 0.24 * up(f), slab: 0.035 + 0.24 * up(f), wall: 0.13 + 0.3 * clad(f), glass: 0.17 + 0.3 * clad(f), trim: 0.22 + 0.32 * clad(f), roof: 0.34, green: 0.5 + 0.012 * f }[p]) }); return m.pack(true);
  });
  /* the grounds, over what is bare earth today */
  const g = new Mesher(40000), path = (...b) => g.box(b[0], 0.28, b[1], b[2], 0.36, b[3]);
  g.step(0.52, -1.9); plot(g, bx, bz, 62, 46); g.step(0.58, -1).at(bx, bz).ink('#e2dccd');
  path(-53, 11.4, 53, 14.2); path(-1, -37, 3, 11.4); path(-1, 14.2, 3, 17.6); path(-39.5, 14.2, -36.5, 19); path(37, 14.2, 40, 18);
  garden(g, { x: bx, z: bz + 27, when: p => ({ deck: 0.6, water: 0.64, things: 0.66, people: 0.8 }[p]), trees: [], palms: [], pavilion: false, club: [38.5, 1, -Math.PI / 2], play: [-50, -22] });
  g.step(0.7, -1); for (const [x0, z, x1] of [[-53, 10.6, -41], [41, 10.6, 53], [-34, 15, -20], [20, 15, 35]]) g.at(bx, bz).ink('#4f7f58').box(x0, 0.28, z - 0.45, x1, 1.05, z + 0.45);
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = i < 24 ? s * (6 + rnd() * 46) : s * (19.5 + rnd() * 3), z = i < 24 ? (rnd() < 0.5 ? 10 : 15.6) + rnd() : 18 + rnd() * 18; if (Math.abs(x - 38) < 3 || Math.abs(x + 38) < 3) continue; g.at(bx + x, bz + z).ink(['#e0a526', '#f3ead2', '#d9705a', '#e7c46a'][i % 4]).ball(0, 0.5, 0, 0.32 + rnd() * 0.18, { seg: 5, rings: 3 }); }
  /* trees: thick behind the towers, low in front of them, so that the pool stays in sight; palms at the gate and round the water */
  const trees = [], palms = [], put = (list, x, z, k) => list.push([bx + x, 0.3, bz + z, k, rnd()]);
  for (let i = 0; i < 15; i++) put(trees, -54 + i * 7.7 + rnd() * 3, -39 + rnd() * 5, 0.8 + rnd() * 0.45); for (let i = 0; i < 7; i++) put(trees, -50 + i * 16.5 + rnd() * 4, -29 + rnd() * 4, 0.7 + rnd() * 0.4);
  for (let i = 0; i < 6; i++) put(trees, 49 + rnd() * 7, -22 + i * 6.4, 0.7 + rnd() * 0.4); for (const [x, z] of [[-55, -31], [-49, -21], [-56, -16], [-55, 13], [-50, 20], [-56, 31], [-8, 8], [11, -9]]) put(trees, x, z, 0.55 + rnd() * 0.25);
  for (let i = 0; i < 9; i++) if (i < 3 || i > 5) put(trees, -52 + i * 13 + rnd() * 3, 41.5 + rnd() * 1.5, 0.42 + rnd() * 0.16);
  for (const x of [-56, -50, -44]) for (const s of [-1, 1]) put(palms, x, s * 7.4, 0.82 + rnd() * 0.12); for (const [x, z] of [[-20.5, 17], [-20.5, 37], [20.5, 17], [20.5, 37.5], [-7, 14.8], [8.6, 14.8], [22, 27]]) put(palms, x, z, 0.74 + rnd() * 0.22);
  return { shapes: [...towers, g.pack(true)], groves: [[trees, treeShape], [palms, palmShape]].map(([list, make]) => ({ shape: make(false).pack(), cells: cells(list, r => 0.64 + 0.22 * ((r * 29) % 1)) })) };
}
