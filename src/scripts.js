// The camera's script for each page: where it looks from at each point of the scroll, and what hour it is there.
// x, y, z what it looks at (metres; the name stands in the south, the projects in order up the road north), yaw the bearing
// it looks from, pitch how far above, w how many metres fit across the screen, sx and sy where the subject sits on the
// screen. hour: r, n and s are sunrise, noon and sunset today. p holds what a tall screen does differently; its fit stands
// the subject in the height the words leave free (stage.js), so there sy is worked out and w is only the closest it may be.
import { AT } from './world/places.js';

// the name is built longer for a tall screen; when that phone is then turned on its side, the camera stands back to hold it all
const back = tall => (!tall && AT.letters[1] > 380 ? 1.45 : 1);

export const home = tall => {
  const L = AT.letters[1], P = AT.plaza[1], K = back(tall);
  return [
    { beat: 'hero', t: 0, x: 4, y: 0, z: L + 6, yaw: 0, pitch: 57, w: 640, h: 402 * K, sy: -0.062, hour: 'r2.35', hand: 1, r: 330, tilt: 0.45, mist: 0.35, birds: 1, p: { fov: 44, x: 2, w: 506, h: 640, pitch: 63, sy: -0.165, r: 400, fit: ['.hero', 0.72, 0.03] } },
    { beat: 'hero', t: 0.62, w: 600, h: 370 * K, pitch: 54, p: { w: 490, pitch: 61 } },
    { beat: 'dive', t: 0.02, h: 0, x: 16, z: P - 26, pitch: 31, w: 270, sy: 0, hand: 0, hour: 'r2.6', r: 240, tilt: 0.7, p: { w: 210, pitch: 33, sy: 0.1 } },
    { beat: 'dive', t: 0.3, x: 16, y: 11, z: P - 96, pitch: 10, w: 118, sy: 0.16, hour: 'r2.75', r: 150, thick: 520, near: 1.1, p: { w: 74, pitch: 11, sy: 0.17 } },
    { beat: 'dive', t: 0.62, x: 10, y: 14, z: 128, yaw: -5, pitch: 9, w: 116, sy: 0.18, hour: 'r2.95', p: { w: 74, sy: 0.18 } },
    { beat: 'dive', t: 0.98, x: 6, y: 17, z: 64, yaw: -16, pitch: 10, w: 128, sy: 0.14, hour: 'r3.15', birds: 0, p: { w: 84 } },
    { beat: 'p0', t: 0.12, x: 62, y: 15, z: 34, yaw: -37, pitch: 13, w: 112, sx: 0.17, sy: 0.01, beside: [0.157, 0.157], hour: 'r3.4', r: 90, thick: 620, near: 1, p: { w: 62, sx: 0, pitch: 15, fit: ['.side', 0.72, 0.035] } },
    { beat: 'p0', t: 0.88, yaw: -17, pitch: 16, w: 118, hour: 'r4', p: { w: 66 } },
    { beat: 'p1', t: 0.14, rest: 1, x: 66, y: 21, z: -334, yaw: -42, pitch: 11, w: 168, sx: 0.17, beside: [0.23, 0.2], hour: 'r4.5', r: 120, p: { w: 104, sx: 0, pitch: 14, fit: ['.side', 0.62, 0.025] } },
    { beat: 'p1', t: 0.88, yaw: -18, pitch: 15, w: 176, beside: [0.225, 0.232], hour: 'n-1', p: { w: 108 } },
    { beat: 'p2', t: 0.14, rest: 0, x: -16, y: 20, z: -706, yaw: -27, pitch: 12, w: 214, sx: 0.2, beside: [0.345, 0.257], hour: 'n-0.5', build: 0, lines: 1, rise: 0, r: 150, p: { w: 138, sx: 0, pitch: 16, fit: ['.side', 0.5, -0.03] } },
    { beat: 'p2', t: 0.9, yaw: -11, pitch: 14, w: 208, beside: [0.33, 0.303], hour: 'n0.1', p: { w: 134 } },
    { beat: 'build', t: 0.05, build: 0.015, beside: [0.33, 0.303], hour: 'n0.3', p: { fit: ['.side', 0.52, -0.035] } },
    { beat: 'build', t: 0.28, yaw: -3, build: 0.1, rise: 5, beside: [0.322, 0.318], hour: 'n0.8' },
    { beat: 'build', t: 0.52, yaw: 9, pitch: 15, build: 0.5, rise: 50, beside: [0.3, 0.332], hour: 'n1.6' },
    { beat: 'build', t: 0.76, yaw: 20, pitch: 14, build: 0.8, lines: 0, beside: [0.272, 0.336], hour: 'n2.3' },
    { beat: 'build', t: 0.98, yaw: 24, pitch: 13, w: 204, build: 1, beside: [0.264, 0.343], hour: 's-2.9', p: { w: 130 } },
    { beat: 'flat', t: 0.04, x: -70, y: 24, z: -712, yaw: -20, pitch: 22, w: 92, sx: 0.12, out: 0, hour: 's-2.6', r: 60, p: { w: 60, sx: 0, sy: -0.12 } },
    { beat: 'flat', t: 0.22, x: -84, y: 25, z: -710, yaw: -18, pitch: 38, w: 50, sx: 0.17, out: 0.55, hour: 's-2.4', r: 34, tilt: 0.3, p: { w: 34, sx: 0 } },
    { beat: 'flat', t: 0.4, x: -92.4, y: 25, z: -709.3, yaw: -7, pitch: 64, w: 29.6, sx: 0.165, sy: 0.02, out: 1, study: 1, r: 12, tilt: 0, hour: 's-2.3', p: { w: 16.8, sx: -0.008, pitch: 68, yaw: 0, fit: ['.tool', 0.63, -0.062] } },
    { beat: 'flat', t: 0.84, hour: 's-2.1' },
    { beat: 'flat', t: 1, x: -78, y: 20, z: -704, yaw: -20, pitch: 34, w: 64, sx: 0.1, sy: 0, study: 0, r: 60, tilt: 0.4, out: 0.82, hour: 's-1.8', p: { w: 46, sx: 0, sy: 0, yaw: -20, pitch: 34, fit: null } },
    { beat: 'life', t: 0.1, x: -20, y: 1.5, z: -651, yaw: 17, pitch: 17, w: 58, sx: 0.12, sy: 0.02, out: 0, kites: 1, hour: 's-1.5', r: 60, tilt: 0.7, thick: 420, p: { w: 34, sx: 0, sy: -0.14 } },
    { beat: 'life', t: 0.24, yaw: 22, w: 54 },
    { beat: 'life', t: 0.38, x: -52, y: 3, z: -655, yaw: 58, pitch: 11, w: 46, hour: 's-1.2', p: { w: 32 } },
    { beat: 'life', t: 0.52, yaw: 63, w: 44 },
    { beat: 'life', t: 0.64, x: 4, y: 2.4, z: -652, yaw: -38, pitch: 6.5, w: 34, hour: 's-0.9', p: { w: 24, yaw: -75, pitch: 10 } },
    { beat: 'life', t: 0.77, yaw: -44, w: 33, p: { w: 24, yaw: -80 } },
    { beat: 'life', t: 0.9, x: -8, y: 1.4, z: -630, yaw: -12, pitch: 20, w: 34, hour: 's-0.6', p: { w: 23, yaw: 26 } },
    { beat: 'life', t: 1, yaw: -6, w: 36, hour: 's-0.45', kites: 1, p: { w: 24, yaw: 31 } },
    { beat: 'town', t: 0.14, x: 30, y: 0, z: -214, yaw: 6, pitch: 47, w: 1290, h: 806, sx: 0.17, sy: 0.09, kites: 0, way: 0, hour: 's0.2', r: 640, tilt: 0.55, thick: 900, near: 0.9, p: { w: 840, h: 0, sx: 0, pitch: 58, x: 24, z: -190, fit: ['.town__card', 0.81, -0.105] } },
    { beat: 'town', t: 0.3, yaw: 4, pitch: 52, way: 1, hour: 's0.62' },
    { beat: 'town', t: 0.94, yaw: -4, pitch: 54, hour: 's0.95' },
    { beat: 'visit', t: 0.1, x: -16, y: 24, z: -716, yaw: 24, pitch: 7, w: 112, h: 0, sx: 0.2, sy: 0, way: 0, hour: 's1.5', r: 110, thick: 620, near: 1, p: { w: 74, sx: 0, sy: -0.17, pitch: 9 } },
    { beat: 'visit', t: 1, yaw: 13, w: 104, hour: 's2' },
    { beat: 'foot', from: 'enter', t: 0.62, x: 4, y: 0, z: L + 6, yaw: -8, pitch: 48, w: 660, h: 430 * K, sx: 0, sy: 0.12, hour: 's3', r: 330, tilt: 0.45, p: { w: 522, x: 2, pitch: 58, sy: 0.12, fov: 44 } },
    { beat: 'foot', from: 'enter', t: 1, yaw: 0, pitch: 56, w: 600, h: 400 * K, sy: 0.07, p: { w: 506, pitch: 62, sy: 0.1 } },
  ];
};

