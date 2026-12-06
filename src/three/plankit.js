// Builds one floor plan as a furnished, cut-away model in a handful of draw calls, however much is in it:
//   - every solid part (walls, frames, furniture, fittings) goes into ONE geometry, coloured per vertex
//   - all the glass (windows, sliding doors, shower screens, balcony rails) into a second
//   - the floor is one painted texture (planks, tiles, marble, deck) with soft contact shadows baked into it
//   - the layout view adds a drawn layer of door swings, and a picked room one tinted plane
// One unit is one foot. Plan coordinates: x runs east, y runs south (north is up on the layout); the model sits with
// plan y along world z. Everything is built once per plan and kept, so switching plans never rebuilds.
import {
  BufferGeometry, Float32BufferAttribute, Color, CanvasTexture, SRGBColorSpace, Group, Mesh,
  MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry,
} from 'three';

export const CUT = 4.2;                      // walls and tall furniture are cut here, so every room can be seen into
const T_EXT = 0.75, T_INT = 0.4;              // 9 inch outer walls, 4.5 inch partitions
const SILL = 2.5, VENT = 3.3;

/* ---------- colours: sRGB hex in, linear out (what three expects in a vertex colour) ---------- */
const tmp = new Color();
const C = hex => { tmp.set(hex); return [tmp.r, tmp.g, tmp.b]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const P = {
  wall: C('#f4f1ea'), wallOut: C('#e4ddcf'), cut: C('#1e2b26'), sill: C('#ebe6dc'), slab: C('#d2cbbb'),
  frame: C('#3a3f3c'), jamb: C('#cfbb9a'), steel: C('#c7cbcb'), steelTop: C('#b9bebf'), chrome: C('#dfe2e2'),
  oak: C('#c6a27a'), oakTop: C('#d3b38b'), walnut: C('#7a563a'), walnutTop: C('#8b6748'), teak: C('#8d5b33'), teakTop: C('#9d6a40'),
  linen: C('#f5f2eb'), duvet: C('#ebe4d6'), throwS: C('#a6b6a0'), pillow: C('#fbfaf6'),
  fabric: C('#d7ccba'), fabricL: C('#e2d9c9'), fabric2: C('#bfb29c'), turmeric: C('#e0a526'), sage: C('#9cb096'),
  rug: C('#cdbb9d'), rug2: C('#a99577'), white: C('#f8f7f3'), white2: C('#eceae4'), stone: C('#e8e3da'),
  granite: C('#2f302e'), cab: C('#d6cab7'), cabLine: C('#a39782'), tv: C('#17191a'), pot: C('#c27452'), soil: C('#4c3a2b'),
  leaf: [C('#5b7b50'), C('#4a6a43'), C('#6e8e5e')], brass: C('#d2a742'), marigold: C('#ec8d22'), niche: C('#f4dcaa'),
  mirror: C('#cbd7d9'), basinIn: C('#d6dcdd'), tray: C('#e6e9e8'), door: C('#dac7a7'), doorMain: C('#6a4428'),
  rattan: C('#b38c5d'), rattanD: C('#8a6a45'), cushion: C('#efe8d8'), shade: C('#f0e3c4'), glassDark: C('#7b878b'),
};

/* ---------- a growing, indexed triangle list ---------- */
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, c) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2]); }
  quad(i) { this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  // an axis-aligned box; its sides darken towards their foot when it stands on the floor (a cheap ambient occlusion).
  // No bottom face: the camera is always above. `faces` can colour one side apart (an outer wall's outside).
  box(x0, y0, z0, x1, y1, z1, side, top = side, faces) {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    const k = y0 > 0.3 ? 0.95 : 0.8;
    const lo = c => mul(c, k);
    const s = { px: side, nx: side, pz: side, nz: side, ...faces };
    let i = this.count;
    this.v(x0, y1, z1, 0, 1, 0, top); this.v(x1, y1, z1, 0, 1, 0, top); this.v(x1, y1, z0, 0, 1, 0, top); this.v(x0, y1, z0, 0, 1, 0, top); this.quad(i); i += 4;
    this.v(x1, y0, z1, 1, 0, 0, lo(s.px)); this.v(x1, y0, z0, 1, 0, 0, lo(s.px)); this.v(x1, y1, z0, 1, 0, 0, s.px); this.v(x1, y1, z1, 1, 0, 0, s.px); this.quad(i); i += 4;
    this.v(x0, y0, z0, -1, 0, 0, lo(s.nx)); this.v(x0, y0, z1, -1, 0, 0, lo(s.nx)); this.v(x0, y1, z1, -1, 0, 0, s.nx); this.v(x0, y1, z0, -1, 0, 0, s.nx); this.quad(i); i += 4;
    this.v(x0, y0, z1, 0, 0, 1, lo(s.pz)); this.v(x1, y0, z1, 0, 0, 1, lo(s.pz)); this.v(x1, y1, z1, 0, 0, 1, s.pz); this.v(x0, y1, z1, 0, 0, 1, s.pz); this.quad(i); i += 4;
    this.v(x1, y0, z0, 0, 0, -1, lo(s.nz)); this.v(x0, y0, z0, 0, 0, -1, lo(s.nz)); this.v(x0, y1, z0, 0, 0, -1, s.nz); this.v(x1, y1, z0, 0, 0, -1, s.nz); this.quad(i);
  }
  cyl(cx, y0, cz, r, h, side, top = side, seg = 14) {
    const y1 = y0 + h, lo = mul(side, y0 > 0.3 ? 0.95 : 0.82);
    let i = this.count;
    for (let k = 0; k < seg; k++) {
      const a1 = (k / seg) * Math.PI * 2, a2 = ((k + 1) / seg) * Math.PI * 2;
      const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
      this.v(cx + r * c2, y0, cz + r * s2, c2, 0, s2, lo); this.v(cx + r * c1, y0, cz + r * s1, c1, 0, s1, lo);
      this.v(cx + r * c1, y1, cz + r * s1, c1, 0, s1, side); this.v(cx + r * c2, y1, cz + r * s2, c2, 0, s2, side);
      this.quad(i); i += 4;
    }
    const c0 = i; this.v(cx, y1, cz, 0, 1, 0, top);
    for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2; this.v(cx + r * Math.cos(a), y1, cz + r * Math.sin(a), 0, 1, 0, top); }
    for (let k = 0; k < seg; k++) this.i.push(c0, c0 + 2 + k, c0 + 1 + k);
  }
  // a low-poly ball, lighter on top (foliage, garland flowers)
  ball(cx, cy, cz, r, col, seg = 9, rings = 6) {
    const pt = (p, t) => [Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t)];
    for (let a = 0; a < rings; a++) for (let b = 0; b < seg; b++) {
      const p1 = (a / rings) * Math.PI, p2 = ((a + 1) / rings) * Math.PI, t1 = (b / seg) * Math.PI * 2, t2 = ((b + 1) / seg) * Math.PI * 2;
      const i = this.count;
      for (const [p, t] of [[p2, t2], [p2, t1], [p1, t1], [p1, t2]]) {
        const n = pt(p, t);
        this.v(cx + r * n[0], cy + r * n[1], cz + r * n[2], n[0], n[1], n[2], mul(col, 0.78 + 0.22 * (n[1] + 1) / 2));
      }
      this.quad(i);
    }
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

