// Starts the model and draws it, one frame for each step of the director's loop. It looks at the machine once to choose how
// much to draw, then keeps watch: if frames come late it lowers the sharpness a little, and gives it back when it can.
import { Vector3 } from 'three';
import { createEngine } from './engine.js';
import { U } from './materials.js';
import { buildModel } from './model.js';
import { stage } from './stage.js';
import { sunAt, toVec, lightAt } from './sun.js';
import { AREA, AT, FLOORS, DENSE } from './places.js';
import { topOf } from './towers.js';
import workshop from './parts.worker.js?worker&url';

const V = new Vector3(), T = new Vector3(), rad = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// where somebody stands to choose a finish: the part, the point looked at (plan feet, and how high), from which side, how much fits across a wide
// and a tall screen (metres), and the planes this side of which walls and furniture sink out of the way
const CHOOSE = {
  2: { floor: { at: [22.6, 9.6, 1.4], yaw: -20, pitch: 37, w: [9.6, 5.8], x: [16.3, -1], y: [18.6, 1] }, counter: { at: [28.4, 23.4, 2.4], yaw: -142, pitch: 35, w: [6.2, 4], x: [22.39, -1], y: [19.3, -1] }, fittings: { at: [8.8, 13.4, 2.7], yaw: 24, pitch: 32, w: [4.9, 3], x: [11.7, 1], y: [15.7, 1] } },
  3: { floor: { at: [25, 10.4, 1.4], yaw: -20, pitch: 37, w: [10.8, 6.4], x: [17.3, -1], y: [20.7, 1] }, counter: { at: [33, 26, 2.4], yaw: -142, pitch: 35, w: [6.4, 4.1], x: [26.3, -1], y: [21.3, -1] }, fittings: { at: [9.7, 14.2, 2.7], yaw: -16, pitch: 32, w: [5.1, 3.1], x: [6.3, -1], y: [17.7, 1] } },
};
// how long the camera takes from the muggu on the ground to the first view, in seconds; and how long it holds still before that, while the loader fades (opening.js)
const RISE = 2.4, LIE = 0.38;
const PARTS = ['floor', 'counter', 'fittings'], LASTS = [2.4, 1, 0.5], turned = v => ((v % 360) + 540) % 360 - 180;

