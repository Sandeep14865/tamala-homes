// The renderer under the model. Each frame: the city as the sun sees it (for shadows), the picture itself, then a soft
// glow, a slight tilt-shift that makes it read as a model on a table, and grain. The map of heights and the map of
// street lamps are drawn once from above.
import { WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, WebGLRenderTarget, DepthTexture, UnsignedIntType, HalfFloatType, UnsignedByteType, NearestFilter, LinearFilter, ClampToEdgeWrapping, RGBAFormat, NoColorSpace, LinearSRGBColorSpace, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, ShaderMaterial, Vector2, Vector3, Matrix4, NoBlending, Color } from 'three';
import { U, setTier } from './materials.js';

// how much a machine is asked to do; the governor steps down when frames come late. dpr is the sharpness on a large screen;
// a small one is drawn sharper, up to px pixels in all
export const TIERS = {
  high: { dpr: 1.6, px: 3.3e6, shadow: 2048, msaa: 4, block: 10, taps: 18, blur: true },
  mid: { dpr: 1.3, px: 0.95e6, shadow: 1536, msaa: 4, block: 8, taps: 14, blur: true },
  low: { dpr: 1.15, px: 0.4e6, shadow: 1024, msaa: 2, block: 6, taps: 10, blur: false },
};

const FS = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const pass = (fragmentShader, uniforms) => { const m = new Mesh(tri, new ShaderMaterial({ vertexShader: FS, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending })); m.frustumCulled = false; const s = new Scene(); s.add(m); s.u = uniforms; return s; };

