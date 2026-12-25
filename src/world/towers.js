// Our towers, built bay by bay: slabs, columns, walls with real window openings, sunshades, green shutters, balconies with
// planters, a pierced screen up the stair. Each part knows when it goes up, so one tower can stand finished, half built,
// or rise as the page scrolls. Metres; a tower stands on its own origin.
import { K, rng } from './mesher.js';
import { FH, STILT } from './places.js';

export { FH, STILT };
export const TW = 26, TD = 22;
export const topOf = floors => STILT + floors * FH;
const WALL = '#f6f2e9', TRIM = '#fffdf7', GREEN = '#2f6b52', SOFFIT = '#e0a526', RAIL = '#39443f';

// one face of one flat, left to right as seen from outside
const FLAT = [['wall', 0.7], ['win', 1.7], ['wall', 0.9], ['door', 2.7], ['wall', 0.6], ['win', 1.5], ['wall', 0.6]];
const SIDE = [['wall', 0.7], ['win', 1.5], ['wall', 0.9], ['door', 2.7], ['wall', 0.8], ['win', 1.6], ['wall', 0.5]];

export function tower(m, { x = 0, z = 0, floors = 8, when = () => 0, seed = 1, plants = null, open = null, panes = null }) {
  const rnd = rng(seed * 97 + floors), hx = TW / 2, hz = TD / 2, H = topOf(floors);
  const part = (name, f, from = 0) => { const t = when(name, f); if (t === null) return false; m.step(t, from); return true; };
  const here = (dx = 0, dz = 0, yaw = 0, y = 0) => m.at(x + dx, z + dz, yaw, y);

  // the ground floor stands on columns for parking
  if (part('columns', 0, -3)) { here().ink('#d9d3c4'); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) m.box(-hx + 0.5 + i * (TW - 1.7) / 4, 0, -hz + 0.5 + k * (TD - 1.7) / 3, -hx + 1.2 + i * (TW - 1.7) / 4, STILT, -hz + 1.2 + k * (TD - 1.7) / 3, { top: false }); m.ink('#e9e4d8').box(-3.2, 0, -4, 3.2, STILT, 4, { top: false }); }
  if (part('raft', 0, -1.2)) here().ink('#cfc8b8').box(-hx - 2.2, 0.12, -hz - 2.2, hx + 2.2, 0.34, hz + 2.2);
  for (let f = 0; f <= floors; f++) {
    const y = STILT + f * FH, up = f < floors;
    // the slab, its edge a thin white line round the tower
    if (part('slab', f, 9)) here().ink(TRIM).box(-hx - 0.28, y - 0.26, -hz - 0.28, hx + 0.28, y, hz + 0.28, { under: true });
    if (!up) break;
    if (part('columns', f + 1, -2.4)) { here(0, 0, 0, y).ink('#d9d3c4'); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) if ((i % 4 === 0 || k % 3 === 0) && !(open && open(f, 'C') && i < 2 && k > 1)) m.box(-hx + 0.3 + i * (TW - 1.2) / 4, 0, -hz + 0.3 + k * (TD - 1.2) / 3, -hx + 0.85 + i * (TW - 1.2) / 4, FH - 0.26, -hz + 0.85 + k * (TD - 1.2) / 3, { top: false }); m.box(-3, 0, -3.6, 3, FH - 0.26, 3.6, { top: false }); }
    // four sides, two flats to each long side
    const sides = [[hx, 0, Math.PI / 2, TD, 'E'], [-hx, 0, -Math.PI / 2, TD, 'W'], [0, hz, 0, TW, 'S'], [0, -hz, Math.PI, TW, 'N']];
    for (const [sx, sz, yaw, len, name] of sides) {
      const long = len === TD, half = (len - (long ? 0 : 5.2)) / 2;
      for (const s of [-1, 1]) {
        if (open && open(f, name, s)) continue;
        const bays = long ? FLAT : SIDE, w = bays.reduce((a, b) => a + b[1], 0), k = half / w, list = s < 0 ? bays : [...bays].reverse();
        let u = s < 0 ? -len / 2 : len / 2 - half;
        const flatSeed = (n) => ((seed * 13 + f * 7 + (s > 0 ? 3 : 0) + n * 5 + (name.charCodeAt(0) % 11) * 17) * 0.6180339) % 1;
        list.forEach(([type, bw], n) => {
          const a = u, b = u + bw * k; u = b;
          here(sx, sz, yaw, y);
          if (type === 'wall') { if (part('wall', f)) m.ink(WALL).quad([a, 0, 0], [b, 0, 0], [b, FH - 0.26, 0], [a, FH - 0.26, 0]); return; }
          const s0 = type === 'door' ? 0.08 : 0.95, s1 = 2.42, d = 0.3, q = flatSeed(n);
          // whose window this is, kept for the availability view: A and B look west, C and D east; A and C are the north pair
          if (panes) { const c = Math.cos(yaw), t = Math.sin(yaw), P = (u, v) => [x + sx + u * c + (-d + 0.07) * t, y + v, z + sz - u * t + (-d + 0.07) * c]; panes.push({ floor: f + 1, unit: { W: s < 0 ? 'A' : 'B', E: s < 0 ? 'D' : 'C', S: s < 0 ? 'B' : 'D', N: s < 0 ? 'C' : 'A' }[name], q: [P(a, s0), P(b, s0), P(b, s1), P(a, s1)] }); }
          if (part('wall', f)) {
            m.ink(WALL).quad([a, 0, 0], [b, 0, 0], [b, s0, 0], [a, s0, 0]).quad([a, s1, 0], [b, s1, 0], [b, FH - 0.26, 0], [a, FH - 0.26, 0]);
            m.ink('#e4ddce').quad([a, s0, 0], [a, s0, -d], [a, s1, -d], [a, s1, 0]).quad([b, s0, -d], [b, s0, 0], [b, s1, 0], [b, s1, -d]).quad([a, s0, 0], [b, s0, 0], [b, s0, -d], [a, s0, -d]);
          }
          if (part('glass', f)) { m.ink('#31463f', K.PANE, q, 150).quad([a, s0, -d + 0.02], [b, s0, -d + 0.02], [b, s1, -d + 0.02], [a, s1, -d + 0.02]); m.ink(RAIL); const c = (a + b) / 2; m.quad([c - 0.04, s0, -d + 0.05], [c + 0.04, s0, -d + 0.05], [c + 0.04, s1, -d + 0.05], [c - 0.04, s1, -d + 0.05]); }
          if (part('trim', f)) {
            if (type === 'win') m.ink(TRIM).box(a - 0.25, s1 + 0.04, 0, b + 0.25, s1 + 0.13, 0.55, { under: true });
            // louvred shutters, each family's half open in its own way
            if (type === 'win' && q > 0.42) { const sw = (b - a) * 0.5, o = q > 0.7 ? 0 : (b - a) * 0.5; m.ink(GREEN); m.box(b - o, s0 - 0.04, 0.03, b - o + sw, s1 + 0.02, 0.1); m.ink('#3d7d62'); for (let l = 0; l < 6; l++) m.box(b - o + 0.06, s0 + 0.08 + l * 0.23, 0.1, b - o + sw - 0.06, s0 + 0.19 + l * 0.23, 0.13); }
          }
          if (type === 'door') {
            // the balcony: its underside turmeric, so the sun coming up off the ground lights it
            const shift = f % 2 ? 0.5 : -0.5, b0 = a - 0.9 + shift, b1 = b + 0.9 + shift, out = 1.75;
            if (part('trim', f, 5)) { m.ink(TRIM).box(b0, -0.2, 0, b1, 0, out); m.ink(SOFFIT).quad([b0, -0.2, 0], [b1, -0.2, 0], [b1, -0.2, out], [b0, -0.2, out]); m.ink(WALL).box(b0, 0, out - 0.34, b0 + (b1 - b0) * 0.42, 0.62, out).ink('#8a7a62').quad([b0 + 0.05, 0.6, out - 0.04], [b0 + (b1 - b0) * 0.42 - 0.05, 0.6, out - 0.04], [b0 + (b1 - b0) * 0.42 - 0.05, 0.6, out - 0.3], [b0 + 0.05, 0.6, out - 0.3]);
              m.ink('#8fa9a2', K.GLASS).quad([b0 + (b1 - b0) * 0.42, 0.04, out - 0.03], [b1, 0.04, out - 0.03], [b1, 1.02, out - 0.03], [b0 + (b1 - b0) * 0.42, 1.02, out - 0.03]).quad([b1 - 0.03, 0.04, out], [b1 - 0.03, 0.04, 0], [b1 - 0.03, 1.02, 0], [b1 - 0.03, 1.02, out]).quad([b0 + 0.03, 0.04, 0], [b0 + 0.03, 0.04, out], [b0 + 0.03, 1.02, out], [b0 + 0.03, 1.02, 0]);
              m.ink(RAIL).box(b0, 1.02, out - 0.07, b1, 1.08, out).box(b0, 1.02, 0, b0 + 0.06, 1.08, out).box(b1 - 0.06, 1.02, 0, b1, 1.08, out); }
            if (part('green', f)) for (let g = 0; g < 4; g++) { m.ink(['#5b8a5e', '#4a7850', '#74a06a'][g % 3]); const r = 0.26 + 0.2 * ((q * 7 + g * 0.37) % 1); m.ball(b0 + 0.3 + g * (b1 - b0) * 0.1, 0.72 + r * 0.5, out - 0.18, r, { seg: 6, rings: 4, rough: 0.2, seed: g + q * 9 }); }
          }
        });
      }
      // the stair on the short sides, behind a screen of small openings; at night it glows floor over floor
      if (!long && part('wall', f)) { here(sx, sz, yaw, y).ink('#6e8a7e', K.PANE, 0.08, 255, 1).quad([-2.6, 0, -0.45], [2.6, 0, -0.45], [2.6, FH, -0.45], [-2.6, FH, -0.45]); m.ink(WALL); for (let g = 0; g <= 13; g++) m.box(-2.6 + g * 0.4 - 0.05, 0, -0.2, -2.6 + g * 0.4 + 0.05, FH, -0.02, { top: false }); for (let g = 0; g < 7; g++) m.box(-2.6, 0.16 + g * 0.44, -0.18, 2.6, 0.27 + g * 0.44, -0.04, { under: true }); }
    }
  }
  // the terrace: parapet, stair head, tanks, a pergola with plants, solar panels
  if (part('roof', floors, 7)) {
    here(0, 0, 0, H).ink(TRIM); const t = 0.22, p = 1.15, X = hx + 0.28, Z = hz + 0.28;
    m.box(-X, 0, Z - t, X, p, Z).box(-X, 0, -Z, X, p, -Z + t).box(-X, 0, -Z + t, -X + t, p, Z - t).box(X - t, 0, -Z + t, X, p, Z - t);
    m.ink(WALL).box(-3.4, 0, -4.4, 3.4, 3.4, 4.4).ink(TRIM).box(-3.8, 3.4, -4.8, 3.8, 3.62, 4.8, { under: true }).ink('#2c302f').cyl(-1.6, 3.62, -2.4, 1.05, 1.9, { seg: 12 }).cyl(1.6, 3.62, -2.4, 1.05, 1.9, { seg: 12 });
    m.ink('#caa06a'); for (let g = 0; g < 9; g++) m.box(-hx + 1.6 + g * 0.9, 2.6, -hz + 2, -hx + 1.72 + g * 0.9, 2.74, hz - 9, { under: true }); for (const [a, b] of [[-hx + 1.6, -hz + 2.2], [-hx + 8.8, -hz + 2.2], [-hx + 1.6, hz - 9.2], [-hx + 8.8, hz - 9.2]]) m.box(a, 0, b, a + 0.16, 2.6, b + 0.16);
    m.ink('#33473f'); for (let g = 0; g < 4; g++) m.quad([hx - 7.5, 0.5, hz - 2 - g * 2.4], [hx - 1.6, 0.5, hz - 2 - g * 2.4], [hx - 1.6, 1.35, hz - 3.6 - g * 2.4], [hx - 7.5, 1.35, hz - 3.6 - g * 2.4]);
  }
  if (part('green', floors)) { here(0, 0, 0, H); for (let g = 0; g < 14; g++) { m.ink(['#5b8a5e', '#4a7850', '#74a06a'][g % 3]); const a = rnd(), b = rnd(), r = 0.45 + rnd() * 0.5; m.ball(-hx + 1.4 + a * 8, 0.5 + r * 0.7, g % 2 ? hz - 2.2 - b * 5 : -hz + 2.4 + b * 8, r, { seg: 7, rings: 5, rough: 0.22, seed: g }); } }
  m.step(0);
  if (plants) for (let g = 0; g < 16; g++) { const a = (g / 16) * Math.PI * 2 + 0.2; plants.push([x + Math.cos(a) * (hx + 7 + 3 * rnd()), 0.1, z + Math.sin(a) * (hz + 7 + 3 * rnd()), 0.55 + rnd() * 0.55, rnd()]); }
}