// a project's own page: its towers at an hour that suits them, then the same towers after dark with the free flats lit,
// the flat with its sun, and the name at night
const HERO = {
  arundelpet: { a: { x: 62, y: 15, z: 34, yaw: -40, pitch: 9, w: 108, beside: [0.162, 0.16], hour: 'r1.5', r: 90 }, b: { yaw: -26, pitch: 13, w: 98, beside: [0.17, 0.182], hour: 'r2.2' }, night: { x: 62, y: 15, z: 34, w: 92, r: 80 }, tall: [57, 52, 60], hero: [0.8, 0.03], fit: [0.62, -0.025], visit: { yaw: [16, 4], avail: 0, w: 84 } },
  'amaravati-road': { a: { x: 66, y: 23, z: -334, yaw: -44, pitch: 8, w: 168, beside: [0.226, 0.192], hour: 'n-1.6', r: 120, rest: 1 }, b: { yaw: -28, pitch: 12, w: 154, beside: [0.26, 0.247], hour: 'n-0.6' }, night: { x: 66, y: 22, z: -334, w: 138, r: 110 }, tall: [104, 95, 92], hero: [0.63, 0.04], fit: [0.55, 0], visit: { yaw: [-31, -20], avail: 0.75, w: 150 } },
  gorantla: { a: { x: -16, y: 22, z: -712, yaw: -30, pitch: 8, w: 206, beside: [0.34, 0.27], hour: 's-2', r: 150, build: 0, lines: 1 }, b: { yaw: -12, pitch: 11, w: 190, beside: [0.362, 0.342], hour: 's-0.9', build: 1, lines: 0, rise: 50 }, night: { x: -14, y: 25, z: -716, w: 226, r: 160 }, tall: [128, 118, 151], hero: [0.55, -0.005], fit: [0.42, -0.01], visit: { yaw: [24, 13], avail: 0, w: 112, x: -16, y: 24, r: 110 } },
};
export const project = key => tall => {
  const H = HERO[key], L = AT.letters[1], V = H.visit, K = back(tall);
  return [
    { beat: 'phero', t: 0, ...H.a, sx: 0.17, sy: 0.02, tilt: 0.7, thick: 620, near: 1, kites: key === 'gorantla' ? 1 : 0, p: { w: H.tall[0], sx: 0, pitch: H.a.pitch + 3, fit: ['.side', ...H.hero] } },
    { beat: 'phero', t: 1, ...H.b, p: { w: H.tall[1], pitch: H.b.pitch + 3 } },
    { beat: 'site', t: 0, x: 66, y: 21, z: -334, yaw: -20, pitch: 13, w: 150, beside: [0.266, 0.282], sx: 0.18, sy: 0, r: 110, tilt: 0.6, hour: 'n0.8', p: { w: 98, sx: 0, yaw: -20, pitch: 15, fit: ['.side', 0.6, 0.008] } },
    { beat: 'site', t: 1, yaw: -4, hour: 'n1.6' },
    { beat: 'plan', t: 0, rest: 0, x: -92.4, y: 25, z: -709.3, yaw: -7, pitch: 64, w: 27.5, fov: 32, sx: 0.175, sy: 0.02, out: 1, study: 1, r: 12, tilt: 0, build: 1, lines: 0, kites: 0, hour: 's-2.2', p: { w: 16.8, sx: -0.008, pitch: 68, yaw: 0, fit: ['.tool', 0.63, -0.062] } },
    { beat: 'plan', t: 1, hour: 's-2' },
    { beat: 'avail', t: 0, ...H.night, yaw: -34, pitch: 7, build: 1, lines: 0, study: 0, out: 0, hour: 's0.7', sx: key === 'gorantla' ? 0.22 : 0.2, sy: 0.01, avail: 1, orbit: 1, rest: key === 'amaravati-road' ? 1 : 0, tilt: 0.45, p: { w: H.tall[2], sx: 0, pitch: 11, yaw: -34, fit: ['.tool--avail', ...H.fit] } },
    { beat: 'avail', t: 1, yaw: -26, hour: 's1', p: { yaw: -26 } },
    // the same project later in the evening
    { beat: 'visit', t: 0, x: V.x ?? H.night.x, y: V.y ?? H.night.y, yaw: V.yaw[0], pitch: 7, w: V.w, fov: 32, sx: 0.2, sy: 0, study: 0, out: 0, avail: V.avail, orbit: 0, r: V.r || H.night.r, tilt: 0.6, hour: 's1.5', p: { w: V.w * 0.66, sx: 0, sy: -0.17, pitch: 9, yaw: V.yaw[0] } },
    { beat: 'visit', t: 1, yaw: V.yaw[1], hour: 's2', p: { yaw: V.yaw[1] } },
    { beat: 'foot', from: 'enter', t: 0.62, rest: 0, avail: 0, x: 4, y: 0, z: L + 6, yaw: -8, pitch: 48, w: 660, h: 430 * K, sx: 0, sy: 0.12, hour: 's3', r: 330, tilt: 0.45, p: { w: 522, x: 2, pitch: 58, sy: 0.12, fov: 44, yaw: -8 } },
    { beat: 'foot', from: 'enter', t: 1, yaw: 0, pitch: 56, w: 600, h: 400 * K, sy: 0.07, p: { w: 506, pitch: 62, sy: 0.1, yaw: 0 } },
  ];
};
// the plain pages stand in front of the sleeping town
export const quiet = (tall, K = back(tall)) => [{ beat: 'doc', t: 0, x: 30, y: 0, z: -40, yaw: 12, pitch: 30, w: 620, hour: 's-1', tilt: 0.8, thick: 500, near: 0.6, r: 420 }, { beat: 'doc', t: 1, hour: 's-0.8' }, { beat: 'foot', from: 'enter', t: 0.6, x: 4, z: AT.letters[1] + 6, yaw: -8, pitch: 48, w: 660, sy: 0.12, hour: 's3', near: 0.95, thick: 700, r: 330, tilt: 0.45, p: { w: 522, x: 2, pitch: 58, fov: 44 } }, { beat: 'foot', from: 'enter', t: 1, yaw: 0, pitch: 56, w: 600, h: 400 * K, sy: 0.07, p: { w: 506, pitch: 62 } }];
