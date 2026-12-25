// Puts the whole model together and hands back the few things that move: the build, the crane, the flat that slides out,
// the traffic, the train, birds and kites.
import { Mesh, Group, InstancedMesh, CustomBlending, SrcAlphaFactor, ZeroFactor, OneFactor, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, Vector4, CanvasTexture, LineSegments, BufferGeometry, BufferAttribute, ShaderMaterial, DoubleSide, NoBlending, BoxGeometry, MeshBasicMaterial, PlaneGeometry } from 'three';
import { K, Mesher, rng } from './mesher.js';
import { U, CLEAR, plaster, pane, pool, drawn, depthOf, heightOf } from './materials.js';
import { buildCity, AT, roadGap } from './city.js';
import { FLOORS } from './places.js';
import { treeShape, palmShape, plant, sky, lampLight } from './flora.js';
import { tower, plot, crane, outline, topOf, STILT, FH, TW, TD } from './towers.js';
import { garden, person } from './garden.js';
import { buildFlat } from './flat.js';
import { makeBalcony } from './balcony.js';
import { muggu, paintMuggu } from './muggu.js';
import { PLANS } from '../data.js';

export const GOR = [[-66, -716], [-16, -724], [34, -712]], GF = 14, POOL = [-20, -652];
export const FLAT_FLOOR = 7;                                    // the floor whose flat slides out, on the first Gorantla tower
const FLOOR_Y = STILT + FLAT_FLOOR * FH;

