// Builds everything in the model out of a few plaster shapes, straight into one list of points, so a street of houses is one
// draw call. The state (colour, material kind, place, build time) stays set until it is changed, like a pen. It works in
// numbers only and needs no page, so it also runs in the thread that builds the model (parts.worker.js); shape.js makes
// geometry for three.js out of what it packs.
import { ShapeUtils } from 'three/src/extras/ShapeUtils.js';
import { Vector2 } from 'three/src/math/Vector2.js';

// what a surface is made of; the shader reads it (materials.js)
export const K = { PLAIN: 0, FACADE: 1, GROUND: 2, GLASS: 3, LAMP: 4, PANE: 5, GRASS: 6, WATER: 7, METAL: 8, ROAD: 9, MUGGU: 10, STONE: 13, FITTING: 14, WOOD: 15, FLOOR: 16, DOOR: 17 };
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// This is the code that runs most while a visitor waits, tens of thousands of faces of it, so it makes no small lists as it goes, and what it
// needs again and again is worked out once: colours, and the corners of round things
const HEX = new Map(), hex = h => { let c = HEX.get(h); if (!c) HEX.set(h, c = rgb(h)); return c; };
const ROUND = [], round = seg => ROUND[seg] ||= { cos: Float64Array.from({ length: seg + 1 }, (_, k) => Math.cos((k / seg) * Math.PI * 2)), sin: Float64Array.from({ length: seg + 1 }, (_, k) => Math.sin((k / seg) * Math.PI * 2)) };
const BALLS = new Map(), sphere = (seg, rings) => {
  const key = seg * 256 + rings; let d = BALLS.get(key); if (d) return d;
  BALLS.set(key, d = new Float64Array((seg + 1) * (rings + 1) * 3)); let i = 0;
  for (let j = 0; j <= rings; j++) for (let k = 0; k <= seg; k++) { const p = (j / rings) * Math.PI, t = ((k % seg) / seg) * Math.PI * 2; d[i++] = Math.sin(p) * Math.cos(t); d[i++] = Math.cos(p); d[i++] = Math.sin(p) * Math.sin(t); }
  return d;
};

