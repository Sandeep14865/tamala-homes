// The name, standing: TAMALA over HOMES as one apartment house, open at the front like a doll's house. Every letter is cut
// into floors and rooms, and every room is furnished and lived in. The letters come from the brand typeface (letters.json);
// their bars are moved to whole floors, so a floor never ends inside one. Metres; x east, y up, z south, the front at z = 0.
import { K, Mesher, rng } from './mesher.js';
import LETTERS from './letters.json';
import { inset } from './city.js';
import { person } from './garden.js';

export const FLOOR = 3, DEPTH = 5.2, BODY = 11, WIDE = 117, RIM = 0.5, PLINTH = 1.1, DECK = 0.7, GARDEN = 3.5;
const SLAB = 0.28, OUT = 0.35, HAIR = 0.11;
// where the bars of a letter are drawn, and the floor line each one is moved to (from the top, one unit is the letter's height)
const BARS = { T: [[0.2265, 0.25]], A: [[0.585, 0.625], [0.78, 0.75]], L: [[0.773, 0.75]], H: [[0.381, 0.375], [0.603, 0.625]], E: [[0.221, 0.25], [0.386, 0.375], [0.6, 0.625], [0.776, 0.75]] };
const snap = (ch, y) => { const b = [[0, 0], ...(BARS[ch] || []), [1, 1]]; for (let i = 1; i < b.length; i++) if (y <= b[i][0] + 1e-6 || i === b.length - 1) { const [a0, a1] = b[i - 1], [c0, c1] = b[i]; return a1 + ((y - a0) / (c0 - a0)) * (c1 - a1); } return y; };
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// a curve keeps only the points that are needed to stay within e of it
function thin(r, e) {
  const keep = new Set(), far = (a, b) => { let d = 0, k = -1; const [x0, y0] = r[a % r.length], [x1, y1] = r[b % r.length], l = Math.hypot(x1 - x0, y1 - y0) || 1; for (let i = a + 1; i < b; i++) { const [x, y] = r[i % r.length], q = l < 1e-6 ? Math.hypot(x - x0, y - y0) : Math.abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / l; if (q > d) { d = q; k = i; } } if (d > e) { far(a, k); keep.add(k % r.length); far(k, b); } };
  const n = r.length, h = n >> 1; keep.add(0); keep.add(h); far(0, h); far(h, n); return [...keep].sort((a, b) => a - b).map(i => r[i]);
}

// the letters of both words where they stand: outlines in metres, the shape always on the left of its edge
export function letters(floors) {
  const cap = floors * FLOOR, low = PLINTH, high = PLINTH + cap + DECK + GARDEN, out = [];
  for (const [word, y0, row] of [['TAMALA', high, 0], ['HOMES', low, 1]]) {
    const track = 0.14, total = [...word].reduce((a, c) => a + LETTERS[c].w, 0) + track * (word.length - 1) - 0.06, k = WIDE / total; let x = -WIDE / 2 - 0.03 * k;
    for (const ch of word) {
      for (const s of LETTERS[ch].shapes) {
        const at = (ring, way, wide = 1) => { const mid = (Math.min(...ring.map(p => p[0])) + Math.max(...ring.map(p => p[0]))) / 2, r = thin(ring.map(p => [x + (mid + (p[0] - mid) * wide) * k, y0 + (1 - snap(ch, p[1])) * cap]), 0.05); return Math.sign(area(r)) === way ? r : r.reverse(); };
        // the way in: the opening of the O is made wide enough to fly through
        out.push({ ch, row, y0, y1: y0 + cap, outer: at(s.outer, 1), holes: s.holes.map(h => at(h, -1, ch === 'O' ? 1.36 : 1)) });
      }
      x += (LETTERS[ch].w + track) * k;
    }
  }
  return out;
}
export const heightOfName = floors => PLINTH + 2 * floors * FLOOR + DECK + GARDEN + 1;

/* ---------- cutting a letter into floors and rooms ---------- */
// what lies inside the outlines between two heights, as layers of [y0, y1, [[left, right at y0, left, right at y1], …]]
function layers(rings, y0, y1) {
  const all = [y0, y1]; for (const r of rings) for (const p of r) if (p[1] > y0 + 0.02 && p[1] < y1 - 0.02) all.push(p[1]);
  const Y = all.sort((a, b) => a - b).filter((v, i) => !i || v - all[i - 1] > 0.02), out = [];
  for (let k = 0; k < Y.length - 1; k++) {
    const a = Y[k], b = Y[k + 1], m = (a + b) / 2, hit = [];
    for (const r of rings) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if (p[1] > m !== q[1] > m) { const at = y => p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); hit.push([at(m), at(a), at(b)]); } }
    hit.sort((p, q) => p[0] - q[0]); const t = []; for (let i = 0; i + 1 < hit.length; i += 2) t.push([hit[i][1], hit[i + 1][1], hit[i][2], hit[i + 1][2]]); out.push([a, b, t]);
  }
  return out;
}
const minus = (A, B) => { let o = A; for (const [b0, b1] of B) o = o.flatMap(([a0, a1]) => (b1 <= a0 + 0.01 || b0 >= a1 - 0.01 ? [[a0, a1]] : [[a0, b0], [b1, a1]].filter(([u, v]) => v - u > 0.01))); return o; };
const clip = (poly, x, side) => { const o = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = (p[0] - x) * side >= 0, b = (q[0] - x) * side >= 0; if (a) o.push(p); if (a !== b) { const t = (x - p[0]) / (q[0] - p[0]); o.push([x, p[1] + (q[1] - p[1]) * t]); } } return o; };