/* ---------- furniture, drawn in each piece's own frame: lx runs along its back, ly from the back to the front ---------- */
// L(lx0, ly0, lx1, ly1, h0, h1, side, top) a box; Lc(lx, ly, r, h0, h1, side, top) an upright cylinder; Lb(lx, ly, h, r, col) a ball;
// G(...) a box of glass. Each returns the height it reaches, for the contact shadow under it.
const ITEMS = {
  bed({ L }, { w, d }) {
    L(0, 0, w, d, 0, 0.95, P.walnut, P.walnutTop);
    L(0, 0, w, 0.3, 0, 3.1, P.walnut, P.walnutTop);
    L(0.12, 0.3, w - 0.12, d - 0.08, 0.95, 1.6, P.linen);
    L(0.06, 0.3 + (d - 0.3) * 0.34, w - 0.06, d - 0.02, 0.95, 1.72, P.duvet);
    L(0.04, d - 1.25, w - 0.04, d - 0.3, 0.95, 1.8, P.throwS);
    if (w >= 5) { L(0.35, 0.5, w / 2 - 0.12, 1.75, 1.6, 2.0, P.pillow); L(w / 2 + 0.12, 0.5, w - 0.35, 1.75, 1.6, 2.0, P.pillow); }
    else L(w / 2 - 1.1, 0.5, w / 2 + 1.1, 1.75, 1.6, 2.0, P.pillow);
    L(w / 2 - 0.55, 1.7, w / 2 + 0.55, 2.02, 1.6, 2.25, P.turmeric);
    return 2;
  },
  nightstand({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 1.85, P.oak, P.oakTop);
    L(0.1, d - 0.01, w - 0.1, d + 0.01, 1.05, 1.08, P.walnut);
    Lc(w / 2, d / 2, 0.2, 1.85, 0.65, P.brass);
    Lc(w / 2, d / 2, 0.42, 2.5, 0.65, P.shade);
    return 2.5;
  },
  wardrobe({ L }, { w, d }) {
    L(0, 0, w, d, 0, CUT - 0.2, P.oak, P.walnutTop);
    const n = Math.max(2, Math.round(w / 2));
    for (let k = 1; k < n; k++) L(k * w / n - 0.02, d - 0.02, k * w / n + 0.02, d + 0.02, 0.15, CUT - 0.35, P.walnut);
    for (let k = 0; k < n; k++) L((k + 0.5) * w / n - 0.12, d, (k + 0.5) * w / n + 0.12, d + 0.07, 2.7, 3.2, P.brass);
    return CUT;
  },
  desk({ L }, { w, d }) {
    L(0, 0, w, d, 2.35, 2.5, P.oak, P.oakTop);
    for (const [a, b] of [[0.1, 0.1], [w - 0.32, 0.1], [0.1, d - 0.32], [w - 0.32, d - 0.32]]) L(a, b, a + 0.22, b + 0.22, 0, 2.35, P.walnut);
    L(w / 2 - 0.65, 0.35, w / 2 + 0.65, 1.25, 2.5, 2.56, P.frame);
    L(w - 1.1, 0.3, w - 0.5, 0.9, 2.5, 2.9, P.sage);
    L(w / 2 - 0.8, d + 0.25, w / 2 + 0.8, d + 1.75, 1.45, 1.6, P.fabric2);
    L(w / 2 - 0.8, d + 1.55, w / 2 + 0.8, d + 1.75, 1.6, 3.0, P.fabric2);
    L(w / 2 - 0.15, d + 0.85, w / 2 + 0.15, d + 1.15, 0, 1.45, P.frame);
    return 2.4;
  },
  tv({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 1.45, P.oak, P.oakTop);
    for (let k = 1; k < 3; k++) L(k * w / 3 - 0.02, d - 0.02, k * w / 3 + 0.02, d + 0.02, 0.15, 1.3, P.walnut);
    L(w / 2 - 0.45, 0.3, w / 2 + 0.45, 0.75, 1.45, 1.75, P.frame);
    L(w * 0.15, 0.32, w * 0.85, 0.48, 1.75, 3.95, P.tv);
    L(w / 2 - 1.1, 0.85, w / 2 + 1.1, 1.15, 1.45, 1.6, P.tv);
    Lc(0.45, d / 2, 0.22, 1.45, 0.85, P.white);
    L(w - 1.0, 0.25, w - 0.35, 1.0, 1.45, 1.75, P.sage);
    return 1.6;
  },
  sofa: (h, it) => seating(h, it, it.w > 6 ? 3 : 2, 0.6),
  armchair: (h, it) => seating(h, it, 1, 0.45),
  coffee({ L, Lc }, { w, d }) {
    L(0.25, 0.25, w - 0.25, d - 0.25, 0, 1.15, P.walnut);
    L(0, 0, w, d, 1.15, 1.33, P.oakTop);
    const s = Math.min(w, d);
    L(0.3, 0.3, 0.3 + s * 0.45, 0.3 + s * 0.32, 1.33, 1.46, P.sage);
    L(0.35, 0.34, 0.25 + s * 0.42, 0.28 + s * 0.3, 1.46, 1.55, P.cushion);
    Lc(w - s * 0.32, d - s * 0.32, s * 0.16, 1.33, 0.2, P.white);
    return 1.3;
  },
  rug({ L }, { w, d }) {
    L(0, 0, w, d, 0, 0.035, P.rug2);
    L(0.3, 0.3, w - 0.3, d - 0.3, 0.035, 0.045, P.rug);
    return 0;
  },
  plant({ Lc, Lb }, { w, d }) {
    Lc(w / 2, d / 2, w * 0.36, 0, 1.3, P.pot, P.soil);
    Lb(w / 2, d / 2, 2.05, 0.62, P.leaf[0]);
    Lb(w / 2 + 0.25, d / 2 - 0.15, 2.7, 0.5, P.leaf[1]);
    Lb(w / 2 - 0.22, d / 2 + 0.18, 2.55, 0.46, P.leaf[2]);
    return 2.4;
  },
  mandir({ L, Lc, Lb }, { w, d }) {
    L(0, 0, w, d, 0, 1.7, P.teak, P.teakTop);
    const f = d * 0.72;
    L(0.15, 0, w - 0.15, f, 1.7, 3.75, P.teak, P.teakTop);
    L(0.42, f - 0.01, w - 0.42, f + 0.015, 1.95, 3.35, P.niche);
    Lc(w / 2, f + 0.2, 0.17, 1.7, 0.45, P.brass);
    Lc(w / 2 - 0.65, f + 0.18, 0.1, 1.7, 0.09, P.brass);
    Lc(w / 2 + 0.65, f + 0.18, 0.1, 1.7, 0.09, P.brass);
    for (let k = 0; k < 7; k++) Lb(0.3 + k * (w - 0.6) / 6, f + 0.05, 3.62 - Math.sin((k / 6) * Math.PI) * 0.22, 0.1, P.marigold, 6, 4);
    L(0.15, d + 0.35, w - 0.15, d + 1.9, 0, 0.035, P.rug2);
    return 3.2;
  },
  shoe({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 2.9, P.oak, P.oakTop);
    L(w / 2 - 0.02, d - 0.02, w / 2 + 0.02, d + 0.02, 0.2, 2.7, P.walnut);
    Lc(w - 0.45, d / 2, 0.2, 2.9, 0.75, P.white);
    Lc(0.55, d / 2, 0.24, 2.9, 0.1, P.brass);
    return 2.5;
  },
  dining({ L, Lc }, { w, d, seats = 4 }) {
    for (const [a, b] of [[0.3, 0.3], [w - 0.55, 0.3], [0.3, d - 0.55], [w - 0.55, d - 0.55]]) L(a, b, a + 0.25, b + 0.25, 0, 2.35, P.walnut);
    L(0, 0, w, d, 2.35, 2.5, P.oakTop);
    L(0.4, d / 2 - 0.42, w - 0.4, d / 2 + 0.42, 2.5, 2.52, P.sage);
    Lc(w / 2, d / 2, 0.34, 2.52, 0.22, P.white);
    const chair = (cx, cy, back) => {
      L(cx - 0.55, cy - 0.55, cx + 0.55, cy + 0.55, 0, 1.45, P.walnut);
      L(cx - 0.75, cy - 0.75, cx + 0.75, cy + 0.75, 1.45, 1.62, P.fabric2);
      const [bx0, by0, bx1, by1] = back === 'n' ? [-0.75, -0.75, 0.75, -0.58] : back === 's' ? [-0.75, 0.58, 0.75, 0.75]
        : back === 'w' ? [-0.75, -0.75, -0.58, 0.75] : [0.58, -0.75, 0.75, 0.75];
      L(cx + bx0, cy + by0, cx + bx1, cy + by1, 1.62, 3.15, P.walnut, P.walnutTop);
    };
    for (const f of [0.27, 0.73]) { chair(w * f, -0.5, 'n'); chair(w * f, d + 0.5, 's'); }
    if (seats >= 6) { chair(-0.5, d / 2, 'w'); chair(w + 0.5, d / 2, 'e'); }
    return 2.4;
  },
  crockery({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 3.3, P.walnut, P.walnutTop);
    L(0.15, d - 0.01, w - 0.15, d + 0.012, 1.85, 3.1, P.mirror);
    Lc(w * 0.25, d / 2, 0.2, 3.3, 0.55, P.white);
    Lc(w * 0.7, d / 2, 0.3, 3.3, 0.18, P.brass);
    return 3;
  },
  basin({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 2.55, P.walnut, P.walnutTop);
    L(0, 0, w, d + 0.05, 2.55, 2.7, P.stone);
    const r = Math.min(w, d) * 0.3;
    Lc(w / 2, d * 0.56, r, 2.7, 0.2, P.white);
    Lc(w / 2, d * 0.56, r - 0.08, 2.9, 0.012, P.basinIn);
    L(w / 2 - 0.05, 0.1, w / 2 + 0.05, 0.42, 2.7, 3.05, P.chrome);
    L(w * 0.12, 0, w * 0.88, 0.06, 3.05, 4.05, P.mirror);
    return 2.4;
  },
  wc({ L, Lc }, { w, d }) {
    L(0.05, 0, w - 0.05, 0.6, 0, 2.5, P.white, P.white2);
    L(0.22, 0.6, w - 0.22, d - 0.6, 0, 1.25, P.white);
    Lc(w / 2, d - 0.62, w / 2 - 0.1, 0, 1.25, P.white);
    L(0.12, 0.6, w - 0.12, d - 0.62, 1.25, 1.33, P.white2);
    Lc(w / 2, d - 0.62, w / 2 - 0.04, 1.25, 0.08, P.white2);
    L(w / 2 - 0.16, 0.18, w / 2 + 0.16, 0.4, 2.5, 2.53, P.chrome);
    return 1.6;
  },
  shower({ L, Lc, G }, it, room) {
    const { w, d } = it;
    L(0, 0, w, d, 0, 0.06, P.tray);
    Lc(w / 2, d / 2, 0.12, 0.06, 0.006, P.frame);
    // screens on the sides that face into the room, not against its walls
    const near = (a, b) => Math.abs(a - b) < 0.7;
    if (room && !near(it.x, room.x)) G(0, 0, 0.05, d, 0.06, CUT - 0.1);
    if (room && !near(it.x + w, room.x + room.w)) G(w - 0.05, 0, w, d, 0.06, CUT - 0.1);
    if (room && !near(it.y, room.y)) G(0, 0, w, 0.05, 0.06, CUT - 0.1);
    if (room && !near(it.y + d, room.y + room.d)) G(0, d - 0.05, w, d, 0.06, CUT - 0.1);
    return 0.5;
  },
  washer({ L }, { w, d }) {
    L(0, 0, w, d, 0, 2.8, P.white, P.white2);
    L(0.35, d, w - 0.35, d + 0.03, 0.55, 2.0, P.frame);
    L(0.5, d + 0.03, w - 0.5, d + 0.05, 0.7, 1.85, P.glassDark);
    L(0.1, d - 0.01, w - 0.1, d + 0.02, 2.35, 2.65, P.steel);
    return 2.6;
  },
  sink({ L }, { w, d }) {
    L(0, 0, w, d, 0, 2.7, P.white2);
    L(0, 0, w, d, 2.7, 2.8, P.steel);
    L(0.25, 0.32, w - 0.25, d - 0.2, 2.8, 2.81, P.basinIn);
    L(w / 2 - 0.05, 0.08, w / 2 + 0.05, 0.36, 2.8, 3.2, P.chrome);
    return 2.6;
  },
  fridge({ L }, { w, d }) {
    L(0, 0, w, d, 0, CUT - 0.15, P.steel, P.steelTop);
    L(0, d, w, d + 0.02, 2.55, 2.6, P.frame);
    L(w - 0.32, d, w - 0.24, d + 0.12, 1.1, 2.4, P.chrome);
    L(w - 0.32, d, w - 0.24, d + 0.12, 2.75, 3.8, P.chrome);
    return CUT;
  },
  counter({ L, Lc }, { w, d, sink, hob }) {
    L(0, 0, w, d, 0, 2.75, P.cab);
    for (let k = 1.5; k < w - 0.4; k += 1.5) L(k - 0.02, d - 0.02, k + 0.02, d + 0.02, 0.3, 2.6, P.cabLine);
    L(0, 0, w, d + 0.06, 2.75, 2.9, P.granite);
    const m = w / 2;
    if (hob) {
      L(m - 1.1, 0.35, m + 1.1, 1.65, 2.9, 2.93, P.tv);
      for (const [a, b] of [[-0.5, 0.72], [0.5, 0.72], [-0.5, 1.28], [0.5, 1.28]]) Lc(m + a, b, 0.17, 2.93, 0.04, P.frame);
      Lc(m - 0.5, 0.72, 0.32, 2.97, 0.42, P.steel);
    }
    if (sink) {
      L(m - 1.0, 0.3, m + 1.0, 1.6, 2.9, 2.92, P.steel);
      L(m - 0.85, 0.42, m + 0.85, 1.48, 2.92, 2.925, P.basinIn);
      L(m - 0.05, 0.1, m + 0.05, 0.38, 2.9, 3.45, P.chrome);
      Lc(w - 0.9, 1.0, 0.36, 2.9, 0.22, P.white);
    }
    return 2.6;
  },
  chair({ L }, { w, d }) {
    L(0.3, 0.4, w - 0.3, d - 0.3, 0, 1.2, P.rattanD);
    L(0.1, 0.35, w - 0.1, d - 0.05, 1.2, 1.45, P.rattan);
    L(0.1, 0.05, w - 0.1, 0.42, 1.2, 2.9, P.rattan);
    L(0.2, 0.45, w - 0.2, d - 0.15, 1.45, 1.62, P.cushion);
    return 2;
  },
  side({ Lc }, { w, d }) {
    Lc(w / 2, d / 2, w * 0.3, 0, 0.08, P.frame);
    Lc(w / 2, d / 2, 0.1, 0.08, 1.52, P.frame);
    Lc(w / 2, d / 2, w / 2, 1.6, 0.15, P.oakTop);
    Lc(w / 2 + 0.2, d / 2, 0.12, 1.75, 0.2, P.white);
    return 1.6;
  },
  dresser({ L, Lc }, { w, d }) {
    L(0, 0, w, d, 0, 2.6, P.oak, P.oakTop);
    L(0.1, d - 0.01, w - 0.1, d + 0.01, 1.3, 1.33, P.walnut);
    L(w * 0.15, 0, w * 0.85, 0.06, 2.6, 4.0, P.mirror);
    Lc(w * 0.2, d / 2, 0.12, 2.6, 0.45, P.brass);
    Lc(w * 0.28, d / 2 + 0.1, 0.1, 2.6, 0.32, P.white);
    return 2.4;
  },
  shelf({ L }, { w, d }) {
    L(0, 0, 0.1, d, 0, 3.9, P.frame); L(w - 0.1, 0, w, d, 0, 3.9, P.frame);
    const box = [P.cushion, P.sage, P.rug, P.white2];
    [0.35, 1.35, 2.35, 3.35].forEach((h, k) => {
      L(0, 0, w, d, h, h + 0.06, P.oak, P.oakTop);
      L(0.25 + (k % 2) * 0.3, 0.15, 1.15 + (k % 2) * 0.3, d - 0.15, h + 0.06, h + 0.7, box[k]);
      if (w > 2.2) L(1.45, 0.2, w - 0.3, d - 0.2, h + 0.06, h + 0.5, box[(k + 2) % 4]);
    });
    return 3.5;
  },
};
// a sofa or an armchair: plinth, base, back, arms, seat and back cushions, two accent cushions
function seating({ L }, { w, d }, n, arm) {
  L(0.15, 0.15, w - 0.15, d - 0.15, 0, 0.35, P.walnut);
  L(0, 0, w, d, 0.35, 1.3, P.fabric);
  L(0, 0, w, 0.75, 1.3, 2.75, P.fabric);
  L(0, 0, arm, d, 1.3, 2.15, P.fabric); L(w - arm, 0, w, d, 1.3, 2.15, P.fabric);
  const cw = (w - 2 * arm) / n;
  for (let i = 0; i < n; i++) {
    L(arm + i * cw + 0.04, 0.75, arm + (i + 1) * cw - 0.04, d - 0.04, 1.3, 1.68, P.fabricL);
    L(arm + i * cw + 0.06, 0.72, arm + (i + 1) * cw - 0.06, 1.15, 1.68, 2.55, P.fabricL);
  }
  if (n > 1) { L(arm + 0.1, 1.15, arm + 1.15, 1.5, 1.68, 2.45, P.turmeric); L(w - arm - 1.15, 1.15, w - arm - 0.1, 1.5, 1.68, 2.45, P.sage); }
  return 2.2;
}

