// Tamala Homes: project, flat, floor-plan and map data.
// Everything here is a placeholder for a fictional agency (DESIGN-PLAN.md, "Placeholders you'll replace").

// Stand-in contact details: replace with the real numbers before launch.
export const CONTACT = {
  phone: '+910000000000',          // stand-in: no real number was given
  whatsapp: '910000000000',        // wa.me format, digits only
  email: 'hello@tamalahomes.example',
};

export const STATUS = {
  available: { label: 'Available', color: '#5FAE7C' },
  booked:    { label: 'Booked',    color: '#E0A526' },
  sold:      { label: 'Sold',      color: '#D2503F' },
};

export const PROJECTS = {
  arundelpet: {
    name: 'Tamala Arundelpet', place: 'Arundelpet', status: 'Ready to move',
    towers: ['A'], floors: 8, perFloor: 4,
    // share of flats in each state, read by the seeded generator below
    mix: { sold: 0.78, booked: 0.12 },
  },
  'amaravati-road': {
    name: 'Tamala Amaravati Road', place: 'Amaravati Road', status: 'Under construction',
    towers: ['A', 'B'], floors: 12, perFloor: 4,
    mix: { sold: 0.42, booked: 0.18 },
  },
  gorantla: {
    name: 'Tamala Gorantla', place: 'Gorantla', status: 'Launching soon',
    towers: ['A', 'B', 'C'], floors: 14, perFloor: 4,
    mix: { sold: 0, booked: 0.08 },
  },
};

// Four flats a floor around the core: two 2 BHK on the west face, two 3 BHK on the east.
export const UNIT_TYPES = [
  { code: 'A', bhk: 2, area: 1180, facing: 'West' },
  { code: 'B', bhk: 2, area: 1180, facing: 'West' },
  { code: 'C', bhk: 3, area: 1640, facing: 'East' },
  { code: 'D', bhk: 3, area: 1640, facing: 'East' },
];

// Small seeded random so every visit shows the same availability.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function flatsFor(projectKey) {
  const p = PROJECTS[projectKey];
  const rnd = seeded([...projectKey].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const flats = [];
  p.towers.forEach((tower, ti) => {
    for (let floor = 1; floor <= p.floors; floor++) {
      UNIT_TYPES.forEach((u, ui) => {
        const r = rnd();
        // lower floors sell first in a finished building, so tilt the odds by height
        const tilt = p.mix.sold > 0.5 ? (1 - floor / p.floors) * 0.25 : 0;
        const status = r < p.mix.sold + tilt ? 'sold' : r < p.mix.sold + tilt + p.mix.booked ? 'booked' : 'available';
        flats.push({
          id: `${tower}-${floor}${u.code}`, tower, towerIndex: ti, floor, unit: u.code, unitIndex: ui,
          bhk: u.bhk, area: u.area, facing: u.facing, status,
        });
      });
    }
  });
  return flats;
}