const PAINT = ['#f0e4cd', '#ead9ba', '#dbe3d2', '#c6d8cf', '#ecccb4', '#d99f84', '#a7c2b6', '#c1d2dd', '#f0e4cd', '#e6d2d2', '#b4c8a4', '#e9dcc8', '#8fb0a4'];
const CLOTH = ['#e0a526', '#2f6b52', '#f1ece0', '#b85a48', '#4a6f7c', '#c9594a', '#e7e0d0', '#7a4a63', '#3f7f9a'], SKIN = ['#8a5f45', '#7a5038', '#a0704f'];
const WOOD = '#9a6a42', OAK = '#c69a68', DARK = '#33302b', CREAM = '#f3ead8', LAMP = '#ffd9a0', GREEN = ['#5b8a5e', '#4a7850', '#74a06a'];

/* ---------- a room and what is in it ---------- */
// x runs from 0 to w along the front, y up from the floor, z from 0 at the front to -DEPTH at the back wall
class Room {
  constructor(m, x, y, z, w, rnd, lite) { Object.assign(this, { m, ox: x, oy: y, oz: z, w, rnd, lite }); m.at(x, z, 0, y); }
  of(list) { return list[Math.floor(this.rnd() * list.length)]; }
  // a box seen from the front: nobody ever sees its back
  box(c, x0, y0, z0, x1, y1, z1, kind = 0) {
    const { m, ox, oy, oz, lite } = this, W = x1 - x0, H = y1 - y0, D = z1 - z0, w = Math.abs(W), h = Math.abs(H), d = Math.abs(D), sx = Math.sign(W), sy = Math.sign(H), sz = Math.sign(D);
    const X0 = ox + x0, X1 = ox + x1, Y0 = oy + y0, Y1 = oy + y1, Z0 = oz + z0, Z1 = oz + z1; m.ink(c, kind);
    if (!lite || y1 < 2) m.four(X0, Y1, Z1, X1, Y1, Z1, X1, Y1, Z0, X0, Y1, Z0, 0, 127 * sx * sz, 0, 0, w, 0, d, 1, 1);
    m.four(X0, Y0, Z1, X1, Y0, Z1, X1, Y1, Z1, X0, Y1, Z1, 0, 0, 127 * sx * sy, 0, w, 0, h, 1, 1); if (lite) return this;
    m.four(X1, Y0, Z1, X1, Y0, Z0, X1, Y1, Z0, X1, Y1, Z1, 127 * sz * sy, 0, 0, 0, d, 0, h, 1, 1);
    m.four(X0, Y0, Z0, X0, Y0, Z1, X0, Y1, Z1, X0, Y1, Z0, -127 * sz * sy, 0, 0, 0, d, 0, h, 1, 1); return this;
  }
  flat(c, x0, y0, x1, y1, z, kind = 0) { this.m.ink(c, kind).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); return this; }
  who(x, z, yaw, o = {}) {
    if (this.lite) { const m = this.m, k = o.s || 1, y = (o.y || 0) + (o.sit ? 0.42 : 0); m.ink(o.cloth || this.of(CLOTH)).cyl(x, y, z, 0.2 * k, (o.sit ? 0.62 : 1.42) * k, { seg: 5, r1: 0.14 * k, cap: false }).ink(this.of(SKIN)).ball(x, y + (o.sit ? 0.78 : 1.6) * k, z, 0.15 * k, { seg: 5, rings: 3 }); return this; }
    person(this.m, this.ox + x, this.oz + z, yaw, this.oy + (o.y || 0), { cloth: this.of(CLOTH), skin: this.of(SKIN), ...o }); this.m.at(this.ox, this.oz, 0, this.oy); return this; }
  lamp(x = this.w / 2, y = 1.95, r = 0.24) { if (!this.lite) this.m.ink(DARK).box(x - 0.015, y + 0.2, -2.215, x + 0.015, FLOOR - SLAB, -2.185, { top: false }); this.m.ink(LAMP, K.LAMP).cyl(x, y, -2.2, r * 1.25, 0.24, { seg: this.lite ? 5 : 8, r1: r * 0.7 }); return this; }
  art(x, y = 1.35) { const w = 0.5 + this.rnd() * 0.5, h = 0.4 + this.rnd() * 0.35, c = this.of(['#2f6b52', '#b85a48', '#e0a526', '#3f6f86', '#e7e0d0', '#7a4a63']); return this.box(DARK, x, y, -DEPTH, x + w, y + h, -DEPTH + 0.05).flat(c, x + 0.05, y + 0.05, x + w - 0.05, y + h - 0.05, -DEPTH + 0.06); }
  pot(x, z, s = 1) { const m = this.m; m.ink('#c27452').cyl(x, 0, z, 0.17 * s, 0.34 * s, { seg: 7, r1: 0.22 * s }).ink(this.of(GREEN)).ball(x, 0.78 * s, z, 0.38 * s, { seg: 6, rings: 4, rough: 0.25, seed: x * 7 }); if (!this.lite) m.ink(this.of(GREEN)).ball(x + 0.12 * s, 1.15 * s, z, 0.27 * s, { seg: 6, rings: 4, rough: 0.25, seed: x * 3 }); return this; }
  books(x0, x1, y, z, d = 0.26) { if (this.lite) return this.box(this.of(CLOTH), x0, y, z, x1, y + 0.26, z + d); for (let x = x0; x < x1 - 0.08;) { const t = 0.07 + this.rnd() * 0.12; this.box(this.of(CLOTH), x, y, z, Math.min(x1, x + t), y + 0.2 + this.rnd() * 0.1, z + d); x += t + 0.01; } return this; }
  shelf(x, w = 1.1, h = 2.05) { this.box(OAK, x, 0, -DEPTH, x + 0.05, h, -DEPTH + 0.36).box(OAK, x + w - 0.05, 0, -DEPTH, x + w, h, -DEPTH + 0.36); for (let i = 0; i < 5; i++) { const y = 0.08 + i * (h - 0.12) / 4.6; this.box(OAK, x, y, -DEPTH, x + w, y + 0.04, -DEPTH + 0.36); if (i < 4) this.books(x + 0.08, x + w - 0.08 - (i % 2) * 0.3, y + 0.04, -DEPTH + 0.02); } return this; }
  door(x) { return this.box(WOOD, x - 0.08, 0, -DEPTH, x + 0.98, 2.2, -DEPTH + 0.04).flat(this.rnd() < 0.4 ? LAMP : '#6b4a30', x, 0, x + 0.9, 2.12, -DEPTH + 0.05); }
}
const ROOMS = {
  living(r) {
    const { w } = r, c = r.of(['#4a6f7c', '#b85a48', '#7d9a84', '#d8c7a8', '#2f6b52', '#c98f6a']), s = Math.min(w - 0.5, 2.7), x = 0.25;
    r.box('#cdbb9d', x, 0, -3.7, x + s, 0.03, -1.3).box(c, x, 0.08, -4.7, x + s, 0.45, -3.8).box(c, x, 0.45, -4.75, x + s, 0.92, -4.45).box(c, x, 0.45, -4.6, x + 0.2, 0.66, -3.8).box(c, x + s - 0.2, 0.45, -4.6, x + s, 0.66, -3.8).box('#e0a526', x + 0.28, 0.45, -4.45, x + 0.66, 0.82, -4.3).box(CREAM, x + s - 0.7, 0.45, -4.45, x + s - 0.3, 0.8, -4.3);
    r.box(WOOD, x + s * 0.3, 0.3, -2.9, x + s * 0.75, 0.38, -2.2).lamp(w * 0.5).art(x + 0.3).art(x + s * 0.55, 1.45);
    r.who(x + 0.75, -4.12, 0, { sit: true }); if (r.rnd() < 0.7) r.who(x + s - 0.65, -4.12, 0.1, { sit: true }); if (w > 3.5) { if (r.rnd() < 0.6) r.pot(w - 0.45, -4.5, 1.1); else r.shelf(w - 1.05, 0.95); if (r.rnd() < 0.5) r.who(w - 0.8, -2.2, -1.2, { s: 0.68 }); }
  },
  bedroom(r) {
    const { w } = r, c = r.of(['#b85a48', '#4a6f7c', '#e0a526', '#7d9a84', '#c98f6a', '#7a4a63']), l = Math.min(2.15, w - 0.4);
    r.box(WOOD, 0.1, 0, -4.8, 0.2, 1.15, -2.7).box(WOOD, 0.2, 0.1, -4.75, 0.2 + l, 0.32, -2.75).box(CREAM, 0.2, 0.32, -4.72, 0.18 + l, 0.55, -2.78).box(c, 0.85, 0.33, -4.74, 0.2 + l, 0.6, -2.74).box('#fbfaf6', 0.28, 0.55, -4.5, 0.72, 0.7, -3.85).box('#fbfaf6', 0.28, 0.55, -3.65, 0.72, 0.7, -3.0);
    r.art(0.8, 1.4).lamp(w * 0.55, 2.05, 0.2); if (w > 3.3) r.box(OAK, w - 1.15, 0, -DEPTH, w - 0.1, 2.15, -DEPTH + 0.6).flat('#8d5b33', w - 0.64, 0.05, w - 0.61, 2.1, -DEPTH + 0.61);
    const q = r.rnd(); if (q < 0.4) r.who(1.5, -2.9, 0, { sit: true, y: 0.1 }); else if (q < 0.62) r.who(1.4, -3.6, 0.4, { s: 0.66, y: 0.62 }); else if (w > 3.2) r.who(w - 0.9, -3.2, -0.6);
  },
  kitchen(r) {
    const { w } = r, c = r.of(['#7d9a84', '#c98f6a', '#4a6f7c', '#e7dcc5']), f = w > 3 ? 0.8 : 0;
    r.box(c, 0.1, 0, -DEPTH, w - 0.1 - f, 0.86, -DEPTH + 0.62).box('#2f302e', 0.08, 0.86, -DEPTH, w - 0.08 - f, 0.92, -DEPTH + 0.66).box(c, 0.1, 1.55, -DEPTH, w - 0.3 - f, 2.2, -DEPTH + 0.36).box('#d8dddc', 0.5, 0.92, -DEPTH + 0.15, 0.78, 1.14, -DEPTH + 0.42);
    if (f) r.box('#c7cbcb', w - 0.84, 0, -DEPTH, w - 0.12, 1.85, -DEPTH + 0.66).box(DARK, w - 0.84, 1.16, -DEPTH + 0.66, w - 0.12, 1.18, -DEPTH + 0.67);
    r.box(OAK, w * 0.3, 0.82, -2.9, w * 0.3 + 1.3, 0.9, -2.2).box(OAK, w * 0.3 + 0.1, 0, -2.8, w * 0.3 + 1.2, 0.82, -2.3).box('#c9594a', w * 0.3 + 0.3, 0.9, -2.65, w * 0.3 + 0.55, 1.02, -2.4).box('#e0a526', w * 0.3 + 0.75, 0.9, -2.65, w * 0.3 + 0.95, 1.0, -2.45);
    r.lamp(w * 0.3 + 0.65, 1.95, 0.2).who(w * 0.3, -4.15, Math.PI + 0.3); if (r.rnd() < 0.5) r.who(w * 0.3 + 1.7, -3.2, -1.1);
  },
  dining(r) {
    const { w } = r, a = Math.max(0.55, w / 2 - 0.95), b = Math.min(w - 0.55, w / 2 + 0.95), c = r.of(['#b85a48', '#7d9a84', '#8d5b33', '#4a6f7c']);
    r.box(OAK, a, 0.7, -3.5, b, 0.78, -2.5).box(WOOD, a + 0.12, 0, -3.4, a + 0.2, 0.7, -2.6).box(WOOD, b - 0.2, 0, -3.4, b - 0.12, 0.7, -2.6).box('#fdfaf2', a + 0.3, 0.78, -3.15, a + 0.58, 0.83, -2.85).box('#fdfaf2', b - 0.6, 0.78, -3.15, b - 0.32, 0.83, -2.85).box('#c9594a', (a + b) / 2 - 0.12, 0.78, -3.1, (a + b) / 2 + 0.12, 0.96, -2.88);
    for (const x of [a + 0.3, b - 0.72]) r.box(c, x, 0.4, -4.1, x + 0.42, 0.46, -3.7).box(c, x, 0.46, -4.14, x + 0.42, 1.0, -4.08); if (!r.lite) for (const x of [a - 0.4, b + 0.02]) r.box(c, x, 0.4, -3.2, x + 0.4, 0.46, -2.8).box(c, x < a ? x : x + 0.35, 0.46, -3.2, x < a ? x + 0.05 : x + 0.4, 1.0, -2.8);
    r.lamp((a + b) / 2, 1.75, 0.34).who(a + 0.5, -3.9, 0, { sit: true }).who(b - 0.5, -3.9, 0, { sit: true }); if (r.rnd() < 0.55) r.who(b + 0.2, -3, -1.57, { sit: true }); r.art(w * 0.25).door(w - 1.15);
  },
  study(r) {
    const { w } = r; r.box(OAK, 0.3, 0.7, -DEPTH, 1.9, 0.76, -DEPTH + 0.7).box(WOOD, 0.35, 0, -DEPTH, 0.42, 0.7, -DEPTH + 0.65).box(WOOD, 1.78, 0, -DEPTH, 1.85, 0.7, -DEPTH + 0.65).flat('#a9c8e6', 0.85, 0.86, 1.45, 1.24, -DEPTH + 0.3, K.LAMP).box('#7d9a84', 0.9, 0.42, -4.1, 1.35, 0.5, -3.7).box('#7d9a84', 0.9, 0.5, -3.74, 1.35, 1.0, -3.68).who(1.12, -3.95, Math.PI, { sit: true }).lamp(w * 0.5);
    if (w > 3.2) r.shelf(w - 1.25, 1.1); else r.pot(w - 0.4, -4.4); r.box('#cdbb9d', 0.6, 0, -3.6, w - 0.6, 0.03, -1.6);
  },
  library(r) { const { w } = r, n = Math.max(1, Math.floor((w - 0.2) / 1.15)); for (let i = 0; i < n; i++) r.shelf(0.1 + i * 1.15, 1.12, 2.35); const c = r.of(['#b85a48', '#2f6b52', '#4a6f7c']); r.box(c, w * 0.5 - 0.5, 0.1, -3.4, w * 0.5 + 0.5, 0.45, -2.5).box(c, w * 0.5 - 0.5, 0.45, -3.45, w * 0.5 + 0.5, 1.05, -3.25).who(w * 0.5, -2.95, 0, { sit: true }).lamp(w * 0.5 + 0.7, 1.7, 0.2).box('#cdbb9d', 0.4, 0, -3.7, w - 0.4, 0.03, -1.2); },
  pooja(r) {
    const { w, m } = r, x = w / 2; r.box('#8d5b33', x - 0.75, 0, -DEPTH, x + 0.75, 0.75, -DEPTH + 0.6).box('#8d5b33', x - 0.62, 0.75, -DEPTH, x - 0.5, 2.0, -DEPTH + 0.5).box('#8d5b33', x + 0.5, 0.75, -DEPTH, x + 0.62, 2.0, -DEPTH + 0.5).box('#8d5b33', x - 0.72, 2.0, -DEPTH, x + 0.72, 2.12, -DEPTH + 0.55).box('#8d5b33', x - 0.4, 2.12, -DEPTH, x + 0.4, 2.36, -DEPTH + 0.4).flat('#ffcf82', x - 0.5, 0.8, x + 0.5, 1.95, -DEPTH + 0.06, K.LAMP);
    r.box('#d2a742', x - 0.14, 0.75, -DEPTH + 0.2, x + 0.14, 1.35, -DEPTH + 0.4); for (const s of [-1, 1]) m.ink('#d2a742').cyl(x + s * 0.95, 0, -4.3, 0.12, 0.9, { seg: 7, r1: 0.05 }).ink('#ffcf82', K.LAMP).ball(x + s * 0.95, 0.98, -4.3, 0.09, { seg: 6, rings: 4 });
    m.ink('#ec8d22'); for (let i = 0; i <= 8; i++) m.ball(x - 0.7 + i * 0.175, 2.0 - Math.sin((i / 8) * Math.PI) * 0.24, -DEPTH + 0.6, 0.08, { seg: 5, rings: 3 }); r.who(x - 0.5, -3.3, Math.PI).who(x + 0.4, -3.1, Math.PI, { cloth: '#c9594a' }); if (r.rnd() < 0.6) r.who(x + 1, -2.9, Math.PI, { s: 0.64 }); r.box('#b85a48', x - 1, 0, -3.8, x + 1, 0.03, -2.4);
  },
  kids(r) {
    const { w } = r; for (const x of [0.15, 2.05]) r.box('#e7dcc5', x, 0, -4.9, x + 0.07, 1.95, -4.83).box('#e7dcc5', x, 0, -3.7, x + 0.07, 1.95, -3.63); for (const y of [0.35, 1.35]) r.box('#e7dcc5', 0.15, y, -4.9, 2.12, y + 0.08, -3.63).box(y < 1 ? '#4a6f7c' : '#c9594a', 0.22, y + 0.08, -4.85, 2.05, y + 0.26, -3.68).box('#fbfaf6', 0.28, y + 0.26, -4.7, 0.65, y + 0.36, -3.9);
    r.m.ink('#c9594a').ball(w * 0.72, 0.17, -2, 0.17, { seg: 8, rings: 6 }).ink('#e0a526').quad([w - 1.2, 1.7, -DEPTH + 0.05], [w - 0.85, 1.3, -DEPTH + 0.05], [w - 0.5, 1.7, -DEPTH + 0.05], [w - 0.85, 2.1, -DEPTH + 0.05]); r.box('#7d9a84', 0.5, 0, -3.3, w - 0.5, 0.03, -1.3).lamp(w * 0.6).who(w * 0.5, -2.2, 0.8, { s: 0.62 }).who(w * 0.5 + 0.85, -2.5, -0.9, { s: 0.7, y: r.rnd() < 0.4 ? 0.25 : 0 });
  },
  // Kuchipudi comes from a village an hour from Guntur: in one room a dancer practises, and a drummer keeps time
  dance(r) {
    const { w, m } = r, x = w * 0.58; r.flat('#c3d2d2', 0.3, 0.4, w - 0.3, 2.1, -DEPTH + 0.04).box('#8d5b33', 0.25, 0.32, -DEPTH, w - 0.25, 0.4, -DEPTH + 0.1).who(x, -2.6, 0.1, { cloth: '#c9594a' }); m.ink('#e0a526').cyl(x, 0.28, -2.6, 0.34, 0.55, { seg: 9, r1: 0.2 }).ink('#8a5f45'); r.box('#8a5f45', x - 0.72, 1.36, -2.64, x - 0.1, 1.45, -2.54).box('#8a5f45', x - 0.78, 1.36, -2.64, x - 0.69, 1.85, -2.54).box('#8a5f45', x + 0.1, 1.36, -2.64, x + 0.7, 1.45, -2.54).box('#8a5f45', x + 0.62, 1.05, -2.64, x + 0.71, 1.45, -2.54);
    r.box('#b85a48', 0.35, 0, -3.6, 1.5, 0.05, -2.5).who(0.9, -3.1, 0.7, { sit: true, y: -0.3 }); m.ink('#8d5b33').cyl(1.12, 0.16, -2.75, 0.16, 0.42, { seg: 8 }); r.lamp(w * 0.4, 2.1, 0.2);
  },
  // the swing that hangs in so many front rooms here
  swing(r) {
    const { w } = r, x = w / 2; r.box('#8d5b33', x - 0.95, 0.5, -3.3, x + 0.95, 0.58, -2.6); for (const s of [-1, 1]) for (const z of [-3.25, -2.7]) r.box('#d2a742', x + s * 0.88 - 0.015, 0.58, z, x + s * 0.88 + 0.015, FLOOR - SLAB, z + 0.03); r.box('#c9594a', x - 0.85, 0.58, -3.25, x + 0.85, 0.68, -2.65).who(x - 0.4, -3, 0, { sit: true, y: 0.18 }).who(x + 0.42, -3, 0.1, { sit: true, y: 0.18, cloth: '#2f6b52' }).art(x - 1.2).art(x + 0.5, 1.5).pot(0.4, -4.4, 1.2); if (w > 3) r.pot(w - 0.4, -4.5, 1); r.flat(LAMP, x - 0.4, 2.35, x + 0.4, 2.42, -DEPTH + 0.05, K.LAMP);
  },
  stair(r) { const { w } = r, n = 8, a = 0.3, b = w - 0.3; for (let i = 0; i < n; i++) { const x = a + (i * (b - a)) / n; r.box('#efe7d8', x, 0, -4.6, x + (b - a) / n + 0.02, ((i + 1) * 2.6) / n, -3.5); } r.box(DARK, a, 0.9, -3.5, a + 0.04, 1.0, -3.46).who(w * 0.45, -4, 1.4, { y: 1.1 }).lamp(w * 0.3, 2.1, 0.2).pot(0.35, -2.2, 0.8); },
};
const DEAL = ['living', 'bedroom', 'dining', 'living', 'kitchen', 'bedroom', 'library', 'kids', 'living', 'study', 'dance', 'bedroom', 'dining', 'swing', 'kitchen', 'pooja', 'living', 'bedroom', 'stair', 'study'];
const FLOORING = { kitchen: '#dcd8cc', pooja: '#efe9dd', dining: '#e6dfd0', stair: '#e6dfd0' };

