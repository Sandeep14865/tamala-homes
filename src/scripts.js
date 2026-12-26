// The camera's script for each page: where it looks from at each point of the scroll, and in what light.
// x, y, z what it looks at (metres; the name stands in the south, the projects in order up the road north), yaw the bearing
// it looks from, pitch how far above, w how many metres fit across the screen, sx and sy where the subject sits on the
// screen. hour is the light of the scene: r, n and s are sunrise, noon and sunset. p holds what a tall screen does differently; its fit stands
// the subject in the height the words leave free (stage.js), so there sy is worked out and w is only the closest it may be. A shot marked
// pass is only flown through: nobody who asked for less motion is left standing there. A shot marked cut comes after a wall of the page:
// the light and the place change behind it, unseen.
import { AT, FLOORS } from './world/places.js';

// the house that is the name has twice the floors on a tall screen; when that phone is then turned on its side, the camera stands back to hold it all
const [NX, NZ] = AT.letters, [GX, GY] = AT.gate, TWICE = FLOORS > 8, back = tall => (!tall && TWICE ? 1.9 : 1), D = Math.PI / 180;
// a shot told the other way round: where the camera is, and what it looks at. The same on every shape of screen, so it can pass through a
// gap. h alone says how far back that is; w is what then fits across, a little less, so that the way there from a shot told by w is even
const wide = () => Math.min(2.3, innerWidth / (document.querySelector('.world')?.clientHeight || innerHeight));
const from = ([cx, cy, cz], [x, y, z], fov) => { const d = Math.hypot(cx - x, cy - y, cz - z), h = 2 * d * Math.tan((fov * D) / 2); return { x, y, z, yaw: Math.atan2(cx - x, cz - z) / D, pitch: Math.asin((cy - y) / d) / D, w: h * wide() * 0.98, h, fov }; };
// how wide a lens a narrow screen needs for the three projects to stand side by side in it
const broad = () => Math.min(74, Math.max(50, (2 * Math.atan(0.29 / wide())) / D));
// the name at night, at the end of every page
const LAST = K => [
  { beat: 'foot', from: 'enter', t: 0.62, x: NX, y: 14 * K, z: NZ, yaw: -9, pitch: 4, w: 190, h: 112 * K, sx: 0, sy: 0.12, hour: 's3', r: 105, tilt: 0.1, near: 0.95, thick: 900, p: { fov: 56, y: 30, w: 134, pitch: 4, yaw: -9, sy: 0.12 } },
  { beat: 'foot', from: 'enter', t: 1, yaw: 0, pitch: 2.4, w: 170, h: 104 * K, sy: 0.07, p: { w: 128, yaw: 0, sy: 0.1 } },
];

// the whole town at dusk, with the ways through it: on the home page and on every project's
const TOWN = [
  { beat: 'town', t: 0.14, x: 30, y: 0, z: -214, yaw: 6, pitch: 47, w: 1290, h: 806, fov: 32, sx: 0.17, sy: 0.09, kites: 0, way: 0, hour: 's0.2', r: 640, tilt: 0.55, thick: 900, near: 0.9, p: { w: 840, h: 0, sx: 0, pitch: 58, x: 24, z: -190, fit: ['.town__card', 0.81, -0.105] } },
  { beat: 'town', t: 0.3, yaw: 4, pitch: 52, way: 1, hour: 's0.62' },
  { beat: 'town', t: 0.94, yaw: -4, pitch: 54, hour: 's0.95' },
];

