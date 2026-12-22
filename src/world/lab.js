// Dev only: look at the model from anywhere at any hour. /lab.html?h=6.9&x=0&z=360&yaw=0&pitch=56&w=520
import { Vector3 } from 'three';
import { createEngine } from './engine.js';
import { U } from './materials.js';
import { buildModel } from './model.js';
import { sunAt, toVec, lightAt } from './sun.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? +q.get(k) : d);
const E = createEngine(document.getElementById('c'), q.get('tier') || 'high');
window.E = E; window.U = U;
const t0 = performance.now();
const M = await buildModel(E, { dense: num('dense', 1), stretch: num('stretch', 1) }); window.M = M; M.slide(0);
E.size(innerWidth, innerHeight); E.survey({ x0: -760, z0: -1040, size: 1720 });
console.log('built', Math.round(performance.now() - t0), 'ms');
window.show = (o = {}) => {
  const g = (k, d) => (k in o ? o[k] : num(k, d)), h = g('h', 7.2), now = q.get('d') ? new Date(q.get('d')) : new Date(), L = lightAt(now, h), s = sunAt(now, h);
  M.own.uBuild.value = g('build', 1); M.ink.uShow.value = g('ghost', 0); M.fly.uKites.value = g('kites', 0); M.slide(g('out', 0)); M.tick(g('t', 3), 0.016); M.flatCast.visible = g('fc', 1) > 0; for (const c of E.casters.children) c.visible = c === M.flatCast || g('only', 0) < 1;
  const S = h < 5.9 || h > 18.6 ? [-0.45, 0.62, 0.64] : toVec({ alt: Math.max(s.alt, 0.12), az: s.az });
  U.uSun.value.set(...S).normalize(); U.uSunCol.value.set(...L.sun); U.uSky.value.set(...L.sky); U.uSide.value.set(...L.side); U.uBounce.value.set(...L.bounce);
  U.uFog.value.set(...L.fog); U.uTop.value.set(...L.top); U.uGlow.value.set(...L.glow); U.uNight.value = L.night;  U.uTime.value = g('t', 3);
  const T = new Vector3(g('x', 0), g('y', 0), g('z', 360)), yaw = g('yaw', 0) * Math.PI / 180, pitch = g('pitch', 56) * Math.PI / 180, fov = g('fov', 32), w = g('w', 520), c = E.cam;
  c.fov = fov; c.aspect = innerWidth / innerHeight; const d = w / (2 * Math.tan(fov * Math.PI / 360) * c.aspect);
  c.position.set(T.x + d * Math.cos(pitch) * Math.sin(yaw), T.y + d * Math.sin(pitch), T.z + d * Math.cos(pitch) * Math.cos(yaw)); c.lookAt(T); U.uHaze.value.set(d * g('h0', 0.95), g('h1', 700), L.mist * g('mist', 0.6), 1); c.near = Math.max(0.5, d * 0.02); c.far = 5200; c.updateProjectionMatrix(); c.updateMatrixWorld();
  if (!o.keep) E.castShadow(T, g('r', w * 0.75), g('soft', 0.045)); E.gl.info.reset(); E.fin.tilt.value = g('tilt', 0.6); E.draw();
  return JSON.stringify(E.info());
};
console.log(show()); window.ready = true;
