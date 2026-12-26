// One plaster shader for the whole model: walls, roofs, ground, glass, leaves, water. Light is the sun with soft shadows,
// the sky, the horizon and what bounces off the ground; haze takes the page's own colour, so model and page meet.
import { ShaderMaterial, RawShaderMaterial, GLSL3, Vector2, Vector3, Vector4, Matrix4, DoubleSide, FrontSide, CustomBlending, SrcAlphaFactor, OneMinusSrcAlphaFactor, ZeroFactor, OneFactor, AddEquation } from 'three';

// shared by every material: set once a frame
export const U = {
  uSun: { value: new Vector3(0.6, 0.5, 0.4) }, uSunCol: { value: new Vector3(4, 3.6, 3) }, uSky: { value: new Vector3(0.6, 0.7, 0.8) },
  uSide: { value: new Vector3(0.4, 0.4, 0.4) }, uBounce: { value: new Vector3(0.3, 0.27, 0.2) },
  uFog: { value: new Vector3(0.94, 0.95, 0.92) }, uGlow: { value: new Vector3(1, 0.97, 0.9) }, uTop: { value: new Vector3(0.7, 0.8, 0.8) },
  uHaze: { value: new Vector4(200, 900, 0, 1) },          // starts, thickness, ground mist, how much of it all
  uNight: { value: 0 }, uTime: { value: 0 }, uExpo: { value: 1 }, uWind: { value: 1 },
  uQuiet: { value: 0 },   // how many of our towers' own windows are dark although it is evening: all of them (1) while somebody picks a flat
  uShadow: { value: null }, uShadowM: { value: new Matrix4() }, uShadowP: { value: new Vector4(0.0005, 0.004, 0.3, 1) }, uShadowQ: { value: new Vector3(1, 0.0006, 0.02) }, uFew: { value: new Vector2(64, 64) },   // uFew: the most samples a shadow may take (boot.js: fewer when the whole town is in view)
 
  uHeights: { value: null }, uMap: { value: new Vector4(-600, -900, 1 / 1500, 1 / 1500) }, uLamps: { value: null },
  uFeet: { value: new Vector4(0, 0, 0, 0) },   // the light under Amaravati Road's two towers, on only while they are shown finished: x of the one, x of the other, z, how bright
  uMuggu: { value: null }, uMugguAt: { value: new Vector4(0, 330, 1 / 40, 1) },   // where it lies, one over its size, and how much the lines still have the colour of the loader
  uCloud: { value: 0 }, uBuild: { value: 1 }, uRes: { value: new Vector2(1, 1) }, uJit: { value: 0 },
  uHome: { value: new Vector4(330, 5.2, 0, 0) }, uHand: { value: new Vector4(0, 0, 9, 0) },   // the open house: its front, how deep a room is, how many lamps are lit, how far the line of light has run; and the pointer on its front
  uDawn: { value: 0 }, uMirror: { value: null }, uMirrorM: { value: new Matrix4() },
  // the finishes somebody picked for the floor, the counter and the fittings: what was there, what comes, how far along that is; where the
  // laying starts (plan feet) and where the plan begins; and the section: what stands on this side of two planes sinks to a height
  uFinA: { value: new Vector3() }, uFinB: { value: new Vector3() }, uFinK: { value: new Vector3(1, 1, 1) }, uLay: { value: new Vector4(25, 6, 0, 0) }, uPlan: { value: new Vector4(1, 1, 0, 0) }, uCutX: { value: new Vector2() }, uCutZ: { value: new Vector2() }, uCutY: { value: 99 },
  uStand: { value: new Vector4(0, 0, 0, 0) }, uOut: { value: new Vector2(0, -1) },   // the balcony somebody stands on: the middle of its door, its floor, 1 when in use; and which way is out
};

const VARY = /* glsl */`
varying vec3 vP; varying vec3 vN; varying vec4 vC; varying vec2 vUv2; varying vec4 vM; varying float vD;`;