// the plot round a project: paving, lawn, a wall with a gate on the road side
export function plot(m, x, z, hw, hd, gate = -1) {
  m.at(x, z).ink('#8aa983', K.GRASS).box(-hw, 0, -hd, hw, 0.2, hd).ink('#e2dccd').box(-hw + 6, 0.2, -hd + 6, hw - 6, 0.24, hd - 6).ink('#6b9468', K.GRASS).box(-hw + 9, 0.24, -hd + 9, hw - 9, 0.3, hd - 9);
  m.ink('#f3eee2'); m.box(-hw, 0, -hd, hw, 1.7, -hd + 0.3).box(-hw, 0, hd - 0.3, hw, 1.7, hd).box(-gate * hw, 0, -hd, -gate * hw + gate * 0.3, 1.7, hd).box(gate * hw, 0, -hd, gate * hw - gate * 0.3, 1.7, -5).box(gate * hw, 0, 5, gate * hw - gate * 0.3, 1.7, hd);
  m.ink('#fffdf7').box(gate * hw - 1.4, 0, -6, gate * hw + 0.4, 4.6, -4.8).box(gate * hw - 1.4, 0, 4.8, gate * hw + 0.4, 4.6, 6).box(gate * hw - 1.8, 4.6, -6.6, gate * hw + 0.8, 5, 6.6, { under: true }).ink('#e2dccd').box(gate * hw, 0.2, -4, 0, 0.32, 4);
}