// Floor plans in feet: x runs west to east, y north to south (north is up on the layout). Both flats are laid out
// the way Vastu asks: entrance from the east, pooja room in the north-east, kitchen in the south-east, master bedroom in
// the south-west, living room to the north. Rooms tile the flat with their walls on their edges; `open` rooms
// (balconies, sit-outs) get a railing instead of walls and are not carpet area; `list: false` keeps a room off the list.
// Doors and windows: (x, y) is where the opening starts on its wall and w its width; v puts it on a north-south wall.
// A door leaf hinges at the start (hinge 0) or the end (hinge 1) and swings to the + or - side (into). arch = an open
// passage, slide = a sliding glass door, main = the front door, vent = a high bathroom window.
// Furniture: t its kind (see three/plankit.js), (x, y) the top-left corner as placed, w along its back, d front to back,
// r the way its back faces: 0 north, 90 east, 180 south, 270 west.
export const PLANS = {
  2: {
    label: '2 BHK', area: 1180, w: 33, d: 27,
    rooms: [
      { id: 'living', name: 'Living', x: 16, y: 0, w: 13, d: 12, floor: 'wood' },
      { id: 'dining', name: 'Dining', x: 16, y: 12, w: 13, d: 7, floor: 'wood' },
      { id: 'kitchen', name: 'Kitchen', x: 22, y: 19, w: 11, d: 8, floor: 'tile' },
      { id: 'utility', name: 'Utility', x: 29, y: 12, w: 4, d: 7, floor: 'tile' },
      { id: 'pooja', name: 'Pooja room', x: 29, y: 0, w: 4, d: 4, floor: 'marble' },
      { id: 'foyer', name: 'Foyer', x: 29, y: 4, w: 4, d: 8, floor: 'marble' },
      { id: 'master', name: 'Master bedroom', x: 0, y: 16, w: 12, d: 11, floor: 'wood' },
      { id: 'bath1', name: 'Master bath', x: 12, y: 19, w: 4, d: 8, floor: 'wet' },
      { id: 'dress', name: 'Dressing', x: 0, y: 11, w: 6, d: 5, floor: 'wood' },
      { id: 'bed2', name: 'Bedroom 2', x: 0, y: 0, w: 12, d: 11, floor: 'wood' },
      { id: 'bath2', name: 'Common bath', x: 6, y: 11, w: 6, d: 5, floor: 'wet' },
      { id: 'store', name: 'Store', x: 12, y: 0, w: 4, d: 6, floor: 'tile' },
      { id: 'pass', name: 'Passage', x: 12, y: 6, w: 4, d: 13, floor: 'wood', list: false },
      { id: 'balcony', name: 'Balcony', x: 18, y: -4, w: 9, d: 4, floor: 'deck', open: true },
      { id: 'sitout', name: 'Sit-out', x: 16, y: 19, w: 6, d: 8, floor: 'deck', open: true },
    ],
    doors: [
      { x: 33, y: 5.5, w: 3.5, v: 1, hinge: 0, into: -1, main: 1 },
      { x: 30, y: 4, w: 2, hinge: 0, into: -1 },
      { x: 29, y: 4.5, w: 7, v: 1, arch: 1 },
      { x: 16.5, y: 12, w: 12, arch: 1 },
      { x: 16, y: 13, w: 4, v: 1, arch: 1 },
      { x: 12, y: 7.5, w: 3, v: 1, hinge: 0, into: -1 },
      { x: 12.75, y: 6, w: 2.5, hinge: 0, into: -1 },
      { x: 12, y: 12, w: 2.5, v: 1, hinge: 0, into: -1 },
      { x: 12, y: 16.2, w: 2.6, v: 1, hinge: 1, into: -1 },
      { x: 1.5, y: 16, w: 2.5, hinge: 0, into: -1 },
      { x: 12, y: 22, w: 2.5, v: 1, hinge: 0, into: 1 },
      { x: 23, y: 19, w: 4, arch: 1 },
      { x: 29.8, y: 19, w: 2.5, hinge: 1, into: -1 },
      { x: 16.5, y: 19, w: 5, slide: 1 },
      { x: 19.5, y: 0, w: 6, slide: 1 },
    ],
    windows: [
      { x: 3, y: 0, w: 5 }, { x: 0, y: 2.5, w: 4.5, v: 1 }, { x: 16.8, y: 0, w: 2 }, { x: 26.2, y: 0, w: 2.2 },
      { x: 30, y: 0, w: 2, vent: 1 }, { x: 0, y: 12, w: 2.5, v: 1, vent: 1 }, { x: 0, y: 19, w: 5, v: 1 }, { x: 3.5, y: 27, w: 5 },
      { x: 13, y: 27, w: 2, vent: 1 }, { x: 25, y: 27, w: 4 }, { x: 33, y: 21, w: 3.5, v: 1 }, { x: 33, y: 13.5, w: 3.5, v: 1 },
    ],
    items: [
      { t: 'bed', x: 0.5, y: 2.5, w: 5, d: 6.5, r: 270 }, { t: 'nightstand', x: 0.5, y: 0.8, w: 1.4, d: 1.4, r: 270 }, { t: 'nightstand', x: 0.5, y: 7.8, w: 1.4, d: 1.4, r: 270 },
      { t: 'wardrobe', x: 9.6, y: 1, w: 5.5, d: 2, r: 90 }, { t: 'shelf', x: 12.5, y: 0.4, w: 3, d: 1.2, r: 0 },
      { t: 'tv', x: 16.4, y: 3.2, w: 5.5, d: 1.5, r: 270 }, { t: 'sofa', x: 24, y: 2.75, w: 6.5, d: 3, r: 90 }, { t: 'coffee', x: 19.6, y: 5, w: 3.4, d: 2, r: 90 },
      { t: 'rug', x: 18.8, y: 3, w: 6, d: 5, r: 90 }, { t: 'plant', x: 27.6, y: 0.5, w: 1.2, d: 1.2 },
      { t: 'mandir', x: 31.2, y: 0.6, w: 2.6, d: 1.3, r: 90 }, { t: 'shoe', x: 29.4, y: 10.6, w: 3.2, d: 1.2, r: 180 },
      { t: 'dining', x: 20.5, y: 14, w: 4.5, d: 3, seats: 4 }, { t: 'basin', x: 27.3, y: 14, w: 2, d: 1.5, r: 90 },
      { t: 'washer', x: 29.4, y: 12.4, w: 2, d: 2, r: 0 },
      { t: 'fridge', x: 22.4, y: 24.4, w: 2.3, d: 2.2, r: 180 }, { t: 'counter', x: 24.8, y: 24.6, w: 7.8, d: 2, r: 180, sink: 1 }, { t: 'counter', x: 30.6, y: 19.6, w: 5, d: 2, r: 90, hob: 1 },
      { t: 'bed', x: 3, y: 19.8, w: 6, d: 6.8, r: 180 }, { t: 'nightstand', x: 1.3, y: 25, w: 1.4, d: 1.4, r: 180 }, { t: 'nightstand', x: 9.3, y: 25, w: 1.4, d: 1.4, r: 180 },
      { t: 'dresser', x: 5, y: 16.4, w: 4, d: 1.5, r: 0 },
      { t: 'wardrobe', x: 0.4, y: 11.4, w: 4.2, d: 2, r: 270 },
      { t: 'wc', x: 6.4, y: 11.4, w: 1.3, d: 2.2, r: 0 }, { t: 'basin', x: 7.9, y: 11.4, w: 1.6, d: 1.4, r: 0 }, { t: 'shower', x: 6.4, y: 13.4, w: 2.4, d: 2.2 },
      { t: 'basin', x: 13.2, y: 19.4, w: 2, d: 1.4, r: 0 }, { t: 'wc', x: 14.2, y: 24.6, w: 1.3, d: 2.2, r: 180 },
      { t: 'chair', x: 18.5, y: 22, w: 2.2, d: 2.2, r: 270 }, { t: 'plant', x: 20.4, y: 25.4, w: 1.2, d: 1.2 }, { t: 'plant', x: 16.6, y: 25.4, w: 1.2, d: 1.2 },
      { t: 'chair', x: 19.2, y: -3.5, w: 2.2, d: 2.2, r: 0 }, { t: 'chair', x: 23.8, y: -3.5, w: 2.2, d: 2.2, r: 0 }, { t: 'side', x: 21.8, y: -3.2, w: 1.5, d: 1.5 },
    ],
  },
  3: {
    label: '3 BHK', area: 1640, w: 38, d: 30,
    rooms: [
      { id: 'living', name: 'Living', x: 17, y: 0, w: 16, d: 13, floor: 'wood' },
      { id: 'dining', name: 'Dining', x: 17, y: 13, w: 16, d: 8, floor: 'wood' },
      { id: 'kitchen', name: 'Kitchen', x: 26, y: 21, w: 12, d: 9, floor: 'tile' },
      { id: 'utility', name: 'Utility', x: 33, y: 13, w: 5, d: 8, floor: 'tile' },
      { id: 'pooja', name: 'Pooja room', x: 33, y: 0, w: 5, d: 5, floor: 'marble' },
      { id: 'foyer', name: 'Foyer', x: 33, y: 5, w: 5, d: 8, floor: 'marble' },
      { id: 'master', name: 'Master bedroom', x: 0, y: 18, w: 13, d: 12, floor: 'wood' },
      { id: 'bath1', name: 'Master bath', x: 6, y: 12, w: 7, d: 6, floor: 'wet' },
      { id: 'bed2', name: 'Bedroom 2', x: 0, y: 0, w: 13, d: 12, floor: 'wood' },
      { id: 'bath2', name: 'Bath 2', x: 0, y: 12, w: 6, d: 6, floor: 'wet' },
      { id: 'bed3', name: 'Bedroom 3', x: 13, y: 21, w: 13, d: 9, floor: 'wood' },
      { id: 'bath3', name: 'Common bath', x: 13, y: 0, w: 4, d: 7, floor: 'wet' },
      { id: 'pass', name: 'Passage', x: 13, y: 7, w: 4, d: 14, floor: 'wood', list: false },
      { id: 'balcony', name: 'Balcony', x: 19, y: -5, w: 12, d: 5, floor: 'deck', open: true },
      { id: 'balcony2', name: 'Master balcony', x: -4.5, y: 20, w: 4.5, d: 7, floor: 'deck', open: true },
    ],
    doors: [
      { x: 38, y: 7, w: 3.5, v: 1, hinge: 0, into: -1, main: 1 },
      { x: 34, y: 5, w: 2.5, hinge: 0, into: -1 },
      { x: 33, y: 5.5, w: 7, v: 1, arch: 1 },
      { x: 17.5, y: 13, w: 15, arch: 1 },
      { x: 17, y: 14, w: 4, v: 1, arch: 1 },
      { x: 13, y: 8.5, w: 3, v: 1, hinge: 0, into: -1 },
      { x: 13.75, y: 7, w: 2.5, hinge: 0, into: -1 },
      { x: 1.5, y: 12, w: 2.5, hinge: 0, into: 1 },
      { x: 8.5, y: 18, w: 2.5, hinge: 1, into: -1 },
      { x: 13, y: 18, w: 3, v: 1, hinge: 1, into: -1 },
      { x: 13.5, y: 21, w: 3, hinge: 0, into: 1 },
      { x: 27, y: 21, w: 4, arch: 1 },
      { x: 33.4, y: 21, w: 2.5, hinge: 0, into: -1 },
      { x: 22, y: 0, w: 6, slide: 1 },
      { x: 0, y: 21, w: 4, v: 1, slide: 1 },
    ],
    windows: [
      { x: 4, y: 0, w: 5 }, { x: 0, y: 3, w: 5, v: 1 }, { x: 14, y: 0, w: 2, vent: 1 }, { x: 18.5, y: 0, w: 2.6 }, { x: 28.9, y: 0, w: 3 },
      { x: 34.5, y: 0, w: 2, vent: 1 }, { x: 0, y: 13.5, w: 2, v: 1, vent: 1 }, { x: 3, y: 30, w: 6 }, { x: 16, y: 30, w: 6 },
      { x: 29, y: 30, w: 4 }, { x: 38, y: 23.5, w: 4, v: 1 }, { x: 38, y: 14.5, w: 4, v: 1 },
    ],
    items: [
      { t: 'bed', x: 0.5, y: 3.25, w: 5, d: 6.5, r: 270 }, { t: 'nightstand', x: 0.5, y: 1.5, w: 1.4, d: 1.4, r: 270 }, { t: 'nightstand', x: 0.5, y: 8.6, w: 1.4, d: 1.4, r: 270 },
      { t: 'wardrobe', x: 10.6, y: 1, w: 6, d: 2, r: 90 }, { t: 'desk', x: 5, y: 9.6, w: 4, d: 2, r: 180 },
      { t: 'wc', x: 14.35, y: 0.45, w: 1.3, d: 2.2, r: 0 }, { t: 'basin', x: 15.1, y: 2.9, w: 2, d: 1.4, r: 90 },
      { t: 'tv', x: 17.4, y: 3.5, w: 6, d: 1.5, r: 270 }, { t: 'sofa', x: 27.4, y: 3, w: 7, d: 3, r: 90 }, { t: 'armchair', x: 22.3, y: 9.6, w: 2.6, d: 2.6, r: 180 },
      { t: 'coffee', x: 22.8, y: 5.4, w: 2.2, d: 4, r: 0 }, { t: 'rug', x: 21.2, y: 3.6, w: 7.2, d: 6, r: 0 }, { t: 'plant', x: 31.4, y: 0.6, w: 1.2, d: 1.2 }, { t: 'plant', x: 17.5, y: 0.6, w: 1.2, d: 1.2 },
      { t: 'mandir', x: 36.2, y: 1, w: 3, d: 1.4, r: 90 }, { t: 'shoe', x: 34, y: 11.4, w: 3.5, d: 1.3, r: 180 },
      { t: 'dining', x: 22, y: 15.25, w: 6, d: 3.5, seats: 6 }, { t: 'crockery', x: 18.5, y: 19.3, w: 4, d: 1.4, r: 180 }, { t: 'basin', x: 31.3, y: 16, w: 2, d: 1.5, r: 90 },
      { t: 'washer', x: 33.5, y: 13.5, w: 2, d: 2, r: 0 }, { t: 'sink', x: 35.7, y: 13.5, w: 1.8, d: 1.6, r: 0 },
      { t: 'fridge', x: 26.5, y: 27.3, w: 2.4, d: 2.3, r: 180 }, { t: 'counter', x: 29.1, y: 27.6, w: 8.5, d: 2, r: 180, sink: 1 }, { t: 'counter', x: 35.6, y: 23, w: 4.6, d: 2, r: 90, hob: 1 },
      { t: 'bed', x: 18.5, y: 23.1, w: 5, d: 6.5, r: 180 }, { t: 'nightstand', x: 16.9, y: 28.2, w: 1.4, d: 1.4, r: 180 }, { t: 'nightstand', x: 23.7, y: 28.2, w: 1.4, d: 1.4, r: 180 },
      { t: 'wardrobe', x: 13.4, y: 24.5, w: 5, d: 2, r: 270 },
      { t: 'bed', x: 3.5, y: 22.8, w: 6, d: 6.8, r: 180 }, { t: 'nightstand', x: 1.8, y: 28.2, w: 1.4, d: 1.4, r: 180 }, { t: 'nightstand', x: 9.8, y: 28.2, w: 1.4, d: 1.4, r: 180 },
      { t: 'wardrobe', x: 1, y: 18.4, w: 6, d: 2, r: 0 }, { t: 'armchair', x: 0.6, y: 25.2, w: 2.4, d: 2.4, r: 270 },
      { t: 'wc', x: 0.4, y: 15.4, w: 1.3, d: 2.2, r: 270 }, { t: 'basin', x: 4.1, y: 12.6, w: 2, d: 1.5, r: 90 }, { t: 'shower', x: 3.3, y: 15.2, w: 2.3, d: 2.4 },
      { t: 'wc', x: 6.5, y: 12.4, w: 1.3, d: 2.2, r: 0 }, { t: 'basin', x: 8.2, y: 12.4, w: 2.4, d: 1.5, r: 0 }, { t: 'shower', x: 10.4, y: 12.4, w: 2.2, d: 3 },
      { t: 'chair', x: 21.2, y: -4.4, w: 2.2, d: 2.2, r: 0 }, { t: 'chair', x: 26.4, y: -4.4, w: 2.2, d: 2.2, r: 0 }, { t: 'side', x: 24, y: -4, w: 1.5, d: 1.5 },
      { t: 'plant', x: 19.4, y: -4.6, w: 1.2, d: 1.2 }, { t: 'plant', x: 29.4, y: -4.6, w: 1.2, d: 1.2 },
      { t: 'chair', x: -4, y: 23.2, w: 2.2, d: 2.2, r: 270 }, { t: 'plant', x: -4, y: 20.5, w: 1.2, d: 1.2 },
    ],
  },
};