// the finishes: used on the flat, and for the samples on the card that offers them (swatches.js)
export const FINISH = /* glsl */`
// three floors, in feet: oak boards, ivory tiles two feet square, grey stone two by four. c is the middle of the piece p lies on, s its half size
void piece(int k, vec2 p, out vec2 c, out vec2 s, out float id) {
  s = k == 0 ? vec2(2.1, .31) : k == 1 ? vec2(1.) : vec2(2., 1.); vec2 q = p / (2. * s); float row = floor(q.y); q.x += k == 0 ? fract(row * .377) : k == 2 ? .5 * mod(row, 2.) : 0.;
  vec2 i = floor(q); c = (i + .5) * 2. * s; c.x -= (k == 0 ? fract(row * .377) : k == 2 ? .5 * mod(row, 2.) : 0.) * 2. * s.x; id = h12(i + float(k) * 31.7);
}
// a vein in stone: thin, ragged, and gone again before it gets far. x: how far off it runs, y: whether it is there at all; cut draws it as wide as asked
float cut(vec2 v, float w) { return smoothstep(w, 0., v.x) * v.y; }
vec2 vein(vec2 t) { vec2 j = vec2(vnoise(t * 1.3 + 5.), vnoise(t * 1.3 + 17.)) * 1.7 + vec2(vnoise(t * 5.), vnoise(t * 5. + 9.)) * .3 + vec2(vnoise(t * 17.), vnoise(t * 17. + 3.)) * .07; return vec2(abs(vnoise(t * .8 + j) - .5), smoothstep(.36, .74, vnoise(t * 1.15 + 31.))); }
vec3 laid(int k, vec2 p, vec2 c, vec2 s, float id, vec2 fw, out float shine) {
  vec2 q = abs(p - c), e = s - q; float w = k == 0 ? .012 : .017, far = smoothstep(.5, .1, max(fw.x, fw.y)), line = 1. - smoothstep(w, w + max(fw.x, .004), e.x); line = max(line, 1. - smoothstep(w, w + max(fw.y, .004), e.y)); vec3 a;
  vec2 t = p * (k == 1 ? vec2(.9) : vec2(.5, 1.5)) + id * 40., v = vec2(1., 0.); if (k > 0) v = vein(k == 1 ? t : t * 1.3);
  if (k == 0) { float g = vnoise(vec2(p.x * .8 + id * 60., p.y * 21.)) * .55 + vnoise(vec2(p.x * 2.6 + id * 11., p.y * 62.)) * .45, r = vnoise(vec2(p.x * .55 + id * 90., p.y * 5.)); a = mix(vec3(.50, .315, .16), vec3(.72, .50, .285), id * .62 + r * .38) * (1. + (.34 * (g - .5)) * far); a = mix(a, vec3(.2, .12, .06), line * .62); shine = .5; }
  else if (k == 1) { a = vec3(.80, .745, .645) * (.955 + .07 * id) * (1. - .13 * cut(v, .05) - .07 * vnoise(t * 2.2 + vnoise(t * 5.)) - .03 * vnoise(p * 30.)); a = mix(a, vec3(.5, .46, .39), line * .8); shine = .16; }
  else { float m = vnoise(t * 1.6 + 1.4 * vnoise(t * 1.1)) * .5 + vnoise(t * vec2(4., 7.)) * .3 + vnoise(p * 26. + id * 9.) * .2; a = mix(vec3(.135, .148, .152), vec3(.30, .315, .315), .28 * id + .62 * m) * (1. + .22 * (vnoise(p * vec2(9., 34.) + id * 7.) - .5) * far) + vec3(.07) * cut(v, .03) * far; a = mix(a, vec3(.07), line * .7); shine = .4; }
  return a;
}
// three stones for the counter: black granite with silver in it, white quartz with a grey vein, brown granite
vec3 stone(int k, vec3 P) {
  vec2 q = P.xz + P.y * vec2(.71, .53);
  if (k == 0) { float f = smoothstep(.74, .86, vnoise(q * 210.)), g = smoothstep(.8, .92, vnoise(q * 90. + 7.)); return vec3(.012, .013, .014) + vec3(.2, .21, .22) * f * .55 + vec3(.32, .33, .35) * g * .5 + .008 * vnoise(q * 30.); }
  if (k == 1) { vec2 t = q * 2.4, v = vein(t); return vec3(.81, .80, .775) - vec3(.30, .29, .27) * (cut(v, .1) * .35 + cut(v, .028)) - vec3(.17) * cut(vein(t * 2.2 + 8.), .035) - .05 * vnoise(t * 1.4 + 2.) - .025 * vnoise(q * 160.); }
  float a = vnoise(q * 74. + 1.6 * vnoise(q * 31.)), b = vnoise(q * 150. + 4.), c = vnoise(q * 260.); return mix(vec3(.020, .013, .011), vec3(.165, .070, .042), smoothstep(.44, .7, a)) * (.65 + .7 * b) + vec3(.17, .12, .10) * smoothstep(.78, .92, c) * .5;
}
// three metals: chrome, brass, matt black (a is how matt)
vec4 metal(int k) { return k == 0 ? vec4(.80, .82, .84, 0.) : k == 1 ? vec4(.86, .55, .17, 0.) : vec4(.022, .023, .024, 1.); }
`;
// Everything outdoors is drawn by one program: walls, trees, cars, people, the tower that goes up. And everything in the furnished flat and on the
// balcony by another. three.js would make one for every way a shape can stand (once or in many places, tinted, swaying, seen from both sides), and
// each of them keeps a first visitor waiting a fifth of a second.
// Raw materials it leaves alone, so what differs is told by numbers here: a list a shape does not have reads as the value in ALONE
const RAW = 'precision highp float; precision highp int; precision highp sampler2D;\n', ALONE = { aStep: [-1, 0], aTint: [1, 1, 1, 2] };
const RAW_VERT = `${RAW}#define varying out
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
layout(location = 0) in vec3 position; layout(location = 1) in vec3 normal; layout(location = 2) in vec4 aCol; layout(location = 3) in vec2 aUv; layout(location = 4) in vec4 aMat;
layout(location = 5) in vec2 aStep; layout(location = 6) in vec4 aTint; layout(location = 7) in mat4 instanceMatrix;
`;
const RAW_FRAG = `${RAW}#define varying in
#define texture2D texture
#define gl_FragColor colour
layout(location = 0) out highp vec4 colour; uniform vec3 cameraPosition;
`;
const VERT = /* glsl */`
#ifdef CITY
uniform float uBuild; uniform vec4 uStand; uniform vec2 uOut;
#endif
#if defined(CITY) || defined(INDOOR)
uniform float uLeaf, uTime, uWind;
#else
attribute vec4 aCol; attribute vec2 aUv; attribute vec4 aMat;
#endif
${VARY}
void main() {
  vec3 p = position; vC = aCol; vUv2 = aUv; vM = aMat;
  vec3 n = normal;
  #ifdef CITY
    // each part comes up (or down) into place at its own moment
    float s = smoothstep(aStep.x, aStep.x + .05, uBuild); p.y += (1. - s) * (1. - s) * aStep.y; vec4 w = vec4(p, 1.);
    // one of many: its own place (a list that is not there reads 0 0 0 1), its own colour and number
    if (instanceMatrix[0].w < .5) { w = instanceMatrix * w; n = mat3(instanceMatrix) * n; }
    bool one = aTint.a < 1.5; if (one) { vC.rgb *= aTint.rgb; vM.y = aTint.a * 255.; }
  #else
    vec4 w = vec4(p, 1.);
  #endif
  w = modelMatrix * w; n = mat3(modelMatrix) * n;
  #ifdef CITY
    // the tower's own balcony is a few boxes: it draws back into the wall and leaves its place to the furnished one (balcony.js)
    if (uStand.w > .5 && !one && uLeaf < .5) { vec3 r = w.xyz - uStand.xyz; float o = dot(r.xz, uOut), l = abs(r.x * uOut.y - r.z * uOut.x); if (o > .02 && o < 2.1 && l < 3.3 && r.y > -.3 && r.y < 2.7) w.xz -= uOut * 4.; }
  #endif
  #if defined(CITY) || defined(INDOOR)
    // leaves move in the wind
    if (uLeaf > .5) { float k = max(0., position.y - .5) * .02 * uWind; w.xz += k * vec2(sin(uTime * 1.3 + w.x * .11 + w.z * .07), cos(uTime * 1.1 + w.z * .13)); }
  #endif
  vP = w.xyz; vN = n;
  vec4 v = viewMatrix * w; vD = -v.z;
  gl_Position = projectionMatrix * v;
  #ifdef CITY
    if (uBuild < aStep.x) gl_Position = vec4(0., 0., -9., 1.);   // not built yet: behind the lens
  #endif
}`;

