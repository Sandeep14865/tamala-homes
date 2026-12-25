// The renderer under the model. Each frame: the city as the sun sees it (for shadows), the picture itself, then a soft
// glow, a slight tilt-shift that makes it read as a model on a table, and grain. The map of heights is drawn once from above.
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, WebGLRenderTarget, DepthTexture, UnsignedIntType, HalfFloatType, UnsignedByteType, NearestFilter, LinearFilter, ClampToEdgeWrapping, RGBAFormat, RedFormat, DataTexture, NoColorSpace, LinearSRGBColorSpace, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, ShaderMaterial, Vector2, Vector3, Matrix4, NoBlending } from 'three';
import { U, setTier } from './materials.js';

// how much a machine is asked to do; the governor steps down when frames come late. dpr is the sharpness on a large screen;
// a small one is drawn sharper, up to px pixels in all
export const TIERS = {
  high: { dpr: 1.6, px: 3.3e6, shadow: 2048, msaa: 4, block: 10, taps: 18, blur: true },
  mid: { dpr: 1.3, px: 0.95e6, shadow: 1536, msaa: 4, block: 8, taps: 14, blur: true },
  low: { dpr: 1.15, px: 0.4e6, shadow: 1024, msaa: 2, block: 6, taps: 10, blur: false },
};

