// The nine samples on the finishes card, drawn by the same code that puts the finishes in the flat. Only scripts/pictures.mjs loads this file;
// the site itself shows the pictures it makes (public/media/finish).
import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three';
import { COMMON, FINISH, U } from './materials.js';

const LOOK = /* glsl */`
uniform int uPart, uOne; varying vec2 vAt;
void main() {
  vec3 a; float light = mix(1.06, .9, vAt.y);
  if (uPart == 0) { vec2 p = vAt * (uOne == 0 ? vec2(3.4, 1.86) : vec2(4.4, 2.4)) + (uOne == 0 ? vec2(1.2, .0) : uOne == 1 ? vec2(.9, .8) : vec2(1.1, 1.1)), fw = fwidth(p), c, s; float id, sh; piece(uOne, p, c, s, id); a = laid(uOne, p, c, s, id, fw, sh) * 1.12; }
  else if (uPart == 1) a = stone(uOne, vec3(vAt.x * .62, 0., vAt.y * .34) + 3.) * 1.12 + (uOne == 1 ? 0. : .035 * smoothstep(.75, .1, distance(vAt, vec2(.72, .9))));
  else {
    // a polished bar lying across: the sky above it, a dark line where the room meets the floor, warm light from below
    vec4 m = metal(uOne); float y = vAt.y * 2. - 1., h = y * .97 + .05 * sin(vAt.x * 5.); vec3 e = mix(vec3(.10, .09, .08), vec3(.62, .58, .52), smoothstep(-1., -.35, h)); e = mix(e, vec3(.07, .075, .08), smoothstep(-.3, -.12, h)); e = mix(e, vec3(.98, 1., 1.02), smoothstep(-.02, .34, h)); e *= 1. - .45 * smoothstep(.55, 1., h);
    a = mix(m.rgb * e * 1.35, vec3(.028, .029, .031) + vec3(.13) * smoothstep(.5, .0, abs(h - .38)), m.a); light = 1.;
  }
  gl_FragColor = vec4(pow(clamp(a * light, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

export function swatches(w = 360, h = 196) {
  const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1), out = []; r.setSize(w, h, false);
  const m = new ShaderMaterial({ defines: { BLOCK: 1, TAPS: 1 }, uniforms: { ...U, uPart: { value: 0 }, uOne: { value: 0 } }, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${COMMON}\n${FINISH}\n${LOOK}` }); scene.add(new Mesh(new PlaneGeometry(2, 2), m));
  for (const [i, part] of ['floor', 'counter', 'fittings'].entries()) for (let k = 0; k < 3; k++) { m.uniforms.uPart.value = i; m.uniforms.uOne.value = k; r.render(scene, cam); out.push([`${part}-${k}`, r.domElement.toDataURL('image/png')]); }
  r.dispose(); return out;
}