export async function buildModel(E, { dense = 1, breathe = async () => {} } = {}) {
  const panes = { arundelpet: [[]], 'amaravati-road': [[], []], gorantla: [[], [], []] };
  const wall = plaster(), dW = depthOf(wall), hW = heightOf(wall), leaf = plaster({ leaf: true, sway: true, tint: true }), dL = depthOf(leaf), hL = heightOf(leaf), clear = pane();
  const city = await buildCity({ dense, breathe });
  await breathe();
  const add = (m, o) => { if (m.n) return E.add(new Mesh(m.geometry(), wall), { depth: dW, height: hW, ...o }); };
  E.add(new Mesh(city.ground.geometry(), wall));
  city.chunks.forEach(m => add(m));
  /* ---- the house that is the name, and everything the pool in front of it mirrors ---- */
  const H = city.house, inside = plaster({ city: false, home: true }); U.uHome.value.set(AT.letters[1], 5.2, 0, 0);
  const name = [add(H.shell, { mirrored: true }), add(H.line, { depth: null, height: null, mirrored: true }), E.add(new Mesh(H.rooms.geometry(), inside), { mirrored: true })]; add(city.front, { height: null, mirrored: true });
  { const t = new Mesh(H.cast.geometry(), dW); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; E.casters.add(t); }
  const [wx, wz0, ww, wz1] = AT.pool, wet = { uRing: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, -99, 0)) }, uDeep: { value: new Vector3(0.035, 0.07, 0.085) }, uBank: { value: wz0 } }, water = new Mesh(new PlaneGeometry(ww * 2, wz1 - wz0), pool(wet)); water.rotation.x = -Math.PI / 2; water.position.set(wx, 0.3, (wz0 + wz1) / 2); E.scene.add(water); E.water.y = 0.3;
  // people out for a walk on the forecourt, two by two, and small lamps set afloat on the pool, as it is done here in the month of Karthika
  const strollers = [], walk = rng(41), WAY = [[AT.plaza[0], AT.plaza[1], 27.5, 23.4], [78, 361, 27, 17], [-37, 362, 22, 15], [104, 360, 26, 20]];
  ['#e0a526', '#2f6b52', '#c9594a', '#4a6f7c', '#f1ece0', '#7a4a63'].forEach((cloth, k) => {
    const m = new Mesher(260); person(m, 0, 0, 0, 0, { cloth }); const im = new InstancedMesh(m.geometry(), wall, 4); im.frustumCulled = false;
    for (let i = 0; i < 4; i++) { const pair = (i * 6 + k) >> 1, q = (pair * 0.37) % 1; strollers.push({ im, i, w: WAY[pair % 4], a: q * 40 + (k % 2) * 0.035, v: (0.8 + 0.5 * ((pair * 0.61) % 1)) * (pair % 3 ? 1 : -1), side: k % 2 ? 0.45 : -0.45, beat: walk() * 6 }); }
    E.add(im, { depth: dW, mirrored: true }); for (const t of [im.userData.caster, im.userData.mirror]) t.frustumCulled = false;
  });
  const afloat = [], glowM = new ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, vertexShader: 'attribute vec2 q; varying vec2 vQ; void main() { vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; uniform float uNight, uTime; void main() { float d = max(0., 1. - length(vQ)); gl_FragColor = vec4(1., .6, .24, d * d * d * 1.05 * uNight); }' });
  for (let g = 0; g < 4; g++) {
    const m = new Mesher(3000), gp = [], gq = [], gi = [], big = FLOORS > 8 ? 1.7 : 1;
    for (let i = 0; i < 9; i++) {
      const x = wx + (((i + 0.2 + walk() * 0.6) / 9) * 2 - 1) * 84 + (g - 1.5) * 4.6, z = wz0 + 7 + (g * 0.8 + walk()) * (FLOORS > 8 ? 40 : 17), s = (0.85 + walk() * 0.3) * big;
      m.at(x, z, walk() * 6, 0.3).ink('#4f7f58').cyl(0, 0, 0, 0.58 * s, 0.07 * s, { seg: 9, r1: 0.7 * s }); for (let k = 0; k < 8; k++) m.ink(k % 2 ? '#ec8d22' : '#e0a526').ball(Math.cos(k * 0.785) * 0.45 * s, 0.13 * s, Math.sin(k * 0.785) * 0.45 * s, 0.17 * s, { seg: 5, rings: 3 });
      m.ink('#b06a52').cyl(0, 0.07 * s, 0, 0.2 * s, 0.16 * s, { seg: 7, r1: 0.27 * s }).ink('#ffc774', K.LAMP, 0.7).ball(0, 0.44 * s, 0, 0.13 * s, { sy: 1.9, seg: 6, rings: 5 });
      const b = gp.length / 3, r = 4.2 * s; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { gp.push(x + u * r, 0.33, z + v * r); gq.push(u, v); } gi.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const mesh = new Mesh(m.geometry(), wall), gg = new BufferGeometry(); gg.setAttribute('position', new BufferAttribute(new Float32Array(gp), 3)); gg.setAttribute('q', new BufferAttribute(new Float32Array(gq), 2)); gg.setIndex(gi);
    const pools = new Mesh(gg, glowM); pools.frustumCulled = mesh.frustumCulled = false; pools.renderOrder = 2; mesh.add(pools); E.add(mesh, { mirrored: true }); mesh.userData.mirror.frustumCulled = false; afloat.push(mesh);
  }
  await breathe();

  /* ---- Arundelpet: finished and lived in ---- */
  const a = new Mesher(30000), [ax, az] = AT.arundelpet;
  plot(a, ax, az, 34, 34); tower(a, { x: ax + 4, z: az, floors: 8, seed: 3, plants: city.trees, panes: panes.arundelpet[0] });
  const rnd = rng(5); for (let i = 0; i < 9; i++) person(a, ax - 14 - rnd() * 16, az + (rnd() - 0.5) * 8, rnd() * 6, 0.3, { cloth: ['#e0a526', '#2f6b52', '#f1ece0', '#b85a48'][i % 4] });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) city.palms.push([ax - 29 + i * 6, 0.2, az + s * 7.5, 0.85, rnd()]);
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; city.trees.push([ax - 26 + rnd() * 54, 0.2, az + s * (20 + rnd() * 9), 0.6 + rnd() * 0.5, rnd()]); }
  add(a);

  /* ---- Amaravati Road: two towers going up, a crane over them ---- */
  const b = new Mesher(30000), [bx, bz] = AT.amaravati, sofar = (S, W) => (p, f) => ({ columns: f <= S, raft: true, slab: f <= S, wall: f < W, glass: f < W - 1, trim: f < W - 2, green: false, roof: false }[p] ? 0 : null);
  b.at(bx, bz).ink('#c9b592', K.GROUND).box(-62, 0, -46, 62, 0.18, 46);
  for (let i = 0; i < 31; i++) for (const s of [-1, 1]) b.ink(i % 3 ? '#2f6b52' : '#e0a526').box(-62 + i * 4, 0, s * 46 - 0.06, -62 + i * 4 + 3.86, 2.3, s * 46 + 0.06);
  for (let i = 0; i < 23; i++) for (const s of [-1, 1]) if (!(s < 0 && i > 8 && i < 14)) b.ink(i % 3 ? '#2f6b52' : '#e0a526').box(s * 62 - 0.06, 0, -46 + i * 4, s * 62 + 0.06, 2.3, -46 + i * 4 + 3.86);
  tower(b, { x: bx - 23, z: bz - 4, floors: 12, when: sofar(9, 5), seed: 5, panes: panes['amaravati-road'][0] }); tower(b, { x: bx + 25, z: bz - 4, floors: 12, when: sofar(7, 3), seed: 8, panes: panes['amaravati-road'][1] });
  for (const [ox, S] of [[-23, 9], [25, 7]]) { b.at(bx + ox, bz - 4, 0, topOf(S)).ink('#b98a5a'); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) b.box(-12.4 + i * 6.1 + (q % 2) * 0.3, 0, -10.4 + k * 6.8 + (q > 1) * 0.3, -12.34 + i * 6.1 + (q % 2) * 0.3, 1.25, -10.34 + k * 6.8 + (q > 1) * 0.3); }
  // scaffolding up the front of the first tower
  const poles = new Mesher(1200); poles.at(bx - 23, bz - 4).ink('#caa06a'); for (let i = 0; i <= 9; i++) for (const d of [12.4, 13.8]) poles.box(-13 + i * 2.9, 0, d - 0.05, -12.9 + i * 2.9, STILT + 9 * FH, d + 0.05, { top: false }); for (let f = 0; f <= 9; f++) poles.box(-13.2, STILT + f * FH - 0.9, 12.3, 13.3, STILT + f * FH - 0.8, 13.9, { under: true });
  const scaffold = add(poles, { height: null });
  b.at(bx + 40, bz + 32).ink('#7ea6b4').box(-7, 0, -3, 7, 3, 3).ink('#f3efe5').box(-7.3, 3, -3.3, 7.3, 3.2, 3.3); for (let i = 0; i < 9; i++) { b.at(bx - 46 + i * 5, bz + 34 + (i % 3) * 3, i, 0.18).ink(['#b06a52', '#cfc8b8', '#a79f8e'][i % 3]).box(-1.6, 0, -1, 1.6, 0.6 + (i % 4) * 0.3, 1); }
  for (let i = 0; i < 12; i++) { person(b, bx - 50 + rnd() * 96, bz + 22 + rnd() * 18, rnd() * 6, 0.18, { cloth: i % 2 ? '#e0a526' : '#d9793a' }); b.ink('#fffdf7').ball(0, 1.7, 0, 0.17, { seg: 7, rings: 5 }); }
  const arm = new Mesher(6000); b.at(bx + 1, bz - 22); crane(b, arm, 60); add(b);
  // the floors still to come, drawn as thin lines over the ones that stand
  const more = []; outline({ x: bx - 23, z: bz - 4, floors: 12, from: 9 }, more); outline({ x: bx + 25, z: bz - 4, floors: 12, from: 7 }, more);
  const mgeo = new BufferGeometry(); mgeo.setAttribute('position', new BufferAttribute(new Float32Array(more), 3)); const inkB = { uShow: { value: 0 }, uRise: { value: 0 }, uInk: { value: new Vector3(0.06, 0.14, 0.11) } }, toCome = new LineSegments(mgeo, drawn(inkB)); toCome.frustumCulled = false; toCome.renderOrder = 3; E.scene.add(toCome);
  const jib = new Mesh(arm.geometry(), wall); jib.position.set(bx + 1, 61, bz - 22); E.add(jib, { depth: dW });
  await breathe();

  /* ---- Gorantla: drawn first, then built as the page scrolls ---- */
  const own = { uBuild: { value: 1 } }, rise = plaster({ step: true, own }), dR = depthOf(rise), hR = heightOf(rise);
  const g = new Mesher(90000), lines = [], [cx, cz] = [-32, -676];
  plot(g, cx, cz, 88, 80);
  const flatHere = (f, side, s) => f === FLAT_FLOOR && (side === 'C' || (side === 'W' && s > 0) || (side === 'S' && s < 0));
  const plan = i => (p, f) => { const o = i * 0.045, k = f / GF; return { raft: 0.02 + o, columns: 0.05 + o + 0.38 * k, slab: 0.075 + o + 0.38 * k, wall: 0.42 + o + 0.25 * k, glass: 0.48 + o + 0.25 * k, trim: 0.62 + o + 0.18 * k, roof: 0.6 + o, green: 0.82 + o + 0.05 * k }[p]; };
  GOR.forEach(([x, z], i) => { tower(g, { x, z, floors: GF, when: plan(i), seed: 11 + i, open: i ? null : flatHere, plants: city.trees, panes: panes.gorantla[i] }); outline({ x, z, floors: GF }, lines); });
  await breathe();
  garden(g, { x: POOL[0], z: POOL[1], when: p => ({ deck: 0.78, water: 0.82, things: 0.86, people: 0.93 }[p]), trees: city.trees, palms: city.palms });
  g.step(0.76, -1).at(0, 0).ink('#e2dccd'); for (const [x0, z0, x1, z1] of [[-116, -680, 52, -675.5], [-92, -752, -88, -600], [44, -752, 48, -600], [-92, -622, 48, -618], [-22, -676, -18, -662], [-68, -700, -64, -676], [-18, -708, -14, -676], [32, -696, 36, -676]]) g.box(x0, 0.28, z0, x1, 0.36, z1);
  // clipped hedges along the paths, with gaps to walk through
  for (const [x0, z0, x1, z1] of [[-88, -680, 44, -675.5], [-88, -622, 44, -618], [-92, -752, -88, -600], [44, -752, 48, -600]]) { const flat = x1 - x0 > z1 - z0, L = flat ? x1 - x0 : z1 - z0; for (const s of [-1, 1]) for (let q = 3; q < L - 9; q += 9.5) { if (rnd() < 0.34) continue; const u = flat ? x0 + q : (s < 0 ? x0 : x1) + s * 1.3, w = flat ? (s < 0 ? z0 : z1) + s * 1.3 : z0 + q; g.at(0, 0).ink(rnd() < 0.5 ? '#4f7f58' : '#5a8a60'); flat ? g.box(u, 0.28, w - 0.5, u + 7, 1.15, w + 0.5) : g.box(u - 0.5, 0.28, w, u + 0.5, 1.15, w + 7); } }
  for (let i = 0; i < 90; i++) { const c = ['#e0a526', '#f3ead2', '#d9705a', '#e7c46a'][i % 4], q = i % 9, x = -88 + (q % 3) * 58 + rnd() * 12, z = -606 - Math.floor(q / 3) * 32 - rnd() * 7; g.at(x, z).ink(c).ball(0, 0.5, 0, 0.34 + rnd() * 0.2, { seg: 5, rings: 3 }); }
  g.at(0, 0).ink('#b7b1a2'); g.box(-114, 0.28, -600, -94, 0.34, -752 + 40); for (let i = 0; i < 22; i++) if (rnd() < 0.75) { g.ink(['#f3f0e8', '#c9cdcd', '#8c3f38', '#3d5568', '#e9e2d2'][i % 5]).box(-112, 0.55, -604 - i * 4.6, -107.8, 1.2, -605.8 - i * 4.6).ink('#2b3532').box(-111.2, 1.2, -604.1 - i * 4.6, -109, 1.72, -605.7 - i * 4.6); }
  for (let i = 0; i < 120; i++) { const e = i % 4, t = rnd() * 2 - 1, d = 0.86 + rnd() * 0.1, x = e < 2 ? t : (e === 2 ? -d : d), z = e < 2 ? (e ? -d : d) : t; if (Math.abs(z) < 0.1 && x < 0) continue; (rnd() < 0.2 ? city.palms : city.trees).push([cx + x * 88, 0.3, cz + z * 80, 0.6 + rnd() * 0.6, rnd()]); }
  for (let i = 0; i < 90; i++) { const x = cx + (rnd() - 0.5) * 160, z = cz + (rnd() - 0.5) * 146; if (GOR.some(q => Math.abs(x - q[0]) < 19 && Math.abs(z - q[1]) < 17) || (Math.abs(x - POOL[0] + 5) < 50 && Math.abs(z - POOL[1] - 8) < 26) || Math.abs(z + 678) < 6 || Math.abs(x + 90) < 5 || Math.abs(x - 46) < 5 || Math.abs(z + 620) < 5 || x < -92) continue; (rnd() < 0.15 ? city.palms : city.trees).push([x, 0.3, z, 0.55 + rnd() * 0.7, rnd()]); }
  const site = E.add(new Mesh(g.geometry(true), rise), { depth: dR, height: hR });
  const lg = new BufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3));
  const ink = { uShow: { value: 1 }, uRise: { value: 0 }, uInk: { value: new Vector3(0.06, 0.14, 0.11) } }, draft = new LineSegments(lg, drawn(ink)); draft.frustumCulled = false; draft.renderOrder = 3; E.scene.add(draft);
  // two cranes that come with the work and leave with it
  const lift = new Group(), jibs = []; E.scene.add(lift);
  for (const [x, z, h, a] of [[-41, -738, 62, 0.5], [9, -736, 66, 2.4]]) { const mast = new Mesher(5000), top2 = new Mesher(6000); mast.at(0, 0); crane(mast, top2, h); const g1 = new Mesh(mast.geometry(), wall), g2 = new Mesh(top2.geometry(), wall); g2.position.y = h + 1; g2.rotation.y = a; const c = new Group(); c.position.set(x, 0, z); c.add(g1, g2); lift.add(c); jibs.push(g2); for (const m of [g1, g2]) { const t = new Mesh(m.geometry, dW); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.matrixWorld = m.matrixWorld; t.frustumCulled = false; E.casters.add(t); } }
  await breathe();

  /* ---- the flat that slides out like a drawer, and the two panels that let it through ---- */
  const flats = {}, drawer = new Group(), [tx, tz] = GOR[0]; E.scene.add(drawer);
  const flatCast = new Group(); E.casters.add(flatCast);
  const makeFlat = bhk => {
    if (flats[bhk]) return flats[bhk];
    const f = buildFlat(PLANS[bhk], { px: dense < 0.7 ? 22 : 32, seed: bhk * 7 + 3, anisotropy: 8 }), group = new Group();
    const fm = plaster({ city: false, indoor: true, map: f.floorTex, own: { uPlan: { value: new Vector4(...f.plan) } } }), sm = plaster({ city: false, indoor: true }), solid = new Mesh(f.solid, sm), glass = new Mesh(f.glass, clear); glass.renderOrder = 4;
    const swing = new Mesh(new PlaneGeometry(f.size.w, f.size.d), new MeshBasicMaterial({ map: f.swings, transparent: true, depthWrite: false })); swing.rotation.x = -Math.PI / 2; swing.position.y = 0.03; swing.scale.y = -1; swing.material.side = DoubleSide; swing.visible = false; swing.renderOrder = 3;
    const tall = new Mesh(f.above, sm); tall.visible = false;
    group.add(new Mesh(f.floor, fm), solid, glass, swing, tall); drawer.add(group); f.swing = swing; f.tall = tall;
    // the full-height twin and the furniture throw the shadows, never seen themselves
    const t = new Mesh(f.cast, dW), u = new Mesh(f.solid, dW); for (const [m, src] of [[t, group], [u, solid]]) { m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.matrixWorld = src.matrixWorld; m.frustumCulled = false; flatCast.add(m); }
    return (flats[bhk] = { ...f, group, twins: [t, u] });
  };
  makeFlat(3);
  const panels = new Mesher(3000); tower(panels, { x: 0, z: 0, floors: GF, seed: 11, when: (p, f) => (f === FLAT_FLOOR && ['wall', 'glass', 'trim', 'green'].includes(p) ? plan(0)(p, f) : null), open: (f, side, s) => !flatHere(f, side, s) });
  const hatch = new Mesh(panels.geometry(true), rise); hatch.position.set(tx, 0, tz); E.add(hatch, { depth: dR });

  /* ---- trees, palms, sky, lamps ---- */
  const near = t => roadGap(t[0], t[2]) < 46 && Math.abs(t[0]) < 190 || Math.hypot(t[0] - cx, t[2] - cz) < 130 || Math.hypot(t[0] - ax, t[2] - az) < 60;
  for (const [list, shape] of [[city.trees, treeShape], [city.palms, palmShape]]) for (const far of [false, true]) for (const im of plant(list.filter(t => near(t) !== far), shape(far).geometry(), leaf)) E.add(im, { depth: dL, height: far ? hL : null });
  for (const [list, shape] of [[city.frontTrees, treeShape], [city.frontPalms, palmShape]]) for (const im of plant(list, shape(false).geometry(), leaf)) E.add(im, { depth: dL, mirrored: true });
  for (let i = 0; i < 26; i++) { const e = i / 26 * 6.283; city.lamps.push([cx + Math.cos(e) * 60, cz + Math.sin(e) * 52, 12, 0.7]); }
  for (const [x, z] of [[POOL[0] - 33, POOL[1] - 3], [POOL[0] + 24, POOL[1]], [ax - 20, az], [bx, bz + 20], ...GOR]) city.lamps.push([x, z, 22, 0.8]);
  E.lamps.add(lampLight(city.lamps)); { const above = sky(); E.scene.add(above); const t = new Mesh(above.geometry, above.material); t.frustumCulled = false; t.renderOrder = -10; E.under.add(t); }
  const tex = new CanvasTexture(paintMuggu(1024, muggu(9, { wall: (i, j, s) => (i === 4 && (s === 0 || s === 2) && j % 2 === 0) || (j === 4 && (s === 1 || s === 3) && i % 4 === 2) }))); tex.flipY = false; tex.anisotropy = 8; U.uMuggu.value = tex; U.uMugguAt.value.set(AT.plaza[0], AT.plaza[1], 1 / 40, 1);
  await breathe();

  /* ---- things that go by: autos, cars, buses; a train; birds; kites ---- */
  const carM = plaster({ tint: true }), dC = depthOf(carM), T = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(1, 1, 1), Y = new Vector3(0, 1, 0);
  const shapes = [m => m.ink('#ffffff').box(-0.7, 0.3, -1.3, 0.7, 1, 1.25).ink('#22261f').box(-0.72, 1, -1.3, 0.72, 1.75, 0.5).box(-0.6, 0, -1, -0.4, 0.4, -0.5).box(0.4, 0, -1, 0.6, 0.4, -0.5),
    m => m.ink('#ffffff').box(-0.85, 0.28, -2.1, 0.85, 0.95, 2.1).ink('#2b3532').box(-0.74, 0.95, -1.3, 0.74, 1.5, 0.9),
    m => m.ink('#ffffff').box(-1.25, 0.4, -5.2, 1.25, 3.1, 5.2).ink('#25302c').box(-1.28, 1.5, -4.9, 1.28, 2.5, 4.9)].map(f => { const m = new Mesher(300); f(m); m.ink('#fff0c0', K.LAMP); const w = m.n; m.box(-0.62, 0.55, 1.26 + (f.length ? 0 : 0), -0.4, 0.75, 1.3).box(0.4, 0.55, 1.26, 0.62, 0.75, 1.3); return m; });
  const COL = [['#e0a526'], ['#f3f0e8', '#c9cdcd', '#f3f0e8', '#8c3f38', '#3d5568'], ['#b5463b', '#3b7a5c']], fleet = [];
  shapes.forEach((m, k) => {
    const n = Math.round([44, 40, 12][k] * (dense < 0.7 ? 0.6 : 1)), im = new InstancedMesh(m.geometry(), carM, n), tint = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const c = COL[k][Math.floor(rnd() * COL[k].length)], r = i % 3 ? 0 : 1 + Math.floor(rnd() * (city.paths.length - 1)); fleet.push({ im, i, path: city.paths[r], u: rnd(), v: (5.5 + rnd() * 4) * (k === 2 ? 0.8 : 1), dir: rnd() < 0.5 ? 1 : -1 }); for (let q = 0; q < 3; q++) tint[i * 4 + q] = parseInt(c.slice(1 + q * 2, 3 + q * 2), 16); }
    im.geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 4, true)); im.frustumCulled = false; E.add(im, { depth: dC }); im.userData.caster.frustumCulled = false;
  });
  city.paths.forEach(r => { let l = 0; r.at = r.p.map((q, i) => (l += i ? Math.hypot(q[0] - r.p[i - 1][0], q[1] - r.p[i - 1][1]) : 0)); r.len = l; });
  const coach = new Mesher(400); coach.ink('#3f6d8c').box(-9.4, 1.1, -1.5, 9.4, 4.2, 1.5).ink('#dfe5e2').box(-9.4, 2.5, -1.53, 9.4, 3.3, 1.53).ink('#c9ccc6').box(-9.4, 4.2, -1.3, 9.4, 4.55, 1.3).ink('#2c302f').box(-8.6, 0.4, -1.1, 8.6, 1.1, 1.1);
  const train = new Group(), cg = coach.geometry(); for (let i = 0; i < 11; i++) { const m = new Mesh(cg, wall); m.position.set(i * 19.6, 0.1, -78.7); train.add(m); } E.scene.add(train); train.children.forEach(m => { const t = new Mesh(cg, dW); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.matrixWorld = m.matrixWorld; E.casters.add(t); });

  // egrets: a body seen from the side and from above, and wings of two parts whose tips follow half a beat late
  const nb = 54, wing = [[.05, 0, -.24], [.05, 0, .2], [.62, 0, -.32], [.62, 0, -.32], [.05, 0, .2], [.6, 0, .1], [.62, 0, -.32], [.6, 0, .1], [1.3, 0, .1]];
  const egret = [...wing, ...[0, 2, 1, 3, 5, 4, 6, 8, 7].map(i => [-wing[i][0], 0, wing[i][2]]), [0, .02, -.78], [-.08, .01, -.05], [.08, .01, -.05], [-.08, .01, -.05], [0, .02, .95], [.08, .01, -.05], [0, .05, -.78], [0, -.13, -.1], [0, .1, -.1], [0, .1, -.1], [0, -.13, -.1], [0, .03, .95]];
  const bp = new Float32Array(nb * egret.length * 3), bq = new Float32Array(nb * egret.length * 4);
  for (let i = 0; i < nb; i++) { const r = [rnd(), rnd(), rnd(), rnd()]; egret.forEach((v, k) => { bp.set(v, (i * egret.length + k) * 3); bq.set(r, (i * egret.length + k) * 4); }); }
  const bg = new BufferGeometry(); bg.setAttribute('position', new BufferAttribute(bp, 3)); bg.setAttribute('q', new BufferAttribute(bq, 4));
  const flock = { uAt: { value: new Vector3(20, 34, 250) }, uFly: { value: 1 } };
  const birds = new Mesh(bg, new ShaderMaterial({ uniforms: { ...U, ...flock }, side: DoubleSide, vertexShader: `attribute vec4 q; uniform float uTime; uniform vec3 uAt; varying float vD; void main() {
      float t = uTime * (.1 + .04 * q.x) + q.y * 6.28, r = 26. + 58. * q.z; vec3 c = uAt + vec3(cos(t) * r, (q.w - .5) * 22. + sin(t * 2. + q.x * 9.) * 3., sin(t) * r * .7);
      vec2 d = normalize(vec2(-sin(t), cos(t) * .7)); float b = uTime * (5. + 2.5 * q.x) + q.y * 40., k = .3 + .7 * smoothstep(-.5, .3, sin(uTime * .4 + q.x * 30.)), x = abs(position.x);
      vec3 p = position; p.y += k * (min(x, .61) * sin(b) * .7 + max(x - .61, 0.) * sin(b - 1.1) * 1.25) + x * .12 - k * sin(b) * .08;
      p *= (.85 + .45 * q.w) * smoothstep(50., 80., -(viewMatrix * vec4(c, 1.)).z);   // a whole bird fades out before it reaches the lens
      vec4 v = viewMatrix * vec4(c + vec3(d.y * p.x - d.x * p.z, p.y, -d.x * p.x - d.y * p.z), 1.); vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform vec3 uFog; uniform float uFly, uNight; varying float vD; void main() { if (uFly < .02) discard; gl_FragColor = vec4(mix(mix(vec3(1., .99, .96) * (gl_FrontFacing ? .7 : 1.), vec3(.12, .2, .18), uNight), uFog, clamp(vD / 900., 0., .8)), 0.); }' }));
  birds.frustumCulled = false; E.scene.add(birds);

  const nk = 16, kv = [], kc = [], kq = [], KC = ['#e0a526', '#2f6b52', '#f7f3e8', '#c9594a', '#e0a526', '#4a7f8c'];
  for (let i = 0; i < nk; i++) { const c = KC[i % 6], c2 = KC[(i + 2) % 6], h = v => [1, 3, 5].map(j => parseInt(v.slice(j, j + 2), 16) / 255), r = [rnd(), rnd(), rnd(), i]; const put = (v, col) => { kv.push(...v); kc.push(...h(col)); kq.push(...r); };
    for (const s of [-1, 1]) { put([0, 1.5, 0], c); put([s * 1.15, 0.2, 0], c2); put([0, 0.2, 0.1], c); put([0, 0.2, 0.1], c); put([s * 1.15, 0.2, 0], c2); put([0, -1.5, 0], c2); }
    for (let t = 0; t < 7; t++) { const y0 = -1.5 - t * 0.5, y1 = y0 - 0.5; put([-0.09, y0, 0], c); put([0.09, y0, 0], c); put([0, y1, 0], c2); } }
  const kg = new BufferGeometry(); kg.setAttribute('position', new BufferAttribute(new Float32Array(kv), 3)); kg.setAttribute('col', new BufferAttribute(new Float32Array(kc), 3)); kg.setAttribute('q', new BufferAttribute(new Float32Array(kq), 4));
  const fly = { uKites: { value: 0 }, uKAt: { value: new Vector3(-40, 60, -640) } };
  const kites = new Mesh(kg, new ShaderMaterial({ uniforms: { ...U, ...fly }, side: DoubleSide, vertexShader: 'attribute vec3 col; attribute vec4 q; uniform float uTime, uKites; uniform vec3 uKAt; varying vec3 vC; varying float vD; void main() { vC = col; float t = uTime * (.35 + .2 * q.x) + q.w * 2.; vec3 c = uKAt + vec3((q.x - .5) * 190. + sin(t) * 7., q.y * 34. + sin(t * 1.7) * 4. - (1. - uKites) * 60., (q.z - .5) * 130. + cos(t * .8) * 6.); float a = sin(t * 2.1) * .5, s = 1.9 + q.y; vec3 p = position * s; p.x += sin(uTime * 5. + p.y) * .12 * max(0., -p.y); p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; vec4 v = viewMatrix * vec4(c, 1.); v.xyz += p; vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying vec3 vC; varying float vD; uniform vec3 uFog; uniform float uKites, uNight, uDawn; void main() { if (uKites < .02) discard; gl_FragColor = vec4(mix(vC * (1. - .75 * uNight * (1. - .8 * uDawn)), uFog, clamp(vD / 1500., 0., .7)), 0.); }' }));
  kites.frustumCulled = false; E.scene.add(kites);

  /* ---- the way to places, as arcs of light over the city after dark ---- */
  const PL = [AT.station, AT.hospital, AT.brodipet, AT.ring, AT.nh16], HOMES3 = [[ax + 4, az], [bx, bz], [-16, -716]], arcs = [], av = [], aq = [], ai = [], way = { uWay: { value: 0 }, uFromP: { value: 0 }, uPick: { value: -1 }, uGrow: { value: 0 } };
  HOMES3.forEach((h, hi) => PL.forEach((q, qi) => {
    const N = 40, d = Math.hypot(q[0] - h[0], q[1] - h[1]), base = av.length / 3, up = 16 + d * 0.2, dx = (q[0] - h[0]) / d, dz = (q[1] - h[1]) / d;
    for (let i = 0; i <= N; i++) { const t = i / N, y = 8 + (1 - t) * 22 + Math.sin(t * Math.PI) * up; for (const s of [-1, 1]) { av.push(h[0] + (q[0] - h[0]) * t - dz * s, y, h[1] + (q[1] - h[1]) * t + dx * s); aq.push(t * d, s, hi * 10 + qi, d); } }
    for (let i = 0; i < N; i++) { const k = base + i * 2; ai.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    arcs.push({ from: hi, to: qi, len: d });
  }));
  const wg = new BufferGeometry(); wg.setAttribute('position', new BufferAttribute(new Float32Array(av), 3)); wg.setAttribute('q', new BufferAttribute(new Float32Array(aq), 4)); wg.setIndex(ai);
  const ways = new Mesh(wg, new ShaderMaterial({ uniforms: { ...U, ...way }, side: DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 q; varying vec4 vQ; void main() { vQ = q; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec4 vQ; uniform float uWay, uFromP, uPick, uGrow, uTime; void main() { float h = floor(vQ.z / 10. + .01), k = vQ.z - h * 10.; if (abs(h - uFromP) > .5 || uWay < .01) discard; float on = abs(k - uPick) < .5 ? 1. : (uPick < -.5 ? .62 : .2); float t = vQ.x / vQ.w; if (t > uGrow * 1.02) discard; float run = .55 + .45 * smoothstep(.25, 0., abs(fract(vQ.x / 46. - uTime * .55) - .5) - .12); float e = 1. - smoothstep(.55, 1., abs(vQ.y)); gl_FragColor = vec4(mix(vec3(1., .72, .24), vec3(1., .9, .66), run), e * on * run * uWay); }' }));
  ways.frustumCulled = false; ways.renderOrder = 6; E.scene.add(ways);
  /* ---- availability: every window of a project in the colour of its flat's status; lit means it can still be bought ---- */
  const TWR = { arundelpet: [[ax + 4, az, 8]], 'amaravati-road': [[bx - 23, bz - 4, 12], [bx + 25, bz - 4, 12]], gorantla: GOR.map(q => [...q, GF]) };
  const st = { uSt: { value: 0 }, uSel: { value: -1 }, uBhk: { value: 0 } }; let stMesh = null, stKey = null;
  const stMat = new ShaderMaterial({ uniforms: { ...U, ...st }, side: DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 f; varying vec4 vF; varying vec2 vQ; void main() { vF = f; vQ = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec4 vF; varying vec2 vQ; uniform float uSt, uSel, uBhk; void main() {
      float on = uBhk < 1. || abs(vF.z - uBhk) < .5 ? 1. : 0., me = abs(vF.x - uSel) < .5 ? 1. : 0., r = fract(vF.w * 7.31); bool free = vF.y < .5, booked = vF.y < 1.5;
      vec3 c = free ? mix(vec3(.98, .68, .25), vec3(.98, .8, .46), r) : booked ? vec3(.36, .17, .1) : vec3(.075, .13, .12); float gl = free ? .5 : booked ? .05 : 0.;
      c *= .82 + .18 * smoothstep(0., .5, vQ.y); c = mix(vec3(.07, .12, .11), c, max(on, me)); gl *= max(on, me);
      // the chosen flat: a free one burns brighter, a taken one is marked in the colour of its tag and never looks lit
      c = mix(c, free ? vec3(1., .93, .72) : booked ? vec3(.8, .39, .24) : vec3(.71, .24, .18), me * (free ? .7 : .92)); gl = free ? mix(gl, 1., me * .7) : gl;
      gl_FragColor = vec4(c, uSt > .5 ? gl : uSt * gl); }` });
  stMat.blending = NoBlending; stMat.transparent = false;
  // the frame round the chosen flat: bars that never get thinner than two pixels. A free flat stands in clear yellow; a taken one is
  // hatched over in its own colour, the way a sold flat is struck out on a builder's sheet. What the tower hides shows faintly through it
  const FRAME = { available: new Vector3(0.878, 0.647, 0.149), booked: new Vector3(0.851, 0.443, 0.29), sold: new Vector3(0.816, 0.282, 0.227) }, frame = { uBox: { value: new Vector3(1, 1, 1) }, uInk: { value: FRAME.available }, uTaken: { value: 0 } };
  const frameMat = (uA, depthTest) => new ShaderMaterial({ uniforms: { ...frame, uA: { value: uA } }, ...CLEAR, depthTest, vertexShader: 'varying vec3 vO, vF; uniform vec3 uBox; void main() { vO = position * uBox; vF = abs(normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vO, vF; uniform vec3 uBox, uInk; uniform float uTaken, uA; void main() {
      vec2 p = vF.x > .5 ? vO.zy : vF.y > .5 ? vO.xz : vO.xy, h = .5 * (vF.x > .5 ? uBox.zy : vF.y > .5 ? uBox.xz : uBox.xy), e = h - abs(p); float px = max(fwidth(p.x), fwidth(p.y)) * 1.1, t = max(.2, px * 2.);
      float bar = 1. - smoothstep(t - px, t, min(e.x, e.y)), s = (p.x + p.y) / 1.7, w = fwidth(s), hatch = mix(smoothstep(.27 + w, .27 - w, abs(fract(s) - .5)), .5, smoothstep(.3, .7, w));
      gl_FragColor = vec4(uInk, max(bar, uTaken > .5 ? hatch * .5 + .12 : .13) * uA); }` });
  const bg0 = new BoxGeometry(1, 1, 1), cage = new Group(); for (const [a, d, o] of [[0.34, false, 7], [1, true, 8]]) { const m = new Mesh(bg0, frameMat(a, d)); m.renderOrder = o; m.frustumCulled = false; cage.add(m); } cage.visible = false; E.scene.add(cage);
  const cellOf = (key, tower, floor, unit) => { const [x, z] = TWR[key][tower], w = TW / 2 + 1.6, d = TD / 2 + 1.6; return { x: x + (unit < 'C' ? -1 : 1) * (w / 2 + 0.35), y: STILT + (floor - 0.5) * FH - 0.13, z: z + (unit === 'A' || unit === 'C' ? -1 : 1) * (d / 2 + 0.35), w, h: FH + 0.1, d, tx: x, tz: z }; };
  const status = {
    show(key, flats) {
      if (stKey === key) return; if (stMesh) { E.scene.remove(stMesh); stMesh.geometry.dispose(); } stKey = key;
      const code = { available: 0, booked: 1, sold: 2 }, at = new Map(flats.map((f, i) => [`${f.towerIndex}-${f.floor}-${f.unit}`, [f, i]])), pos = [], fa = [], uv = [], ix = [];
      panes[key].forEach((list, t) => list.forEach((p, n) => { const [f, i] = at.get(`${t}-${p.floor}-${p.unit}`) || []; if (!f) return; const b = pos.length / 3; p.q.forEach((c, j) => { pos.push(...c); fa.push(i, code[f.status], f.bhk, n); uv.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }));
      const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('f', new BufferAttribute(new Float32Array(fa), 4)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(ix);
      stMesh = new Mesh(geo, stMat); stMesh.frustumCulled = false; stMesh.renderOrder = 1; E.scene.add(stMesh);
    },
    set(on, flat, i, bhk) { if (stMesh) stMesh.visible = on > 0.3; st.uSt.value = on; st.uSel.value = i; st.uBhk.value = bhk; cage.visible = on > 0.6 && !!flat; if (flat && stKey) { const c = cellOf(stKey, flat.towerIndex, flat.floor, flat.unit); cage.position.set(c.x, c.y, c.z); cage.scale.set(c.w, c.h, c.d); frame.uBox.value.set(c.w, c.h, c.d); frame.uInk.value = FRAME[flat.status]; frame.uTaken.value = flat.status === 'available' ? 0 : 1; } },
    cell: cellOf,
    // which flat a line of sight meets: the towers are boxes, so this is a small sum rather than a search through the model
    pick(o, d) { let best = null, near = 1e9; (TWR[stKey] || []).forEach(([x, z, floors], t) => { const lo = [x - TW / 2 - 1.6, STILT, z - TD / 2 - 1.6], hi = [x + TW / 2 + 1.6, topOf(floors), z + TD / 2 + 1.6]; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } if (a > b || a > near) return; near = a; const px = o[0] + d[0] * (a + 0.4) - x, py = o[1] + d[1] * (a + 0.4), pz = o[2] + d[2] * (a + 0.4) - z; best = { tower: t, floor: Math.min(floors, Math.max(1, 1 + Math.floor((py - STILT) / FH))), unit: px < 0 ? (pz < 0 ? 'A' : 'B') : pz < 0 ? 'C' : 'D' }; }); return best; },
  };
  // a room of the flat, tinted when it is picked from the list; and the door swings for the plan view
  const mark = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0xe0a526, ...CLEAR, opacity: 0.46 })); mark.material.color.setRGB(0.878, 0.647, 0.149); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.02; mark.visible = false; mark.renderOrder = 3; drawer.add(mark);

  // the balcony somebody looks out from
  const balcony = makeBalcony(clear); E.scene.add(balcony.group);

  // the window that lights when a visit is booked
  const mg = new Mesher(20); mg.ink('#ffb648', K.LAMP).quad([-1.5, -1.25, 0], [1.5, -1.25, 0], [1.5, 1.25, 0], [-1.5, 1.25, 0]); const mine = new Mesh(mg.geometry(), wall); mine.position.set(GOR[1][0] - TW / 4 - 0.3, FLOOR_Y + 2 * FH + 1.3, GOR[1][1] + TD / 2 + 0.06); mine.visible = false; E.scene.add(mine);
  // small lights that stand on each place
  const PINS = { station: AT.station, hospital: AT.hospital, brodipet: AT.brodipet, ring: AT.ring, nh16: AT.nh16 };

  return {
    city, house: H, name, water, wet, balcony, scaffold, drawer, flats, makeFlat, hatch, own, ink, way, inkB, toCome, lift, PINS, HOMES3, mine, status, mark, TWR, flock, fly, flatCast, site, birds, kites, draft,
    // the flat's place: 0 at home in the tower, 1 all the way out
    slide(t) { const k = t * t * (3 - 2 * t), f = flats[3]; drawer.position.set(tx - TW / 2 + f.size.w / 2 - 0.6 - 19 * k, FLOOR_Y + 0.02, tz + TD / 2 - f.size.d / 2 + 0.2); hatch.position.y = -FH * 1.02 * Math.min(1, t * 5); hatch.position.x = tx - 0.2 * Math.min(1, t * 12); hatch.position.z = tz + 0.2 * Math.min(1, t * 12); },
    tick(time, dt, front) {
      // in front of the house: the walkers and the lamps on the water, only while they can be seen
      if (front) {
        for (const w of strollers) { w.a += (w.v * dt) / ((w.w[2] + w.w[3]) / 2); const c = Math.cos(w.a), s = Math.sin(w.a), x = -s * w.w[2] * Math.sign(w.v), z = c * w.w[3] * Math.sign(w.v), l = Math.hypot(x, z); T.compose(P.set(w.w[0] + c * (w.w[2] + w.side), 0.24 + Math.abs(Math.sin(time * 4.6 + w.beat)) * 0.06, w.w[1] + s * (w.w[3] + w.side)), Q.setFromAxisAngle(Y, Math.atan2(x / l, z / l)), S); w.im.setMatrixAt(w.i, T); w.im.instanceMatrix.needsUpdate = true; }
        afloat.forEach((m, g) => m.position.set(Math.sin(time * 0.05 + g * 1.7) * 3.4, Math.sin(time * 0.9 + g) * 0.03, Math.cos(time * 0.043 + g * 2.1) * 1.5));
      }
      jib.rotation.y = 0.7 + Math.sin(time * 0.07) * 1.1; jibs[0].rotation.y = 0.4 + Math.sin(time * 0.09) * 1.3; jibs[1].rotation.y = 2.6 + Math.sin(time * 0.08 + 2) * 1.2;
      train.position.x = 760 - ((time * 17 + 520) % 1900);
      for (const c of fleet) {
        const r = c.path; c.u += (c.v * dt * c.dir) / r.len; if (c.u > 1) c.u -= 1; if (c.u < 0) c.u += 1;
        const l = c.u * r.len; let lo = 0, hi = r.at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; r.at[m] > l ? (hi = m) : (lo = m); }
        const p = r.p[lo], q = r.p[hi], f = (l - r.at[lo]) / (r.at[hi] - r.at[lo] || 1), dx = (q[0] - p[0]) * c.dir, dz = (q[1] - p[1]) * c.dir, n = Math.hypot(dx, dz) || 1, off = r.w * 0.24;
        T.compose(P.set(p[0] + (q[0] - p[0]) * f + (dz / n) * off, 0.2, p[1] + (q[1] - p[1]) * f - (dx / n) * off), Q.setFromAxisAngle(Y, Math.atan2(dx, dz)), S); c.im.setMatrixAt(c.i, T); c.im.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
export { AT, topOf };
