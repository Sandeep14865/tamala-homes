// Trees and coconut palms in their places, and the sky.
import { InstancedMesh, InstancedBufferAttribute, Vector3, Mesh, SphereGeometry, ShaderMaterial, BackSide, BufferGeometry } from 'three';
import { shape } from './shape.js';
import { U } from './materials.js';

// one shape in all its places (parts.js), a few hundred metres to a group so what is off screen is skipped. step: the moment each of them comes up
export function plant({ shape: p, cells }, mat) {
  const geo = shape(p);
  return cells.map(({ at, tint, step }) => {
    const g = new BufferGeometry(), im = new InstancedMesh(g, mat, 0); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox;
    im.count = tint.length / 4; im.instanceMatrix = new InstancedBufferAttribute(at, 16); g.setAttribute('aTint', new InstancedBufferAttribute(tint, 4, true)); if (step) g.setAttribute('aStep', new InstancedBufferAttribute(step, 2)); im.computeBoundingSphere(); return im;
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