export class Mesher {
  constructor(cap = 6000) {
    this.n = 0; this.m = 0; this.room = cap; this.most = cap * 2;   // how many points and corners fit
    this.P = new Float32Array(cap * 3); this.N = new Int8Array(cap * 4); this.C = new Uint8Array(cap * 4);
    this.U = new Float32Array(cap * 2); this.M = new Uint8Array(cap * 4); this.T = new Float32Array(cap * 2); this.I = new Uint32Array(cap * 2);
    this.col = [255, 255, 255]; this.kind = 0; this.seed = 0; this.a = 0; this.b = 0; this.t = 0; this.from = 0;
    this.at(0, 0);
  }
  // makes sure so many more points and corners fit
  grow(v, i) {
    if (this.n + v > this.room) {
      const cap = this.room = Math.max(this.n + v, this.room * 2), up = (A, k) => { const B = new A.constructor(cap * k); B.set(A); return B; };
      this.P = up(this.P, 3); this.N = up(this.N, 4); this.C = up(this.C, 4); this.U = up(this.U, 2); this.M = up(this.M, 4); this.T = up(this.T, 2);
    }
    if (this.m + i > this.most) { const B = new Uint32Array(this.most = Math.max(this.m + i, this.most * 2)); B.set(this.I); this.I = B; }
  }
  // the pen
  at(x, z, yaw = 0, y = 0) { this.ox = x; this.oz = z; this.oy = y; this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  ink(h, kind = 0, seed = 0, a = 0, b = 0) { this.col = typeof h === 'string' ? hex(h) : h; this.kind = kind; this.seed = seed; this.a = a; this.b = b; return this; }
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
  // four points at once: corners a b c d in their final place, the way they face (already times 127), u along a-b, w up a-d
  four(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, u0, u1, w0, w1, lo, hi) {
    this.grow(4, 6);
    const { P, N, C, U, M, T, I, n, m, col, kind, a, b, t, from } = this, seed = this.seed * 255, r = col[0], g = col[1], e = col[2]; let i = n * 3;
    P[i] = ax; P[i + 1] = ay; P[i + 2] = az; P[i + 3] = bx; P[i + 4] = by; P[i + 5] = bz; P[i + 6] = cx; P[i + 7] = cy; P[i + 8] = cz; P[i + 9] = dx; P[i + 10] = dy; P[i + 11] = dz;
    i = n * 2; U[i] = u0; U[i + 1] = w0; U[i + 2] = u1; U[i + 3] = w0; U[i + 4] = u1; U[i + 5] = w1; U[i + 6] = u0; U[i + 7] = w1;
    T[i] = t; T[i + 1] = from; T[i + 2] = t; T[i + 3] = from; T[i + 4] = t; T[i + 5] = from; T[i + 6] = t; T[i + 7] = from;
    for (let q = n * 4, k = 0; k < 4; k++, q += 4) {
      N[q] = nx; N[q + 1] = ny; N[q + 2] = nz; C[q] = r; C[q + 1] = g; C[q + 2] = e; C[q + 3] = 255 * (k < 2 ? lo : hi); M[q] = kind; M[q + 1] = seed; M[q + 2] = a; M[q + 3] = b;
    }
    I[m] = n; I[m + 1] = n + 1; I[m + 2] = n + 2; I[m + 3] = n; I[m + 4] = n + 2; I[m + 5] = n + 3; this.n = n + 4; this.m = m + 6;
  }
  // a flat four-corner face, corners turning left as seen from outside; u runs along a-b, w up a-d
  quad(a, b, c, d, u0 = 0, w0 = 0, lo = 1, hi = 1) {
    const [ax, ay, az] = a, [bx, by, bz] = b, [cx, cy, cz] = c, [dx, dy, dz] = d, { ox, oy, oz, c: k, s } = this;
    const ex = bx - ax, ey = by - ay, ez = bz - az, fx = dx - ax, fy = dy - ay, fz = dz - az;
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    this.four(ox + ax * k + az * s, oy + ay, oz - ax * s + az * k, ox + bx * k + bz * s, oy + by, oz - bx * s + bz * k, ox + cx * k + cz * s, oy + cy, oz - cx * s + cz * k, ox + dx * k + dz * s, oy + dy, oz - dx * s + dz * k,
      127 * (nx * k + nz * s), 127 * ny, 127 * (-nx * s + nz * k), u0, u0 + Math.hypot(ex, ey, ez), w0, w0 + Math.hypot(fx, fy, fz), lo, hi);
    return this;
  }
  // a box standing on y0. sides false leaves only its top; under true adds the underside (a balcony seen from below)
  box(x0, y0, z0, x1, y1, z1, { under = false, top = true, lo = 1, w0 = 0 } = {}) {
    if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
    // its four corners on the ground, turned to their place: left and right, back and front
    const { ox, oy, oz, c, s } = this, W = x1 - x0, D = z1 - z0, H = Math.abs(y1 - y0), Y0 = oy + y0, Y1 = oy + y1, w1 = w0 + H;
    const lbx = ox + x0 * c + z0 * s, lbz = oz - x0 * s + z0 * c, rbx = ox + x1 * c + z0 * s, rbz = oz - x1 * s + z0 * c, lfx = ox + x0 * c + z1 * s, lfz = oz - x0 * s + z1 * c, rfx = ox + x1 * c + z1 * s, rfz = oz - x1 * s + z1 * c;
    // a side without any area faces nowhere; one drawn downwards faces in
    const way = y1 > y0 ? 127 : y1 < y0 ? -127 : 0, x = D ? way : 0, z = W ? way : 0, y = W && D ? 127 : 0, xc = x * c, xs = x * s, zc = z * c, zs = z * s;
    if (top) this.four(lfx, Y1, lfz, rfx, Y1, rfz, rbx, Y1, rbz, lbx, Y1, lbz, 0, y, 0, 0, W, 0, D, 1, 1);
    this.four(rfx, Y0, rfz, rbx, Y0, rbz, rbx, Y1, rbz, rfx, Y1, rfz, xc, 0, -xs, 0, D, w0, w1, lo, 1);
    this.four(lbx, Y0, lbz, lfx, Y0, lfz, lfx, Y1, lfz, lbx, Y1, lbz, -xc, 0, xs, 0, D, w0, w1, lo, 1);
    this.four(lfx, Y0, lfz, rfx, Y0, rfz, rfx, Y1, rfz, lfx, Y1, lfz, zs, 0, zc, 0, W, w0, w1, lo, 1);
    this.four(rbx, Y0, rbz, lbx, Y0, lbz, lbx, Y1, lbz, rbx, Y1, rbz, -zs, 0, -zc, 0, W, w0, w1, lo, 1);
    if (under) this.four(lbx, Y0, lbz, rbx, Y0, rbz, rfx, Y0, rfz, lfx, Y0, lfz, 0, -y, 0, 0, W, 0, D, 1, 1);
    return this;
  }
  // an upright round post; r1 lets it taper
  cyl(x, y0, z, r, h, { seg = 10, r1 = r, cap = true, lo = 1 } = {}) {
    this.grow(seg * 4 + seg + 2, seg * 9); const { cos, sin } = round(seg);
    for (let k = 0; k < seg; k++) {
      const ca = cos[k], sa = sin[k], cb = cos[k + 1], sb = sin[k + 1];
      const i = this.v(x + r * cb, y0, z + r * sb, cb, 0, sb, 0, 0, lo); this.v(x + r * ca, y0, z + r * sa, ca, 0, sa, 0, 0, lo);
      this.v(x + r1 * ca, y0 + h, z + r1 * sa, ca, 0, sa, 0, h); this.v(x + r1 * cb, y0 + h, z + r1 * sb, cb, 0, sb, 0, h);
      this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
    }
    if (cap) {
      const c = this.v(x, y0 + h, z, 0, 1, 0);
      for (let k = 0; k <= seg; k++) this.v(x + r1 * cos[k], y0 + h, z + r1 * sin[k], 0, 1, 0);
      for (let k = 0; k < seg; k++) this.tri(c, c + 2 + k, c + 1 + k);
    }
    return this;
  }
  // a soft ball, squashed by sy; good for trees and people's heads
  ball(x, y, z, r, { sy = 1, seg = 9, rings = 6, rough = 0, seed = 1 } = {}) {
    const first = this.n, many = (seg + 1) * (rings + 1), dir = sphere(seg, rings); this.grow(many, seg * rings * 6);
    for (let i = 0; i < many * 3; i += 3) {
      const nx = dir[i], ny = dir[i + 1], nz = dir[i + 2], q = rough ? 1 + rough * Math.sin(nx * 5.1 + seed) * Math.sin(ny * 4.3 + seed * 1.7) * Math.sin(nz * 4.7 + seed * 2.3) : 1;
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
  // starts over with nothing in it
  empty() { this.n = this.m = 0; return this; }
  // the lists cut to length (where most of the room is used they stay where they are), with the box and the ball everything lies in (min x y z,
  // max x y z; middle x y z, radius)
  pack(build = false) {
    const n = this.n, cut = (A, l) => (l * 2 > A.length ? A.subarray(0, l) : A.slice(0, l)), P = cut(this.P, n * 3); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, far = 0;
    for (let i = 0; i < n * 3; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const cx = n ? (x0 + x1) * 0.5 : 0, cy = n ? (y0 + y1) * 0.5 : 0, cz = n ? (z0 + z1) * 0.5 : 0;
    for (let i = 0; i < n * 3; i += 3) { const x = cx - P[i], y = cy - P[i + 1], z = cz - P[i + 2], d = x * x + y * y + z * z; if (d > far) far = d; }
    return { P, N: cut(this.N, n * 4), C: cut(this.C, n * 4), U: cut(this.U, n * 2), M: cut(this.M, n * 4), T: build ? cut(this.T, n * 2) : null, I: n > 65535 ? cut(this.I, this.m) : new Uint16Array(this.I.subarray(0, this.m)), box: [x0, y0, z0, x1, y1, z1], ball: [cx, cy, cz, Math.sqrt(far)] };
  }
}
// a small seeded random: the city is the same city on every visit
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