export const home = tall => {
  const K = back(tall), F = tall ? [56, 56, 56, 56, 56, broad(), broad()] : [36, 42, 46, 42, 34, 36, 36], up = TWICE ? 1.9 : 1;
  return [
    { beat: 'hero', t: 0, x: NX, y: 14 * K, z: NZ, yaw: 0, pitch: 2.4, w: 150, h: 105 * K, sy: 0, hour: 'r-0.3', r: 105, tilt: 0.1, mist: 0.35, near: 0.9, thick: 900, birds: 1, kites: 1, p: { fov: 56, y: 30, w: 128, h: (128 / wide()) * 0.98, pitch: 2.4, sy: -0.055 } },
    // over the pool and the muggu, through the O, and out over the town in the morning
    { beat: 'hero', t: 1, ...from([GX + 13, 15 * up, tall ? 478 : 446], [GX + 4, GY, 306], F[0]), sy: 0, r: 110 },
    { beat: 'dive', from: 'enter', t: 0.2, ...from([GX + 1, TWICE ? 17 : 8.4, 382], [GX, GY, 268], F[1]), hour: 'r-0.28', r: 120 },
    { beat: 'dive', t: 0, pass: 1, ...from([GX, GY - 0.5, 339], [GX, GY - 0.8, 226], F[2]), hour: 'r-0.2', kites: 0 },
    { beat: 'dive', t: 0.12, pass: 1, ...from([GX, GY + 0.2, 316], [GX, GY - 1.5, 204], F[3]), hour: 'r1.9', mist: 0.6 },
    { beat: 'dive', t: 0.3, pass: 1, ...from([GX - 4, GY + 14, 289], [20, 10, 130], F[4]), sy: 0.16, hour: 'r2.75', r: 150, tilt: 0.7, thick: 900, near: 1.1, mist: 0.4 },
    // up until the three projects stand in one picture, the nearest at the right, the furthest in the middle, with the sky above them for the words
    { beat: 'dive', t: 0.56, ...(tall ? from([-22, 104, 268], [22, 12, -120], F[5]) : from([-52, 82, 262], [28, 14, -120], F[5])), sy: tall ? 0.16 : 0.2, hour: 'r2.95', thick: 1700, near: 1.2, r: 420, tilt: 0.3, mist: 0.12 },
    { beat: 'dive', t: 0.93, ...(tall ? from([-26, 98, 242], [31, 12, -140], F[6]) : from([-66, 76, 226], [24, 14, -140], F[6])), sy: tall ? 0.16 : 0.2, hour: 'r3.1', birds: 0 },
    { beat: 'p0', t: 0.12, x: 62, y: 15, z: 34, yaw: -37, pitch: 13, w: 112, h: 0, fov: 32, sx: 0.17, sy: 0.01, beside: [0.157, 0.157], hour: 'r3.4', r: 90, tilt: 0.7, thick: 620, near: 1, p: { w: 62, sx: 0, pitch: 15, fit: ['.side', 0.72, 0.035] } },
    { beat: 'p0', t: 0.88, yaw: -17, pitch: 16, w: 118, hour: 'r4', p: { w: 66 } },
    { beat: 'p1', t: 0.14, rest: 1, x: 66, y: 21, z: -334, yaw: -42, pitch: 11, w: 168, sx: 0.17, beside: [0.23, 0.2], hour: 'r4.5', r: 120, p: { w: 104, sx: 0, pitch: 14, fit: ['.side', 0.62, 0.025] } },
    { beat: 'p1', t: 0.88, yaw: -18, pitch: 15, w: 176, beside: [0.225, 0.232], hour: 'n-1', p: { w: 108 } },
    { beat: 'p2', t: 0.14, rest: 0, x: -16, y: 20, z: -706, yaw: -27, pitch: 12, w: 214, sx: 0.2, beside: [0.345, 0.257], hour: 'n-0.5', build: 0, lines: 1, rise: 0, r: 150, p: { w: 138, sx: 0, pitch: 16, fit: ['.side', 0.5, -0.03] } },
    { beat: 'p2', t: 0.9, yaw: -11, pitch: 14, w: 208, beside: [0.33, 0.303], hour: 'n0.1', p: { w: 134 } },
    // the towers stand in the middle, between the words above them and the board below, and the camera goes round them as they rise
    { beat: 'build', t: 0.05, x: -16, y: 20, z: -712, yaw: -20, pitch: 12, w: 190, sx: 0, build: 0.015, hour: 'n0.3', fit: ['.stages', 0.375, -0.077, '.skytext h2'], p: { w: 134, pitch: 14, fit: ['.stages', 0.53, -0.11, '.skytext h2'] } },
    { beat: 'build', t: 0.28, yaw: -10, build: 0.1, rise: 5, hour: 'n0.8' },
    { beat: 'build', t: 0.52, yaw: 5, pitch: 14, build: 0.5, rise: 50, hour: 'n1.6' },
    { beat: 'build', t: 0.76, yaw: 20, pitch: 14, build: 0.8, lines: 0, hour: 'n2.3' },
    { beat: 'build', t: 0.98, yaw: 28, pitch: 13, build: 1, hour: 's-2.9' },
    { beat: 'flat', t: 0.04, x: -70, y: 24, z: -712, yaw: -20, pitch: 22, w: 92, sx: 0.12, out: 0, hour: 's-2.8', r: 60, p: { w: 60, sx: 0, sy: -0.12 } },
    { beat: 'flat', t: 0.22, x: -84, y: 25, z: -710, yaw: -18, pitch: 38, w: 50, sx: 0.17, out: 0.55, hour: 's-2.7', r: 34, tilt: 0.3, p: { w: 34, sx: 0 } },
    { beat: 'flat', t: 0.4, x: -92.4, y: 25, z: -709.3, yaw: -7, pitch: 64, w: 29.6, sx: 0.165, sy: 0.02, out: 1, study: 1, r: 12, tilt: 0, hour: 's-2.6', p: { w: 16.8, sx: -0.008, pitch: 68, yaw: 0, fit: ['.tool', 0.63, -0.062] } },
    { beat: 'flat', t: 0.84, hour: 's-2.5' },
    { beat: 'flat', t: 1, x: -78, y: 20, z: -704, yaw: -20, pitch: 34, w: 64, sx: 0.1, sy: 0, study: 0, r: 60, tilt: 0.4, out: 0.82, hour: 's-2.4', p: { w: 46, sx: 0, sy: 0, yaw: -20, pitch: 34, fit: null } },
    { beat: 'life', t: 0.1, x: -20, y: 1.5, z: -651, yaw: 17, pitch: 17, w: 62, sx: 0.17, sy: 0, out: 0, kites: 1, hour: 's-2.4', r: 60, tilt: 0.45, thick: 700, p: { w: 34, sx: 0, fit: ['.tool--life', 0.6, 0] } },
    { beat: 'life', t: 0.24, yaw: 22, w: 58 },
    { beat: 'life', t: 0.38, x: -52, y: 3, z: -655, yaw: 58, pitch: 12, w: 50, hour: 's-2.2', p: { w: 32 } },
    { beat: 'life', t: 0.52, yaw: 63, w: 48 },
    { beat: 'life', t: 0.64, x: 4, y: 2.4, z: -652, yaw: -38, pitch: 7.5, w: 38, hour: 's-2', p: { w: 24, yaw: -75, pitch: 10 } },
    { beat: 'life', t: 0.77, yaw: -44, w: 37, p: { w: 24, yaw: -80 } },
    { beat: 'life', t: 0.9, x: -8, y: 1.4, z: -630, yaw: 24, pitch: 20, w: 40, hour: 's-1.8', p: { w: 23, yaw: 26 } },
    { beat: 'life', t: 1, yaw: 31, w: 42, hour: 's-1.5', kites: 1, p: { w: 24, yaw: 31 } },
    ...TOWN,
    // behind the comparison the evening goes on
    { beat: 'visit', t: 0.1, cut: 1, x: -16, y: 24, z: -716, yaw: 24, pitch: 7, w: 112, h: 0, sx: 0.2, sy: 0, way: 0, hour: 's1.5', r: 110, thick: 620, near: 1, p: { w: 74, sx: 0, sy: -0.17, pitch: 9 } },
    { beat: 'visit', t: 1, yaw: 13, w: 104, hour: 's2' },
    ...LAST(K),
  ];
};

