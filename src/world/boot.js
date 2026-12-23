// Starts the model and draws it, one frame for each step of the director's loop. It looks at the machine once to choose how
// much to draw, then keeps watch: if frames come late it lowers the sharpness a little, and gives it back when it can.
import { Vector3 } from 'three';
import { createEngine } from './engine.js';
import { U } from './materials.js';
import { buildModel, AT, topOf } from './model.js';
import { stage } from './stage.js';
import { sunAt, toVec, lightAt } from './sun.js';
import { FLOORS } from './places.js';

export function pickTier() {
  const q = new URLSearchParams(location.search).get('tier'); if (q) return q;
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  if (touch && /iPhone|iPad|Macintosh/.test(navigator.userAgent)) return 'mid';   // Safari hides how many cores there are; the chips are quick
  return touch || cores < 6 || mem < 4 ? (cores >= 6 && mem >= 4 ? 'mid' : 'low') : 'high';
}
const V = new Vector3(), T = new Vector3(), rad = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export async function boot(canvas) {
  const tier = pickTier(), E = createEngine(canvas, tier);
  let step = 0; const breathe = async () => { stage.tell({ progress: Math.min(0.96, ++step / 13) }); await new Promise(r => setTimeout(r)); };
  const M = await buildModel(E, { dense: tier === 'high' ? 1 : tier === 'mid' ? 0.62 : 0.45, breathe });
  const fit = () => E.size(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  let fitted = ''; const fit0 = fit, sized = () => { const k = `${canvas.clientWidth}x${canvas.clientHeight}`; if (k !== fitted) { fitted = k; fit0(); } };
  sized(); addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(sized, 90); });
  M.slide(0); E.survey({ x0: -760, z0: -1040, size: 1720 });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.engine = null; document.documentElement.dataset.world = 'off'; stage.tell({ state: 'none' }); });

  let open = 0, opening = false, wake = 0, ripple = [0, 0, 0], from = null, blend = 1, ask = null, px = 0, py = 0, slow = 0, count = 0, good = 0, tick = 0, shown = { bhk: 3 }, key = null, mine = 0, prev = null, planK = 0, veil = 0, held = null, close = 0, spot = null;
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
    // a flat or a room was picked: the camera comes up to it, and glides on from one to the next. On a tall screen it stands in the middle of
    // what the card leaves free (mid, from stage.js)
    { const A = stage.avail, S = stage.study, tow = A.near && A.flat && M.TWR[A.key] && M.TWR[A.key][A.flat.towerIndex], F = M.flats[S.bhk], rm = S.look && !S.plan && F && F.rooms.find(r => r.id === S.room), D = M.drawer.position; let to = null;
      if (tow && p.avail > 0.6) to = { x: tow[0], y: mix(topOf(tow[2]) / 2, M.status.cell(A.key, A.flat.towerIndex, A.flat.floor, A.flat.unit).y, stage.tall ? 1 : 0.62), z: tow[1], w: Math.log(stage.tall ? 41 : 66), pitch: pose.pitch, sy: p.mid };
      else if (rm && p.study > 0.6) { const b = F.box(rm), size = Math.max(b.w, b.d * 1.25); to = { x: D.x + b.x, y: D.y + 0.5, z: D.z + b.z, w: Math.log(stage.tall ? clamp(size * 1.6, 5.6, 9.4) : clamp(size * 2.9, 9.6, 16)), pitch: 54, sy: p.mid }; }
      const go = k => (stage.calm ? 1 : 1 - Math.exp(-dt / k)); close += ((to ? 1 : 0) - close) * go(0.42);
      if (to) { if (!spot || close < 0.03) spot = to; else for (const k in to) spot[k] += (to[k] - spot[k]) * go(0.36); }
      if (close > 0.002 && spot) for (const k in spot) pose[k] = k === 'w' ? Math.exp(mix(Math.log(pose.w), spot.w, close)) : mix(pose[k], spot[k], close); }
    // the flat as an architect's plan: straight down, almost without perspective
    planK += ((p.study > 0.5 && stage.study.plan ? 1 : 0) - planK) * (1 - Math.exp(-dt / 0.28)); if (planK > 0.001) { pose.pitch = mix(pose.pitch, 89.4, planK); pose.yaw = mix(pose.yaw, 0, planK); pose.fov = mix(pose.fov, 14, planK); }
    prev = { ...pose };
    const L = lightAt(stage.now, pose.hour, stage.day);

    /* light */
    const s = sunAt(stage.now, pose.hour); const az = s.az, alt = Math.max(s.alt, 0.1), under = s.alt < -0.03;
    if (under) sunNow.set(-0.42, 0.66, 0.6).normalize(); else sunNow.set(...toVec({ alt, az }));
    const swap = clamp(Math.abs(s.alt + 0.03) / 0.03);     // sun and moon change places while neither is up
    U.uSun.value.copy(sunNow); U.uSunCol.value.set(...L.sun).multiplyScalar(swap); U.uSky.value.set(...L.sky); U.uSide.value.set(...L.side); U.uBounce.value.set(...L.bounce);
    U.uFog.value.set(...L.fog); U.uTop.value.set(...L.top); U.uGlow.value.set(...L.glow); U.uNight.value = L.night; { const k = clamp(1 - Math.abs(pose.hour - stage.day.rise + 0.3) / 0.62); U.uDawn.value = k * k * (3 - 2 * k); } U.uTime.value = stage.calm ? 3 : time % 3600;

    /* camera: a thing to look at, a bearing, a height, and how much of the model fits across the screen */
    px += (stage.pointer[0] - px) * (1 - Math.exp(-dt / 0.5)); py += (stage.pointer[1] - py) * (1 - Math.exp(-dt / 0.5));
    const [W, H] = E.size2, aspect = W / H, half = Math.tan((pose.fov * rad) / 2), d = Math.max(pose.w / (2 * half * aspect), stage.tall ? 0 : pose.w / 2.3 / (2 * half), pose.h / (2 * half));
    T.set(pose.x, pose.y, pose.z);
    // close to the O the camera flies straight through it: the pointer lets go of it, and what is right beside the lens is still drawn
    const gate = clamp(1 - (Math.hypot(T.x + d * Math.cos(pose.pitch * rad) * Math.sin(pose.yaw * rad) - AT.gate[0], T.y + d * Math.sin(pose.pitch * rad) - AT.gate[1], T.z + d * Math.cos(pose.pitch * rad) * Math.cos(pose.yaw * rad) - AT.gate[2]) - 16) / 64), sway = stage.calm ? 0 : 1 - gate * gate * (3 - 2 * gate);
    const yaw = (pose.yaw + px * 1.9 * sway) * rad, pitch = clamp(pose.pitch - py * 1.1 * sway, Math.min(2, pose.pitch), 89.4) * rad; cam.fov = pose.fov; cam.position.set(T.x + d * Math.cos(pitch) * Math.sin(yaw), T.y + d * Math.sin(pitch), T.z + d * Math.cos(pitch) * Math.cos(yaw)); cam.lookAt(T);
    cam.near = mix(Math.max(0.4, d * 0.03), 0.7, gate); cam.far = 5200; cam.setViewOffset(W, H, -pose.sx * W, -pose.sy * H, W, H); cam.updateMatrixWorld();
    U.uHaze.value.set(d * pose.near, pose.thick, L.mist * pose.mist, 1);

    /* the house that is the name: the line of light runs round its letters, then the rooms light up one after the other */
    const home = cam.position.z > AT.letters[1] && cam.position.y < 160; M.water.visible = cam.position.z > AT.pool[1] - 30; E.water.on = M.water.visible && home;
    if (opening && open > 0.34 && wake < 1) wake = Math.min(1, wake + dt / (stage.calm ? 0.01 : 3.4)); U.uHome.value.w = clamp(wake * 1.7); U.uHome.value.z = clamp((wake - 0.22) / 0.78) * (0.5 + 0.5 * L.night);
    if (home) { const [o, v] = api.ray((stage.pointer[0] * 0.5 + 0.5) * W, (stage.pointer[1] * 0.5 + 0.5) * H), t = (AT.letters[1] - o[2]) / v[2], on = stage.opened && time * 1000 - stage.seen < 2600 && t > 0 ? 1 : 0, h = U.uHand.value; h.z = FLOORS > 8 ? 15 : 9;
      // with nobody pointing, the light goes along the name by itself, from the T to the S, and starts again
      const u = (time * 0.075) % 1, idle = !on && wake >= 1 && !stage.calm, go = 1 - Math.exp(-dt / (on ? 0.09 : 0.5)), to = on ? [o[0] + v[0] * t, o[1] + v[1] * t] : [AT.letters[0] + (u * 1.24 - 0.62) * 117, AT.gate[1] * 2.05 + Math.sin(u * 19) * AT.gate[1] * 1.05];
      h.w += ((on ? 1 : idle ? 0.75 * clamp(Math.sin(u * Math.PI) * 4) : 0) - h.w) * (1 - Math.exp(-dt / 0.3)); if (on || idle) { if (idle && h.w < 0.02) { h.x = to[0]; h.y = to[1]; } h.x += (to[0] - h.x) * go; h.y += (to[1] - h.y) * go; }
      // where the pointer crosses the pool, rings run out over the water
      const k = v[1] < -0.01 ? -o[1] / v[1] : 0, x = o[0] + v[0] * k, z = o[2] + v[2] * k; if (on && k > 0 && z > AT.pool[1] + 1 && Math.hypot(x - ripple[0], z - ripple[1]) > 5) { M.wet.uRing.value[ripple[2]++ % 4].set(x, z, U.uTime.value, 1); ripple[0] = x; ripple[1] = z; } }

    /* what moves in the model */
    M.own.uBuild.value = p.build; M.ink.uShow.value = p.lines * (1 - 0.35 * L.night); M.ink.uRise.value = p.rise; M.ink.uInk.value.set(...(L.ink > 0.5 ? [1, 0.82, 0.5] : [0.06, 0.14, 0.11])); M.fly.uKites.value = p.kites; M.fly.uKAt.value.set(...(home ? [AT.letters[0], FLOORS > 8 ? 84 : 34, 262] : [-40, 60, -640])); M.flock.uFly.value = p.birds; M.birds.visible = p.birds > 0.02; M.kites.visible = p.kites > 0.02; M.draft.visible = p.lines > 0.01; M.toCome.visible = p.rest > 0.01; { const b = p.build, up = clamp((b - 0.015) / 0.06), off = clamp((b - 0.8) / 0.07), y = -72 * (1 - up * up * (3 - 2 * up)) - 72 * off * off * (3 - 2 * off); M.lift.visible = y > -70; M.lift.position.y = y; } M.inkB.uShow.value = p.rest * 0.8; M.inkB.uInk.value.copy(M.ink.uInk.value);
    M.drawer.visible = M.flatCast.visible = p.out > 0.001 || p.near < 0.9; M.slide(p.out); if (!stage.calm) M.tick(time, dt, home);
    M.way.uWay.value = p.way; M.way.uFromP.value = stage.way.from; M.way.uPick.value = stage.way.pick; M.way.uGrow.value += ((p.way > 0.3 ? 1 : 0) - M.way.uGrow.value) * (1 - Math.exp(-dt / 0.6));
    if (stage.study.bhk !== shown.bhk) { shown.bhk = stage.study.bhk; M.makeFlat(shown.bhk); for (const k in M.flats) { const on = +k === shown.bhk; M.flats[k].group.visible = on; M.flats[k].twins.forEach(t => { t.visible = on; }); } }
    mine += ((stage.booked ? 1 : 0) - mine) * (1 - Math.exp(-dt / 0.35)); M.mine.visible = mine > 0.02; M.mine.scale.setScalar(0.6 + 0.4 * mine);

    M.status.set(p.avail, stage.avail.flat, stage.avail.index, stage.avail.bhk);
    const F = M.flats[stage.study.bhk], tint = stage.study.over || stage.study.room, room = p.study > 0.3 && F && tint && F.rooms.find(r => r.id === tint); M.mark.visible = !!room; if (room) { const b = F.box(room); M.mark.position.x = b.x; M.mark.position.z = b.z; M.mark.scale.set(b.w, b.d, 1); } if (F) F.swing.visible = planK > 0.6;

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
    skip() { opening = true; open = wake = 1; stage.opened = true; }, settled: () => open >= 1 && blend >= 1,
    // where a point of the model is on the screen, or null when it is behind the camera
    where([x, y, z]) { V.set(x, y, z).project(cam); return V.z > 1 ? null : [(V.x * 0.5 + 0.5) * E.size2[0], (-V.y * 0.5 + 0.5) * E.size2[1], V.z]; },
    label(f) { labels.add(f); return () => labels.delete(f); },
    // the line of sight through a point of the screen, for picking a flat or a room
    ray(cx, cy) { const [W, H] = E.size2; V.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize(); return [[cam.position.x, cam.position.y, cam.position.z], [V.x, V.y, V.z]]; },
    pick(cx, cy) { return M.status.pick(...api.ray(cx, cy)); },
    roomAt(cx, cy) { const [o, d] = api.ray(cx, cy), D = M.drawer.position, t = (D.y - o[1]) / d[1], F = M.flats[stage.study.bhk]; return F ? F.roomAt(o[0] + d[0] * t - D.x, o[2] + d[2] * t - D.z) : null; },
  };
  stage.engine = api; stage.tell({ state: 'live', progress: 1 });
  return api;
}