// The home page's drive-time dial. Positions are a stylised layout of the city, not survey data: they set each place's direction.
// x: west (-) to east (+), z: north (-) to south (+), in map units.
export const MAP = {
  projects: [
    { key: 'arundelpet',     name: 'Tamala Arundelpet',     x: 2,   z: 1,   href: '/projects/arundelpet.html' },
    { key: 'amaravati-road', name: 'Tamala Amaravati Road', x: 11,  z: -9,  href: '/projects/amaravati-road.html' },
    { key: 'gorantla',       name: 'Tamala Gorantla',       x: -4,  z: -15, href: '/projects/gorantla.html' },
  ],
  landmarks: [
    { name: 'Guntur railway station',     x: 0,   z: 3,   min: { arundelpet: 4, 'amaravati-road': 14, gorantla: 18 } },
    { name: 'Government General Hospital', x: 4,  z: 6,   min: { arundelpet: 6, 'amaravati-road': 16, gorantla: 22 } },
    { name: 'Brodipet',                   x: -5,  z: 5,   min: { arundelpet: 8, 'amaravati-road': 18, gorantla: 17 } },
    { name: 'Inner Ring Road',            x: -9,  z: -6,  min: { arundelpet: 12, 'amaravati-road': 10, gorantla: 5 } },
    { name: 'NH-16 junction',             x: 15,  z: 2,   min: { arundelpet: 11, 'amaravati-road': 9, gorantla: 20 } },
  ],
};