const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
// everything that is done to a finished picture is one program too (materials.js tells why): 0 half as large, 1 blurred along d, 2 the last touch
const SCREEN = { vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform float what; uniform sampler2D t, a, b, c, e; uniform vec2 p, d, r; uniform float time, bloom, tilt, focus, grain, veil; uniform vec3 veilC;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      if (what < .5) {
        vec4 s = vec4(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) s += texture2D(t, vUv + (vec2(float(x), float(y)) - .5) * p * 2.); gl_FragColor = s * .25;
      } else if (what < 1.5) {
        vec2 v = vec2(0.); float wa = 0., wb = 0.;
        for (int i = -12; i <= 12; i++) { float x = float(i), g = exp(-x * x / (2. * r.x * r.x)), k = exp(-x * x / 60.); v.x += g * texture2D(t, vUv + d * x).r; wa += g; v.y += k * texture2D(t, vUv + d * x * r.y).g; wb += k; }
        gl_FragColor = vec4(v.x / wa, v.y / wb, 0., 1.);
      } else {
        vec4 s = texture2D(t, vUv); vec4 A = texture2D(a, vUv), B = texture2D(b, vUv), C = texture2D(c, vUv), E = texture2D(e, vUv);
        float k = clamp((abs(vUv.y - focus) - .2) * 2.3, 0., 1.) * tilt; k = k * k * (3. - 2. * k);
        vec3 col = mix(s.rgb, mix(A.rgb, B.rgb, smoothstep(.45, 1., k)), smoothstep(0., .5, k));
        vec3 g = A.rgb * A.a * .5 + B.rgb * B.a * .75 + C.rgb * C.a * .95 + E.rgb * E.a * 1.1; col = 1. - (1. - col) * (1. - clamp(g * bloom, 0., 1.));
        vec2 q = vUv - .5; col *= 1. - dot(q, q) * .17;
        col += (h(gl_FragCoord.xy + fract(time) * 91.) - .5) * grain;
        gl_FragColor = vec4(mix(col, veilC, veil), 1.);
      } }` };
// every pass names all five pictures, also those it does not look at: one left over from the pass before may be the very one that is being drawn, and then nothing is drawn
const pass = (what, own) => { const none = () => ({ value: null }), uniforms = { what: { value: what }, t: none(), a: none(), b: none(), c: none(), e: none(), ...own }, m = new Mesh(tri, new ShaderMaterial({ ...SCREEN, uniforms, depthTest: false, depthWrite: false, blending: NoBlending })); m.frustumCulled = false; const s = new Scene(); s.add(m); s.u = uniforms; return s; };

export function createEngine(canvas, context, tierName) {
  let tier = { ...TIERS[tierName] };
  setTier(tier);
  const gl = new WebGLRenderer({ canvas, context }); gl.debug.checkShaderErrors = import.meta.env.DEV;   // to ask how a shader turned out is to stand and wait for it
  gl.capabilities.getMaxAnisotropy();                    // asked now, while the chip is idle and answers at once
  gl.outputColorSpace = LinearSRGBColorSpace;            // the shader writes finished screen colours itself
  gl.autoClear = false; gl.setPixelRatio(1); gl.setClearColor(0, 1);
  const scene = new Scene(), casters = new Scene(), tall = new Scene();
  const cam = new PerspectiveCamera(32, 1, 1, 4200), flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1), sunCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const rt = (w, h, o = {}) => new WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, format: RGBAFormat, type: UnsignedByteType, colorSpace: NoColorSpace, ...o });

  /* ---- shadow ---- */
  let sh = null;
  function shadowTarget() {
    if (sh) { sh.depthTexture.dispose(); sh.dispose(); }
    sh = rt(tier.shadow, tier.shadow, { depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter });
    sh.depthTexture = new DepthTexture(tier.shadow, tier.shadow, UnsignedIntType);
    sh.depthTexture.minFilter = sh.depthTexture.magFilter = NearestFilter;
    U.uShadow.value = sh.depthTexture;
  }
  shadowTarget();
  const focus = new Vector3(), look = new Vector3(), bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), sx = new Vector3(), sy = new Vector3(), up = new Vector3(0, 1, 0);
  function castShadow(center, radius, soft = 0.045) {
    const dir = U.uSun.value, range = Math.max(320, radius * 3.2);
    // step the frame in whole texels, so the edges of shadows don't crawl as the camera moves
    sx.crossVectors(up, dir).normalize(); sy.crossVectors(dir, sx);
    const texel = (radius * 2) / tier.shadow, a = Math.round(center.dot(sx) / texel) * texel, b = Math.round(center.dot(sy) / texel) * texel;
    focus.copy(sx).multiplyScalar(a).addScaledVector(sy, b).addScaledVector(dir, center.dot(dir));
    sunCam.left = sunCam.bottom = -radius; sunCam.right = sunCam.top = radius; sunCam.near = 0; sunCam.far = range * 2;
    sunCam.position.copy(focus).addScaledVector(dir, range); sunCam.up.copy(sy); sunCam.lookAt(focus); sunCam.updateProjectionMatrix(); sunCam.updateMatrixWorld();
    U.uShadowM.value.copy(bias).multiply(sunCam.projectionMatrix).multiply(sunCam.matrixWorldInverse);
    const w = radius * 2, r = range * 2;
    U.uShadowP.value.set((texel * 1.1 + 0.03) / r, Math.min(0.02, (soft * 60) / w), texel * 1.4 + 0.02, 1);
    U.uShadowQ.value.set((r * soft) / w, 1.1 / tier.shadow, Math.min(0.03, (soft * 120) / w));
    gl.setRenderTarget(sh); gl.clear(true, true, false); gl.render(casters, sunCam);
  }

  /* ---- before the first picture: while a visitor watches the loader, the chip must never be handed so much at once that the screen stands still ---- */
  // asks for the programs behind these paints: they are made side by side while the page does other work
  function ask(...paints) { const s = new Scene(); for (const m of paints) s.add(new Mesh(tri, m)); gl.compile(s, cam); }
  // what the first view can do without stays out of sight at first (late). One after the other its programs are asked for and it is let in; true while something is left
  const outside = [], program = paint => gl.properties.get(paint).currentProgram, ready = o => { const p = program(o.material); return p && p.isReady(); };
  function late(...things) { for (const o of things) { o.layers.mask = 0; outside.push(o); } }
  function letIn() { const o = outside[0]; if (!o) return false; if (!program(o.material)) ask(o.material); else if (ready(o)) outside.shift().layers.mask = 1; return outside.length > 0; }
  const pause = ms => new Promise(ok => setTimeout(ok, ms)), made = async paint => { if (!program(paint)) ask(paint); for (let i = 0; i < 500 && !program(paint).isReady(); i++) await pause(6); };
  // until the chip has done what it was given, and the rest of the screen has had its turn. Asked through messages: a slow phone stretches the shortest timer to many times its length
  const post = new MessageChannel(), turn = () => new Promise(ok => { post.port1.onmessage = ok; post.port2.postMessage(0); });
  async function rest() { const g = gl.getContext(), s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now(); g.flush(); do await turn(); while (s && !g.isContextLost() && g.getSyncParameter(s, g.SYNC_STATUS) !== g.SIGNALED && performance.now() - t0 < 200); g.deleteSync(s); }
  const sent = new WeakSet(), weight = o => { let n = 5e4; o.traverse(m => { if (m.geometry) for (const a of [m.geometry.index, m.instanceMatrix, ...Object.values(m.geometry.attributes)]) if (a && !sent.has(a)) { sent.add(a); n += a.array.byteLength; } }); return n; };
  // draws a scene a few megabytes at a time. A program that has not drawn anything yet comes alone, once it is made: its first stroke is the slow one
  const used = new Set();
  async function portions(from, eye, to, told = () => {}, most = 5e6) {
    const all = from.children.filter(o => o.visible && o.layers.mask); all.forEach(o => { o.visible = false; });
    for (let i = 0; i < all.length;) {
      const now = []; for (let n = 0; i < all.length && n < most; i++) { const text = all[i].material && all[i].material.fragmentShader, first = text && !used.has(text); if (first) { if (now.length) break; await made(all[i].material); used.add(text); n = most; } n += weight(all[i]); now.push(all[i]); all[i].visible = true; }
      gl.setRenderTarget(to); gl.render(from, eye); now.forEach(o => { o.visible = false; }); told(i / all.length); await rest();
    }
    all.forEach(o => { o.visible = true; });
  }
  // everything is drawn once, small and unseen, whichever way the camera will look: after this no shape and no program is new to the chip
  async function rehearse(told) {
    const culled = [], go = [[casters, sunCam, sh], [under, low, reflected()], [scene, cam, main]];
    for (const [s] of go) s.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    for (const [i, [s, eye, to]] of go.entries()) { const [w, h] = [to.width, to.height]; to.viewport.set(0, 0, 8, 8); gl.setRenderTarget(to); gl.clear(true, true, false); await portions(s, eye, to, t => told((i + t) / 3)); to.viewport.set(0, 0, w, h); }
    culled.forEach(o => { o.frustumCulled = true; });
  }

  // the same for one thing that is made after the opening (model.js). False: its programs are not ready yet, ask again
  function once(o) {
    let wait = false; const all = []; o.traverse(m => { if (!m.material) return; all.push([m, m.frustumCulled]); if (!program(m.material)) ask(m.material); if (!ready(m)) wait = true; }); if (wait) return false;
    const { width: w, height: h } = main, was = o.visible; o.visible = true; all.forEach(([m]) => { m.frustumCulled = false; }); main.viewport.set(0, 0, 8, 8); gl.setRenderTarget(main); gl.render(o, cam);
    main.viewport.set(0, 0, w, h); gl.setRenderTarget(null); o.visible = was; all.forEach(([m, f]) => { m.frustumCulled = f; }); return true;
  }

  /* ---- maps from above ---- */
  const S = 1024, hm = rt(S, S, { type: HalfFloatType, depthBuffer: true }), hb = rt(S / 2, S / 2, { type: HalfFloatType }), hc = rt(S / 2, S / 2, { type: HalfFloatType });
  U.uHeights.value = hc.texture;
  const blurH = pass(1, { d: { value: new Vector2() }, r: { value: new Vector2(1.6, 1.5) } });
  const top = new OrthographicCamera(-1, 1, 1, -1, 1, 900);
  // lamps: where the street lamps shine, worked out with the model (parts.js)
  async function survey({ x0, z0, size }, lamps, told) {
    const n = Math.sqrt(lamps.length), light = new DataTexture(lamps, n, n, RedFormat, HalfFloatType); light.minFilter = light.magFilter = LinearFilter; light.needsUpdate = true; U.uLamps.value = light;
    U.uMap.value.set(x0, z0 + size, 1 / size, -1 / size);
    top.left = -size / 2; top.right = size / 2; top.top = size / 2; top.bottom = -size / 2; top.up.set(0, 0, -1);
    top.position.set(x0 + size / 2, 600, z0 + size / 2); top.lookAt(x0 + size / 2, 0, z0 + size / 2); top.updateProjectionMatrix();
    gl.setRenderTarget(hm); gl.clear(true, true, false); await portions(tall, top, hm, told);
    const px = 1 / (S / 2); await made(blurH.children[0].material);
    blurH.u.t.value = hm.texture; blurH.u.d.value.set(px, 0); gl.setRenderTarget(hb); gl.render(blurH, flat);
    blurH.u.t.value = hb.texture; blurH.u.d.value.set(0, px); gl.setRenderTarget(hc); gl.render(blurH, flat);
    gl.setRenderTarget(null); await rest();
  }

  /* ---- the pool: the same picture seen from under the water, at half the size, for the water to mirror ---- */
  const under = new Scene(), low = new PerspectiveCamera(), face = new Vector3(), head = new Vector3(), spot = new Vector3(); let mirror = null; const water = { on: false, y: 0 };
  function reflected() { if (!mirror) { mirror = rt(Math.max(2, main.width >> 1), Math.max(2, main.height >> 1), { depthBuffer: true, samples: tier.msaa }); U.uMirror.value = mirror.texture; } return mirror; }   // smoothed like the picture itself: for another kind of target the chip would make every program a second time
  function reflection() {
    reflected();
    low.position.set(cam.position.x, 2 * water.y - cam.position.y, cam.position.z);
    face.set(0, 0, -1).transformDirection(cam.matrixWorld); face.y *= -1; head.set(0, 1, 0).transformDirection(cam.matrixWorld); head.y *= -1;
    low.up.copy(head); low.lookAt(spot.copy(low.position).add(face)); low.updateMatrixWorld(); low.projectionMatrix.copy(cam.projectionMatrix); low.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uMirrorM.value.copy(bias).multiply(low.projectionMatrix).multiply(low.matrixWorldInverse);
    gl.setRenderTarget(mirror); gl.clear(true, true, false); gl.render(under, low);
  }

  /* ---- picture, glow, finish ---- */
  let main = null, mips = [];
  const down = pass(0, { p: { value: new Vector2() } });
  const fin = pass(2, { time: { value: 0 }, bloom: { value: 1 }, tilt: { value: 0.6 }, focus: { value: 0.5 }, grain: { value: 0.02 }, veil: { value: 0 }, veilC: { value: new Vector3() } });
  let W = 0, H = 0, scale = 1, least = 0.6;
  function size(w, h) {
    W = w; H = h;
    const most = Math.min(devicePixelRatio || 1, Math.max(tier.dpr, Math.min(2, Math.sqrt(tier.px / (w * h))))), d = most * scale, pw = Math.max(2, Math.round(w * d)), ph = Math.max(2, Math.round(h * d));
    least = Math.min(0.6, (tier.dpr * 0.6) / most);
    gl.setSize(pw, ph, false);
    if (main) main.dispose(); mips.forEach(m => m.dispose()); if (mirror) { mirror.dispose(); mirror = null; }
    main = rt(pw, ph, { depthBuffer: true, samples: tier.msaa });
    mips = []; let x = pw, y = ph;
    for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); mips.push(rt(x, y)); }
    cam.aspect = w / h; U.uRes.value.set(pw, ph);
  }
  function draw() {
    if (water.on) reflection();
    gl.setRenderTarget(main); gl.clear(true, true, false); gl.render(scene, cam);
    let src = main;
    for (const m of mips) { down.u.t.value = src.texture; down.u.p.value.set(1 / src.width, 1 / src.height); gl.setRenderTarget(m); gl.render(down, flat); src = m; }
    fin.u.t.value = main.texture; fin.u.a.value = mips[1].texture; fin.u.b.value = mips[2].texture; fin.u.c.value = mips[3].texture; fin.u.e.value = mips[5].texture; fin.u.time.value = U.uTime.value;
    gl.setRenderTarget(null); gl.render(fin, flat);
  }
  return {
    gl, scene, casters, tall, under, water, cam, look, castShadow, survey, size, draw, ask, rest, rehearse, once, late, letIn, left: () => outside.length, touch: fin.children[0].material, fin: fin.u,
    // a mesh in the picture, plus its twins for the shadow and the height map (they share its shapes and its place)
    add(mesh, { depth, height, shadow = true, mirrored = false } = {}) {
      scene.add(mesh); mesh.updateMatrixWorld();
      const twin = (mat, into) => { const t = mesh.isInstancedMesh ? new InstancedMesh(mesh.geometry, mat, mesh.count) : new Mesh(mesh.geometry, mat); if (mesh.isInstancedMesh) t.instanceMatrix = mesh.instanceMatrix; t.matrixAutoUpdate = false; t.matrixWorldAutoUpdate = false; t.matrixWorld = mesh.matrixWorld; if (mesh.boundingSphere) t.boundingSphere = mesh.boundingSphere; into.add(t); return t; };
      if (depth && shadow) mesh.userData.caster = twin(depth, casters);
      if (height) twin(height, tall);
      if (mirrored) mesh.userData.mirror = twin(mesh.material, under);
      return mesh;
    },
    set scale(s) { scale = s; if (W) size(W, H); }, get scale() { return scale; }, get least() { return least; }, get tier() { return tier; }, get size2() { return [W, H]; },
    info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles }),
    dispose() { main && main.dispose(); mips.forEach(m => m.dispose()); if (mirror) mirror.dispose(); [hm, hb, hc, sh, U.uLamps.value].forEach(t => t && t.dispose()); [scene, casters, tall, under].forEach(s => s.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose && o.material.dispose(); })); gl.dispose(); gl.forceContextLoss(); },
  };
}