// a tower crane: the mast stands with the site, the arm turns by itself
export function crane(mast, arm, h, rope = 11) {
  const Y = '#e0a526';
  mast.ink('#cfc8b8').box(-2.6, 0, -2.6, 2.6, 1, 2.6).ink(Y);
  const lattice = (m, len, w, at) => { for (const [a, b] of [[-w, -w], [w, -w], [-w, w], [w, w]]) at(m, 0, a, b, len, a, b, 0.1); const n = Math.round(len / (w * 2.1)); for (let i = 0; i < n; i++) { const p = (i / n) * len, q = ((i + 1) / n) * len; for (const [a, b, c, d] of [[-w, -w, w, -w], [w, -w, w, w], [w, w, -w, w], [-w, w, -w, -w]]) i % 2 ? at(m, p, a, b, q, c, d, 0.055) : at(m, p, c, d, q, a, b, 0.055); } };
  // a thin square bar between two points
  const bar = (m, p, q, r) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d), u = Math.abs(d[1]) < l * 0.9 ? [0, 1, 0] : [1, 0, 0]; let s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl * r); let t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(v => v / l); const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * s[0] + b * t[0], a * s[1] + b * t[1], a * s[2] + b * t[2]]); const P = (o, i) => [o[0] + c[i][0], o[1] + c[i][1], o[2] + c[i][2]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(P(p, i), P(p, j), P(q, j), P(q, i)); } };
  lattice(mast, h, 0.85, (m, p, a, b, q, c, d, r) => bar(m, [a, p + 1, b], [c, q + 1, d], r));
  arm.ink(Y); lattice(arm, 38, 0.62, (m, p, a, b, q, c, d, r) => bar(m, [p, a + 0.6, b], [q, c + 0.6, d], r)); lattice(arm, 13, 0.62, (m, p, a, b, q, c, d, r) => bar(m, [-p, a + 0.6, b], [-q, c + 0.6, d], r));
  bar(arm, [0, 0, 0], [0, 7, 0], 0.3); bar(arm, [0, 7, 0], [26, 1.2, 0], 0.05); bar(arm, [0, 7, 0], [-12, 1.2, 0], 0.05); arm.ink('#b7b1a2').box(-13, -1.6, -1, -10, 0.6, 1).ink('#fffdf7').box(0.8, -1.4, 0.7, 2.6, 0.7, 2.2).ink('#3a3f3c'); bar(arm, [27, 0, 0], [27, -rope, 0], 0.03); arm.ink('#e9e4d8').box(25, -rope - 1.6, -1.6, 29, -rope - 0.6, 1.6, { under: true });
}

// the outline of a tower that isn't there yet, as pairs of points for thin drawn lines
export function outline({ x, z, floors, from = 0 }, out) {
  const X = TW / 2 + 0.3, Z = TD / 2 + 0.3, H = topOf(floors), seg = (a, b) => out.push(...a, ...b);
  const ring = (y, r = 1) => { const c = [[-X * r, -Z * r], [X * r, -Z * r], [X * r, Z * r], [-X * r, Z * r]].map(p => [x + p[0], y, z + p[1]]); for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]); return c; };
  const low = from ? STILT + from * FH : 0.4, a = ring(low), b = ring(H + 1.1); for (let i = 0; i < 4; i++) seg(a[i], b[i]);
  for (let f = from; f <= floors; f++) ring(STILT + f * FH);
  for (const s of [-2.6, 2.6]) for (const e of [-1, 1]) seg([x + s, from ? low : STILT, z + e * Z], [x + s, H, z + e * Z]);
  for (const s of [-5.6, -2.9, 2.9, 5.6]) for (const e of [-1, 1]) for (let f = from; f < floors; f++) { const y = STILT + f * FH; seg([x + e * X, y, z + s], [x + e * (X + 1.6), y, z + s]); }
  return out;
}
