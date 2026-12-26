// The shared ground of a project: a 25 metre pool, the clubhouse, the pavilion by the water (Gorantla only), the play area, and people.
import { K, rng } from './mesher.js';

export function person(m, x, z, yaw = 0, y = 0, { cloth = '#e9e2d2', skin = '#8a5f45', s = 1, sit = false } = {}) {
  m.at(x, z, yaw, y).ink(cloth);
  if (sit) m.cyl(0, 0.42 * s, 0, 0.2 * s, 0.62 * s, { seg: 7, r1: 0.17 * s }).box(-0.17 * s, 0.4 * s, 0, 0.17 * s, 0.56 * s, 0.5 * s).box(-0.15 * s, 0, 0.36 * s, 0.15 * s, 0.42 * s, 0.5 * s);
  else m.cyl(0, 0, 0, 0.2 * s, 0.95 * s, { seg: 7, r1: 0.17 * s }).cyl(0, 0.95 * s, 0, 0.21 * s, 0.5 * s, { seg: 7, r1: 0.14 * s });
  m.ink(skin).ball(0, (sit ? 1.2 : 1.6) * s, 0, 0.13 * s, { seg: 7, rings: 5 }).ink('#241c18').ball(0, (sit ? 1.25 : 1.65) * s, -0.03 * s, 0.13 * s, { seg: 7, rings: 5 });
}
const CLOTH = ['#e0a526', '#2f6b52', '#f1ece0', '#b85a48', '#d8cdb6', '#4a6f7c', '#e9d3a2'];

