// The balcony somebody stands on to see the town from their floor: a deep timber rail with a cup of coffee on it, clear glass, a palm in a
// pot, a box of marigolds and a small oil lamp. It is an arm's length from the eye, so it is made more finely than the town. It goes where
// the visitor goes, and the tower's own balcony, a few boxes, makes room for it (uStand in materials.js).
import { Group, Mesh, Vector3 } from 'three';
import { K, Mesher, rng } from './mesher.js';
import { plaster } from './materials.js';
import { STILT, FH, TW, TD } from './towers.js';
import { LOOKS } from '../data.js';

const OUT = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
export const floorY = f => STILT + (f - 1) * FH;
// the middle of a balcony's door, on the face of the wall: how far that is from the middle of the tower comes from its bays (towers.js)
export function standAt([x, z], side, unit) {
  const [ox, oz] = OUT[side], s = LOOKS[side].indexOf(unit) > 0 ? 1 : -1;
  return ox ? { x: x + ox * TW / 2, z: z + s * 5.12, out: OUT[side], off: s * 5.12 } : { x: x + s * 7.68, z: z + oz * TD / 2, out: OUT[side], off: s * 7.68 };
}
export const DEEP = 1.72;          // from the wall to the rail

const A = new Vector3(), B = new Vector3(), N = new Vector3();
// one narrow leaf: from p along d, bending down towards its tip
function blade(m, p, d, len, wide, drop, shade = 1) {
  A.set(...d).normalize(); B.set(0, 1, 0).cross(A).normalize(); N.copy(A).cross(B).normalize(); if (N.y < 0) N.negate();
  m.grow(7, 15); const f = m.n, at = (t, s, k) => m.v(p[0] + A.x * len * t + B.x * s, p[1] + A.y * len * t - drop * t * t + B.y * s - Math.abs(s) * 0.25, p[2] + A.z * len * t + B.z * s, N.x + B.x * s * 9, N.y, N.z + B.z * s * 9, 0, 0, k * shade);
  at(0, 0, 0.6); at(0.34, -wide, 0.8); at(0.34, wide, 0.8); at(0.7, -wide * 0.78, 0.95); at(0.7, wide * 0.78, 0.95); at(1, 0, 1); at(0.5, 0, 0.72);
  m.tri(f, f + 1, f + 6); m.tri(f, f + 6, f + 2); m.tri(f + 1, f + 3, f + 6); m.tri(f + 6, f + 4, f + 2); m.tri(f + 3, f + 5, f + 6);
  m.grow(0, 3); m.tri(f + 6, f + 5, f + 4);
}
// a feathered leaf of an areca palm: a rib that rises and hangs over, with leaflets down both sides
function frond(m, [x, y, z], yaw, len, rise, hang, n, col) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = t => [x + c * len * t, y + rise * len * t - hang * len * t * t, z + s * len * t];
  m.ink('#8a9a55'); for (let i = 0; i < 9; i++) { const p = at(i / 9), q = at((i + 1) / 9), r = 0.0075 * (1 - i / 11); m.quad([p[0] - s * r, p[1], p[2] + c * r], [p[0] + s * r, p[1], p[2] - c * r], [q[0] + s * r, q[1], q[2] - c * r], [q[0] - s * r, q[1], q[2] + c * r]); }
  m.ink(col);
  for (let i = 0; i < n; i++) { const t = 0.2 + 0.8 * (i / (n - 1)), p = at(t), dy = rise - 2 * hang * t, l = len * (0.17 + 0.25 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.78))); for (const e of [-1, 1]) blade(m, p, [c * (0.62 + t * 0.5) - s * e, dy * 0.5 + 0.22 - t * 0.2, s * (0.62 + t * 0.5) + c * e], l, 0.0125, l * 0.42, 0.82 + 0.18 * ((i * 7 + e) % 3) / 2); }
}
// a marigold: a ball of short ruffled petals, ring over ring up to the crown
function marigold(m, x, y, z, r, rnd, cols) {
  const lean = (rnd() - 0.5) * 0.5, turn = rnd() * 6.28, lx = Math.cos(turn) * lean, lz = Math.sin(turn) * lean;
  m.ink('#5b7f45').cyl(x, y - 0.17, z, 0.0032, 0.17, { seg: 5, cap: false }).cyl(x, y - r * 0.5, z, r * 0.12, r * 0.42, { seg: 7, r1: r * 0.42, cap: false });
  m.ink(cols[2]).ball(x, y + r * 0.12, z, r * 0.74, { sy: 0.72, seg: 9, rings: 6 });
  for (let j = 0; j < 7; j++) { const up = -0.16 + j * 0.23, n = Math.round(16 * Math.cos(Math.max(0, up))) + 3;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + j * 0.9 + rnd() * 0.2, c = Math.cos(a), s = Math.sin(a), cu = Math.cos(up), su = Math.sin(up), w = r * (0.2 - j * 0.012) * (0.85 + rnd() * 0.4), o = r * (1 + rnd() * 0.14) * (1 - j * 0.03), hi = r * (0.13 + rnd() * 0.1) * (1 - j * 0.15);
      const at = (R, h, q) => { const Y = h * 0.82; return [x + c * R - s * q + lx * Y, y + Y, z + s * R + c * q + lz * Y]; };
      m.ink(cols[(i * 5 + j * 3) % 3]).quad(at(r * 0.55 * cu, r * 0.55 * su, w * 0.5), at(r * 0.55 * cu, r * 0.55 * su, -w * 0.5), at(o * cu, o * su + hi, -w), at(o * cu, o * su + hi, w), 0, 0, 0.42 + j * 0.05, 0.86 + rnd() * 0.14); } }
}

