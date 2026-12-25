// Where things stand in the model, in metres: x east, z south. Kept apart from the builder so the page can know the places
// without loading the model. letters is the middle of the front of the house that is the name; its O stands on the line of the
// main road, so the camera can fly through it (gate: the middle of that opening). On a tall screen the house is built with twice
// as many floors, so the letters fill it, and the pool in front of it is longer.
const tall = typeof innerWidth !== 'undefined' && innerWidth / innerHeight < 0.92;
export const FLOORS = tall ? 16 : 8;
export const AT = { letters: [39.7, 330], gate: [16, tall ? 25 : 13, 324.5], plaza: [16, 360], pool: [39.7, 388, 160, tall ? 640 : 520], arundelpet: [58, 34], station: [-74, -52], hospital: [182, 82], brodipet: [-214, 24], amaravati: [66, -330], nh16: [372, -150], ring: [-318, -452], gorantla: [-40, -668], lake: [-318, -262] };
// the places people go to, in the order data.js lists them; and where the name of each project stands, over its towers
export const PIN = ['station', 'hospital', 'brodipet', 'ring', 'nh16'];
export const HOME = { arundelpet: [AT.arundelpet[0] + 4, 34, AT.arundelpet[1]], 'amaravati-road': [AT.amaravati[0], 44, AT.amaravati[1]], gorantla: [-16, 56, -716] };