// (cx, cz) is the middle of the pool; when(name) says when each part arrives as the site is finished. club: where the clubhouse stands from there, and which way
// it is turned; play: how far the play area is moved from its place at Gorantla
export function garden(m, { x: cx, z: cz, when = () => 0, trees, palms, pavilion = true, club = [-33, -3, 0], play: [px, pz] = [0, 0] }) {
  const rnd = rng(23), at = (x, z, yaw = 0, y = 0.3) => m.at(cx + x, cz + z, yaw, y), part = (n, from = -1.5) => m.step(when(n), from);
  /* water and its deck */
  part('deck'); at(0, 0).ink('#d9cdb4').box(-18, 0, -9.5, 18, 0.16, 9.5).ink('#eee8da').box(-13.3, 0.16, -5.8, 13.3, 0.24, 5.8);
  part('water', -0.6); at(0, 0).ink('#4fa3a0', K.WATER).quad([-12.5, 0.245, 5], [12.5, 0.245, 5], [12.5, 0.245, -5], [-12.5, 0.245, -5]);
  part('deck'); m.ink('#f6f2e8'); for (let i = 0; i < 4; i++) m.box(-12.5, 0.18, -3.1 + i * 2.05, 12.5, 0.2, -3 + i * 2.05);
  part('things', 4);
  for (let i = 0; i < 7; i++) { at(-14.5 + i * 4.6, 7.9, Math.PI + (rnd() - 0.5) * 0.12, 0.46); m.ink('#fffdf6').box(-0.34, 0.24, -0.95, 0.34, 0.34, 0.55).quad([-0.34, 0.34, -0.9], [0.34, 0.34, -0.9], [0.34, 0.92, -1.45], [-0.34, 0.92, -1.45]).quad([0.34, 0.3, -0.92], [-0.34, 0.3, -0.92], [-0.34, 0.9, -1.48], [0.34, 0.9, -1.48]).ink('#caa06a').box(-0.32, 0, -0.8, -0.26, 0.24, 0.5).box(0.26, 0, -0.8, 0.32, 0.24, 0.5); if (i % 2 === 0) { at(-12.4 + i * 4.6, 8.2, 0, 0.46); m.ink('#caa06a').cyl(0, 0, 0, 0.05, 2.5, { seg: 6 }).ink(i % 4 ? '#f6f2e8' : '#e0a526').cyl(0, 2.2, 0, 1.55, 0.62, { seg: 10, r1: 0.05, cap: false }); } }
  /* the pavilion: a deep roof on teak posts at the end of the pool */
  if (pavilion) {
    part('things', 6); at(24.5, 0, 0, 0.3).ink('#d9cdb4').box(-5, 0, -7, 5, 0.3, 7).ink('#9a6a40'); for (const a of [-4.2, 4.2]) for (const b of [-6, -2, 2, 6]) m.box(a - 0.14, 0.3, b - 0.14, a + 0.14, 3.3, b + 0.14);
    m.ink('#7c5334').box(-4.6, 3.2, -6.5, 4.6, 3.4, 6.5, { under: true }).ink('#a8644c').quad([-5.6, 3.3, 7.6], [5.6, 3.3, 7.6], [2, 5.5, 3.6], [-2, 5.5, 3.6]).quad([5.6, 3.3, 7.6], [5.6, 3.3, -7.6], [2, 5.5, -3.6], [2, 5.5, 3.6]).quad([5.6, 3.3, -7.6], [-5.6, 3.3, -7.6], [-2, 5.5, -3.6], [2, 5.5, -3.6]).quad([-5.6, 3.3, -7.6], [-5.6, 3.3, 7.6], [-2, 5.5, 3.6], [-2, 5.5, -3.6]).quad([-2, 5.5, 3.6], [2, 5.5, 3.6], [2, 5.5, -3.6], [-2, 5.5, -3.6]);
    m.ink('#f1e9d6').box(-3.2, 0.3, -5.4, -2.2, 0.76, 5.4).ink('#e0a526').box(-3.1, 0.76, -4.6, -2.3, 0.9, -3.4).box(-3.1, 0.76, 1.2, -2.3, 0.9, 2.4).ink('#ffd58a', K.LAMP).ball(0, 2.75, -3, 0.24, { seg: 8, rings: 6 }).ball(0, 2.75, 3, 0.24, { seg: 8, rings: 6 });
  }
  /* the clubhouse: a glass hall under one long slab */
  part('things', 8); at(...club, 0.3).ink('#d9cdb4').box(-9.5, 0, -14, 9.5, 0.3, 14).ink('#fffdf7').box(-9.8, 4.6, -14.6, 9.8, 5, 14.6, { under: true }).box(-9.8, 5, -14.6, 9.8, 5.7, -14.2).box(-9.8, 5, 14.2, 9.8, 5.7, 14.6).box(-9.8, 5, -14.2, -9.4, 5.7, 14.2).box(9.4, 5, -14.2, 9.8, 5.7, 14.2).ink('#4a7850', K.GRASS).quad([-9.4, 5.2, 14.2], [9.4, 5.2, 14.2], [9.4, 5.2, -14.2], [-9.4, 5.2, -14.2]);
  for (let i = 0; i < 8; i++) { const a = -13.2 + i * 3.4; m.ink('#8fb0a6', K.PANE, (i * 0.31) % 1, 215).quad([8.4, 0.3, a + 1.5], [8.4, 0.3, a - 1.7], [8.4, 4.6, a - 1.7], [8.4, 4.6, a + 1.5]).quad([-8.4, 0.3, a - 1.7], [-8.4, 0.3, a + 1.5], [-8.4, 4.6, a + 1.5], [-8.4, 4.6, a - 1.7]).ink('#39443f').box(8.36, 0.3, a + 1.5, 8.5, 4.6, a + 1.7).box(-8.5, 0.3, a + 1.5, -8.36, 4.6, a + 1.7).ink('#fffdf7').cyl(9.3, 0.3, a, 0.16, 4.3, { seg: 8, cap: false }); }
  for (const s of [-1, 1]) m.ink('#8fb0a6', K.PANE, 0.4 + s * 0.2, 215).quad([-8.4 * s, 0.3, 13.6 * s], [8.4 * s, 0.3, 13.6 * s], [8.4 * s, 4.6, 13.6 * s], [-8.4 * s, 4.6, 13.6 * s]);
  /* the play area: soft ground in rings, a tower with a slide, a climbing dome, swings */
  part('deck'); at(px + 12, pz + 23, 0, 0.3).ink('#d9a441').cyl(0, 0, 0, 9.5, 0.1, { seg: 40 }).ink('#5f9a78').cyl(0.6, 0.1, 0.4, 7, 0.05, { seg: 36 }).ink('#f1e6c8').cyl(1.4, 0.15, 0.6, 3.6, 0.04, { seg: 30 });
  part('things', 5); at(px + 8.5, pz + 22, 0.4, 0.4).ink('#caa06a'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(a - 0.08, 0, b - 0.08, a + 0.08, 3.4, b + 0.08); m.ink('#e0a526').box(-1.1, 1.5, -1.1, 1.1, 1.62, 1.1, { under: true }).ink('#2f6b52').quad([-1.4, 3.3, 1.4], [1.4, 3.3, 1.4], [0, 4.6, 0], [0, 4.6, 0]).quad([1.4, 3.3, 1.4], [1.4, 3.3, -1.4], [0, 4.6, 0], [0, 4.6, 0]).quad([1.4, 3.3, -1.4], [-1.4, 3.3, -1.4], [0, 4.6, 0], [0, 4.6, 0]).quad([-1.4, 3.3, -1.4], [-1.4, 3.3, 1.4], [0, 4.6, 0], [0, 4.6, 0]);
  m.ink('#c9594a'); for (let i = 0; i < 6; i++) { const t = i / 6, u = (i + 1) / 6, f = v => 1.6 - 1.5 * (v * v * (3 - 2 * v)); m.quad([1.1 + t * 4, f(t), 0.42], [1.1 + u * 4, f(u), 0.42], [1.1 + u * 4, f(u), -0.42], [1.1 + t * 4, f(t), -0.42]).box(1.1 + t * 4, f(u) - 0.02, 0.42, 1.1 + u * 4, f(t) + 0.26, 0.5).box(1.1 + t * 4, f(u) - 0.02, -0.5, 1.1 + u * 4, f(t) + 0.26, -0.42); }
  at(px + 16.5, pz + 25.5, 0, 0.4).ink('#3f7f9a'); for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI; for (let i = 0; i < 7; i++) { const p = (i / 7) * Math.PI, q = ((i + 1) / 7) * Math.PI, P = v => [Math.cos(v) * Math.cos(a) * 2, Math.sin(v) * 1.7, Math.cos(v) * Math.sin(a) * 2], A = P(p), B = P(q); m.box(Math.min(A[0], B[0]) - 0.03, Math.min(A[1], B[1]), Math.min(A[2], B[2]) - 0.03, Math.max(A[0], B[0]) + 0.03, Math.max(A[1], B[1]) + 0.03, Math.max(A[2], B[2]) + 0.03); } }
  at(px + 14, pz + 16.8, 0, 0.4).ink('#caa06a').box(-3, 2.6, -0.08, 3, 2.76, 0.08, { under: true }); for (const a of [-3, 3]) m.box(a - 0.07, 0, -0.9, a + 0.07, 2.7, -0.75).box(a - 0.07, 0, 0.75, a + 0.07, 2.7, 0.9).box(a - 0.07, 2.55, -0.9, a + 0.07, 2.7, 0.9); m.ink('#39443f'); for (const a of [-1.6, 0.4]) m.box(a, 0.6, -0.02, a + 0.03, 2.6, 0.02).box(a + 0.6, 0.6, -0.02, a + 0.63, 2.6, 0.02).box(a, 0.52, -0.16, a + 0.63, 0.6, 0.16);
  /* people, because a place without them is only a drawing. at: those in the pavilion (v) and on the play area (p) */
  part('people', -2);
  for (const [x, z, a, sit, s, at] of [[-9, 6.9, 2.6, 0, 1], [-8.2, 7.1, -2.4, 0, 1], [3, -6.8, 0.3, 0, 1], [16.2, 6.4, 1, 0, 1], [22, -4, 1.57, 1, 1, 'v'], [22, -3, 1.57, 1, 1, 'v'], [22, 1.8, 1.57, 1, 1, 'v'], [10.5, 18, 2, 0, 0.68, 'p'], [13.2, 20.4, 5, 0, 0.62, 'p'], [17, 21.4, 3.2, 0, 0.7, 'p'], [6, 28.4, 0.6, 0, 1, 'p'], [7, 28.8, -0.4, 0, 1, 'p'], [20.5, 27, 4.2, 0, 1, 'p'], [-21, 4, 1.4, 0, 1], [-21.6, 5.2, 1.9, 0, 1], [-2, 14, 3, 0, 1], [-3, 14.5, 3.1, 0, 0.7], [29, 12, 4, 0, 1]]) if (pavilion || at !== 'v') person(m, cx + x + (at === 'p' ? px : 0), cz + z + (at === 'p' ? pz : 0), a, 0.42, { cloth: CLOTH[Math.floor(rnd() * CLOTH.length)], sit: !!sit, s });
  m.step(0);
  for (const [x, z, k] of [[-19, 11, 0.9], [-15, 14, 0.7], [-22, -10, 1], [20, -11, 0.9], [32, -8, 1.1], [33, 9, 1], [24, 15, 0.8], [2, 13.5, 0.6], [-9, 20, 1.1], [-16, 26, 1], [-4, 28, 0.9], [26, 27, 1], [33, 20, 0.9], [-26, 18, 1.1], [-34, 17, 0.9], [-44, 12, 1.1], [-46, -4, 1], [-45, -18, 1.1]]) trees.push([cx + x, 0.3, cz + z, k * 0.9, rnd()]);
  for (const [x, z] of [[-17.5, -11.5], [-9, -12], [0, -12.4], [9, -12], [17.5, -11.5], [36, 0], [-24, 9]]) palms.push([cx + x, 0.3, cz + z, 0.78 + rnd() * 0.3, rnd()]);
}