export const COMMON = /* glsl */`
uniform vec3 uSun, uSunCol, uSky, uSide, uBounce, uFog, uGlow, uTop; uniform vec4 uHaze; uniform float uNight, uTime, uExpo;
uniform sampler2D uShadow, uHeights, uLamps; uniform mat4 uShadowM; uniform vec4 uShadowP; uniform vec3 uShadowQ; uniform ivec2 uFew; uniform vec4 uMap, uFeet; uniform float uJit, uCloud;
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// h12 at the four corners of the square p lies in, all at once, and a smooth way between them
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec4 q = fract(vec4(i, i + 1.) * .1031), x = q.xzxz, y = q.yyww, d = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33), h = fract((x + y + 2. * d) * (x + d));
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec2 vogel(int i, int n, float a) { float r = sqrt((float(i) + .5) / float(n)), t = float(i) * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
// the sun's shadow: sharp where a thing stands on the ground, softer the further it falls
float shade(vec3 p, vec3 n) {
  vec3 s = (uShadowM * vec4(p + n * uShadowP.z, 1.)).xyz;
  vec2 e = abs(s.xy - .5); float edge = smoothstep(.5, .46, max(e.x, e.y));
  if (edge <= 0. || s.z >= 1.) return 1.;
  int nb = min(BLOCK, uFew.x), nt = min(TAPS, uFew.y);
  float a = (ign(gl_FragCoord.xy) + uJit) * 6.2831853, z = 0., c = 0.;
  for (int i = 0; i < BLOCK; i++) { if (i >= nb) break; float d = texture2D(uShadow, s.xy + vogel(i, nb, a) * uShadowP.y).r; if (d < s.z - uShadowP.x) { z += d; c += 1.; } }
  if (c < .5) return 1.;
  float r = clamp((s.z - z / c) * uShadowQ.x, uShadowQ.y, uShadowQ.z), l = 0.;
  if (c > float(nb) - .5 && r <= uShadowP.y) return 1. - edge * uShadowP.w;   // blocked all round: plain shade
  for (int i = 0; i < TAPS; i++) { if (i >= nt) break; l += step(s.z - uShadowP.x, texture2D(uShadow, s.xy + vogel(i, nt, a + 1.7) * r).r); }
  return mix(1., l / float(nt), edge * uShadowP.w);
}
// how much sky a point sees, read off a blurred map of how tall everything around it is
float open(vec3 p, vec3 n) {
  float a = texture2D(uHeights, (p.xz + n.xz * 1.6 - uMap.xy) * uMap.zw).r, b = texture2D(uHeights, (p.xz + n.xz * 9. - uMap.xy) * uMap.zw).g;
  return (1. - .62 * clamp((a - p.y) / 5., 0., 1.)) * (1. - .55 * clamp((b - p.y) / 13., 0., 1.));
}
// a soft shoulder, so sunlit plaster keeps its grain instead of burning out, and shade stays a little cool
vec3 tone(vec3 c) { c *= uExpo; float l = dot(c, vec3(.25, .65, .1)); c = mix(vec3(l), c, 1.1); c = c * (1. + c * .055) / (1. + c * .92); c = mix(c, c * c * (3. - 2. * c), .35); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
vec3 haze(vec3 c, vec3 p, float d, out float f) {
  vec3 v = normalize(p - cameraPosition);
  f = 1. - exp(-pow(max(0., d - uHaze.x) / uHaze.y, 1.35));
  float low = exp(-max(p.y, 0.) * .11) * uHaze.z * (.35 + .65 * vnoise(p.xz * .013 + vec2(uTime * .02, uTime * .008)));
  f = clamp(1. - (1. - f) * (1. - low * (1. - exp(-d * .0035))), 0., 1.) * uHaze.w;
  float g = pow(max(dot(v, uSun), 0.), 7.);
  return mix(c, mix(uFog, uGlow, g * .85), f);
}`;