export function makeBalcony(clear) {
  const sm = plaster({ city: false, indoor: true }), lm = plaster({ city: false, indoor: true, leaf: true, sway: true }), group = new Group(), rnd = rng(77), z = -DEEP;
  const mesh = (m, mat, into = group) => { const o = new Mesh(m.geometry(), mat); o.frustumCulled = false; into.add(o); return o; };
  /* the floor, the kerb, the rail with its glass */
  const s = new Mesher(4000), g = new Mesher(200);
  s.ink('#cdc3b1').box(-2.7, -0.2, z - 0.1, 2.7, 0, 0.3).ink('#fffdf7').box(-2.72, -0.22, z - 0.13, 2.72, 0.02, z - 0.1).ink('#e8e3da').box(-2.7, 0, z - 0.06, 2.7, 0.12, z + 0.06);
  // the plank: a few boards laid end to end, their edges eased
  for (const [a, b, c] of [[-2.7, -1.31, '#a98057'], [-1.306, 0.21, '#9f774f'], [0.214, 1.5, '#ad855c'], [1.504, 2.7, '#a27a52']]) { s.ink(c, K.WOOD, (a + 3) / 6).box(a, 1.03, z - 0.095, b, 1.068, z + 0.095).box(a, 1.068, z - 0.087, b, 1.076, z + 0.087); }
  s.ink('#39443f').box(-2.7, 0.985, z - 0.022, 2.7, 1.03, z + 0.022);
  for (const x of [-2.66, -1.55, 1.55, 2.66]) s.ink('#39443f').box(x - 0.02, 0.12, z - 0.02, x + 0.02, 0.99, z + 0.02);
  for (const e of [-1, 1]) { s.ink('#a77b50', K.WOOD, 0.4).box(e * 2.7 - 0.06, 1.03, z + 0.095, e * 2.7 + 0.06, 1.07, 0).ink('#39443f').box(e * 2.7 - 0.02, 0.985, z, e * 2.7 + 0.02, 1.03, 0); g.ink('#ffffff').quad([e * 2.7, 0.13, z], [e * 2.7, 0.13, 0], [e * 2.7, 0.98, 0], [e * 2.7, 0.98, z]); }
  g.ink('#ffffff').quad([-2.66, 0.13, z], [2.66, 0.13, z], [2.66, 0.98, z], [-2.66, 0.98, z]);
  mesh(s, sm); const glass = mesh(g, clear); glass.renderOrder = 5;

  /* on the rail: coffee in a steel tumbler standing in its bowl, and an oil lamp */
  const cup = new Group(), c = new Mesher(3000), steel = '#c9cdcd', y = 1.076; group.add(cup);
  c.ink(steel, K.METAL).cyl(0, y, 0, 0.036, 0.034, { seg: 28, r1: 0.056, cap: false }).cyl(0, y + 0.034, 0, 0.056, 0.004, { seg: 28, r1: 0.061, cap: false }).cyl(0, y + 0.004, 0, 0.029, 0.086, { seg: 28, r1: 0.035, cap: false }).cyl(0, y + 0.09, 0, 0.035, 0.005, { seg: 28, r1: 0.0395, cap: false });
  c.ink('#6d7373').cyl(0, y + 0.003, 0, 0.05, 0.006, { seg: 28 }).ink('#7b4a28').cyl(0, y + 0.08, 0, 0.0342, 0.002, { seg: 28 }).ink('#c79a6c').cyl(0.004, y + 0.0815, 0.002, 0.024, 0.001, { seg: 22 });
  mesh(c, sm, cup);
  const lamp = new Group(), d = new Mesher(2000); group.add(lamp);
  d.ink('#b8683f').cyl(0, y, 0, 0.026, 0.026, { seg: 22, r1: 0.05, cap: false }).ink('#7a3f24').cyl(0, y + 0.018, 0, 0.044, 0.003, { seg: 22 }).ink('#fff3d6').box(-0.003, y + 0.02, -0.003, 0.003, y + 0.036, 0.003).ink('#ffb648', K.LAMP).ball(0, y + 0.05, 0, 0.0105, { sy: 1.9, seg: 12, rings: 9 });
  mesh(d, sm, lamp);

  /* a box of marigolds hooked inside the rail */
  const box = new Group(), b = new Mesher(9000), bl = new Mesher(9000), W = 0.36; group.add(box);
  b.ink('#b8683f').box(-W, 0.8, 0.12, W, 0.985, 0.29).ink('#c67a50').box(-W - 0.012, 0.965, 0.108, W + 0.012, 0.995, 0.302).ink('#4c3a2b').box(-W + 0.015, 0.99, 0.125, W - 0.015, 0.999, 0.285);
  const cols = [['#f08a1d', '#f49a2a', '#e87812'], ['#f6b52c', '#f9c445', '#eda31d']];
  for (let i = 0; i < 19; i++) marigold(b, -W + 0.04 + (i / 18) * (2 * W - 0.08) + (rnd() - 0.5) * 0.03, 1.075 + rnd() * 0.09 + (i % 3 === 1 ? 0.045 : 0), 0.14 + ((i * 0.618) % 1) * 0.13, 0.03 + rnd() * 0.012, rnd, cols[i % 5 < 3 ? 0 : 1]);
  for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, h = 0.985 + rnd() * 0.13; bl.ink(['#5f8a4c', '#4e7a44', '#74994f'][i % 3]); blade(bl, [-W + 0.02 + rnd() * (2 * W - 0.04), h, 0.125 + rnd() * 0.16], [Math.cos(a), 0.25 + rnd() * 0.8, Math.sin(a)], 0.032 + rnd() * 0.034, 0.0052, 0.012, 0.72 + rnd() * 0.28); }
  mesh(b, sm, box); mesh(bl, lm, box);

  /* a palm in a pot, its leaves reaching in from the side */
  const palm = new Group(), q = new Mesher(2000), ql = new Mesher(40000); group.add(palm);
  q.ink('#b06a45').cyl(0, 0, 0, 0.15, 0.36, { seg: 28, r1: 0.2, cap: false }).ink('#bd7650').cyl(0, 0.36, 0, 0.215, 0.05, { seg: 28 }).ink('#4c3a2b').cyl(0, 0.405, 0, 0.185, 0.008, { seg: 24 });
  const stem = [[0, 0, 1.02], [0.05, 0.04, 0.9], [-0.05, 0.03, 0.98], [0.01, -0.06, 0.8]]; for (const [a, e, h] of stem) q.ink('#7f9150').cyl(a, 0.4, e, 0.016, h - 0.4, { seg: 9, r1: 0.011, cap: false });
  for (let i = 0; i < 15; i++) { const [a, e, h] = stem[i % 4], yaw = i * 2.39996 + 0.4, k = rnd(); frond(ql, [a, h - 0.02 - (i % 5) * 0.05, e], yaw, 0.62 + k * 0.34, 1.15 + rnd() * 0.75 - (i > 9 ? 0.6 : 0), 1.05 + rnd() * 0.45, 21, ['#5d8d4e', '#4c7a45', '#6f9c55'][i % 3]); }
  mesh(q, sm, palm); mesh(ql, lm, palm);
  group.visible = false;
  return {
    group,
    // edge: how far to the right the picture reaches at the rail. What stands on the rail and beside it is arranged by that, so it is in sight on every screen
    arrange(edge, tall) { const e = Math.min(2.2, Math.max(0.3, edge)); cup.position.set(e - (tall ? 0.52 : 1.03), 0, z + 0.004); lamp.position.set(e - (tall ? 0.33 : 0.84), 0, z - 0.012); box.position.set(e - (tall ? 0.02 : 0.3), 0, z); palm.position.set(e + (tall ? 0.3 : 0.24), 0, z + 0.42); },
  };
}