// a project's own page: its towers at an hour that suits them, the town it stands in, the same towers at dusk with the picked
// flat lit, the flat with its rooms, a finished tower to walk through first, and the name at night
const HERO = {
  arundelpet: { a: { x: 62, y: 15, z: 34, yaw: -40, pitch: 9, w: 108, beside: [0.162, 0.16], hour: 'r1.5', r: 90 }, b: { yaw: -26, pitch: 13, w: 98, beside: [0.17, 0.182], hour: 'r2.2' }, night: { x: 62, y: 15, z: 34, w: 92, r: 80 }, tall: [57, 52, 60], hero: [0.8, 0.03], fit: [0.62, -0.025], visit: { yaw: [16, 4], avail: 0, w: 84 } },
  'amaravati-road': { a: { x: 66, y: 23, z: -334, yaw: -44, pitch: 8, w: 168, beside: [0.226, 0.192], hour: 'n-1.6', r: 120, rest: 1 }, b: { yaw: -28, pitch: 12, w: 154, beside: [0.26, 0.247], hour: 'n-0.6' }, night: { x: 66, y: 22, z: -334, w: 138, r: 110 }, tall: [104, 95, 92], hero: [0.63, 0.04], fit: [0.55, 0], visit: { yaw: [-31, -20], avail: 0, w: 150 } },
  gorantla: { a: { x: -16, y: 22, z: -712, yaw: -30, pitch: 8, w: 206, beside: [0.34, 0.27], hour: 's-2', r: 150, build: 0, lines: 1 }, b: { yaw: -12, pitch: 11, w: 190, beside: [0.362, 0.342], hour: 's-0.9', build: 1, lines: 0, rise: 50 }, night: { x: -14, y: 25, z: -716, w: 226, r: 160 }, tall: [128, 118, 151], hero: [0.55, -0.005], fit: [0.42, -0.01], visit: { yaw: [24, 13], avail: 0, w: 112, x: -16, y: 24, r: 110 } },
};
export const project = key => tall => {
  const H = HERO[key], V = H.visit, foot = LAST(back(tall));
  return [
    { beat: 'phero', t: 0, ...H.a, sx: 0.17, sy: 0.02, tilt: 0.7, thick: 620, near: 1, kites: key === 'gorantla' ? 1 : 0, p: { w: H.tall[0], sx: 0, pitch: H.a.pitch + 3, fit: ['.side', ...H.hero] } },
    { beat: 'phero', t: 1, ...H.b, p: { w: H.tall[1], pitch: H.b.pitch + 3 } },
    // where it is: the whole town as it gets dark, and the ways through it from here
    { ...TOWN[0], cut: 1, t: 0.05, build: 1, lines: 0 }, { ...TOWN[1], hour: 's0.42' }, { ...TOWN[2], hour: 's0.5' },
    // down to the towers at dusk, with no light on but that of the picked flat. Those still going up are finished on the way (done), and stay so on the balcony
    { beat: 'avail', t: 0, ...H.night, yaw: -34, pitch: 7, h: 0, fov: 32, way: 0, thick: 620, near: 1, hour: 's0.26', sx: key === 'gorantla' ? 0.22 : 0.2, sy: 0.01, avail: 1, orbit: 1, done: key === 'amaravati-road' ? 1 : 0, tilt: 0.45, p: { w: H.tall[2], sx: 0, pitch: 11, yaw: -34, fit: ['.tool--avail', ...H.fit] } },
    { beat: 'avail', t: 1, yaw: -26, hour: 's0.32', p: { yaw: -26 } },
    // round the tower and onto the balcony of the picked flat (boot.js does the flying: sight is how far along it is)
    { beat: 'sight', t: 0, sight: 1, avail: 0, rest: 0, hour: 's0.36', sx: 0.17, sy: 0, r: 150, p: { sx: 0, fit: ['.tool--sight', 0.1, 0] } },
    { beat: 'sight', t: 1, hour: 's0.44' },
    ...(key === 'amaravati-road' ? [
      { beat: 'site', t: 0, cut: 1, sight: 0, orbit: 0, done: 0, x: 66, y: 21, z: -334, yaw: -20, pitch: 13, w: 150, beside: [0.266, 0.282], sx: 0.18, sy: 0, r: 110, rest: 1, tilt: 0.6, hour: 'n0.8', p: { w: 98, sx: 0, yaw: -20, pitch: 15, fit: ['.side', 0.6, 0.008] } },
      { beat: 'site', t: 1, yaw: -4, hour: 'n1.6' }] : []),
    { beat: 'plan', t: 0, cut: 1, sight: 0, orbit: 0, rest: 0, x: -92.4, y: 25, z: -709.3, yaw: -7, pitch: 64, w: 27.5, fov: 32, sx: 0.175, sy: 0.02, out: 1, study: 1, r: 12, tilt: 0, build: 1, lines: 0, kites: 0, hour: 's-2.2', p: { w: 16.8, sx: -0.008, pitch: 68, yaw: 0, fit: ['.tool', 0.63, -0.062] } },
    { beat: 'plan', t: 1, hour: 's-2' },
    ...(key === 'arundelpet' ? [] : [{ beat: 'finish', t: 0, fin: 1, p: { fit: ['.tool--finish', 0.6, 0] } }, { beat: 'finish', t: 0.9, hour: 's-1.8' },
      // back into the tower, up over the town and down to the one that is finished, still in daylight
      { beat: 'tour', from: 'enter', t: 0.32, pass: 1, x: -16, y: 0, z: -330, yaw: -24, pitch: 40, w: 640, fov: 32, sx: 0, sy: 0, study: 0, fin: 0, out: 0, r: 420, tilt: 0.5, thick: 900, near: 0.9, hour: 's-1.7', p: { w: 430, sx: 0, sy: 0, yaw: -24, pitch: 44, fit: null } },
      { beat: 'tour', t: 0.1, x: 62, y: 15, z: 34, yaw: -38, pitch: 12, w: 112, sx: 0.17, sy: 0.01, beside: [0.157, 0.157], r: 90, tilt: 0.7, thick: 620, near: 1, hour: 's-1.6', p: { w: 62, sx: 0, pitch: 15, yaw: -38, fit: ['.side', 0.72, 0.035] } },
      { beat: 'tour', t: 1, yaw: -20, pitch: 15, w: 118, hour: 's-1.4', p: { w: 66, yaw: -20 } }]),
    // the same project later in the evening
    { beat: 'visit', t: 0.1, cut: 1, study: 0, fin: 0, out: 0, build: 1, lines: 0, kites: 0, x: V.x ?? H.night.x, y: V.y ?? H.night.y, z: H.night.z, yaw: V.yaw[0], pitch: 7, w: V.w, h: 0, fov: 32, sx: 0.2, sy: 0, way: 0, avail: V.avail, orbit: 0, r: V.r || H.night.r, thick: 620, near: 1, tilt: 0.6, hour: 's1.5', p: { w: V.w * 0.66, sx: 0, sy: -0.17, pitch: 9, yaw: V.yaw[0] } },
    { beat: 'visit', t: 1, yaw: V.yaw[1], hour: 's2', p: { yaw: V.yaw[1] } },
    { ...foot[0], t: 0.4, cut: 1, rest: 0, avail: 0 }, foot[1],
  ];
};
// the plain pages stand in front of the sleeping town
export const quiet = (tall, K = back(tall)) => [{ beat: 'doc', t: 0, x: 30, y: 0, z: -40, yaw: 12, pitch: 30, w: 620, hour: 's-1', tilt: 0.8, thick: 500, near: 0.6, r: 420 }, { beat: 'doc', t: 1, hour: 's-0.8' }, ...LAST(K)];