const FRAG = /* glsl */`
${VARY}
${COMMON}
uniform vec2 uRes; uniform sampler2D uMuggu; uniform vec4 uMugguAt; uniform float uQuiet;
#if defined(CITY) || defined(INDOOR)
uniform float uLeaf;
#define IS_LEAF (uLeaf > .5)
#else
#define IS_LEAF false
#endif
uniform vec4 uHome, uHand;
#ifdef INDOOR
uniform sampler2D uTex; uniform float uPainted; uniform vec3 uFinA, uFinB, uFinK; uniform vec4 uLay, uPlan; uniform vec2 uCutX, uCutZ; uniform float uCutY;
#endif
float band(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
#ifdef INDOOR
${FINISH}
#endif
void main() {
  int kind = int(vM.x + .5); float seed = vM.y / 255.;
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  #ifdef INDOOR
    if (vP.y > uCutY && (kind == 17 || (vP.x - uCutX.x) * uCutX.y > 0. || (vP.z - uCutZ.x) * uCutZ.y > 0.)) discard;   // 17: a door leaf, in the way wherever it stands
  #endif
  vec3 alb = pow(vC.rgb, vec3(2.2)); float ao = vC.a, glow = 0., rough = 1., line = 0.; vec3 emit = vec3(0.);
  vec3 v = normalize(cameraPosition - vP);
  #ifdef INDOOR
    if (uPainted > .5) alb = pow(texture2D(uTex, vUv2).rgb, vec3(2.2));
    vec4 fit = vec4(0.);
    if (kind == 16) {
      // the new floor is laid piece by piece, from the middle of the room outwards; each grows into its place
      vec2 p = vUv2 * uPlan.xy + uPlan.zw, lay = uLay.xy, c, s; if (vM.z > .5) { p = p.yx; lay = lay.yx; } vec2 fw = fwidth(p); vec3 was, now = vec3(0.); float id, dull, shine = 0.;
      // what lay there before and what comes now go through the same lines: written out twice, the chip would take twice as long to learn them
      for (int i = uFinK.x < .999 ? 0 : 1; i < 2; i++) { int k = int((i == 0 ? uFinA.x : uFinB.x) + .5); was = now; dull = shine; piece(k, p, c, s, id); now = laid(k, p, c, s, id, fw, shine); }
      if (uFinK.x < .999) { float t = clamp((uFinK.x * 6.2 - length(c - lay) * .11 - id * .3) / .4, 0., 1.); t = 1. - (1. - t) * (1. - t) * (1. - t); vec2 r = abs(p - c) / s; float on = step(max(r.x, r.y), t);
        float near = smoothstep(.3, .0, max(r.x, r.y) - t) * (1. - on) * step(.001, t) * (1. - t); now = mix(was * (1. - .55 * near), now * (1. + .25 * (1. - t)), on); shine = mix(dull, shine, on); }
      alb *= now; rough = shine;
    } else if (kind == 13) {
      vec3 was; for (int i = uFinK.y < .999 ? 0 : 1; i < 2; i++) { was = alb; alb = stone(int((i == 0 ? uFinA.y : uFinB.y) + .5), vP); }
      if (uFinK.y < .999) alb = mix(was, alb, smoothstep(0., .1, uFinK.y * 1.5 - length(vP.xz - uLay.zw) * .28 - .12 * vnoise(vP.xz * 9.))); rough = .22;
    }
    else if (kind == 14) { fit = mix(metal(int(uFinA.z + .5)), metal(int(uFinB.z + .5)), smoothstep(0., 1., uFinK.z)); alb = fit.rgb; }
    if (!gl_FrontFacing && uCutY < 90.) alb = vec3(.012, .022, .018);
  #endif
  // hand-laid plaster is never one flat tone
  float m = vnoise(vP.xz * .55 + vP.y * .8) * .5 + vnoise(vP.xz * 2.9 + vP.yx * 2.3) * .5;
  alb *= .955 + .09 * m;

  #ifdef CITY
  if (kind == 1) {
    // a house wall: floors of windows with a sunshade over each, drawn rather than built
    float bay = 2.7 + 1.5 * fract(seed * 7.3), fh = 3.05; vec2 c = vec2(vUv2.x / bay, (vUv2.y - .25) / fh), id = floor(c), f = c - id; vec2 fw = fwidth(c);
    float see = smoothstep(.55, .16, max(fw.x, fw.y)), up = step(id.y, vM.z - 1.) * step(0., c.y);
    float r = h12(id + seed * 91.7), wide = .19 + .1 * fract(seed * 13.1);
    float win = band(f.x, wide, 1. - wide, fw.x * .7) * band(f.y, .3, .76, fw.y * .7) * up * step(.12, r);
    float hood = band(f.x, wide - .07, 1.07 - wide, fw.x) * band(f.y, .77, .82, fw.y) * up * step(.12, r);
    float under = band(f.x, wide - .05, 1.05 - wide, fw.x) * band(f.y, .64, .77, fw.y * 1.5) * up;
    vec3 pane = mix(vec3(.045, .075, .07), vec3(.1, .19, .15), step(.72, fract(r * 17.)));
    alb = mix(alb, pane, win * .92 * see + win * .35 * (1. - see)); alb = mix(alb, alb * 1.12, hood * see * (1. - uNight)); ao *= 1. - .3 * under * see * (1. - uNight);
    rough = 1. - .75 * win * see;
    float on = step(.58, fract(r * 31.7 + seed)) * smoothstep(.15 + .7 * fract(r * 5.3), .25 + .7 * fract(r * 5.3), uNight);
    emit = mix(vec3(1., .56, .17), vec3(1., .77, .42), fract(r * 9.1)) * win * on * (1.2 + 1.5 * fract(r * 3.7)) * mix(2.3, 1., see); glow = win * on * .85;
    // from close by, as from a balcony, a window has a frame, a grille and curtains, and what lights it is a lamp in the room
    float big = smoothstep(.026, .009, max(fw.x, fw.y)); if (big > .01 && win > .01) {
      vec2 w = vec2((f.x - wide) / (1. - 2. * wide), (f.y - .3) / .46), e = fw / vec2(1. - 2. * wide, .46);
      float bars = band(w.x, .485, .515, e.x) + band(fract(w.y * 5.), .45, .55, e.y * 5.) * .55 + 1. - band(w.x, .035, .965, e.x) * band(w.y, .05, .95, e.y);
      float fold = .5 + .5 * sin(w.x * 74. + r * 20.), drawn = .16 + .3 * fract(r * 23.), side = max(smoothstep(drawn + .02, drawn - .02, w.x), smoothstep(1. - drawn - .02, 1. - drawn + .02, w.x));
      vec2 q = w - vec2(.5 + .3 * (fract(r * 41.) - .5), .84); float lampAt = exp(-dot(q, q) * 3.2);
      float room = mix(.2 + .95 * lampAt, (.34 + .2 * fold) * (.65 + .5 * lampAt), side) * (1. - .8 * min(bars, 1.));
      emit *= mix(1., room * .82, big); glow *= mix(1., .42 * room, big); alb = mix(alb, alb * (.6 + .5 * fold * side) + .12 * min(bars, 1.), big * win);
    }
  } else if (kind == 9) {
    alb *= .93 + .12 * vnoise(vP.xz * .23);
  } else if (kind == 6) {
    alb *= .8 + .42 * vnoise(vP.xz * .16) * vnoise(vP.xz * .9 + 7.);
  } else if (kind == 10) {
    // rice flour on swept earth: the pattern is brightest where the hand moved slowly
    vec2 q = (vP.xz - uMugguAt.xy) * uMugguAt.z + .5; float t = texture2D(uMuggu, q).r;
    float inside = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.);
    line = t * inside; alb = mix(alb, vec3(.93, .92, .88), line * (.82 + .18 * vnoise(vP.xz * 9.)));
  } else if (kind == 12) {
    // the line of light round the letters: it runs once round each of them, then stays
    float run = uHome.w * 1.5 - fract(vUv2.y * .618) * .5, on = seed > .9 ? smoothstep(.8, 1., uHome.w) : smoothstep(vUv2.x - .012, vUv2.x + .012, run);
    float head = seed > .9 ? 0. : smoothstep(.05, 0., abs(run - vUv2.x)) * step(run, 1.02); alb = mix(vec3(.75, .72, .64), alb, on); emit = alb * (on * 2.1 + head * 6.) * uNight; glow = on * uNight * (seed > .9 ? .9 : .7) + head * uNight;
  } else if (kind == 4) {
    if (seed > .5) alb = mix(vec3(.92, .88, .78), alb, uNight); float tw = seed > .5 ? .62 + .38 * sin(uTime * 1.7 + vP.x * .9 + vP.z * 1.3) : 1.; emit = alb * uNight * (seed > .5 ? 5.5 : 3.2) * tw; glow = uNight * tw;
  } else if (kind == 5) {
    // a window of ours: glass by day, a lit room after dark (a = 1 + chance of being lit)
    float on = smoothstep(.12 + .72 * fract(seed * 5.31), .2 + .72 * fract(seed * 5.31), uNight) * step(1. - vM.z / 255., fract(seed * 23.7)), rq = fract(seed * 17.9);
    on *= 1. - smoothstep(rq, rq + .08, uQuiet * 1.08);
    alb = mix(vec3(.05, .085, .078), alb, .1); rough = .08; float in1 = .72 + .28 * vnoise(vUv2 * 1.7 + seed * 40.);
    float dim = vM.w > .5 ? .34 : 1.; emit = mix(vec3(1., .5, .13), vec3(1., .72, .36), fract(seed * 11.3)) * on * in1 * (.62 + .5 * fract(seed * 3.9)) * dim; glow = on * .55 * dim;
  } else if (kind == 3) { rough = .06; alb = mix(alb, vec3(.06, .1, .09), .6); }
  else if (kind == 7) {
    float t = uTime * .6; vec2 q = vP.xz; vec2 g = vec2(vnoise(q * 1.1 + t) - vnoise(q * 1.1 - t * .8 + 5.), vnoise(q * 1.3 - t + 9.) - vnoise(q * 1.2 + t * .7)) * .16;
    n = normalize(vec3(g.x, 1., g.y)); rough = .03; float caust = pow(1. - abs(vnoise(q * 1.7 + t) - vnoise(q * 1.9 - t)), 9.);
    alb = mix(alb, alb * 1.7, caust * .5);
  }
  #endif

  #ifdef INDOOR
    if (kind == 4) { emit = alb * (.5 + 2.7 * uNight); glow = .25 + .6 * uNight; }
    // boards: the grain runs along them (vUv2 is in metres)
    else if (kind == 15) { float g = vnoise(vec2(vUv2.x * 1.7 + seed * 40., vUv2.y * 46.)) * .6 + vnoise(vec2(vUv2.x * 5. + seed * 9., vUv2.y * 150.)) * .4, k = vnoise(vec2(vUv2.x * .9 + seed * 17., vUv2.y * 9.)); alb *= .72 + .42 * g + .16 * k; rough = .55; }
  #endif

  #ifdef HOME
    // a room of the open house. Its lamp hangs under the ceiling (vUv2 is the middle of the room and its floor) and comes on when its
    // turn comes, or when the pointer passes. Every room keeps its own colour of light, and now and then somebody turns one off
    float r1 = fract(seed * 7.13), r2 = fract(seed * 3.71 + .37), deep = clamp((uHome.x - vP.z) / uHome.y, 0., 1.);
    float lit = smoothstep(r1 * .86, r1 * .86 + .08, uHome.z) * step(.09, r2) * (1. - step(.955, fract(uTime * .009 + r2 * 9.)));
    float hand = uHand.w * smoothstep(uHand.z, uHand.z * .35, length(vec2(vUv2.x, vUv2.y + 1.3) - uHand.xy));
    lit = max(lit, hand * step(.02, uHome.z)) * (1. + hand * .55);
    vec3 warm = mix(vec3(1., .5, .17), vec3(1., .76, .44), r2), to = vec3(vUv2.x, vUv2.y + 1.95, uHome.x - 2.2) - vP; float d2 = dot(to, to);
    if (kind == 4) { alb = mix(alb * .5, alb, min(lit, 1.)); emit = alb * lit * 2.6; glow = min(1., lit) * .62; }
  #endif

  float o = open(vP, n) * ao, nl = max(dot(n, uSun), 0.);
  #ifdef CITY
    // the letters of the name are round: light that only grazes such a wall is let go early, before its shadow breaks up into grain
    vec3 at = vP; if (vP.z > 318.) { at += n * .5 * (1. - nl); nl *= smoothstep(.02, .34, nl); }
  #else
    vec3 at = vP;
  #endif
  float sh = IS_LEAF || nl > 0. ? shade(IS_LEAF ? vP : at, n) : 0.;   // what faces away from the sun is in its own shade; leaves let it through
  // shadows of small clouds crossing the town
  if (uCloud > .01) sh *= 1. - uCloud * smoothstep(.52, .74, vnoise(vP.xz * .0052 + vec2(uTime * .012, uTime * .006)) * .7 + vnoise(vP.xz * .015 + vec2(uTime * .02, 3.)) * .3);
  if (IS_LEAF) {
    nl = clamp((dot(n, uSun) + .45) / 1.45, 0., 1.); sh = mix(sh, 1., .12);
    float back = pow(max(dot(-v, uSun), 0.), 3.) * .7; alb = mix(alb, alb * vec3(1.5, 1.35, .6), back * sh);
  }
  float up = n.y * .5 + .5;
  vec3 L = uSunCol * nl * sh + (mix(uSide, uSky, up) + uBounce * (1. - up) * 1.5) * o;
  #ifdef INDOOR
    // indoors the light has already been round the room once: warmer, fuller
    L = uSunCol * nl * sh * 1.12 + (mix(uSide, uSky, up * .62) * vec3(1.62, 1.34, 1.02) + uBounce * .75) * (.42 + .58 * ao) * (1. - .55 * uNight) + vec3(1., .74, .42) * .62 * uNight * (.5 + .5 * ao);
  #endif
  #ifdef HOME
    // what the open front lets in fades towards the back wall; the lamp does the rest
    float foot = .62 + .38 * smoothstep(0., .9, vP.y - vUv2.y);
    L = uSunCol * nl * sh * (1. - deep * .55) * (1. - .35 * uNight) + (mix(uSide, uSky, up) + uBounce * (1. - up) * 1.3) * ao * mix(1. - .3 * uNight, .22, deep) * foot;
    L += warm * lit * (.4 + .6 * max(dot(n, to / sqrt(d2)), 0.)) * 5.6 / (1. + d2 * .44) * ao * foot; glow = max(glow, min(1., lit) * .16);
  #endif
  // the glow of the low sun wraps round whatever faces it
  L += uGlow * .16 * pow(max(dot(normalize(vec3(n.x, .001, n.z)), normalize(vec3(uSun.x, .001, uSun.z))), 0.), 1.5) * (1. - up * .5) * o * (1. - uNight);
  #ifdef CITY
    vec2 lie = vP.xz + n.xz * 1.2; float feet = max(1. - length(vec2(min(abs(lie.x - uFeet.x), abs(lie.x - uFeet.y)), lie.y - uFeet.z)) / 22., 0.);
    vec3 lamp = min(vec3(1., .66, .32) * (texture2D(uLamps, (lie - uMap.xy) * uMap.zw).r + feet * feet * .64 * uFeet.w), 1.);
    L += lamp * uNight * (3.4 * exp(-max(vP.y - 1., 0.) * .15)) * (.55 + .45 * max(n.y, 0.)) * ao;
  #endif
  vec3 col = alb * L;
  #ifndef HOME
  if (rough < .9) {
    // glass and water take the sky, and a glint of the sun
    vec3 rf = reflect(-v, n); float fr = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.);
    vec3 sky = mix(pow(uFog, vec3(2.2)), pow(uTop, vec3(2.2)), smoothstep(-.05, .6, rf.y)) * 1.25;
    col += sky * fr * (1. - rough) * (.55 + .45 * o); col += uSunCol * pow(max(dot(rf, uSun), 0.), mix(900., 60., rough)) * sh * (1. - rough) * 1.6;
  }
  #endif
  #ifdef INDOOR
    // polished metal is what it mirrors: behind whoever looks at it a lit room with one tall window, beyond it the open sky, dark between
    if (kind == 8 || kind == 14) {
      vec3 rf = reflect(-v, n); vec2 a = normalize(rf.xz + 1e-4), b = normalize(v.xz + 1e-4); float q = dot(a, b), sd = a.x * b.y - a.y * b.x;
      vec3 air = pow(uFog, vec3(2.2)) * 1.15 + uSky * .3, room = mix(vec3(.95, .93, .88), vec3(1.3, .84, .42), uNight);
      vec3 env = mix(vec3(.045), air, smoothstep(.15, -.45, q)) + room * (.16 * smoothstep(.1, 1., q) + .95 * band(sd, .22, .46, .05) * step(0., q) + .3 * band(sd, -.62, -.5, .05) * step(0., q));
      env = mix(env, air * 1.25 + room * .2, smoothstep(.25, .8, rf.y)); env *= mix(.4, 1., smoothstep(-.75, .05, rf.y));
      col = alb * env * 1.7 + alb * L * (.14 + .8 * fit.a) + fit.a * (env * .05 + uSky * .02 * pow(1. - max(dot(n, v), 0.), 2.));
    }
  #endif
  col += emit;
  float f; vec3 out3 = tone(col); out3 = haze(out3, vP, vD, f);
  #ifdef CITY
    out3 = mix(out3, vec3(.969, .957, .922), line * uMugguAt.w);   // while the loader hands over, the lines are the very colour it drew them in (boot.js)
  #endif
  gl_FragColor = vec4(out3, clamp(glow, 0., 1.) * (1. - f * .7));
}`;