/* ---------- the floor: painted once into a canvas ---------- */
// a small seeded random, so every build of a plan (and its poster) paints the same planks
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shadeHex = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
};
const FLOORS = {
  // planks along the room's long side, each a slightly different oak, with staggered joints and a faint grain
  wood(g, x, y, w, h, px, rnd, along) { boards(g, x, y, w, h, px, rnd, along, 0.55, '#d0ae84', 0.07, 'rgba(120, 88, 52, .55)', 3, 6.5); },
  deck(g, x, y, w, h, px, rnd, along) { boards(g, x, y, w, h, px, rnd, along, 0.45, '#a78763', 0.09, 'rgba(60, 44, 28, .8)', 4, 9); },
  tile(g, x, y, w, h, px, rnd) { tiles(g, x, y, w, h, px, rnd, 2, '#e2dccf', 'rgba(150, 140, 122, .65)'); },
  wet(g, x, y, w, h, px, rnd) { tiles(g, x, y, w, h, px, rnd, 1, '#dde1de', 'rgba(140, 150, 146, .7)'); },
  marble(g, x, y, w, h, px, rnd) {
    tiles(g, x, y, w, h, px, rnd, 2, '#f1ede5', 'rgba(170, 160, 145, .45)');
    g.lineWidth = Math.max(1, px * 0.04);
    for (let k = 0; k < (w * h) / (px * px * 6); k++) {
      g.strokeStyle = `rgba(150, 140, 126, ${0.1 + rnd() * 0.12})`;
      const sx = x + rnd() * w, sy = y + rnd() * h;
      g.beginPath(); g.moveTo(sx, sy);
      g.bezierCurveTo(sx + (rnd() - 0.3) * px * 3, sy + (rnd() - 0.5) * px * 2, sx + rnd() * px * 4, sy + (rnd() - 0.5) * px * 3, sx + px * (2 + rnd() * 3), sy + (rnd() - 0.5) * px * 2);
      g.stroke();
    }
  },
};
function boards(g, x, y, w, h, px, rnd, along, size, base, vary, seam, min, max) {
  // draw in a frame where boards always run along +u
  g.save();
  if (along === 'y') { g.translate(x, y + h); g.rotate(-Math.PI / 2); [w, h] = [h, w]; } else g.translate(x, y);
  const bw = size * px;
  for (let v = 0, row = 0; v < h; v += bw, row++) {
    let u = -rnd() * max * px;
    while (u < w) {
      const len = (min + rnd() * (max - min)) * px;
      g.fillStyle = shadeHex(base, 1 - vary + rnd() * vary * 2);
      g.fillRect(u, v, len, bw);
      g.fillStyle = 'rgba(255, 250, 240, .05)';
      for (let k = 0; k < 2; k++) g.fillRect(u, v + bw * (0.2 + rnd() * 0.6), len, Math.max(1, px * 0.02));
      g.fillStyle = seam;
      g.fillRect(u, v, Math.max(1, px * 0.03), bw);
      u += len;
    }
    g.fillStyle = seam;
    g.fillRect(0, v, w, Math.max(1, px * 0.03));
  }
  g.restore();
}
function tiles(g, x, y, w, h, px, rnd, size, base, grout) {
  const s = size * px;
  for (let v = 0; v < h; v += s) for (let u = 0; u < w; u += s) {
    g.fillStyle = shadeHex(base, 0.97 + rnd() * 0.05);
    g.fillRect(x + u, y + v, s, s);
  }
  g.fillStyle = grout;
  const t = Math.max(1, px * 0.035);
  for (let v = 0; v <= h; v += s) g.fillRect(x, y + v, w, t);
  for (let u = 0; u <= w; u += s) g.fillRect(x + u, y, t, h);
}

