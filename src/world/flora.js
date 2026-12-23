// Trees, coconut palms, the sky and the pools of lamp light.
import { InstancedMesh, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, Euler, Mesh, SphereGeometry, ShaderMaterial, BackSide, AdditiveBlending, BufferGeometry, BufferAttribute } from 'three';
import { Mesher } from './mesher.js';
import { U } from './materials.js';

export function treeShape(far) {
  const m = new Mesher(900);
  m.ink('#7a6a55').cyl(0, 0, 0, 0.24, 2.7, { seg: far ? 4 : 6, r1: 0.15, cap: false }).ink('#5f8a62');
  const o = far ? { seg: 6, rings: 4, rough: 0.16 } : { seg: 7, rings: 5, rough: 0.2 };
  if (far) return m.ball(0, 4.2, 0, 2.5, { ...o, sy: 0.92 });
  return m.ball(0, 4.1, 0, 2.2, { ...o, sy: 0.86, seed: 1 }).ball(1.5, 3.7, 0.5, 1.5, { ...o, sy: 0.85, seed: 2 }).ball(-1.3, 3.9, -0.7, 1.6, { ...o, sy: 0.9, seed: 3 }).ball(0.2, 5.3, -0.3, 1.5, { ...o, seed: 4 }).ball(-0.3, 3.8, 1.5, 1.3, { ...o, seed: 5 });
}
export function palmShape(far) {
  const m = new Mesher(900), H = 8.6; let px = 0;
  m.ink('#9a8b74'); const n = far ? 3 : 6;
  for (let i = 0; i < n; i++) { const a = i / n, x = Math.sin(a * 1.3) * 0.9; m.cyl(x, a * H, 0, 0.26 - 0.1 * a, H / n + 0.05, { seg: far ? 4 : 6, r1: 0.25 - 0.1 * (a + 1 / n), cap: false }); px = Math.sin(1.3) * 0.9; }
  const F = far ? 7 : 12, S = far ? 3 : 5;
  for (let k = 0; k < F; k++) {
    const a = (k / F) * Math.PI * 2 + (k % 2) * 0.2, L = 3.9 - (k % 3) * 0.35, lift = 0.95 - (k % 2) * 0.55, c = Math.cos(a), s = Math.sin(a);
    m.ink(k % 2 ? '#628f61' : '#537d56').grow((S + 1) * 3, S * 12);
    const f = m.n;
    for (let j = 0; j <= S; j++) { const t = j / S, r = L * t, y = H + 0.15 + lift * r * 0.62 - 0.3 * r * r * 0.72, w = 0.52 * Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.88)) + 0.03, sh = 0.75 + 0.25 * t;
      m.v(px + c * r - s * w, y - w * 0.42, s * r + c * w, -s * 0.35, 0.94, c * 0.35, 0, 0, sh); m.v(px + c * r, y, s * r, 0, 1, 0, 0, 0, sh); m.v(px + c * r + s * w, y - w * 0.42, s * r - c * w, s * 0.35, 0.94, -c * 0.35, 0, 0, sh); }
    for (let j = 0; j < S; j++) { const q = f + j * 3; m.tri(q, q + 3, q + 1); m.tri(q + 1, q + 3, q + 4); m.tri(q + 1, q + 4, q + 2); m.tri(q + 2, q + 4, q + 5); }
  }
  return m;
}
// [x, y, z, scale, random] rows into instanced meshes, a few hundred metres to each so what is off screen is skipped
export function plant(list, geo, mat, cell = 360) {
  const by = new Map(); for (const t of list) { const k = `${Math.floor(t[0] / cell)},${Math.floor(t[2] / cell)}`; (by.get(k) || by.set(k, []).get(k)).push(t); }
  const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), e = new Euler();
  return [...by.values()].map(rows => {
    const g = geo.clone(), im = new InstancedMesh(g, mat, rows.length), tint = new Uint8Array(rows.length * 4);
    rows.forEach((t, i) => { const r = t[4]; M.compose(p.set(t[0], t[1], t[2]), q.setFromEuler(e.set(0, r * 40, 0)), s.set(t[3] * (0.9 + 0.25 * ((r * 7) % 1)), t[3] * (0.88 + 0.3 * ((r * 13) % 1)), t[3] * (0.9 + 0.25 * ((r * 3) % 1)))); im.setMatrixAt(i, M);
      const w = (r * 11) % 1; tint[i * 4] = 200 + 55 * w; tint[i * 4 + 1] = 215 + 40 * ((r * 5) % 1); tint[i * 4 + 2] = 185 + 50 * ((r * 17) % 1); tint[i * 4 + 3] = r * 255; });
    g.setAttribute('aTint', new InstancedBufferAttribute(tint, 4, true)); im.computeBoundingSphere(); return im;
  });
}

