// Puts the model on the stage: takes the numbers it is made of (parts.js), gives them their materials, and hands back the few things that
// move: the build, the crane, the flat that slides out, the traffic, the train, birds and kites.
import { Mesh, Group, InstancedMesh, CustomBlending, SrcAlphaFactor, ZeroFactor, OneFactor, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, Vector4, CanvasTexture, LineSegments, BufferGeometry, BufferAttribute, ShaderMaterial, DoubleSide, NoBlending, BoxGeometry, MeshBasicMaterial, PlaneGeometry } from 'three';
import { K, Mesher } from './mesher.js';
import { shape, lines } from './shape.js';
import { U, CLEAR, plaster, inner, rooms, pane, pool, drawn, massOf } from './materials.js';
import { GOR, GF, AT, FLAT_FLOOR } from './places.js';
import { plant, sky } from './flora.js';
import { topOf, STILT, FH, TW, TD } from './towers.js';
import { buildFlat, sizeOf } from './flat.js';
import { makeBalcony } from './balcony.js';
import { PLAZA, paintMuggu } from './muggu.js';
import { PLANS } from '../data.js';

const FLOOR_Y = STILT + FLAT_FLOOR * FH;

// In two halves. First the paints, before anything else: the graphics chip has to make a program for each kind, which takes longer than all the rest
// here, so it is asked at once, and only for the six the first view is drawn with. What needs no numbers is made while the numbers are still being
// worked out (coming); then the shapes
export async function buildModel(E, coming, { dense = 1, asked = () => {} } = {}) {
  const wall = plaster(), mass = massOf(wall), inside = rooms(); U.uHome.value.set(AT.letters[1], 5.2, 0, 0);
  const [wx, wz0, ww, wz1] = AT.pool, wet = { uRing: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, -99, 0)) }, uDeep: { value: new Vector3(0.035, 0.07, 0.085) }, uBank: { value: wz0 } }, water = new Mesh(new PlaneGeometry(ww * 2, wz1 - wz0), pool(wet)); water.rotation.x = -Math.PI / 2; water.position.set(wx, 0.3, (wz0 + wz1) / 2); E.scene.add(water); E.water.y = 0.3;
  { const above = sky(); E.scene.add(above); const t = new Mesh(above.geometry, above.material); t.frustumCulled = false; t.renderOrder = -10; E.under.add(t); E.ask(mass, E.touch, wall, inside, water.material, above.material); }
  asked();
  const leaf = plaster({ leaf: true }), leafMass = massOf(leaf), clear = pane();
  const add = (p, o) => E.add(new Mesh(shape(p), wall), { depth: mass, height: mass, ...o }), [ax, az] = AT.arundelpet, [bx, bz] = AT.amaravati;
  // a twin that only throws a shadow, and goes where the thing itself goes
  const twin = (g, of, into = E.casters) => { const t = new Mesh(g, mass); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; if (of) t.matrixWorld = of.matrixWorld; into.add(t); return t; };
  const glowM = new ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, vertexShader: 'attribute vec2 q; varying vec2 vQ; void main() { vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vQ; uniform float uNight, uTime; void main() { float d = max(0., 1. - length(vQ)); gl_FragColor = vec4(1., .6, .24, d * d * d * 1.05 * uNight); }' });
  /* ---- the projects: Arundelpet lived in, Amaravati Road going up, Gorantla drawn first and then built as the page scrolls ---- */
  const inkB = { uShow: { value: 0 }, uRise: { value: 0 }, uInk: { value: new Vector3(0.06, 0.14, 0.11) } }, toComeM = drawn(inkB);
  const own = { uBuild: { value: 1 } }, rise = plaster({ own }), riseMass = massOf(rise);
  const ink = { uShow: { value: 1 }, uRise: { value: 0 }, uInk: { value: new Vector3(0.06, 0.14, 0.11) } }, draftM = drawn(ink);
  const lift = new Group(), jibs = []; E.scene.add(lift);

  // Amaravati Road as it will stand, shown where its flats are chosen: what it still lacks (complete, parts.js) goes up as end.uBuild runs from 0 to 1. It is brought when a
  // page needs it, so nobody waits for it at the door. Meanwhile the scaffold, the crane and the building site sink into the ground: which, from when to when, how deep
  const end = { uBuild: { value: 0 } }, lacking = [], leaving = []; U.uFeet.value.set(bx - 23, bx + 25, bz - 4, 0); const sink = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const whole = {
    asked: false, ready: false, at: -1,
    bring(p) {
      const wallE = plaster({ own: end }), massE = massOf(wallE), leafE = plaster({ leaf: true, own: end }), leafMassE = massOf(leafE);
      const put = (mesh, depth) => { mesh.visible = false; E.add(mesh, { depth }).userData.caster.userData.off = true; lacking.push(mesh); return () => E.once(mesh); };
      later.unshift(...p.shapes.map(s => put(new Mesh(shape(s), wallE), massE)), ...p.groves.flatMap(g => plant(g, leafE)).map(im => put(im, leafMassE)), () => { whole.ready = true; });
    },
    set(v) {
      if (v === whole.at) return; whole.at = end.uBuild.value = v; U.uFeet.value.w = sink(v, 0.6, 0.95); const show = (m, on) => { m.visible = on; m.userData.caster.userData.off = !on; };
      for (const m of lacking) show(m, v > 0); for (const [m, a, b, deep, y = 0] of leaving) { const k = sink(v, a, b); m.position.y = y - deep * k; show(m, k < 1); }
    },
    // how much is still to be seen of the outline round the floors to come
    due: () => 1 - sink(whole.at, 0.3, 0.55),
  };

  /* ---- the flat that slides out like a drawer, and the two panels that let it through ---- */
  const flats = {}, room = sizeOf(PLANS[3]), drawer = new Group(), [tx, tz] = GOR[0]; E.scene.add(drawer);
  const flatCast = new Group(); E.casters.add(flatCast);
  const makeFlat = bhk => {
    if (flats[bhk]) return flats[bhk];
    const f = buildFlat(PLANS[bhk], { px: dense < 0.7 ? 22 : 32, seed: bhk * 7 + 3, anisotropy: 8 }), group = new Group();
    const fm = inner({ map: f.floorTex, own: { uPlan: { value: new Vector4(...f.plan) } } }), sm = inner(), solid = new Mesh(f.solid, sm), glass = new Mesh(f.glass, clear); glass.renderOrder = 4;
    const swing = new Mesh(new PlaneGeometry(f.size.w, f.size.d), new MeshBasicMaterial({ map: f.swings, transparent: true, depthWrite: false })); swing.rotation.x = -Math.PI / 2; swing.position.y = 0.03; swing.scale.y = -1; swing.material.side = DoubleSide; swing.visible = false; swing.renderOrder = 3;
    const tall = new Mesh(f.above, sm); tall.visible = false;
    group.add(new Mesh(f.floor, fm), solid, glass, swing, tall); drawer.add(group); f.swing = swing; f.tall = tall;
    // the full-height twin and the furniture throw the shadows, never seen themselves
    const t = new Mesh(f.cast, mass), u = new Mesh(f.solid, mass); for (const [m, src] of [[t, group], [u, solid]]) { m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.matrixWorld = src.matrixWorld; m.frustumCulled = false; flatCast.add(m); }
    return (flats[bhk] = { ...f, group, twins: [t, u] });
  };

  /* ---- the muggu on the plaza ---- */
  const tex = new CanvasTexture(paintMuggu(1024, PLAZA)); tex.flipY = false; tex.anisotropy = 8; U.uMuggu.value = tex; U.uMugguAt.value.set(AT.plaza[0], AT.plaza[1], 1 / 40, 1);

  /* ---- things that go by: autos, cars, buses; a train; birds; kites ---- */
  const T = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(1, 1, 1), Y = new Vector3(0, 1, 0), fleet = [];
  const flock = { uAt: { value: new Vector3(20, 34, 250) }, uFly: { value: 1 } };
  const birdsM = new ShaderMaterial({ uniforms: { ...U, ...flock }, side: DoubleSide, vertexShader: `attribute vec4 q; uniform float uTime; uniform vec3 uAt; varying float vD; void main() {
      float t = uTime * (.1 + .04 * q.x) + q.y * 6.28, r = 26. + 58. * q.z; vec3 c = uAt + vec3(cos(t) * r, (q.w - .5) * 22. + sin(t * 2. + q.x * 9.) * 3., sin(t) * r * .7);
      vec2 d = normalize(vec2(-sin(t), cos(t) * .7)); float b = uTime * (5. + 2.5 * q.x) + q.y * 40., k = .3 + .7 * smoothstep(-.5, .3, sin(uTime * .4 + q.x * 30.)), x = abs(position.x);
      vec3 p = position; p.y += k * (min(x, .61) * sin(b) * .7 + max(x - .61, 0.) * sin(b - 1.1) * 1.25) + x * .12 - k * sin(b) * .08;
      p *= (.85 + .45 * q.w) * smoothstep(50., 80., -(viewMatrix * vec4(c, 1.)).z);   // a whole bird fades out before it reaches the lens
      vec4 v = viewMatrix * vec4(c + vec3(d.y * p.x - d.x * p.z, p.y, -d.x * p.x - d.y * p.z), 1.); vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform vec3 uFog; uniform float uFly, uNight; varying float vD; void main() { if (uFly < .02) discard; gl_FragColor = vec4(mix(mix(vec3(1., .99, .96) * (gl_FrontFacing ? .7 : 1.), vec3(.12, .2, .18), uNight), uFog, clamp(vD / 900., 0., .8)), 0.); }' });
  const fly = { uKites: { value: 0 }, uKAt: { value: new Vector3(-40, 60, -640) } };
  const kitesM = new ShaderMaterial({ uniforms: { ...U, ...fly }, side: DoubleSide, vertexShader: 'attribute vec3 col; attribute vec4 q; uniform float uTime, uKites; uniform vec3 uKAt; varying vec3 vC; varying float vD; void main() { vC = col; float t = uTime * (.35 + .2 * q.x) + q.w * 2.; vec3 c = uKAt + vec3((q.x - .5) * 190. + sin(t) * 7., q.y * 34. + sin(t * 1.7) * 4. - (1. - uKites) * 60., (q.z - .5) * 130. + cos(t * .8) * 6.); float a = sin(t * 2.1) * .5, s = 1.9 + q.y; vec3 p = position * s; p.x += sin(uTime * 5. + p.y) * .12 * max(0., -p.y); p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; vec4 v = viewMatrix * vec4(c, 1.); v.xyz += p; vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying vec3 vC; varying float vD; uniform vec3 uFog; uniform float uKites, uNight, uDawn; void main() { if (uKites < .02) discard; gl_FragColor = vec4(mix(vC * (1. - .75 * uNight * (1. - .8 * uDawn)), uFog, clamp(vD / 1500., 0., .7)), 0.); }' });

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
  ways.frustumCulled = false; ways.renderOrder = 6; E.scene.add(ways); E.late(ways);
  /* ---- availability: the towers stand there with their own lights out (uQuiet), and only the chosen flat is marked. One that can still be bought gets its
     lights switched on, room after room. One that is booked or sold turns red ---- */
  const TWR = { arundelpet: [[ax + 4, az, 8]], 'amaravati-road': [[bx - 23, bz - 4, 12], [bx + 25, bz - 4, 12]], gorantla: GOR.map(q => [...q, GF]) };
  // uLit: the chosen flat and the last few before it, whose lights are still going out: which one, and how far on. uAll: every flat that is available, for print
  const st = { uLit: { value: [0, 1, 2, 3].map(() => new Vector4(-1, 0, 0, 0)) }, uAll: { value: 0 } }; let stMesh = null, stKey = null;
  const stMat = new ShaderMaterial({ uniforms: { ...U, ...st }, side: DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute vec4 f; varying vec4 vF; varying vec2 vQ; void main() { vF = f; vQ = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec4 vF; varying vec2 vQ; uniform vec4 uLit[4]; uniform float uAll; void main() {
      bool taken = vF.y > .5; float r = fract(vF.w * 7.31), k = taken ? 0. : uAll; for (int i = 0; i < 4; i++) k = max(k, abs(vF.x - uLit[i].x) < .5 ? uLit[i].y : 0.);
      k = smoothstep(r * .5, r * .5 + .5, k); if (k < .004) discard;
      // a room with a lamp in it, curtains at the sides of the window and a bar down its middle; from far away only the light
      vec2 w = fwidth(vQ); float near = smoothstep(.1, .03, max(w.x, w.y)), s = .1 + .13 * fract(r * 23.), side = max(smoothstep(s + .02, s - .02, vQ.x), smoothstep(.98 - s, 1.02 - s, vQ.x)) * near, fold = .5 + .5 * sin(vQ.x * 64. + r * 20.);
      vec2 q = vQ - vec2(.5 + .36 * (fract(r * 41.) - .5), .84); float lamp = exp(-dot(q, q) * 2.6), room = mix(.6 + .46 * lamp, (.46 + .2 * fold) * (.74 + .4 * lamp), side) * (1. - .74 * near * smoothstep(.026, .018, abs(vQ.x - .5)));
      vec3 c = (taken ? mix(vec3(.62, .05, .04), vec3(.93, .15, .1), lamp) : mix(vec3(.86, .5, .17), vec3(1., .84, .5), lamp)) * room;
      gl_FragColor = vec4(mix(vec3(.06, .1, .1), c, k), k * (taken ? .34 : .46)); }` });
  stMat.blending = NoBlending; stMat.transparent = false;
  // the frame round the chosen flat: bars that never get thinner than two pixels. One that is available stands in clear yellow; a taken one in
  // red, and hatched over, the way a sold flat is struck out on a builder's sheet. What the tower hides shows faintly through it
  const YELLOW = new Vector3(0.878, 0.647, 0.149), RED = new Vector3(0.816, 0.212, 0.165), frame = { uBox: { value: new Vector3(1, 1, 1) }, uInk: { value: YELLOW }, uTaken: { value: 0 } };
  const frameMat = (uA, depthTest) => new ShaderMaterial({ uniforms: { ...frame, uA: { value: uA } }, ...CLEAR, depthTest, vertexShader: 'varying vec3 vO, vF; uniform vec3 uBox; void main() { vO = position * uBox; vF = abs(normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vO, vF; uniform vec3 uBox, uInk; uniform float uTaken, uA; void main() {
      vec2 p = vF.x > .5 ? vO.zy : vF.y > .5 ? vO.xz : vO.xy, h = .5 * (vF.x > .5 ? uBox.zy : vF.y > .5 ? uBox.xz : uBox.xy), e = h - abs(p); float px = max(fwidth(p.x), fwidth(p.y)) * 1.1, t = max(.2, px * 2.);
      float bar = 1. - smoothstep(t - px, t, min(e.x, e.y)), s = (p.x + p.y) / 1.7, w = fwidth(s), hatch = mix(smoothstep(.27 + w, .27 - w, abs(fract(s) - .5)), .5, smoothstep(.3, .7, w));
      gl_FragColor = vec4(uInk, max(bar, uTaken > .5 ? hatch * .5 + .12 : .13) * uA); }` });
  const bg0 = new BoxGeometry(1, 1, 1), cage = new Group(); for (const [a, d, o] of [[0.34, false, 7], [1, true, 8]]) { const m = new Mesh(bg0, frameMat(a, d)); m.renderOrder = o; m.frustumCulled = false; cage.add(m); } cage.visible = false; E.scene.add(cage);
  const cellOf = (key, tower, floor, unit) => { const [x, z] = TWR[key][tower], w = TW / 2 + 1.6, d = TD / 2 + 1.6; return { x: x + (unit < 'C' ? -1 : 1) * (w / 2 + 0.35), y: STILT + (floor - 0.5) * FH - 0.13, z: z + (unit === 'A' || unit === 'C' ? -1 : 1) * (d / 2 + 0.35), w, h: FH + 0.1, d, tx: x, tz: z }; };
  const status = {
    show(key, flats, all = false) {
      st.uAll.value = all ? 1 : 0; if (stKey === key) return; if (stMesh) { E.scene.remove(stMesh); stMesh.geometry.dispose(); } stKey = key; for (const v of st.uLit.value) v.set(-1, 0, 0, 0);
      const code = { available: 0, booked: 1, sold: 2 }, at = new Map(flats.map((f, i) => [`${f.towerIndex}-${f.floor}-${f.unit}`, [f, i]])), pos = [], fa = [], uv = [], ix = [];
      N.panes[key].forEach((w, t) => w.floor.forEach((floor, n) => { const [f, i] = at.get(`${t}-${floor}-${String.fromCharCode(w.unit[n])}`) || []; if (!f) return; const b = pos.length / 3; for (let j = 0; j < 4; j++) { const c = n * 12 + j * 3; pos.push(w.corners[c], w.corners[c + 1], w.corners[c + 2]); fa.push(i, code[f.status], f.bhk, n); uv.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }));
      const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('f', new BufferAttribute(new Float32Array(fa), 4)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(ix);
      stMesh = new Mesh(geo, stMat); stMesh.frustumCulled = false; stMesh.renderOrder = 1; E.scene.add(stMesh);
    },
    // on: how far the scene is here. i: the chosen flat; its lights take half a second to come on, and those of the one before go out behind it
    set(on, flat, i, dt) {
      const L = st.uLit.value, now = on > 0.7 && flat ? i : -1; let any = on > 0.3 ? st.uAll.value : 0;
      if (now >= 0 && !L.some(v => v.x === now)) L.reduce((a, b) => (b.y < a.y ? b : a)).set(now, 0, 0, 0);
      for (const v of L) { v.y = Math.min(1, Math.max(0, v.y + (now >= 0 && v.x === now ? dt / 0.5 : -dt / 0.28))); any = Math.max(any, v.y); }
      if (stMesh) stMesh.visible = any > 0; cage.visible = on > 0.6 && !!flat; if (!flat || !stKey) return;
      const c = cellOf(stKey, flat.towerIndex, flat.floor, flat.unit), taken = flat.status !== 'available'; cage.position.set(c.x, c.y, c.z); cage.scale.set(c.w, c.h, c.d); frame.uBox.value.set(c.w, c.h, c.d); frame.uInk.value = taken ? RED : YELLOW; frame.uTaken.value = taken ? 1 : 0;
    },
    cell: cellOf,
    // which flat a line of sight meets: the towers are boxes, so this is a small sum rather than a search through the model
    pick(o, d) { let best = null, near = 1e9; (TWR[stKey] || []).forEach(([x, z, floors], t) => { const lo = [x - TW / 2 - 1.6, STILT, z - TD / 2 - 1.6], hi = [x + TW / 2 + 1.6, topOf(floors), z + TD / 2 + 1.6]; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } if (a > b || a > near) return; near = a; const px = o[0] + d[0] * (a + 0.4) - x, py = o[1] + d[1] * (a + 0.4), pz = o[2] + d[2] * (a + 0.4) - z; best = { tower: t, floor: Math.min(floors, Math.max(1, 1 + Math.floor((py - STILT) / FH))), unit: px < 0 ? (pz < 0 ? 'A' : 'B') : pz < 0 ? 'C' : 'D' }; }); return best; },
  };
  // a room of the flat, tinted when it is picked from the list; and the door swings for the plan view
  const mark = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0xe0a526, ...CLEAR, opacity: 0.46 })); mark.material.color.setRGB(0.878, 0.647, 0.149); mark.rotation.x = -Math.PI / 2; mark.position.y = 0.02; mark.visible = false; mark.renderOrder = 3; drawer.add(mark);

  // what is further down the page is made after the opening, one thing after the other (more), or when it is first asked for: the flat, the balcony,
  // the frame round a chosen flat. Each is drawn once unseen, while the visitor still looks at the first view, or the screen would stop when it first appears
  let balcony = null; const balconyOf = make => { if (make && !balcony) { balcony = makeBalcony(clear); E.scene.add(balcony.group); } return balcony; };
  const later = [() => E.ask(inner(), clear, stMat, cage.children[0].material), () => { later.push(...[...makeFlat(3).group.children].reverse().map(m => () => E.once(m))); }, () => { later.push(() => E.once(balconyOf(true).group), () => E.once(cage.children[0]), () => E.once(mark)); }];
  const more = () => { if (E.letIn()) return true; if (later.length && later[0]() !== false) later.shift(); return later.length > 0; };

  // the window that lights when a visit is booked
  const mg = new Mesher(20); mg.ink('#ffb648', K.LAMP).quad([-1.5, -1.25, 0], [1.5, -1.25, 0], [1.5, 1.25, 0], [-1.5, 1.25, 0]); const mine = new Mesh(shape(mg.pack()), wall); mine.position.set(GOR[1][0] - TW / 4 - 0.3, FLOOR_Y + 2 * FH + 1.3, GOR[1][1] + TD / 2 + 0.06); mine.visible = false; E.scene.add(mine);
  // small lights that stand on each place
  const PINS = { station: AT.station, hospital: AT.hospital, brodipet: AT.brodipet, ring: AT.ring, nh16: AT.nh16 };

  const N = await coming;

  /* ---- the shapes ---- */
  E.add(new Mesh(shape(N.ground), wall));
  N.chunks.forEach(p => add(p));
  const H = N.house;
  const name = [add(H.shell, { mirrored: true }), add(H.line, { depth: null, height: null, mirrored: true }), E.add(new Mesh(shape(H.rooms), inside), { mirrored: true })]; add(N.front, { height: null, mirrored: true });
  twin(shape(H.cast));
  // the people out for a walk, and the lamps on the water
  const strollers = [];
  for (const { shape: p, at } of N.walkers) { const im = new InstancedMesh(shape(p), wall, at.length); im.frustumCulled = false; for (const w of at) strollers.push({ im, ...w }); E.add(im, { depth: mass, mirrored: true }); for (const t of [im.userData.caster, im.userData.mirror]) t.frustumCulled = false; }
  const afloat = N.afloat.map(({ shape: p, glow }) => {
    const mesh = new Mesh(shape(p), wall), pools = new Mesh(lines({ position: [glow.position, 3], q: [glow.q, 2] }, glow.index), glowM);
    pools.frustumCulled = mesh.frustumCulled = false; pools.renderOrder = 2; mesh.add(pools); E.late(pools); E.add(mesh, { mirrored: true }); mesh.userData.mirror.frustumCulled = false; return mesh;
  });
  add(N.arundelpet);
  add(N.amaravati);
  const toCome = new LineSegments(lines({ position: [N.toCome, 3] }), toComeM); toCome.frustumCulled = false; toCome.renderOrder = 3; E.scene.add(toCome); E.late(toCome);
  const jib = new Mesh(shape(N.jib), wall); jib.position.set(bx + 1, 61, bz - 22); E.add(jib, { depth: mass });
  leaving.push([add(N.scaffold, { height: null }), 0.4, 0.56, 34], [add(N.work), 0.5, 0.58, 4], [add(N.mast), 0.58, 0.74, 66], [jib, 0.58, 0.74, 66, 61]);
  const site = E.add(new Mesh(shape(N.gorantla), rise), { depth: riseMass, height: riseMass });
  const draft = new LineSegments(lines({ position: [N.draft, 3] }), draftM); draft.frustumCulled = false; draft.renderOrder = 3; E.scene.add(draft); E.late(draft);
  for (const c of N.cranes) { const mast = new Mesh(shape(c.mast), wall), top = new Mesh(shape(c.jib), wall), g = new Group(); top.position.y = c.h + 1; top.rotation.y = c.turn; g.position.set(c.x, 0, c.z); g.add(mast, top); lift.add(g); jibs.push(top); for (const m of [mast, top]) twin(m.geometry, m).frustumCulled = false; }
  const hatch = new Mesh(shape(N.hatch), rise); hatch.position.set(tx, 0, tz); E.add(hatch, { depth: riseMass });
  for (const g of N.groves) for (const im of plant(g, leaf)) E.add(im, g.front ? { depth: leafMass, mirrored: true } : { depth: leafMass, height: g.far ? leafMass : null });
  for (const { shape: p, n, tint, at } of N.traffic) { const im = new InstancedMesh(shape(p), wall, n); im.geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 4, true)); im.frustumCulled = false; E.add(im, { depth: mass }); im.userData.caster.frustumCulled = false; for (const c of at) fleet.push({ im, path: N.paths[c.r], ...c }); }
  const train = new Group(), cg = shape(N.coach); for (let i = 0; i < 11; i++) { const m = new Mesh(cg, wall); m.position.set(i * 19.6, 0.1, -78.7); train.add(m); } E.scene.add(train); train.children.forEach(m => twin(cg, m));
  const birds = new Mesh(lines({ position: [N.birds.position, 3], q: [N.birds.q, 4] }), birdsM); birds.frustumCulled = false; E.scene.add(birds); E.late(birds);
  const kites = new Mesh(lines({ position: [N.kites.position, 3], col: [N.kites.col, 3], q: [N.kites.q, 4] }), kitesM); kites.frustumCulled = false; E.scene.add(kites); E.late(kites);

  return {
    lamps: N.lamps, name, water, wet, balcony: balconyOf, more, whole, drawer, flats, makeFlat, hatch, own, ink, way, inkB, toCome, lift, PINS, HOMES3, mine, status, mark, TWR, flock, fly, flatCast, site, birds, kites, draft,
    // the flat's place: 0 at home in the tower, 1 all the way out
    slide(t) { const k = t * t * (3 - 2 * t); drawer.position.set(tx - TW / 2 + room.w / 2 - 0.6 - 19 * k, FLOOR_Y + 0.02, tz + TD / 2 - room.d / 2 + 0.2); hatch.position.y = -FH * 1.02 * Math.min(1, t * 5); hatch.position.x = tx - 0.2 * Math.min(1, t * 12); hatch.position.z = tz + 0.2 * Math.min(1, t * 12); },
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
