// Builds everything in the model out of a few plaster shapes, straight into one geometry, so a street of houses is one
// draw call. The state (colour, material kind, place, build time) stays set until it is changed, like a pen.
import { BufferGeometry, BufferAttribute, ShapeUtils, Vector2 } from 'three';

// what a surface is made of; the shader reads it (materials.js)
export const K = { PLAIN: 0, FACADE: 1, GROUND: 2, GLASS: 3, LAMP: 4, PANE: 5, GRASS: 6, WATER: 7, METAL: 8, ROAD: 9, MUGGU: 10, STONE: 13, FITTING: 14, WOOD: 15, FLOOR: 16, DOOR: 17 };
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export class Mesher {
  constructor(cap = 6000) {
    this.n = 0; this.m = 0;
    this.P = new Float32Array(cap * 3); this.N = new Int8Array(cap * 4); this.C = new Uint8Array(cap * 4);
    this.U = new Float32Array(cap * 2); this.M = new Uint8Array(cap * 4); this.T = new Float32Array(cap * 2); this.I = new Uint32Array(cap * 2);
    this.col = [255, 255, 255]; this.kind = 0; this.seed = 0; this.a = 0; this.b = 0; this.t = 0; this.from = 0;
    this.at(0, 0);
  }
  grow(v, i) {
    const up = (A, need) => { if (need <= A.length) return A; const B = new A.constructor(Math.max(need, A.length * 2)); B.set(A); return B; };
    this.P = up(this.P, (this.n + v) * 3); this.N = up(this.N, (this.n + v) * 4); this.C = up(this.C, (this.n + v) * 4);
    this.U = up(this.U, (this.n + v) * 2); this.M = up(this.M, (this.n + v) * 4); this.T = up(this.T, (this.n + v) * 2); this.I = up(this.I, this.m + i);
  }
  // the pen
  at(x, z, yaw = 0, y = 0) { this.ox = x; this.oz = z; this.oy = y; this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  ink(h, kind = 0, seed = 0, a = 0, b = 0) { this.col = typeof h === 'string' ? rgb(h) : h; this.kind = kind; this.seed = seed; this.a = a; this.b = b; return this; }
  // when a part appears as the building goes up (0 to 1), and how far below its place it starts
  step(t, from = 0) { this.t = t; this.from = from; return this; }
  v(x, y, z, nx, ny, nz, u = 0, w = 0, k = 1) {
    const n = this.n++, p = n * 3, q = n * 4;
    this.P[p] = this.ox + x * this.c + z * this.s; this.P[p + 1] = this.oy + y; this.P[p + 2] = this.oz - x * this.s + z * this.c;
    this.N[q] = 127 * (nx * this.c + nz * this.s); this.N[q + 1] = 127 * ny; this.N[q + 2] = 127 * (-nx * this.s + nz * this.c);
    this.C[q] = this.col[0]; this.C[q + 1] = this.col[1]; this.C[q + 2] = this.col[2]; this.C[q + 3] = 255 * k;
    this.U[n * 2] = u; this.U[n * 2 + 1] = w;
    this.M[q] = this.kind; this.M[q + 1] = this.seed * 255; this.M[q + 2] = this.a; this.M[q + 3] = this.b;
    this.T[n * 2] = this.t; this.T[n * 2 + 1] = this.from;
    return n;
  }
  tri(a, b, c) { this.I[this.m++] = a; this.I[this.m++] = b; this.I[this.m++] = c; }
  // a flat four-corner face, corners turning left as seen from outside; u runs along a-b, w up a-d
  quad(a, b, c, d, u0 = 0, w0 = 0, lo = 1, hi = 1) {
    this.grow(4, 6);
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const lu = Math.hypot(...e), lw = Math.hypot(...f);
    const i = this.v(a[0], a[1], a[2], nx, ny, nz, u0, w0, lo); this.v(b[0], b[1], b[2], nx, ny, nz, u0 + lu, w0, lo);
    this.v(c[0], c[1], c[2], nx, ny, nz, u0 + lu, w0 + lw, hi); this.v(d[0], d[1], d[2], nx, ny, nz, u0, w0 + lw, hi);
    this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
    return this;
  }
  // a box standing on y0. sides false leaves only its top; under true adds the underside (a balcony seen from below)
  box(x0, y0, z0, x1, y1, z1, { under = false, top = true, lo = 1, w0 = 0 } = {}) {
    if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
    if (top) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 0, w0, lo);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 0, w0, lo);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, w0, lo);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, w0, lo);
    if (under) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  // an upright round post; r1 lets it taper
  cyl(x, y0, z, r, h, { seg = 10, r1 = r, cap = true, lo = 1 } = {}) {
    this.grow(seg * 4 + seg + 2, seg * 9);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, b = ((k + 1) / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const i = this.v(x + r * cb, y0, z + r * sb, cb, 0, sb, 0, 0, lo); this.v(x + r * ca, y0, z + r * sa, ca, 0, sa, 0, 0, lo);
      this.v(x + r1 * ca, y0 + h, z + r1 * sa, ca, 0, sa, 0, h); this.v(x + r1 * cb, y0 + h, z + r1 * sb, cb, 0, sb, 0, h);
      this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
    }
    if (cap) {
      const c = this.v(x, y0 + h, z, 0, 1, 0);
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; this.v(x + r1 * Math.cos(a), y0 + h, z + r1 * Math.sin(a), 0, 1, 0); }
      for (let k = 0; k < seg; k++) this.tri(c, c + 2 + k, c + 1 + k);
    }
    return this;
  }
  // a soft ball, squashed by sy; good for trees and people's heads
  ball(x, y, z, r, { sy = 1, seg = 9, rings = 6, rough = 0, seed = 1 } = {}) {
    this.grow((seg + 1) * (rings + 1), seg * rings * 6);
    const first = this.n;
    for (let j = 0; j <= rings; j++) for (let k = 0; k <= seg; k++) {
      const p = (j / rings) * Math.PI, t = ((k % seg) / seg) * Math.PI * 2;
      const nx = Math.sin(p) * Math.cos(t), ny = Math.cos(p), nz = Math.sin(p) * Math.sin(t);
      const q = 1 + rough * Math.sin(nx * 5.1 + seed) * Math.sin(ny * 4.3 + seed * 1.7) * Math.sin(nz * 4.7 + seed * 2.3);
      this.v(x + nx * r * q, y + ny * r * q * sy, z + nz * r * q, nx, ny, nz, 0, 0, 0.72 + 0.28 * (ny * 0.5 + 0.5));
    }
    for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) {
      const a = first + j * (seg + 1) + k, b = a + seg + 1;
      this.tri(a, a + 1, b); this.tri(a + 1, b + 1, b);
    }
    return this;
  }
  // a flat shape with a level top: outer and holes are lists of [x, z]. Walls run round every edge
  prism(outer, holes, y0, y1, { top = true, walls = true, lo = 1, w0 = 0 } = {}) {
    if (top) {
      const all = [outer, ...holes], flat = all.flat();
      const faces = ShapeUtils.triangulateShape(outer.map(p => new Vector2(p[0], p[1])), holes.map(h => h.map(p => new Vector2(p[0], p[1]))));
      this.grow(flat.length, faces.length * 3);
      const i = this.n;
      for (const [x, z] of flat) this.v(x, y1, z, 0, 1, 0, x, z);
      for (const [a, b, c] of faces) {
        const A = flat[a], B = flat[b], E = flat[c];
        const up = (B[1] - A[1]) * (E[0] - A[0]) - (B[0] - A[0]) * (E[1] - A[1]) > 0;
        if (up) this.tri(i + a, i + b, i + c); else this.tri(i + a, i + c, i + b);
      }
    }
    if (walls) for (const ring of [outer, ...holes]) {
      const s = ring.reduce((q, p, i) => { const r = ring[(i + 1) % ring.length]; return q + p[0] * r[1] - r[0] * p[1]; }, 0);
      const out = (ring === outer) === (s > 0);            // which way round the ring runs decides which side is out
      let u = 0;
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], r = ring[(i + 1) % ring.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]);
        const [a, b] = out ? [r, p] : [p, r];
        this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], u, w0, lo);
        u += l;
      }
    }
    return this;
  }
  geometry(build = false) {
    const g = new BufferGeometry(), n = this.n;
    g.setAttribute('position', new BufferAttribute(this.P.slice(0, n * 3), 3));
    g.setAttribute('normal', new BufferAttribute(this.N.slice(0, n * 4), 4, true));
    g.setAttribute('aCol', new BufferAttribute(this.C.slice(0, n * 4), 4, true));
    g.setAttribute('aUv', new BufferAttribute(this.U.slice(0, n * 2), 2));
    g.setAttribute('aMat', new BufferAttribute(this.M.slice(0, n * 4), 4));
    if (build) g.setAttribute('aStep', new BufferAttribute(this.T.slice(0, n * 2), 2));
    g.setIndex(new BufferAttribute(n > 65535 ? this.I.slice(0, this.m) : new Uint16Array(this.I.subarray(0, this.m)), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
// a small seeded random: the city is the same city on every visit
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
