// Starts the model and draws it, one frame for each step of the director's loop. It looks at the machine once to choose how
// much to draw, then keeps watch: if frames come late it lowers the sharpness a little, and gives it back when it can.
import { Vector3 } from 'three';
import { createEngine } from './engine.js';
import { U } from './materials.js';
import { buildModel, AT } from './model.js';
import { stage } from './stage.js';
import { sunAt, toVec, lightAt } from './sun.js';

export function pickTier() {
  const q = new URLSearchParams(location.search).get('tier'); if (q) return q;
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  if (touch && /iPhone|iPad|Macintosh/.test(navigator.userAgent)) return 'mid';   // Safari hides how many cores there are; the chips are quick
  return touch || cores < 6 || mem < 4 ? (cores >= 6 && mem >= 4 ? 'mid' : 'low') : 'high';
}
const V = new Vector3(), T = new Vector3(), rad = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export async function boot(canvas) {
  const tier = pickTier(), E = createEngine(canvas, tier), tall = innerWidth / innerHeight < 0.92;
  let step = 0; const breathe = async () => { stage.tell({ progress: Math.min(0.96, ++step / 13) }); await new Promise(r => setTimeout(r)); };
  const M = await buildModel(E, { dense: tier === 'high' ? 1 : tier === 'mid' ? 0.62 : 0.45, stretch: tall ? 1.5 : 1, breathe });
  const fit = () => E.size(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  let fitted = ''; const fit0 = fit, sized = () => { const k = `${canvas.clientWidth}x${canvas.clientHeight}`; if (k !== fitted) { fitted = k; fit0(); } };
  sized(); addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(sized, 90); });
  M.slide(0); E.survey({ x0: -760, z0: -1040, size: 1720 + (tall ? 130 : 0) });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.engine = null; document.documentElement.dataset.world = 'off'; stage.tell({ state: 'none' }); });

  let open = 0, opening = false, from = null, blend = 1, ask = null, px = 0, py = 0, hx = 0, hy = 0, slow = 0, count = 0, good = 0, tick = 0, shown = { bhk: 3 }, key = null, mine = 0, prev = null, planK = 0, veil = 0, held = null;
  const now2 = {}; const labels = new Set(), cam = E.cam, sunNow = new Vector3(), old = new Vector3(9, 9, 9), focus = new Vector3(), focusOld = new Vector3(), pose = {};
  const ALSO = ['build', 'out', 'lines', 'rise', 'kites', 'birds', 'way', 'rest', 'cloud'], LOOK = ['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h', 'fov', 'sx', 'sy', 'tilt', 'near', 'thick', 'mist'];

  function frame(p, hour, dt, time) {
    // less motion: no flight. The picture fades, and the next view is simply there
    if (stage.calm) { const k = `${stage.key}|${p.x.toFixed(1)}|${p.z.toFixed(1)}|${p.yaw.toFixed(1)}|${p.w.toFixed(1)}`; if (held && k !== held.k) { veil = Math.min(1, veil + dt / 0.2); if (veil < 1) { p = held.p; hour = held.hour; } else held = { k, p, hour }; } else { if (!held) held = { k, p, hour }; else { held.p = p; held.hour = hour; } veil = Math.max(0, veil - dt / 0.35); } }
    // a new page: glide from where the camera is to where the new page wants it
    if (stage.key !== key) { if (key !== null && prev) { from = { ...prev, also: { ...now2 } }; blend = 0; } key = stage.key; }
    if (blend < 1 && !stage.calm) { const e = ease(Math.min(1, blend + dt / 1.9)); p = { ...p }; for (const k of ALSO) if (from.also[k] !== undefined) p[k] = mix(from.also[k], p[k], e); }
    for (const k of ALSO) now2[k] = p[k];
    for (const k of LOOK) pose[k] = p[k]; pose.hour = hour;
    if (blend < 1) { blend = Math.min(1, blend + dt / (stage.calm ? 0.01 : 1.9)); const e = ease(blend); for (const k of LOOK) pose[k] = k === 'w' ? Math.exp(mix(Math.log(from.w), Math.log(p.w), e) + Math.sin(e * Math.PI) * 0.35) : mix(from[k], p[k], e); let dh = hour - from.hour; pose.hour = from.hour + dh * e; }
    // the opening: straight above the muggu on the plaza, before dawn, then up and back until the name stands below
    if (opening) open = Math.min(1, open + dt / (stage.calm ? 0.01 : scrollY > 40 ? 1.1 : 4.4));
    if (open < 1) {
      const e = ease(open), size = stage.mugguPx || 400, W0 = (40 / size) * E.size2[0], a = { x: AT.plaza[0], y: 0, z: AT.plaza[1], yaw: 0, pitch: 89.4, w: W0, h: 0, fov: p.fov, sx: 0, sy: -(stage.mugguY || 0), tilt: 0, near: 0.95, thick: 900, mist: 0.2 };
      for (const k of LOOK) pose[k] = k === 'w' ? Math.exp(mix(Math.log(a.w), Math.log(pose.w), clamp(e * 1.02))) : mix(a[k], pose[k], k === 'pitch' ? ease(clamp((open - 0.12) / 0.88)) : e);
      pose.yaw -= Math.sin(e * Math.PI) * 21;
      pose.hour = mix(stage.day.rise - 0.62, pose.hour, clamp((open - 0.1) / 0.9) ** 1.25);
    }
    if (p.orbit > 0.01) { stage.spun += (stage.spin - stage.spun) * (1 - Math.exp(-dt / 0.16)); pose.yaw += stage.spun * p.orbit; }
    // the flat as an architect's plan: straight down, almost without perspective
    planK += ((p.study > 0.5 && stage.study.plan ? 1 : 0) - planK) * (1 - Math.exp(-dt / 0.28)); if (planK > 0.001) { pose.pitch = mix(pose.pitch, 89.4, planK); pose.yaw = mix(pose.yaw, 0, planK); pose.fov = mix(pose.fov, 14, planK); }
    prev = { ...pose };
    const L = lightAt(stage.now, pose.hour, stage.day), away = performance.now() - stage.seen > 5000 || stage.calm;

    /* light */
    const s = sunAt(p.study > 0.5 && stage.study.date ? stage.study.date : stage.now, pose.hour); let az = s.az, alt = Math.max(s.alt, 0.1); const hand = p.hand * clamp(open * 3 - 2);
    hx += ((away ? Math.sin(time * 0.21) * 0.5 : stage.pointer[0]) - hx) * (1 - Math.exp(-dt / 0.45)); hy += ((away ? Math.sin(time * 0.13) * 0.4 : stage.pointer[1]) - hy) * (1 - Math.exp(-dt / 0.45));
    if (hand > 0.001) { az = mix(az, (168 - hx * 74) * rad, hand); alt = mix(alt, (33 - hy * 15) * rad, hand); }
    const under = s.alt < -0.03 && hand < 0.5; if (under) sunNow.set(-0.42, 0.66, 0.6).normalize(); else sunNow.set(...toVec({ alt, az }));
    const swap = clamp(Math.abs(s.alt + 0.03) / 0.03) * (1 - hand) + hand;     // sun and moon change places while neither is up
    U.uSun.value.copy(sunNow); U.uSunCol.value.set(...L.sun).multiplyScalar(swap); U.uSky.value.set(...L.sky); U.uSide.value.set(...L.side); U.uBounce.value.set(...L.bounce);
    U.uFog.value.set(...L.fog); U.uTop.value.set(...L.top); U.uGlow.value.set(...L.glow); U.uNight.value = L.night; U.uTime.value = stage.calm ? 3 : time % 3600;

    /* camera: a thing to look at, a bearing, a height, and how much of the model fits across the screen */
    px += (stage.pointer[0] - px) * (1 - Math.exp(-dt / 0.5)); py += (stage.pointer[1] - py) * (1 - Math.exp(-dt / 0.5));
    const [W, H] = E.size2, aspect = W / H, sway = stage.calm ? 0 : 1, yaw = (pose.yaw + px * 1.9 * sway) * rad, pitch = clamp(pose.pitch - py * 1.1 * sway, 2, 89.4) * rad, half = Math.tan((pose.fov * rad) / 2), d = Math.max(pose.w / (2 * half * aspect), stage.tall ? 0 : pose.w / 2.3 / (2 * half), pose.h / (2 * half));
    T.set(pose.x, pose.y, pose.z); cam.fov = pose.fov; cam.position.set(T.x + d * Math.cos(pitch) * Math.sin(yaw), T.y + d * Math.sin(pitch), T.z + d * Math.cos(pitch) * Math.cos(yaw)); cam.lookAt(T);
    cam.near = Math.max(0.4, d * 0.03); cam.far = 5200; cam.setViewOffset(W, H, -pose.sx * W, -pose.sy * H, W, H); cam.updateMatrixWorld();
    U.uHaze.value.set(d * pose.near, pose.thick, L.mist * pose.mist, 1);

    /* what moves in the model */
    M.own.uBuild.value = p.build; M.ink.uShow.value = p.lines * (1 - 0.35 * L.night); M.ink.uRise.value = p.rise; M.ink.uInk.value.set(...(L.ink > 0.5 ? [1, 0.82, 0.5] : [0.06, 0.14, 0.11])); M.fly.uKites.value = p.kites; M.flock.uFly.value = p.birds; M.birds.visible = p.birds > 0.02; M.kites.visible = p.kites > 0.02; M.draft.visible = p.lines > 0.01; M.toCome.visible = p.rest > 0.01; { const b = p.build, up = clamp((b - 0.015) / 0.06), off = clamp((b - 0.8) / 0.07), y = -72 * (1 - up * up * (3 - 2 * up)) - 72 * off * off * (3 - 2 * off); M.lift.visible = y > -70; M.lift.position.y = y; } M.inkB.uShow.value = p.rest * 0.8; M.inkB.uInk.value.copy(M.ink.uInk.value);
    M.drawer.visible = M.flatCast.visible = p.out > 0.001 || p.near < 0.9; M.slide(p.out); if (!stage.calm) M.tick(time, dt);
    M.way.uWay.value = p.way; M.way.uFromP.value = stage.way.from; M.way.uPick.value = stage.way.pick; M.way.uGrow.value += ((p.way > 0.3 ? 1 : 0) - M.way.uGrow.value) * (1 - Math.exp(-dt / 0.6));
    if (stage.study.bhk !== shown.bhk) { shown.bhk = stage.study.bhk; M.makeFlat(shown.bhk); for (const k in M.flats) { const on = +k === shown.bhk; M.flats[k].group.visible = on; M.flats[k].twins.forEach(t => { t.visible = on; }); } }
    mine += ((stage.booked ? 1 : 0) - mine) * (1 - Math.exp(-dt / 0.35)); M.mine.visible = mine > 0.02; M.mine.scale.setScalar(0.6 + 0.4 * mine);

    M.status.set(p.avail, stage.avail.flat, stage.avail.index, stage.avail.bhk);
    const F = M.flats[stage.study.bhk], room = p.study > 0.3 && F && stage.study.room && F.rooms.find(r => r.id === stage.study.room); M.mark.visible = !!room; if (room) { const b = F.box(room); M.mark.position.x = b.x; M.mark.position.z = b.z; M.mark.scale.set(b.w, b.d, 1); } if (F) F.swing.visible = planK > 0.6;

    /* shadows: drawn again only when the sun, the view or the building has moved; every third frame for traffic. With the
       whole town in view a shadow has to move about a metre before anyone could see it, so they are drawn far less often */
    const study = p.study > 0.5; for (const c of E.casters.children) c.visible = study ? c === M.flatCast : c === M.flatCast ? M.flatCast.visible : c.userData.off !== true;
    const R = study ? 11.5 : p.r; focus.copy(T); if (study) focus.y += 0.6; if (R > 500) U.uFew.value.set(5, 8); else U.uFew.value.set(64, 64);
    if (open < 1) E.castShadow(focus, Math.max(60, pose.w * (stage.tall ? 0.95 : 0.62)));
    else if (sunNow.distanceTo(old) > (R > 500 ? 0.006 : 1e-4) || focus.distanceTo(focusOld) > (R > 500 ? 2 : 0.01) || R !== frame.r || tick % (R > 500 ? 30 : 3) === 0 || frame.b !== p.build || frame.o !== p.out) { frame.r = R; E.castShadow(focus, R, study ? 0.012 : 0.045); old.copy(sunNow); focusOld.copy(focus); frame.b = p.build; frame.o = p.out; }
    tick++;
    E.fin.veil.value = stage.calm ? veil : 0; E.fin.veilC.value.set(...L.fog); U.uCloud.value = p.cloud * (1 - L.night) * (study ? 0 : 1);
    E.fin.tilt.value = pose.tilt * (stage.tall ? 0.5 : 1); E.fin.focus.value = 0.5 + pose.sy; E.fin.bloom.value = 0.9 + 0.5 * L.night;
    E.draw();
    for (const f of labels) f();

    /* keep watch on the frame rate */
    if (open >= 1 && blend >= 1 && document.visibilityState === 'visible' && !stage.resting) { slow += dt; if (++count === 45) { const ms = (slow / 45) * 1000; if (ms > 21 && E.scale > E.least) { E.scale = Math.max(E.least, E.scale - (ms > 32 ? 0.24 : 0.12)); good = 0; } else if (ms < 17.4 && E.scale < 1 && ++good > 8) { E.scale = Math.min(1, E.scale + 0.06); good = 0; } slow = count = 0; } }
    return pose.hour;
  }
  const api = {
    frame, E, M, U,
    open() { opening = true; stage.opened = true; },
    skip() { opening = true; open = 1; stage.opened = true; }, settled: () => open >= 1 && blend >= 1,
    // where a point of the model is on the screen, or null when it is behind the camera
    where([x, y, z]) { V.set(x, y, z).project(cam); return V.z > 1 ? null : [(V.x * 0.5 + 0.5) * E.size2[0], (-V.y * 0.5 + 0.5) * E.size2[1], V.z]; },
    label(f) { labels.add(f); return () => labels.delete(f); },
    sunIn(hour, date = stage.now) { const s = sunAt(date, hour), v = toVec(s); return M.flats[shown.bhk] ? M.flats[stage.study.bhk]?.sunIn([v[0], v[1], v[2]]) : []; },
    // the line of sight through a point of the screen, for picking a flat or a room
    ray(cx, cy) { const [W, H] = E.size2; V.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize(); return [[cam.position.x, cam.position.y, cam.position.z], [V.x, V.y, V.z]]; },
    pick(cx, cy) { return M.status.pick(...api.ray(cx, cy)); },
    roomAt(cx, cy) { const [o, d] = api.ray(cx, cy), D = M.drawer.position, t = (D.y - o[1]) / d[1], F = M.flats[stage.study.bhk]; return F ? F.roomAt(o[0] + d[0] * t - D.x, o[2] + d[2] * t - D.z) : null; },
  };
  stage.engine = api; stage.tell({ state: 'live', progress: 1 });
  return api;
}