/* ---------- the house ---------- */
// at: where the middle of its front stands. Returns the shell (walls, frames, roofs), the rooms, the line of light round
// every letter, and what throws the shadows
export function homes({ floors = 8, lite = false, at: [BX, BZ], trees = [], lamps = [] }) {
  const L = letters(floors), shell = new Mesher(26000), rooms = new Mesher(lite ? 90000 : 130000), line = new Mesher(6000), cast = new Mesher(9000), rnd = rng(77), WHITE = '#fbf8f0', out = [];
  const set = () => { for (const m of [shell, rooms, line, cast]) m.at(BX, BZ); }; set();
  let deal = 0;
  // everything put into the rooms' mesh since vertex n belongs to one room: its lamp hangs over (x, y), its number says when it is lit
  const own = (n, x, y, seed) => { for (let i = n; i < rooms.n; i++) { rooms.U[i * 2] = BX + x; rooms.U[i * 2 + 1] = y; rooms.M[i * 4 + 1] = seed * 255; } };
  L.forEach((s, li) => {
    const rings = [s.outer, ...s.holes], F = OUT, B = -BODY;
    for (const r of rings) {
      const hole = r !== s.outer, inn = inset(r, hole ? -RIM : RIM), a1 = inset(r, hole ? -RIM * 0.5 : RIM * 0.5), a2 = inset(r, hole ? -RIM * 0.82 : RIM * 0.82), n = r.length; let len = 0; const total = r.reduce((q, p, i) => q + Math.hypot(r[(i + 1) % n][0] - p[0], r[(i + 1) % n][1] - p[1]), 0);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, p = r[i], q = r[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), up = Math.abs(q[1] - p[1]) > 2.4 * Math.abs(q[0] - p[0]);
        // the outside of the letter, with windows where it stands upright; the white frame on the front; its inner edge
        if (up && l > 2.4) shell.ink('#f4efe4', K.FACADE, (li * 0.137 + i * 0.31) % 1, Math.max(2, Math.floor(l / 3.05))); else shell.ink(WHITE);
        if (up && q[1] < p[1]) shell.quad([q[0], q[1], B], [q[0], q[1], F], [p[0], p[1], F], [p[0], p[1], B]); else shell.quad([p[0], p[1], F], [p[0], p[1], B], [q[0], q[1], B], [q[0], q[1], F]);
        // a round letter is round to the light as well: where an edge goes on in almost the same direction, both share their normal
        const face = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], soft = k => { const a = r[(k + n - 1) % n], b = r[k], c = r[(k + 1) % n], e = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, u = [(b[1] - a[1]) / e, -(b[0] - a[0]) / e], v = [(c[1] - b[1]) / g, -(c[0] - b[0]) / g]; if (u[0] * v[0] + u[1] * v[1] < 0.8) return face; const w = [u[0] + v[0], u[1] + v[1]], m = Math.hypot(...w); return [w[0] / m, w[1] / m]; }, np = soft(i), nq = soft(j);
        for (let k = shell.n - 4; k < shell.n; k++) { const at = shell.P[k * 3] - BX, h = shell.P[k * 3 + 1], v = Math.hypot(at - p[0], h - p[1]) < Math.hypot(at - q[0], h - q[1]) ? np : nq; shell.N[k * 4] = 127 * v[0]; shell.N[k * 4 + 1] = 127 * v[1]; }
        shell.ink(WHITE).quad([...p, F], [...q, F], [...inn[j], F], [...inn[i], F]).quad([...inn[i], -0.02], [...inn[i], F], [...inn[j], F], [...inn[j], -0.02]);
        // the line of light runs round the letter: u is how far along it is, w which letter
        const n0 = line.n; line.ink('#ffcf7a', 12, li / 12).quad([...a1[i], F + 0.03], [...a1[j], F + 0.03], [...a2[j], F + 0.03], [...a2[i], F + 0.03]); const u0 = len / total, u1 = (len + l) / total; [u0, u1, u1, u0].forEach((u, k) => { line.U[(n0 + k) * 2] = u; line.U[(n0 + k) * 2 + 1] = li; }); len += l;
      }
    }
    for (let f = 0; f < floors; f++) {
      const y0 = s.y0 + f * FLOOR, y1 = y0 + FLOOR, top = y1 - SLAB, R = layers(rings, y0, top), spans = [];
      // the edge of the floor above, a thin white line between the rooms
      if (f < floors - 1) for (const [a, b, t] of layers(rings, top, y1)) for (const [l0, r0, l1, r1] of t) shell.ink(WHITE).quad([l0, a, 0], [r0, a, 0], [r1, b, 0], [l1, b, 0]);
      for (const [, , t] of R) for (const [l0, r0, l1, r1] of t) spans.push([Math.min(l0, l1), Math.max(r0, r1)]);
      spans.sort((a, b) => a[0] - b[0]); const groups = []; for (const v of spans) { const g = groups[groups.length - 1]; if (g && v[0] < g[1] - 0.05) g[1] = Math.max(g[1], v[1]); else groups.push([...v]); }
      for (const [X0, X1] of groups) {
        const n = Math.max(1, Math.round((X1 - X0) / 4.5)), step = (X1 - X0) / n;
        for (let c = 0; c < n; c++) {
          const c0 = X0 + c * step + (c ? HAIR : -1), c1 = X0 + (c + 1) * step - (c < n - 1 ? HAIR : -1), seed = rnd(), wall = PAINT[Math.floor(rnd() * PAINT.length)], side = PAINT[Math.floor(rnd() * PAINT.length)], first = rooms.n; set();
          if (c < n - 1) shell.ink(WHITE).quad([c1, y0, 0], [c1 + 2 * HAIR, y0, 0], [c1 + 2 * HAIR, top, 0], [c1, top, 0]);
          // the shell of the room, layer by layer: back wall, sides, then floor and ceiling where one layer ends and the next does not go on
          let under = [], free = null; const floorAt = [], name = DEAL[deal % DEAL.length], tile = FLOORING[name] || (rnd() < 0.6 ? '#c79a66' : '#e2dbcc');
          const level = (y, A, U) => { for (const [a, b] of minus(A, U)) { rooms.ink(tile).quad([a, y, 0], [b, y, 0], [b, y, -DEPTH], [a, y, -DEPTH]); cast.ink('#ffffff').quad([a, y, 0], [b, y, 0], [b, y, -DEPTH], [a, y, -DEPTH]); } for (const [a, b] of minus(U, A)) rooms.ink('#f7f1e4').quad([a, y, -DEPTH], [b, y, -DEPTH], [b, y, 0], [a, y, 0]); };
          for (const [a, b, t] of R) {
            const A = [], T = [];
            for (const [l0, r0, l1, r1] of t) {
              const q = clip(clip([[l0, a], [r0, a], [r1, b], [l1, b]], c0, 1), c1, -1); if (q.length < 3 || Math.abs(area(q)) < 0.004) continue;
              for (let i = 1; i < q.length - 1; i++) { rooms.grow(3, 3); rooms.ink(wall); const v = [q[0], q[i], q[i + 1]].map(p => rooms.v(p[0], p[1], -DEPTH, 0, 0, 1)); rooms.tri(...v); }
              for (let i = 0; i < q.length; i++) { const p = q[i], e = q[(i + 1) % q.length]; if (Math.abs(e[1] - p[1]) < 1e-4) { const I = [Math.min(p[0], e[0]), Math.max(p[0], e[0])]; if (I[1] - I[0] > 0.005) (Math.abs(p[1] - a) < 1e-3 ? A : T).push(I); } else rooms.ink(side).quad([p[0], p[1], -DEPTH], [p[0], p[1], 0], [e[0], e[1], 0], [e[0], e[1], -DEPTH]); }
              // the width that stays clear up to head height: that is where the furniture goes
              if (a < y0 + 2) { const xs = q.map(p => p[0]), lo = [l0, l1].map(v => Math.max(v, c0)), hi = [r0, r1].map(v => Math.min(v, c1)), I = [Math.max(...lo, Math.min(...xs)), Math.min(...hi, Math.max(...xs))]; if (I[1] - I[0] > 0.3) floorAt.push([a, ...I]); }
            }
            level(a, A, under); under = T;
          }
          level(top, [], under);
          for (const [a, l, r] of floorAt) { if (a <= y0 + 0.03) { if (!free || r - l > free[1] - free[0]) free = [l, r]; } else if (free) { const l2 = Math.max(free[0], l), r2 = Math.min(free[1], r); if (r2 - l2 > 0.4) free = [l2, r2]; } }
          if (!free) { own(first, (c0 + c1) / 2, y0, seed); continue; }
          const pad = 0.12, x = free[0] + pad, w = free[1] - free[0] - 2 * pad;
          const room = new Room(rooms, BX + x, y0, BZ, w, rnd, lite);
          if (w > 2.4) { ROOMS[name](room); deal++; } else if (w > 1.1) { room.lamp(w / 2, 2, 0.2).pot(w * 0.3, -3.5, 1); if (w > 1.7) room.who(w * 0.68, -3, -0.4).art(w * 0.4); }
          // curtains drawn to one side
          if (w > 2.6 && rnd() < 0.36) { const cc = PAINT[Math.floor(rnd() * PAINT.length)], cw = 0.35 + rnd() * 0.5, L0 = rnd() < 0.5 ? 0 : w - cw; for (let i = 0; i < 4; i++) room.box(cc, L0 + (i * cw) / 4, 0.05, -0.34 - (i % 2) * 0.07, L0 + ((i + 1) * cw) / 4, FLOOR - SLAB - 0.05, -0.26 - (i % 2) * 0.07); }
          // a balcony with plants, washing or somebody looking out; elsewhere a low wall along the front
          const straight = R.length === 1 && Math.abs(R[0][2][0][0] - R[0][2][0][2]) < 0.05, inside = X0 + c * step > X0 + 0.1 || straight;
          if (straight && inside && w > 2.8 && f > 0 && rnd() < 0.34) {
            const o = 1.25, a = 0.35, b = w - 0.35, k = rnd(); room.box(WHITE, a, -SLAB, 0, b, 0, o); rooms.ink('#e0a526').quad([a, -SLAB, 0], [b, -SLAB, 0], [b, -SLAB, o], [a, -SLAB, o]);
            room.box(WHITE, a, 0, o - 0.08, b, 0.5, o).box(WHITE, a, 0, 0, a + 0.07, 0.5, o - 0.08).box(WHITE, b - 0.07, 0, 0, b, 0.5, o - 0.08).box(DARK, a, 0.94, o - 0.06, b, 1.0, o); for (let i = 0; i <= 6; i++) room.box(DARK, a + (i * (b - a - 0.04)) / 6, 0.5, o - 0.05, a + (i * (b - a - 0.04)) / 6 + 0.04, 0.94, o - 0.01);
            if (k < 0.55) for (let i = 0; i < 5; i++) { rooms.ink(GREEN[i % 3]); const g = 0.2 + rnd() * 0.18; rooms.ball(a + 0.25 + i * (b - a - 0.5) * 0.25, 0.6 + g * 0.5, o - 0.12, g, { seg: 6, rings: 4, rough: 0.25, seed: i + seed * 9 }); }
            else for (let i = 0; i < 5; i++) room.flat(CLOTH[Math.floor(rnd() * CLOTH.length)], a + 0.2 + i * 0.42, 0.95 + (i % 2) * 0.12, a + 0.54 + i * 0.42, 1.7, o - 0.5);
            if (k > 0.3) room.who(b - 0.5, o - 0.55, 0.2 - rnd() * 0.5);
          } else if (rnd() < 0.72) room.box(WHITE, -pad, 0, -0.09, w + pad, 0.34, -0.01);
          own(first, x + w / 2, y0, seed); out.push({ x: BX + x + w / 2, y: y0 + 1.3, w });
        }
      }
    }
  });
  set();

  /* under the letters: a plinth with steps; between the words a garden on a deck, and slim columns that carry the upper letters */
  const Y = PLINTH + floors * FLOOR, X = WIDE / 2 + 0.8;
  shell.ink('#e9e2d2').box(-X - 1.6, 0, -BODY - 1, X + 1.6, PLINTH * 0.5, 3.4).ink('#f1ebdd').box(-X, 0, -BODY, X, PLINTH, 1.9);
  shell.ink(WHITE).box(-X, Y, -BODY - 0.3, X, Y + DECK, 1.5, { under: true }); shell.ink('#e6dcc4').quad([-X + 0.2, Y + DECK + 0.01, 1.3], [X - 0.2, Y + DECK + 0.01, 1.3], [X - 0.2, Y + DECK + 0.01, -BODY], [-X + 0.2, Y + DECK + 0.01, -BODY]);
  cast.ink('#ffffff').box(-X, Y, -BODY, X, Y + DECK, 1.5, { under: true });
  const G = Y + DECK; shell.ink('#8a7a62').box(-X + 0.1, G, 0.95, X - 0.1, G + 0.42, 1.45);
  for (let i = 0; i < (lite ? 90 : 170); i++) { const x = (rnd() * 2 - 1) * (X - 0.6), g = 0.22 + rnd() * 0.32; shell.ink(GREEN[i % 3]).ball(x, G + 0.4 + g * 0.6, 1.2, g, { seg: 6, rings: 4, rough: 0.28, seed: i }); }
  // creepers that hang over the edge in strands of different lengths
  for (let i = 0; i < (lite ? 26 : 58); i++) { const x = (rnd() * 2 - 1) * (X - 0.8), n = 2 + Math.floor(rnd() * 5); for (let k = 0; k < n; k++) shell.ink(GREEN[(i + k) % 3]).ball(x + (rnd() - 0.5) * 0.24, G + 0.1 - k * 0.42, 1.58 + 0.05 * k, 0.29 - (k / n) * 0.15, { seg: 5, rings: 3, rough: 0.3, seed: i + k }); }
  // columns under each leg of the upper word
  for (const s of L) if (!s.row) for (const [, , t] of layers([s.outer, ...s.holes], s.y0 + 0.05, s.y0 + 0.2).slice(0, 1)) for (const [a, b] of t) { const n = Math.max(2, Math.round((b - a) / 3.4) + 1); for (let i = 0; i < n; i++) for (const z of [-0.9, -BODY + 1]) shell.ink(WHITE).cyl(a + 0.7 + (i * (b - a - 1.4)) / (n - 1), G, z, 0.26, GARDEN, { seg: 8, cap: false }); }
  const beads = []; for (let x = -X + 1.6; x < X - 1; x += 3.1) { beads.push([x, G + GARDEN - 0.5 - 0.35 * Math.abs(Math.sin(x)), 0.6]); if (rnd() < 0.5) { const z = -1.5 - rnd() * 6; if (rnd() < 0.55) { shell.ink('#e6dfcf').cyl(x, G, z, 0.55, 0.5, { seg: 8, r1: 0.65 }); trees.push([BX + x, G + 0.35, BZ + z, 0.36 + rnd() * 0.14, rnd()]); } else person(shell, BX + x, BZ + Math.max(z, -2.4), rnd() * 6, G, { cloth: CLOTH[Math.floor(rnd() * CLOTH.length)], skin: SKIN[0] }); shell.at(BX, BZ); } }

  /* on the roofs: parapets, trees in tubs, tanks, washing, people and their kites */
  for (const s of L) {
    const r = s.outer; for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length]; if (!(q[0] < p[0] - 3.2 && Math.abs(q[1] - p[1]) < 0.06)) continue;              // an edge that runs level, open to the sky
      const [a, b, y] = [q[0], p[0], p[1]]; if (s.row && y > Y - 0.2) continue;                                                       // the tops of the lower word lie under the deck
      shell.at(BX, BZ).ink(WHITE).box(a, y, 0.13, b, y + 0.85, OUT).box(a, y, -BODY, b, y + 0.85, -BODY + 0.2).box(a, y, -BODY, a + 0.2, y + 0.85, OUT).box(b - 0.2, y, -BODY, b, y + 0.85, OUT).ink('#dccfb4').quad([a + 0.2, y + 0.02, 0.13], [b - 0.2, y + 0.02, 0.13], [b - 0.2, y + 0.02, -BODY], [a + 0.2, y + 0.02, -BODY]);
      const big = y > Y + 10, w = b - a; if (big && w > 6) { const c = a + w * (rnd() < 0.5 ? 0.28 : 0.72); shell.ink('#f4efe4').box(c - 1.5, y, -8.6, c + 1.5, y + 2.5, -5.4).ink(WHITE).box(c - 1.75, y + 2.5, -8.8, c + 1.75, y + 2.66, -5.2, { under: true }).ink('#2c302f').cyl(c, y + 2.66, -7, 0.78, 1.35, { seg: 10 }); }
      for (let x = a + 1.2; x < b - 1; x += 1.9 + rnd() * 1.3) { const q0 = rnd(), z = -1.2 - rnd() * 2.6; if (q0 < 0.42) { shell.at(BX, BZ).ink('#c27452').cyl(x, y, z, 0.5, 0.55, { seg: 8, r1: 0.6 }); trees.push([BX + x, y + 0.4, BZ + z, 0.4 + rnd() * 0.2, rnd()]); } else if (q0 < 0.86) person(shell, BX + x, BZ + z, rnd() * 6, y, { cloth: CLOTH[Math.floor(rnd() * CLOTH.length)], skin: SKIN[1], s: rnd() < 0.25 ? 0.68 : 1 }); else { shell.at(BX, BZ).ink(DARK).cyl(x, y, z, 0.04, 2, { seg: 5 }).cyl(x + 1.7, y, z, 0.04, 2, { seg: 5 }); for (let k = 0; k < 4; k++) shell.ink(CLOTH[(k + i) % CLOTH.length]).quad([x + 0.12 + k * 0.4, y + 1.05, z], [x + 0.46 + k * 0.4, y + 1.05, z], [x + 0.46 + k * 0.4, y + 1.9, z], [x + 0.12 + k * 0.4, y + 1.9, z]).quad([x + 0.46 + k * 0.4, y + 1.05, z], [x + 0.12 + k * 0.4, y + 1.05, z], [x + 0.12 + k * 0.4, y + 1.9, z], [x + 0.46 + k * 0.4, y + 1.9, z]); } }
      for (let x = a + 0.6; x < b - 0.4; x += 1.5) beads.push([x, y + 1.02, 0.2]);
    }
  }
  set(); for (const [x, y, z] of beads) line.ink('#ffcf7a', 12, 0.95).ball(x, y, z, 0.11, { seg: 5, rings: 3 });
  for (let x = -X; x <= X; x += 9) lamps.push([BX + x, BZ + 4, 15, 1.1]);
  const O = L.find(s => s.ch === 'O'), hole = O.holes[0], hx = hole.map(p => p[0]), hy = hole.map(p => p[1]);
  return { shell, rooms, line, cast, rows: L, at: out, gate: { x: BX + (Math.min(...hx) + Math.max(...hx)) / 2, y: (Math.min(...hy) + Math.max(...hy)) / 2, w: Math.max(...hx) - Math.min(...hx), h: Math.max(...hy) - Math.min(...hy) }, top: heightOfName(floors) };
}