// the numbers the model is made of (parts.js): from the thread that is already working on them, or worked out here in small steps
function numbers(door) {
  return (door.parts || door.work(workshop, import.meta.env.DEV ? 'module' : 'classic')).catch(async e => {
    console.warn('[tamala] no thread for the model:', e.message); let n = 0;
    return (await import('./parts.js')).buildParts({ dense: DENSE[door.tier], step: async () => { door.at(0.4 * (++n / 13)); await new Promise(r => setTimeout(r)); } });
  });
}
// what Amaravati Road still lacks, for the page that sells its flats: worked out the same way, but only when that page asks for it
function complete(door) {
  return door.work(workshop, import.meta.env.DEV ? 'module' : 'classic', 'complete').catch(async e => { console.warn('[tamala] no thread for the towers:', e.message); return (await import('./parts.js')).complete(); });
}
// told: called as soon as the graphics chip has its first work, which it does while the page builds itself
export async function boot(canvas, gl, told) {
  const door = window.doorstep, tier = door.tier, E = createEngine(canvas, gl, tier), asked = new URLSearchParams(location.search).has('tier');   // asked: the pictures are taken at full sharpness, however long a frame takes
  const fit = () => E.size(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  let fitted = ''; const fit0 = fit, sized = () => { const k = `${canvas.clientWidth}x${canvas.clientHeight}`; if (k !== fitted) { fitted = k; fit0(); } };
  sized(); addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(sized, 90); });
  const M = await buildModel(E, numbers(door), { dense: DENSE[tier], asked: told }); door.at(0.5);
  await E.survey(AREA, M.lamps, t => door.at(0.5 + 0.15 * t)); M.slide(0);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.engine = null; document.documentElement.dataset.world = 'off'; stage.tell({ state: 'none', risen: true }); });

  let open = 0, opening = false, wake = 0, ripple = [0, 0, 0], from = null, blend = 1, ask = null, px = 0, py = 0, slow = 0, count = 0, good = 0, tick = 0, shown = { bhk: 3 }, key = null, mine = 0, prev = null, planK = 0, veil = 0, held = null, close = 0, spot = null, dress = 0, dressYaw = 0, cutK = 0, cutAt = null, left = true, still = 0, idle = 0, wasY = 0, lie = 0, then = 0, whole = 0, goal = 0;
  const now2 = {}; const labels = new Set(), cam = E.cam, sunNow = new Vector3(), old = new Vector3(9, 9, 9), focus = new Vector3(), focusOld = new Vector3(), pose = {};
  const ALSO = ['build', 'out', 'lines', 'rise', 'kites', 'birds', 'way', 'rest', 'cloud'], LOOK = ['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h', 'fov', 'sx', 'sy', 'tilt', 'near', 'thick', 'mist'];

  function frame(p, hour, dt, time) {
    // less motion: no flight. The picture fades, and the next view is simply there
    if (stage.calm) { const k = `${stage.key}|${p.x.toFixed(1)}|${p.z.toFixed(1)}|${p.yaw.toFixed(1)}|${p.w.toFixed(1)}`; if (held && k !== held.k) { veil = Math.min(1, veil + dt / 0.2); if (veil < 1) { p = held.p; hour = held.hour; } else held = { k, p, hour }; } else { if (!held) held = { k, p, hour }; else { held.p = p; held.hour = hour; } veil = Math.max(0, veil - dt / 0.35); } }
    // a new page: glide from where the camera is to where the new page wants it
    if (stage.key !== key) { if (key !== null && prev) { from = { ...prev, also: { ...now2 }, whole }; blend = 0; } key = stage.key; }
    if (blend < 1 && !stage.calm) { const e = ease(Math.min(1, blend + dt / 1.9)); p = { ...p }; for (const k of ALSO) if (from.also[k] !== undefined) p[k] = mix(from.also[k], p[k], e); }
    for (const k of ALSO) now2[k] = p[k];
    for (const k of LOOK) pose[k] = p[k]; pose.hour = hour;
    if (blend < 1) { blend = Math.min(1, blend + dt / (stage.calm ? 0.01 : 1.9)); const e = ease(blend); for (const k of LOOK) pose[k] = k === 'w' ? Math.exp(mix(Math.log(from.w), Math.log(p.w), e) + Math.sin(e * Math.PI) * 0.35) : mix(from[k], p[k], e); let dh = hour - from.hour; pose.hour = from.hour + dh * e; }
    // the opening: straight above the muggu on the plaza, before dawn, then up and back until the name stands below. The loader's drawing lies on this very
    // muggu, line for line and in the same colour. While it fades nothing may move, or two would be seen; the lines take on the light of the place on the way up
    // It goes by the real clock (dt stops at a twentieth of a second): on a machine that draws few pictures it is less smooth, but not longer, and the words are not later
    const beat = then ? Math.min(0.14, time - then) : 0; then = time;
    if (opening && (lie += beat) > (stage.calm || scrollY > 40 ? 0 : LIE)) open = Math.min(1, open + beat / (stage.calm ? 0.01 : scrollY > 40 ? 0.9 : RISE));
    { const t = clamp((open - 0.05) / 0.5); U.uMugguAt.value.w = 1 - t * t * (3 - 2 * t); }
    if (!stage.risen && open > (stage.tall ? 0.56 : 0.72)) stage.tell({ risen: true });   // the muggu has left the place where the words stand
    if (open < 1) {
      const e = ease(open), size = stage.mugguPx || 400, W0 = (40 / size) * E.size2[0], a = { x: AT.plaza[0], y: 0, z: AT.plaza[1], yaw: 0, pitch: 89.9, w: W0, h: 0, fov: p.fov, sx: 0, sy: -(stage.mugguY || 0), tilt: 0, near: 0.95, thick: 900, mist: 0.2 };
      const far = clamp((Math.hypot(pose.x - a.x, pose.z - a.z) - 120) / 500);   // a project stands a way off: the camera climbs on its way there, clear of the roofs
      for (const k of LOOK) pose[k] = k === 'w' ? Math.exp(mix(Math.log(a.w), Math.log(pose.w), clamp(e * 1.02)) + Math.sin(e * Math.PI) * far) : mix(a[k], pose[k], k === 'pitch' ? ease(clamp((open - 0.12) / 0.88)) : e);
      pose.yaw -= Math.sin(e * Math.PI) * 21;
      pose.hour = mix(stage.day.rise - 0.62, pose.hour, clamp((open - 0.1) / 0.9) ** 1.25);
    }
    if (p.orbit > 0.01) { stage.spun += (stage.spin - stage.spun) * (1 - Math.exp(-dt / 0.16)); pose.yaw += stage.spun * p.orbit; }
    // a flat or a room was picked: the camera comes up to it, and glides on from one to the next. On a tall screen it stands in the middle of
    // what the card leaves free (mid, from stage.js)
    { const A = stage.avail, S = stage.study, tow = A.near && A.flat && M.TWR[A.key] && M.TWR[A.key][A.flat.towerIndex], F = M.flats[S.bhk], fin = p.fin > 0.5 && F ? CHOOSE[S.bhk][stage.finish.part || 'floor'] : null, rm = !fin && S.look && !S.plan && F && F.rooms.find(r => r.id === S.room), D = M.drawer.position; let to = null;
      if (tow && p.avail > 0.6) to = { x: tow[0], y: mix(topOf(tow[2]) / 2, M.status.cell(A.key, A.flat.towerIndex, A.flat.floor, A.flat.unit).y, stage.tall ? 1 : 0.62), z: tow[1], w: Math.log(stage.tall ? 41 : 66), pitch: pose.pitch, sy: p.mid };
      else if (fin) { const [x, z] = F.at(...fin.at); to = { x: D.x + x, y: D.y + fin.at[2] * 0.3048, z: D.z + z, w: Math.log(fin.w[stage.tall ? 1 : 0]), pitch: fin.pitch, sy: p.mid }; }
      else if (rm && p.study > 0.6) { const b = F.box(rm), size = Math.max(b.w, b.d * 1.25); to = { x: D.x + b.x, y: D.y + 0.5, z: D.z + b.z, w: Math.log(stage.tall ? clamp(size * 1.6, 5.6, 9.4) : clamp(size * 2.9, 9.6, 16)), pitch: 54, sy: p.mid }; }
      const go = k => (stage.calm ? 1 : 1 - Math.exp(-dt / k)); close += ((to ? 1 : 0) - close) * go(0.42);
      if (to) { if (!spot || close < 0.03) spot = to; else for (const k in to) spot[k] += (to[k] - spot[k]) * go(0.36); }
      if (close > 0.002 && spot) for (const k in spot) pose[k] = k === 'w' ? Math.exp(mix(Math.log(pose.w), spot.w, close)) : mix(pose[k], spot[k], close);
      dress += ((fin ? 1 : 0) - dress) * go(0.5); if (fin) { if (dress < 0.05) dressYaw = fin.yaw; else dressYaw += turned(fin.yaw - dressYaw) * go(0.46); } if (dress > 0.002) pose.yaw += turned(dressYaw - pose.yaw) * dress;
      // the walls on this side come back up before others go down
      const same = fin && cutAt === fin; cutK += ((same && close > 0.6 ? 1 : 0) - cutK) * go(same ? 0.34 : 0.16); if (fin && !same && cutK < 0.04) { cutAt = fin; cutK = 0; }
      if (F && cutAt) { const [x] = F.at(cutAt.x[0], 0), [, z] = F.at(0, cutAt.y[0]); U.uCutX.value.set(D.x + x, cutAt.x[1]); U.uCutZ.value.set(D.z + z, cutAt.y[1]); }
      const c = cutK * cutK * (3 - 2 * cutK); U.uCutY.value = cutK < 0.004 ? 99 : D.y + mix(1.34, 0.03, c); if (!fin && cutK < 0.004) cutAt = null;
      if (F) { const on = !!cutAt && cutAt === CHOOSE[S.bhk].fittings && cutK > 0.02; F.tall.visible = on; if (on) F.tall.scale.y = mix(0.62, 1, c); if (p.study > 0.01) { const [x, z] = F.at(...CHOOSE[S.bhk].counter.at); U.uLay.value.set(...CHOOSE[S.bhk].floor.at.slice(0, 2), D.x + x, D.z + z); } }
      for (const [i, k] of PARTS.entries()) { const a = U.uFinA.value, b = U.uFinB.value, t = U.uFinK.value, v = stage.finish[k]; if (b.getComponent(i) !== v) { a.setComponent(i, b.getComponent(i)); b.setComponent(i, v); t.setComponent(i, 0); } t.setComponent(i, stage.calm ? 1 : Math.min(1, t.getComponent(i) + dt / LASTS[i])); } }
    // the flat as an architect's plan: straight down, almost without perspective
    planK += ((p.study > 0.5 && p.fin < 0.5 && stage.study.plan ? 1 : 0) - planK) * (1 - Math.exp(-dt / 0.28)); if (planK > 0.001) { pose.pitch = mix(pose.pitch, 89.4, planK); pose.yaw = mix(pose.yaw, 0, planK); pose.fov = mix(pose.fov, 14, planK); }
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
    const gate = clamp(1 - (Math.hypot(T.x + d * Math.cos(pose.pitch * rad) * Math.sin(pose.yaw * rad) - AT.gate[0], T.y + d * Math.sin(pose.pitch * rad) - AT.gate[1], T.z + d * Math.cos(pose.pitch * rad) * Math.cos(pose.yaw * rad) - AT.gate[2]) - 16) / 64), sway = stage.calm ? 0 : (1 - gate * gate * (3 - 2 * gate)) * ease(open);
    const yaw = (pose.yaw + px * 1.9 * sway) * rad, pitch = clamp(pose.pitch - py * 1.1 * sway, Math.min(2, pose.pitch), 89.9) * rad; cam.fov = pose.fov; cam.position.set(T.x + d * Math.cos(pitch) * Math.sin(yaw), T.y + d * Math.sin(pitch), T.z + d * Math.cos(pitch) * Math.cos(yaw)); cam.lookAt(T);
    cam.near = mix(Math.max(0.4, d * 0.03), 0.7, gate); cam.far = 5200; cam.setViewOffset(W, H, -pose.sx * W, -pose.sy * H, W, H); cam.updateMatrixWorld();
    U.uHaze.value.set(d * pose.near, pose.thick, L.mist * pose.mist, 1);
    // the colour at the top of the picture, for the bar that stands there
    { const e = Math.sin(Math.max(0, Math.atan((0.5 + pose.sy) * 2 * half) - pitch)), k = 1 - Math.exp(-e * 4.6), w = U.uDawn.value; stage.high = L.fog.map((v, i) => mix(mix(v, L.top[i], k), w > 0.5 ? L.page[i] : [0.2, 0.27, 0.44][i], w)); }

    /* the house that is the name: the line of light runs round its letters, then the rooms light up one after the other */
    const home = cam.position.z > AT.letters[1] && cam.position.y < 160; M.water.visible = cam.position.z > AT.pool[1] - 30 || open < 1; E.water.on = M.water.visible && home;   // on the way to a project the camera leaves the lake behind it, but it is still in the picture
    if (opening && open > 0.2 && wake < 1) wake = Math.min(1, wake + dt / (stage.calm ? 0.01 : 2.3)); U.uHome.value.w = clamp(wake * 1.7); U.uHome.value.z = clamp((wake - 0.22) / 0.78) * (0.5 + 0.5 * L.night);
    if (home) { const [o, v] = api.ray((stage.pointer[0] * 0.5 + 0.5) * W, (stage.pointer[1] * 0.5 + 0.5) * H), t = (AT.letters[1] - o[2]) / v[2], on = stage.opened && time * 1000 - stage.seen < 2600 && t > 0 ? 1 : 0, h = U.uHand.value; h.z = FLOORS > 8 ? 15 : 9;
      // with nobody pointing, the light goes along the name by itself, from the T to the S, and starts again
      const u = (time * 0.075) % 1, idle = !on && wake >= 1 && !stage.calm, go = 1 - Math.exp(-dt / (on ? 0.09 : 0.5)), to = on ? [o[0] + v[0] * t, o[1] + v[1] * t] : [AT.letters[0] + (u * 1.24 - 0.62) * 117, AT.gate[1] * 2.05 + Math.sin(u * 19) * AT.gate[1] * 1.05];
      h.w += ((on ? 1 : idle ? 0.75 * clamp(Math.sin(u * Math.PI) * 4) : 0) - h.w) * (1 - Math.exp(-dt / 0.3)); if (on || idle) { if (idle && h.w < 0.02) { h.x = to[0]; h.y = to[1]; } h.x += (to[0] - h.x) * go; h.y += (to[1] - h.y) * go; }
      // where the pointer crosses the pool, rings run out over the water
      const k = v[1] < -0.01 ? -o[1] / v[1] : 0, x = o[0] + v[0] * k, z = o[2] + v[2] * k; if (on && k > 0 && z > AT.pool[1] + 1 && Math.hypot(x - ripple[0], z - ripple[1]) > 5) { M.wet.uRing.value[ripple[2]++ % 4].set(x, z, U.uTime.value, 1); ripple[0] = x; ripple[1] = z; } }

    /* Amaravati Road finished, where its flats are chosen (done): it goes up as the camera comes down to it, never faster than one can watch.
       What changes behind a wall, or on the way to another page, is simply there */
    if (opening && !M.whole.asked && stage.key === 'amaravati-road') { M.whole.asked = true; complete(door).then(N => { M.whole.bring(N); left = true; }); }
    { const to = blend < 1 ? Math.max(from.whole, p.done) : p.done, cut = stage.calm || Math.abs(to - goal) > 0.9, k = M.whole.ready ? to : 0; goal = to; whole = cut ? k : whole + clamp(k - whole, -dt / 0.9, dt / 1.6); M.whole.set(whole); }

    /* what moves in the model */
    M.own.uBuild.value = p.build; M.ink.uShow.value = p.lines * (1 - 0.35 * L.night); M.ink.uRise.value = p.rise; M.ink.uInk.value.set(...(L.ink > 0.5 ? [1, 0.82, 0.5] : [0.06, 0.14, 0.11])); M.fly.uKites.value = p.kites; M.fly.uKAt.value.set(...(home ? [AT.letters[0], FLOORS > 8 ? 84 : 34, 262] : [-40, 60, -640])); M.flock.uFly.value = p.birds; M.birds.visible = p.birds > 0.02; M.kites.visible = p.kites > 0.02; M.draft.visible = p.lines > 0.01; const due = p.rest * M.whole.due(); M.toCome.visible = due > 0.01; { const b = p.build, up = clamp((b - 0.015) / 0.06), off = clamp((b - 0.8) / 0.07), y = -72 * (1 - up * up * (3 - 2 * up)) - 72 * off * off * (3 - 2 * off); M.lift.visible = y > -70; M.lift.position.y = y; } M.inkB.uShow.value = due * 0.8; M.inkB.uInk.value.copy(M.ink.uInk.value);
    M.drawer.visible = M.flatCast.visible = p.out > 0.001 || p.near < 0.9; if (M.drawer.visible && !M.flats[shown.bhk]) M.makeFlat(shown.bhk); M.slide(p.out); if (!stage.calm) M.tick(time, dt, home);
    M.way.uWay.value = p.way; M.way.uFromP.value = stage.way.from; M.way.uPick.value = stage.way.pick; M.way.uGrow.value += ((p.way > 0.3 ? 1 : 0) - M.way.uGrow.value) * (1 - Math.exp(-dt / 0.6));
    if (stage.study.bhk !== shown.bhk) { shown.bhk = stage.study.bhk; M.makeFlat(shown.bhk); for (const k in M.flats) { const on = +k === shown.bhk; M.flats[k].group.visible = on; M.flats[k].twins.forEach(t => { t.visible = on; }); } }
    mine += ((stage.booked ? 1 : 0) - mine) * (1 - Math.exp(-dt / 0.35)); M.mine.visible = mine > 0.02; M.mine.scale.setScalar(0.6 + 0.4 * mine);

    M.status.set(p.avail, stage.avail.flat, stage.avail.index, stage.calm ? 1 : dt); U.uQuiet.value = clamp((p.avail - 0.1) / 0.8);
    const F = M.flats[stage.study.bhk], tint = stage.study.over || stage.study.room, room = p.study > 0.3 && p.fin < 0.3 && F && tint && F.rooms.find(r => r.id === tint); M.mark.visible = !!room; if (room) { const b = F.box(room); M.mark.position.x = b.x; M.mark.position.z = b.z; M.mark.scale.set(b.w, b.d, 1); } if (F) F.swing.visible = planK > 0.6;

    /* shadows: drawn again only when the sun, the view or the building has moved; every third frame for traffic. With the
       whole town in view a shadow has to move about a metre before anyone could see it, so they are drawn far less often */
    const study = p.study > 0.5; for (const c of E.casters.children) c.visible = study ? c === M.flatCast : c === M.flatCast ? M.flatCast.visible : c.userData.off !== true;
    const R = study ? 11.5 : p.r; focus.copy(T); if (study) focus.y += 0.6; if (R > 500) U.uFew.value.set(5, 8); else U.uFew.value.set(64, 64);
    if (open < 1) E.castShadow(focus, Math.max(60, pose.w * (stage.tall ? 0.95 : 0.62)));
    else if (sunNow.distanceTo(old) > (R > 500 ? 0.006 : 1e-4) || focus.distanceTo(focusOld) > (R > 500 ? 2 : 0.01) || R !== frame.r || tick % (R > 500 ? 30 : 3) === 0 || frame.b !== p.build || frame.o !== p.out || frame.w !== whole) { frame.r = R; E.castShadow(focus, R, study ? 0.012 : 0.045); old.copy(sunNow); focusOld.copy(focus); frame.b = p.build; frame.o = p.out; frame.w = whole; }
    tick++;
    E.fin.veil.value = stage.calm ? veil : 0; E.fin.veilC.value.set(...L.fog); U.uCloud.value = p.cloud * (1 - L.night) * (study ? 0 : 1);
    E.fin.tilt.value = pose.tilt * (stage.tall ? 0.5 : 1); E.fin.focus.value = 0.5 + pose.sy; E.fin.bloom.value = 0.9 + 0.5 * L.night;
    E.draw();
    for (const f of labels) f();

    // what the first picture did without comes in while the camera rises. Once it has arrived, what is still to be made for further down the page
    // follows, one thing after the other: when the visitor is not scrolling, or if they never stop, now and then
    if (left && opening && (E.left() || (open >= 1 && blend >= 1))) { idle = scrollY === wasY ? idle + dt : 0; wasY = scrollY; if ((still += dt) > (E.left() ? 0.05 : p.done > 0 && !M.whole.ready ? 0.03 : idle > 0.25 ? 0.2 : 0.8)) { still = 0; left = M.more(); } }

    /* keep watch on the frame rate */
    if (!asked && open >= 1 && blend >= 1 && document.visibilityState === 'visible' && !stage.resting) { slow += dt; if (++count === 45) { const ms = (slow / 45) * 1000; if (ms > 21 && E.scale > E.least) { E.scale = Math.max(E.least, E.scale - (ms > 32 ? 0.24 : 0.12)); good = 0; } else if (ms < 17.4 && E.scale < 1 && ++good > 8) { E.scale = Math.min(1, E.scale + 0.06); good = 0; } slow = count = 0; } }
    return open < 1 ? hour : pose.hour;   // while it rises the page already wears the colours of where it will arrive
  }
  const api = {
    frame, E, M, U,
    open() { opening = true; stage.opened = true; then = 0; },
    skip() { opening = true; open = wake = 1; stage.opened = true; }, settled: () => open >= 1 && blend >= 1 && !left && M.whole.asked === M.whole.ready && whole === goal,
    // where a point of the model is on the screen, or null when it is behind the camera
    where([x, y, z]) { V.set(x, y, z).project(cam); return V.z > 1 ? null : [(V.x * 0.5 + 0.5) * E.size2[0], (-V.y * 0.5 + 0.5) * E.size2[1], V.z]; },
    label(f) { labels.add(f); return () => labels.delete(f); },
    // the line of sight through a point of the screen, for picking a flat or a room
    ray(cx, cy) { const [W, H] = E.size2; V.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize(); return [[cam.position.x, cam.position.y, cam.position.z], [V.x, V.y, V.z]]; },
    pick(cx, cy) { return M.status.pick(...api.ray(cx, cy)); },
    roomAt(cx, cy) { const [o, d] = api.ray(cx, cy), D = M.drawer.position, t = (D.y - o[1]) / d[1], F = M.flats[stage.study.bhk]; return F ? F.roomAt(o[0] + d[0] * t - D.x, o[2] + d[2] * t - D.z) : null; },
  };
  // behind the loader: everything once, then the very picture it will give way to
  await E.rehearse(t => door.at(0.65 + 0.3 * t)); for (let i = 0; i < 60 && !stage.view; i++) await new Promise(r => setTimeout(r, 25));   // the page says where the camera stands
  if (stage.view) { frame({ ...stage.view }, stage.view.hour, 0, performance.now() / 1000); await E.rest(); }
  stage.engine = api; stage.tell({ state: 'live' });
  return api;
}