/* ---------- the plan ---------- */
export function buildPlan(plan, { px = 30, seed = 1, anisotropy = 1 } = {}) {
  // the plan's extent, balconies included; the model is centred on it
  const bx0 = Math.min(...plan.rooms.map(r => r.x)) - 0.6, by0 = Math.min(...plan.rooms.map(r => r.y)) - 0.6;
  const bx1 = Math.max(...plan.rooms.map(r => r.x + r.w)) + 0.6, by1 = Math.max(...plan.rooms.map(r => r.y + r.d)) + 0.6;
  const bw = bx1 - bx0, bd = by1 - by0, ox = -(bx0 + bw / 2), oz = -(by0 + bd / 2);
  const W = x => x + ox, Z = y => y + oz;
  const solid = new Batch(), glass = new Batch();
  const shadows = [];                            // footprints that darken the floor: { x, y, w, d, h }
  const closed = plan.rooms.filter(r => !r.open), open = plan.rooms.filter(r => r.open);
  const within = (list, px_, py_) => list.find(r => px_ > r.x && px_ < r.x + r.w && py_ > r.y && py_ < r.y + r.d);

  // --- slab under every room
  for (const r of plan.rooms) {
    const e = r.open ? 0.3 : T_EXT / 2;
    solid.box(W(r.x - e), r.open ? -0.55 : -0.75, Z(r.y - e), W(r.x + r.w + e), -0.01, Z(r.y + r.d + e), P.slab, P.slab);
  }

  // --- walls: every room edge on its line, split where what lies on either side changes
  const lines = new Map();
  const add = (k, a, b) => { if (!lines.has(k)) lines.set(k, []); lines.get(k).push([Math.min(a, b), Math.max(a, b)]); };
  for (const r of plan.rooms) {
    add(`h${r.y}`, r.x, r.x + r.w); add(`h${r.y + r.d}`, r.x, r.x + r.w);
    add(`v${r.x}`, r.y, r.y + r.d); add(`v${r.x + r.w}`, r.y, r.y + r.d);
  }
  let pieces = [];
  for (const [k, segs] of lines) {
    const v = k[0] === 'v', at = +k.slice(1);
    const cuts = [...new Set(segs.flat())].sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
      if (!segs.some(([s, e]) => s <= a + 1e-6 && e >= b - 1e-6)) continue;
      const p1 = v ? [at - 0.05, m] : [m, at - 0.05], p2 = v ? [at + 0.05, m] : [m, at + 0.05];
      const c1 = !!within(closed, ...p1), c2 = !!within(closed, ...p2);
      if (!c1 && !c2) {
        const o1 = !!within(open, ...p1), o2 = !!within(open, ...p2);
        if (o1 !== o2) pieces.push({ v, at, a, b, t: 0.3, rail: true });
        continue;
      }
      pieces.push({ v, at, a, b, t: c1 && c2 ? T_INT : T_EXT, out: c1 && c2 ? 0 : c1 ? 1 : -1 });
    }
  }
  // join neighbours of the same kind into one run
  pieces.sort((p, q) => (p.v - q.v) || (p.at - q.at) || (p.a - q.a));
  pieces = pieces.reduce((acc, p) => {
    const l = acc[acc.length - 1];
    if (l && l.v === p.v && l.at === p.at && Math.abs(l.b - p.a) < 1e-6 && l.t === p.t && l.rail === p.rail && l.out === p.out) l.b = p.b;
    else acc.push({ ...p });
    return acc;
  }, []);
  // cut the openings out of the runs
  const ops = [...plan.doors.map(o => ({ ...o, door: true })), ...plan.windows.map(o => ({ ...o, win: true }))];
  for (const o of ops) {
    const v = !!o.v, at = v ? o.x : o.y, a = v ? o.y : o.x, b = a + o.w;
    const next = [];
    for (const p of pieces) {
      if (p.v !== v || Math.abs(p.at - at) > 1e-6 || p.b <= a + 1e-6 || p.a >= b - 1e-6) { next.push(p); continue; }
      o.t = p.t; o.out = p.out;
      if (p.a < a - 1e-6) next.push({ ...p, b: a, endB: 'open' });
      if (p.b > b + 1e-6) next.push({ ...p, a: b, endA: 'open' });
    }
    pieces = next;
  }
  // ends meet the walls they run into: reach half way into the crossing wall so corners close
  const reach = (p, end) => {
    if ((end === 'a' ? p.endA : p.endB) === 'open') return 0;
    const pos = end === 'a' ? p.a : p.b;
    let r = 0;
    for (const q of pieces) if (q.v !== p.v && Math.abs(q.at - pos) < 1e-6 && q.a <= p.at + 1e-6 && q.b >= p.at - 1e-6) r = Math.max(r, q.t / 2);
    return r;
  };
  for (const p of pieces) {
    const a = p.a - reach(p, 'a'), b = p.b + reach(p, 'b'), h = p.t / 2;
    const [x0, z0, x1, z1] = p.v ? [p.at - h, a, p.at + h, b] : [a, p.at - h, b, p.at + h];
    if (p.rail) {
      // a balcony edge: stone kerb, glass, a slim rail on top
      solid.box(W(x0), 0, Z(z0), W(x1), 0.35, Z(z1), P.stone);
      const g = 0.03, [gx0, gz0, gx1, gz1] = p.v ? [p.at - g, a, p.at + g, b] : [a, p.at - g, b, p.at + g];
      glass.box(W(gx0), 0.35, Z(gz0), W(gx1), 3.2, Z(gz1), P.white);
      const t = 0.07, [tx0, tz0, tx1, tz1] = p.v ? [p.at - t, a, p.at + t, b] : [a, p.at - t, b, p.at + t];
      solid.box(W(tx0), 3.2, Z(tz0), W(tx1), 3.32, Z(tz1), P.frame);
      shadows.push({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, h: 0.8 });
      continue;
    }
    // the outside face of an outer wall takes the facade colour
    const faces = p.out === 0 ? undefined : p.v ? (p.out > 0 ? { px: P.wallOut } : { nx: P.wallOut }) : (p.out > 0 ? { pz: P.wallOut } : { nz: P.wallOut });
    solid.box(W(x0), 0, Z(z0), W(x1), CUT, Z(z1), P.wall, P.cut, faces);
    shadows.push({ x: x0, y: z0, w: x1 - x0, d: z1 - z0, h: CUT });
  }

  // --- what fills each opening
  const span = (o, along0, along1, h0, h1, depth, batch, side, top) => {
    const d = depth / 2;
    const [x0, z0, x1, z1] = o.v ? [o.x - d, along0, o.x + d, along1] : [along0, o.y - d, along1, o.y + d];
    batch.box(W(x0), h0, Z(z0), W(x1), h1, Z(z1), side, top);
  };
  for (const o of ops) {
    const a = o.v ? o.y : o.x, b = a + o.w, t = o.t || T_INT;
    if (o.win) {
      const s = o.vent ? VENT : SILL;
      span(o, a, b, 0, s, t, solid, P.wall, P.sill);
      span(o, a, a + 0.12, s, CUT, t * 0.55, solid, P.frame);
      span(o, b - 0.12, b, s, CUT, t * 0.55, solid, P.frame);
      span(o, a, b, s, s + 0.08, t * 0.55, solid, P.frame);
      if (o.w > 3.4) span(o, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, s, CUT, t * 0.5, solid, P.frame);
      span(o, a + 0.12, b - 0.12, s + 0.08, CUT - 0.02, 0.06, glass, P.white);
      continue;
    }
    if (o.arch) continue;
    if (o.slide) {
      // a sliding glass door: frame, two panes, a dark track
      span(o, a, b, 0, 0.05, t * 0.7, solid, P.frame);
      span(o, a, a + 0.12, 0, CUT, t * 0.6, solid, P.frame);
      span(o, b - 0.12, b, 0, CUT, t * 0.6, solid, P.frame);
      span(o, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, 0, CUT, t * 0.6, solid, P.frame);
      span(o, a + 0.12, b - 0.12, 0.05, CUT - 0.02, 0.06, glass, P.white);
      continue;
    }
    // a hinged door: jambs, and the leaf standing open at a right angle on the side it swings to
    span(o, a, a + 0.12, 0, CUT, t + 0.06, solid, P.jamb);
    span(o, b - 0.12, b, 0, CUT, t + 0.06, solid, P.jamb);
    const hinge = o.hinge ? b - 0.12 : a + 0.12, len = o.w - 0.3, th = o.main ? 0.2 : 0.14, s = o.into;
    const leafCol = o.main ? P.doorMain : P.door;
    const lh = Math.min(CUT - 0.1, 3.9);
    if (o.v) {
      const zA = o.hinge ? hinge - th : hinge, zB = o.hinge ? hinge : hinge + th;
      solid.box(W(o.x), 0.02, Z(zA), W(o.x + s * len), lh, Z(zB), leafCol, mul(leafCol, 0.82));
      shadows.push({ x: Math.min(o.x, o.x + s * len), y: zA, w: len, d: th, h: 1.5 });
    } else {
      const xA = o.hinge ? hinge - th : hinge, xB = o.hinge ? hinge : hinge + th;
      solid.box(W(xA), 0.02, Z(o.y), W(xB), lh, Z(o.y + s * len), leafCol, mul(leafCol, 0.82));
      shadows.push({ x: xA, y: Math.min(o.y, o.y + s * len), w: th, d: len, h: 1.5 });
    }
  }

  // --- furniture
  for (const it of plan.items) {
    const make = ITEMS[it.t];
    if (!make) continue;
    const r = it.r || 0, { x, y, w, d } = it;
    const at = (lx, ly) => r === 90 ? [x + d - ly, y + lx] : r === 180 ? [x + w - lx, y + d - ly] : r === 270 ? [x + ly, y + w - lx] : [x + lx, y + ly];
    const rect = (lx0, ly0, lx1, ly1) => { const p = at(lx0, ly0), q = at(lx1, ly1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
    const helpers = {
      L: (lx0, ly0, lx1, ly1, h0, h1, side, top) => { const [x0, y0, x1, y1] = rect(lx0, ly0, lx1, ly1); solid.box(W(x0), h0, Z(y0), W(x1), h1, Z(y1), side, top || side); },
      Lc: (lx, ly, rad, h0, h, side, top) => { const [px_, py_] = at(lx, ly); solid.cyl(W(px_), h0, Z(py_), rad, h, side, top || side); },
      Lb: (lx, ly, h, rad, col, seg, rings) => { const [px_, py_] = at(lx, ly); solid.ball(W(px_), h, Z(py_), rad, col, seg, rings); },
      G: (lx0, ly0, lx1, ly1, h0, h1) => { const [x0, y0, x1, y1] = rect(lx0, ly0, lx1, ly1); glass.box(W(x0), h0, Z(y0), W(x1), h1, Z(y1), P.white); },
    };
    const room = within(plan.rooms, x + (r % 180 ? d : w) / 2, y + (r % 180 ? w : d) / 2);
    const h = make(helpers, it, room);
    if (h) { const [x0, y0, x1, y1] = rect(0, 0, w, d); shadows.push({ x: x0, y: y0, w: x1 - x0, d: y1 - y0, h }); }
  }

  // --- the floor texture: finishes, then contact shadows multiplied in
  const cw = Math.round(bw * px), ch = Math.round(bd * px);
  const floorCv = document.createElement('canvas'); floorCv.width = cw; floorCv.height = ch;
  const g = floorCv.getContext('2d');
  const CX = v => (v - bx0) * px, CY = v => (v - by0) * px;
  const rnd = rng(seed);
  g.fillStyle = '#cfc8b8'; g.fillRect(0, 0, cw, ch);
  for (const r of plan.rooms) {
    g.save(); g.beginPath(); g.rect(CX(r.x) - 3, CY(r.y) - 3, r.w * px + 6, r.d * px + 6); g.clip();
    (FLOORS[r.floor] || FLOORS.tile)(g, CX(r.x) - 3, CY(r.y) - 3, r.w * px + 6, r.d * px + 6, px, rnd, r.w >= r.d ? 'x' : 'y');
    g.restore();
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  const OFF = cw + ch + 400;                    // draw each footprint off the canvas; only its blurred shadow lands
  for (const s of shadows) {
    const k = Math.min(0.62, 0.22 + s.h * 0.085);
    g.shadowColor = `rgba(58, 44, 26, ${k.toFixed(3)})`;
    g.shadowBlur = px * (0.25 + s.h * 0.1);
    g.shadowOffsetX = OFF - px * 0.12 * Math.min(s.h, 2.5);
    g.shadowOffsetY = -px * 0.16 * Math.min(s.h, 2.5);
    g.fillStyle = '#000';
    g.fillRect(CX(s.x) - OFF, CY(s.y), s.w * px, s.d * px);
  }
  g.restore();

  // --- door swings for the layout view, drawn on a clear layer
  const ovCv = document.createElement('canvas'); ovCv.width = cw; ovCv.height = ch;
  const o2 = ovCv.getContext('2d');
  o2.strokeStyle = 'rgba(30, 43, 38, .78)';
  o2.lineWidth = Math.max(1.25, px * 0.05);
  for (const o of plan.doors) {
    if (o.arch || o.slide) continue;
    const hx = o.v ? o.x : (o.hinge ? o.x + o.w : o.x), hy = o.v ? (o.hinge ? o.y + o.w : o.y) : o.y;
    const shut = o.v ? [0, o.hinge ? -1 : 1] : [o.hinge ? -1 : 1, 0], opened = o.v ? [o.into, 0] : [0, o.into];
    const a0 = Math.atan2(shut[1], shut[0]), a1 = Math.atan2(opened[1], opened[0]);
    const turn = shut[0] * opened[1] - shut[1] * opened[0];
    o2.setLineDash([px * 0.18, px * 0.12]);
    o2.beginPath(); o2.arc(CX(hx), CY(hy), o.w * px, a0, a1, turn < 0); o2.stroke();
    o2.setLineDash([]);
    o2.beginPath(); o2.moveTo(CX(hx), CY(hy)); o2.lineTo(CX(hx + opened[0] * o.w), CY(hy + opened[1] * o.w)); o2.stroke();
  }

  // --- meshes
  const tex = c => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = anisotropy; return t; };
  const floorTex = tex(floorCv), ovTex = tex(ovCv);
  // one quad per room, all sharing the painted texture
  const fp = [], fn = [], fi = [], uvs = [];
  for (const r of plan.rooms) {
    const i = fp.length / 3, x0 = r.x, x1 = r.x + r.w, y0 = r.y, y1 = r.y + r.d;
    for (const [px_, py_] of [[x0, y1], [x1, y1], [x1, y0], [x0, y0]]) {
      fp.push(W(px_), 0, Z(py_)); fn.push(0, 1, 0); uvs.push((px_ - bx0) / bw, 1 - (py_ - by0) / bd);
    }
    fi.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const floorGeo = new BufferGeometry();
  floorGeo.setAttribute('position', new Float32BufferAttribute(fp, 3));
  floorGeo.setAttribute('normal', new Float32BufferAttribute(fn, 3));
  floorGeo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  floorGeo.setIndex(fi);
  floorGeo.computeBoundingSphere();

  const group = new Group();
  const floor = new Mesh(floorGeo, new MeshBasicMaterial({ map: floorTex }));
  const solids = new Mesh(solid.geometry(), new MeshLambertMaterial({ vertexColors: true }));
  const panes = new Mesh(glass.geometry(), new MeshLambertMaterial({ color: 0xcfe6ea, transparent: true, opacity: 0.32, depthWrite: false }));
  panes.renderOrder = 2;
  const ov = new Mesh(new PlaneGeometry(bw, bd), new MeshBasicMaterial({ map: ovTex, transparent: true, depthWrite: false }));
  ov.rotation.x = -Math.PI / 2; ov.position.y = 0.03; ov.visible = false; ov.renderOrder = 1;
  const mark = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0xe0a526, transparent: true, opacity: 0.4, depthWrite: false }));
  mark.rotation.x = -Math.PI / 2; mark.position.y = 0.04; mark.visible = false; mark.renderOrder = 1;
  group.add(floor, solids, panes, ov, mark);

  return {
    group, floor,
    extent: { w: bw, d: bd, r: Math.hypot(bw, bd) / 2 },
    // the room under a point on the floor (a raycast hit), in world units
    roomAt: p => { const r = within(plan.rooms, p.x - ox, p.z - oz); return r ? r.id : null; },
    // the centre of a room, in world units, for its label
    centre: r => [W(r.x + r.w / 2), Z(r.y + r.d / 2)],
    mark(id) {
      const r = id && plan.rooms.find(q => q.id === id);
      mark.visible = !!r;
      if (r) { mark.scale.set(r.w, r.d, 1); mark.position.x = W(r.x + r.w / 2); mark.position.z = Z(r.y + r.d / 2); }
    },
    layout(on) { ov.visible = on; },
    stats: { vertices: solid.count + glass.count + fp.length / 3, triangles: (solid.i.length + glass.i.length + fi.length) / 3 },
    dispose() {
      group.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.map && m.material.map.dispose(); m.material.dispose(); } });
    },
  };
}