export function sky() {
  const m = new Mesh(new SphereGeometry(3600, 40, 24), new ShaderMaterial({ uniforms: { ...U, uMoon: { value: new Vector3(-0.4, 0.5, 0.7) }, uDisc: { value: 1 } }, side: BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main() { vW = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uFog, uTop, uGlow, uSun, uMoon; uniform float uNight, uTime, uDisc, uDawn;
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = fract(sin(vec4(0., 1., 57., 58.) + dot(i, vec2(1., 57.))) * 43758.5453); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
      float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
      float h(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() { vec3 d = normalize(vW); float y = max(d.y, 0.); vec3 c = mix(uFog, uTop, 1. - exp(-y * 4.6));
        float s = max(dot(d, uSun), 0.), day = 1. - uNight; c = mix(c, uGlow, (pow(s, 5.) * .55 + pow(s, 40.) * .45) * exp(-y * 1.4) * (.35 + .65 * day));
        c += vec3(1., .86, .6) * smoothstep(.99965, .9998, s) * uDisc * day;
        // the first screen's sky: rose between the warm ground and the blue above, and long thin clouds that take the light from below
        if (uDawn > .01) {
          vec3 e = mix(vec3(1., .79, .55), vec3(.98, .62, .5), smoothstep(.0, .075, y)); e = mix(e, vec3(.76, .47, .56), smoothstep(.05, .14, y)); e = mix(e, vec3(.36, .36, .57), smoothstep(.1, .235, y)); e = mix(e, vec3(.12, .23, .4), smoothstep(.2, .5, y));
          vec2 q = vec2(d.x / (d.y + .16) * 1.15 + uTime * .0035, 1. / (d.y + .16)); float a = fbm(q * vec2(.9, 1.7)), b = fbm(q * vec2(.9, 1.7) + vec2(.1, -.28)), k = smoothstep(.47, .74, a) * smoothstep(.015, .1, y);
          vec3 under = mix(vec3(1., .74, .52), vec3(.93, .52, .54), smoothstep(.05, .2, y)), over = mix(vec3(.62, .42, .52), vec3(.27, .3, .5), smoothstep(.06, .24, y)), cl = mix(over, under, clamp(.4 + (a - b) * 4.5 + (.16 - y) * 1.4, 0., 1.)); e = mix(e, cl, k * .82); c = mix(c, e, uDawn);
        }
        vec3 g = floor(d * 240.); /* stars */ float r = h(g); float st = step(.9973, r) * smoothstep(.5, .08, length(fract(d * 240.) - .5)); c += vec3(.8, .9, .95) * st * uNight * smoothstep(.06, .4, y) * (.45 + .55 * sin(uTime * (1. + r * 3.) + r * 90.));
        float mo = dot(d, uMoon); vec3 e = normalize(uMoon + vec3(.012, .006, 0.)); c = mix(c, vec3(.96, .95, .86), smoothstep(.99978, .99984, mo) * (1. - smoothstep(.99976, .99986, dot(d, e)) * .92) * uNight); c += vec3(.35, .5, .5) * pow(max(mo, 0.), 220.) * .3 * uNight;
        gl_FragColor = vec4(c, smoothstep(.9994, 1., s) * day * .5); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}
// lamp light on the ground: [x, z, reach, strength] rows, drawn from above into one map
export function lampLight(rows) {
  const n = rows.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 8), S = new Float32Array(n * 4), I = new Uint32Array(n * 6);
  rows.forEach(([x, z, r, k], i) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => { P.set([x + a * r, 20, z + b * r], (i * 4 + j) * 3); Q.set([a, b], (i * 4 + j) * 2); S[i * 4 + j] = k; }); I.set([0, 2, 1, 0, 3, 2].map(v => v + i * 4), i * 6); });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('q', new BufferAttribute(Q, 2)); g.setAttribute('k', new BufferAttribute(S, 1)); g.setIndex(new BufferAttribute(I, 1));
  const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, vertexShader: 'attribute vec2 q; attribute float k; varying vec2 vQ; varying float vK; void main() { vQ = q; vK = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vQ; varying float vK; void main() { float d = max(0., 1. - length(vQ)); gl_FragColor = vec4(vec3(1., .66, .32) * d * d * .8 * vK, 1.); }' }));
  m.frustumCulled = false; return m;
}