export function createEngine(canvas, tierName) {
  let tier = { ...TIERS[tierName] };
  setTier(tier);
  const gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = LinearSRGBColorSpace;            // the shader writes finished screen colours itself
  gl.autoClear = false; gl.setPixelRatio(1);
  const scene = new Scene(), casters = new Scene(), tall = new Scene(), lamps = new Scene();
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

  /* ---- maps from above ---- */
  const S = 1024, hm = rt(S, S, { type: HalfFloatType, depthBuffer: true }), hb = rt(S / 2, S / 2, { type: HalfFloatType }), hc = rt(S / 2, S / 2, { type: HalfFloatType });
  const lm = rt(S, S);
  U.uHeights.value = hc.texture; U.uLamps.value = lm.texture;
  const blurH = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; uniform vec2 r; void main() { vec2 a = vec2(0.); float wa = 0.; vec2 b = vec2(0.); float wb = 0.;
    for (int i = -12; i <= 12; i++) { float x = float(i); float g = exp(-x * x / (2. * r.x * r.x)), h = exp(-x * x / 60.); a.x += g * texture2D(t, vUv + d * x).r; wa += g; a.y += h * texture2D(t, vUv + d * x * r.y).g; wb += h; }
    gl_FragColor = vec4(a.x / wa, a.y / wb, 0., 1.); }`, { t: { value: null }, d: { value: new Vector2() }, r: { value: new Vector2(1.6, 1.5) } });
  const top = new OrthographicCamera(-1, 1, 1, -1, 1, 900);
  function survey({ x0, z0, size }) {
    U.uMap.value.set(x0, z0 + size, 1 / size, -1 / size);
    top.left = -size / 2; top.right = size / 2; top.top = size / 2; top.bottom = -size / 2; top.up.set(0, 0, -1);
    top.position.set(x0 + size / 2, 600, z0 + size / 2); top.lookAt(x0 + size / 2, 0, z0 + size / 2); top.updateProjectionMatrix();
    gl.setClearColor(new Color(0, 0, 0), 1);
    gl.setRenderTarget(hm); gl.clear(true, true, false); gl.render(tall, top);
    const px = 1 / (S / 2);
    blurH.u.t.value = hm.texture; blurH.u.d.value.set(px, 0); gl.setRenderTarget(hb); gl.render(blurH, flat);
    blurH.u.t.value = hb.texture; blurH.u.d.value.set(0, px); gl.setRenderTarget(hc); gl.render(blurH, flat);
    gl.setRenderTarget(lm); gl.clear(true, false, false); gl.render(lamps, top); gl.setRenderTarget(null);
  }

  /* ---- the pool: the same picture seen from under the water, at half the size, for the water to mirror ---- */
  const under = new Scene(), low = new PerspectiveCamera(), face = new Vector3(), head = new Vector3(), spot = new Vector3(); let mirror = null; const water = { on: false, y: 0 };
  function reflection() {
    if (!mirror) { mirror = rt(Math.max(2, main.width >> 1), Math.max(2, main.height >> 1), { depthBuffer: true }); U.uMirror.value = mirror.texture; }
    low.position.set(cam.position.x, 2 * water.y - cam.position.y, cam.position.z);
    face.set(0, 0, -1).transformDirection(cam.matrixWorld); face.y *= -1; head.set(0, 1, 0).transformDirection(cam.matrixWorld); head.y *= -1;
    low.up.copy(head); low.lookAt(spot.copy(low.position).add(face)); low.updateMatrixWorld(); low.projectionMatrix.copy(cam.projectionMatrix); low.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uMirrorM.value.copy(bias).multiply(low.projectionMatrix).multiply(low.matrixWorldInverse);
    gl.setRenderTarget(mirror); gl.clear(true, true, false); gl.render(under, low);
  }

  /* ---- picture, glow, finish ---- */
  let main = null, mips = [];
  const down = pass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float first; void main() { vec4 s = vec4(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec4 c = texture2D(t, vUv + (vec2(float(x), float(y)) - .5) * p * 2.); s += c; } s *= .25;
    gl_FragColor = s; }`, { t: { value: null }, p: { value: new Vector2() }, first: { value: 0 } });
  const fin = pass(`varying vec2 vUv; uniform sampler2D t, a, b, c, e; uniform vec2 res; uniform float time, bloom, tilt, focus, grain, veil; uniform vec3 veilC;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec4 s = texture2D(t, vUv); vec4 A = texture2D(a, vUv), B = texture2D(b, vUv), C = texture2D(c, vUv), E = texture2D(e, vUv);
      float k = clamp((abs(vUv.y - focus) - .2) * 2.3, 0., 1.) * tilt; k = k * k * (3. - 2. * k);
      vec3 col = mix(s.rgb, mix(A.rgb, B.rgb, smoothstep(.45, 1., k)), smoothstep(0., .5, k));
      vec3 g = A.rgb * A.a * .5 + B.rgb * B.a * .75 + C.rgb * C.a * .95 + E.rgb * E.a * 1.1; col = 1. - (1. - col) * (1. - clamp(g * bloom, 0., 1.));
      vec2 q = vUv - .5; col *= 1. - dot(q, q) * .17;
      col += (h(gl_FragCoord.xy + fract(time) * 91.) - .5) * grain;
      gl_FragColor = vec4(mix(col, veilC, veil), 1.); }`,
    { t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, e: { value: null }, res: { value: new Vector2() }, time: { value: 0 }, bloom: { value: 1 }, tilt: { value: 0.6 }, focus: { value: 0.5 }, grain: { value: 0.02 }, veil: { value: 0 }, veilC: { value: new Vector3() } });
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
    cam.aspect = w / h; U.uRes.value.set(pw, ph); fin.u.res.value.set(pw, ph);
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
    gl, scene, casters, tall, lamps, under, water, cam, look, castShadow, survey, size, draw, fin: fin.u,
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
    dispose() { main && main.dispose(); mips.forEach(m => m.dispose()); if (mirror) mirror.dispose(); [hm, hb, hc, lm, sh].forEach(t => t.dispose()); [scene, casters, tall, lamps, under].forEach(s => s.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose && o.material.dispose(); })); gl.dispose(); gl.forceContextLoss(); },
  };
}
