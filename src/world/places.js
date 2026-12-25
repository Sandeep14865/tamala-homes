// Where things stand in the model, in metres: x east, z south. Kept apart from the builder so the page can know the places
// without loading the model. letters is the middle of the front of the house that is the name; its O stands on the line of the
// main road, so the camera can fly through it (gate: the middle of that opening). On a tall screen the house is built with twice
// as many floors, so the letters fill it, and the pool in front of it is longer.
// The first lines of the page settle which screen this is (doorstep.js), so the thread that builds the model, which has no window to
// look at and is told in its name, and the page itself always mean the same house.
const door = globalThis.doorstep, tall = door ? door.tall : typeof innerWidth !== 'undefined' ? innerWidth / innerHeight < 0.92 : /\btall\b/.test(globalThis.name || '');
export const FLOORS = tall ? 16 : 8;
// how much of the town is built for a machine that is asked for all of it, for some or for little
export const DENSE = { high: 1, mid: 0.62, low: 0.45 };
export const AT = { letters: [39.7, 330], gate: [16, tall ? 25 : 13, 324.5], plaza: [16, 360], pool: [39.7, 388, 160, tall ? 640 : 520], arundelpet: [58, 34], station: [-74, -52], hospital: [182, 82], brodipet: [-214, 24], amaravati: [66, -330], nh16: [372, -150], ring: [-318, -452], gorantla: [-40, -668], lake: [-318, -262] };
// how high a floor is, and the open ground floor the towers stand on
export const FH = 3.1, STILT = 3.5;
// Gorantla's three towers, and when each part of a floor goes up while the scene builds them (0 to 1): the model builds by this
// timetable, and the tag on the middle tower counts the floors by it
export const GOR = [[-66, -716], [-16, -724], [34, -712]], GF = 14;
export const WHEN = i => (part, f) => { const o = i * 0.045, k = f / GF; return { raft: 0.02 + o, columns: 0.05 + o + 0.38 * k, slab: 0.075 + o + 0.38 * k, wall: 0.42 + o + 0.25 * k, glass: 0.48 + o + 0.25 * k, trim: 0.62 + o + 0.18 * k, roof: 0.6 + o, green: 0.82 + o + 0.05 * k }[part]; };
// the piece of town that is surveyed from above, for how tall things are and where the street lamps shine: its north-west corner and its size
export const AREA = { x0: -760, z0: -1040, size: 1720 };
// the middle of the pool at Gorantla, and the floor whose flat slides out there, on the first tower
export const POOL = [-20, -652], FLAT_FLOOR = 7;
// the places people go to, in the order data.js lists them; and where the name of each project stands, over its towers
export const PIN = ['station', 'hospital', 'brodipet', 'ring', 'nh16'];
export const HOME = { arundelpet: [AT.arundelpet[0] + 4, 34, AT.arundelpet[1]], 'amaravati-road': [AT.amaravati[0], 44, AT.amaravati[1]], gorantla: [-16, 56, -716] };