let TIER = { block: 10, taps: 18 };
export const setTier = t => { TIER = t; };
// see-through things blend their colour but leave the glow channel alone
export const CLEAR = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
const shared = (where, uniforms, fragmentShader, side) => new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader: RAW_VERT + VERT, fragmentShader: RAW_FRAG + fragmentShader, defines: { BLOCK: TIER.block, TAPS: TIER.taps, [where]: '' }, defaultAttributeValues: ALONE, side });
// outdoors; leaf: trees, which sway and let the light through; own: how far the thing is built, where that differs from the rest
export const plaster = ({ leaf = false, own = {} } = {}) => shared('CITY', { ...U, uLeaf: { value: leaf ? 1 : 0 }, ...own }, FRAG, leaf ? DoubleSide : FrontSide);
// the furnished flat and the balcony; map: a floor that is a painted picture
export const inner = ({ leaf = false, map = null, own = {} } = {}) => shared('INDOOR', { ...U, uLeaf: { value: leaf ? 1 : 0 }, uTex: { value: map }, uPainted: { value: map ? 1 : 0 }, ...own }, FRAG, leaf ? DoubleSide : FrontSide);
// the rooms of the open house
export const rooms = () => new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: { BLOCK: TIER.block, TAPS: TIER.taps, HOME: '' } });
// clear glass: mostly what is behind it, the sky at a glance, a glint of the sun
export const pane = () => new ShaderMaterial({ uniforms: U, vertexShader: VERT, ...CLEAR, side: DoubleSide, defines: { BLOCK: 1, TAPS: 1 },
  fragmentShader: `${VARY}\n${COMMON}\nuniform vec2 uCutX, uCutZ; uniform float uCutY; void main() { if (vP.y > uCutY && ((vP.x - uCutX.x) * uCutX.y > 0. || (vP.z - uCutZ.x) * uCutZ.y > 0.)) discard; vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < 0.) n = -n; float fr = pow(1. - max(dot(n, v), 0.), 4.); vec3 r = reflect(-v, n); float g = pow(max(dot(r, uSun), 0.), 260.); vec3 c = mix(uTop, uFog, .6); gl_FragColor = vec4(mix(c, vec3(1.), g), .1 + .5 * fr + g * .8); }` });
// still water in front of the house: the picture seen from under the water (engine.js draws it), pulled about by small waves, over a dark
// depth. Lights stretch into long streaks towards the viewer; the nearer the water, the less it mirrors and the darker it is, which is
// where the words stand. Rings run out from where the pointer touches it
export const pool = own => new ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', defines: { BLOCK: 1, TAPS: 1 },
  fragmentShader: `varying vec3 vP;\n${COMMON}\nuniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec4 uRing[4]; uniform vec3 uDeep; uniform float uBank;
    float wave(vec2 q) { float t = uTime * .5; return vnoise(q * vec2(.2, .5) + vec2(t * .5, t * .35)) * .55 + vnoise(q * vec2(.55, 1.35) - vec2(t * .7, t * .3)) * .3 + vnoise(q * vec2(1.6, 3.3) + vec2(-t, t * .9)) * .15; }
    void main() {
      vec3 e = cameraPosition - vP; float d = length(e); vec3 v = e / d; vec2 q = vP.xz, s = vec2(.35, 0.);
      float h = wave(q), away = max(vP.z - uBank, 0.); vec2 g = vec2(wave(q + s.xy) - h, wave(q + s.yx) - h) * 2.4 * smoothstep(-1., 14., away), rip = vec2(0.);
      for (int i = 0; i < 4; i++) { vec2 r = q - uRing[i].xy; float l = length(r) + .01, a = uTime - uRing[i].z, w = l - a * 5.5; rip += r / l * sin(w * 1.9) * exp(-w * w * .09) * uRing[i].w * exp(-a * .55) * .5; }
      g += rip; vec4 c = uMirrorM * vec4(vP, 1.); vec2 uv = c.xy / c.w, k = vec2(.012, .05) * clamp(60. / d, .35, 1.6); float streak = .0016 + .00016 * min(away, 90.);
      vec4 m = vec4(0.); for (int i = 0; i < 5; i++) { float j = float(i); m += texture2D(uMirror, clamp(uv + g * k * (.8 + j * .7) + vec2(0., (j - 2.) * streak), .002, .998)) * (i == 2 ? .28 : .18); }
      float fr = .14 + .86 * pow(1. - max(v.y, 0.), 2.); fr *= mix(1., .46, smoothstep(24., 110., away)); vec3 deep = uDeep * (.8 + .5 * h);
      vec3 col = mix(deep, m.rgb * vec3(1.06, 1., .98), clamp(fr, 0., .94)); col += uGlow * .16 * smoothstep(.05, .3, abs(rip.x) + abs(rip.y)); float f; col = haze(col, vP, d, f);
      gl_FragColor = vec4(col, m.a * fr * .85); }` });
// thin drawn lines, for what is planned and not yet built
export const drawn = own => new ShaderMaterial({ uniforms: { ...U, ...own }, ...CLEAR, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec3 vP; uniform float uShow, uRise; uniform vec3 uInk; void main() { float k = smoothstep(uRise - 1., uRise + 5., vP.y); gl_FragColor = vec4(uInk, k * uShow); }' });
// the same shapes seen from the sun, for the shadows, or from straight above, for the map of heights
export const massOf = mat => shared('CITY', mat.uniforms, 'varying vec3 vP; void main() { gl_FragColor = vec4(vP.y, vP.y, 0., 1.); }', DoubleSide);
