// Page copy for Tamala Homes. Every project fact here is a placeholder for a fictional agency.
// Numbers and flat data live in data.js.
import { PLANS, UNIT_TYPES, flatsFor } from './data.js';

export const ORDER = ['arundelpet', 'amaravati-road', 'gorantla'];

// when: what the first screen of the project says about its date
export const PAGES = {
  arundelpet: {
    // ll: where the map drops its pin. A pin on coordinates shows a plain card; a place-name search showed Google's
    // place card with "No reviews", which reads badly for a builder
    key: 'arundelpet', name: 'Tamala Arundelpet', short: 'Arundelpet', place: 'Arundelpet', ll: '16.2989,80.4439',
    status: 'Ready to move', title: '2 and 3 BHK flats in Arundelpet, Guntur',
    card: 'One tower of 32 flats near the railway station.',
    cardImg: 'arundelpet-exterior.webp', cardAlt: 'White apartment tower among palm trees', cardPos: '50% 30%',
    when: ['Handover', 'Ready now'],
    overviewH: 'One tower of 32 flats, ready now',
    overviewP: 'Finished in 2026 with its occupancy certificate. Walk through the show flat on any day of the week.',
    facts: [['Status', 'Ready to move'], ['Tower', 'Stilt and 8 floors'], ['Flats', '32'], ['Types', '2 and 3 BHK'],
      ['Sizes', '1,180 and 1,640 sq ft'], ['Amenities', 'Terrace garden, gym, play area'], ['Price', 'On request']],
    overviewImg: ['living-bright.webp', 'A bright living room with a corner sofa and wooden floor'],
    // no photograph stands on two project pages; film: the walk into a living room hangs first
    galleryH: 'Inside a finished flat', film: true,
    gallery: [['living-teal.webp', 'A living room with a teal wall, a grey sofa and a dining table'], ['kitchen-dark.webp', 'A dark kitchen with an island and pendant lights'],
      ['bedroom-island.webp', 'A bedroom beside a kitchen island'], ['openplan-wood.webp', 'An open plan flat with a wooden slatted wall'], ['city-view.webp', 'A breakfast counter by a window onto apartment towers']],
  },
  'amaravati-road': {
    key: 'amaravati-road', name: 'Tamala Amaravati Road', short: 'Amaravati Road', place: 'Amaravati Road', ll: '16.3204,80.4390',
    status: 'Under construction', title: '2 and 3 BHK flats on Amaravati Road, Guntur',
    card: 'Two towers of 96 flats, handover December 2027.',
    cardImg: 'amaravati-exterior.webp', cardAlt: 'Two apartment towers in slate and orange under a cloudy sky', cardPos: '50% 50%',
    when: ['Handover', 'December 2027'],
    overviewH: 'Two towers of 96 flats, rising now',
    overviewP: 'Book now and choose your own floor. We send photographs of your tower every month.',
    facts: [['Status', 'Under construction'], ['Towers', '2, stilt and 12 floors'], ['Flats', '96'], ['Types', '2 and 3 BHK'],
      ['Sizes', '1,180 and 1,640 sq ft'], ['Handover', 'December 2027'], ['Amenities', 'Lap pool, clubhouse, gym, play area'], ['Price', 'On request']],
    overviewImg: ['living-openplan.webp', 'An open plan living room with a balcony door'],
    galleryH: 'The site now, and what it becomes',
    gallery: [['build-silhouette.webp', 'Workers on the steel frame of a building at dusk'], ['living-warm.webp', 'A finished living room with a white sofa and wood panelling'],
      ['living-marble.webp', 'A living room with a marble wall and a chandelier'], ['pool-club.webp', 'An indoor pool with lanes inside a glass hall']],
    progress: [['Foundation', 100], ['Structure, Tower A', 75], ['Structure, Tower B', 60], ['Brickwork', 40], ['Plumbing and wiring', 15], ['Finishes', 0]],
    progressImg: ['build-plans.webp', 'Two men reading building plans spread on the bonnet of a car at a site'],
  },
  gorantla: {
    key: 'gorantla', name: 'Tamala Gorantla', short: 'Gorantla', place: 'Gorantla', ll: '16.3389,80.4268',
    status: 'Launching soon', title: '2 and 3 BHK flats in Gorantla, Guntur',
    card: 'Three towers of 168 flats off the Inner Ring Road.',
    cardImg: 'gorantla-exterior.webp', cardAlt: 'Apartment towers in evening light', cardPos: '50% 50%',
    when: ['Allotments', 'From February 2027'],
    overviewH: 'Three towers of 168 flats, launching soon',
    overviewP: 'Register now to pick a flat in the first round of allotments, at the price of the first round.',
    facts: [['Status', 'Launching soon'], ['Towers', '3, stilt and 14 floors'], ['Flats', '168'], ['Types', '2 and 3 BHK'],
      ['Sizes', '1,180 and 1,640 sq ft'], ['Allotments', 'From February 2027'], ['Amenities', 'Lap pool, clubhouse, garden pavilion, gym, play area'], ['Price', 'On request']],
    overviewImg: ['playground-blocks.webp', "A children's climbing frame in a courtyard between apartment blocks"],
    galleryH: 'The garden three towers share',
    gallery: [['pool-lawn.webp', 'A long outdoor lap pool between lawns'], ['pool-pavilion.webp', 'A pool beside a covered pavilion with a sunshade'], ['playground.webp', "A children's slide in a park between apartment buildings"]],
  },
};

// How a flat gets built. The brochure prints the first four of each: title, what happens, a picture and its alt text. The home page
// adds a short name for a phone, and which project is at that stage now: [project, what to say of it, one fact, where that leads]
const at = (k, name) => PAGES[k].progress.find(([n]) => n === name)[1];
export const STAGES = [
  ['Approvals before the first brick', 'No booking until the Municipal Corporation approves the plans and AP RERA registers the project.', 'build-plans.webp', 'Two men reading building plans spread on the bonnet of a car at a site',
    'Approvals', ['gorantla', 'Gorantla is here now', 'Allotments from February 2027', '/projects/gorantla']],
  ['Structure you can visit', 'Book a walk through the site with our engineer on any Sunday morning while your tower goes up.', 'build-silhouette.webp', 'Workers on the steel frame of a building at dusk',
    'Structure', ['amaravati-road', 'Amaravati Road is here now', `Tower A at ${at('amaravati-road', 'Structure, Tower A')}%, Tower B at ${at('amaravati-road', 'Structure, Tower B')}%`, '/projects/amaravati-road#progress']],
  ['Finishes you choose', 'Floor tiles, kitchen counter and bathroom fittings picked from three sets at our office.', 'kitchen-dark.webp', 'A dark kitchen with an island and pendant lights',
    'Finishes', ['amaravati-road', 'Amaravati Road is next', 'Try the finishes in a flat', '/projects/amaravati-road#finishes']],
  ['Handover with papers', 'Keys, the occupancy certificate and the sale deed on the same day.', 'living-warm.webp', 'A finished living room with a white sofa and wood panelling',
    'Keys', ['arundelpet', 'Arundelpet got here in 2026', 'Walk through its show flat', '/projects/arundelpet']],
];

/* ---------- what buyers ask, answered from the facts above and the plans: [question, answer, a link's words, where it leads] ---------- */
const nf = n => Math.round(n).toLocaleString('en-IN'), area = (bhk, open) => nf(PLANS[bhk].rooms.filter(r => !!r.open === open).reduce((s, r) => s + r.w * r.d, 0));
export const CARPET = { 2: area(2, false), 3: area(3, false) }, SUPER = Object.fromEntries([2, 3].map(b => [b, nf(UNIT_TYPES.find(u => u.bhk === b).area)]));
// a project's table: what its first screen has not said yet
export const details = key => { const fact = n => PAGES[key].facts.find(([k]) => k === n), towers = fact('Towers') || fact('Tower');
  return [towers, ['Flats on a floor', `${UNIT_TYPES.length}, each on a corner`], ['Carpet area', `${CARPET[2]} and ${CARPET[3]} sq ft`], ['Facing', UNIT_TYPES.filter((u, i, a) => a.findIndex(v => v.bhk === u.bhk) === i).map(u => `${u.bhk} BHK ${u.facing.toLowerCase()}`).join(', ')], ['Layout', 'By Vastu'], fact('Amenities'), fact('Price')]; };
const last = flatsFor('arundelpet').filter(f => f.status === 'available');
// a link that is both takes the finished flat along on the visit
const Q = {
  carpet: ['What is the carpet area?', `${CARPET[2]} sq ft in a 2 BHK and ${CARPET[3]} sq ft in a 3 BHK, with ${area(2, true)} and ${area(3, true)} sq ft of balconies on top. The ${SUPER[2]} and ${SUPER[3]} sq ft you see elsewhere are the super built-up areas.`, 'See the floor plans', '#plans'],
  facing: ['Which way do the flats face, and do they follow Vastu?', 'The 2 BHK flats face west and the 3 BHK flats face east. In both, the entrance is in the east, the pooja room in the north-east, the kitchen in the south-east and the master bedroom in the south-west.', 'Look out from a floor', '#view'],
  finished: ['Can I see a finished flat before I decide?', 'Yes. Our tower in Arundelpet was finished in 2026 with the same two sizes and the same plans. Its show flat is open on any day of the week.', 'Add it to my visit', 'both'],
  finishes: ['Can I choose the tiles and fittings?', 'Yes. Floor tiles, the kitchen counter and the bathroom fittings are picked from three sets at our office, and you can try them on this page first.', 'Try the finishes', '#finishes'],
  hold: ['How do I hold a flat?', 'Pick it on the availability board and send it to us on WhatsApp. It is held for you once we confirm the booking in writing.', 'Pick a flat', '#availability'],
};
const price = (more = '') => ['What does a flat cost?', `Prices are on request.${more} Pick a flat on the board, send it to us on WhatsApp and we answer with its price.`, 'Pick a flat', '#availability'];
export const QUESTIONS = {
  arundelpet: [
    ['Can I move in now?', 'Yes. The tower was finished in 2026 and has its occupancy certificate. You get the keys, the certificate and the sale deed on the same day.'],
    ['Which flats are left?', last.length === 1 ? `One: ${last[0].floor}${last[0].unit}, a ${last[0].bhk} BHK of ${SUPER[last[0].bhk]} sq ft on floor ${last[0].floor}. The other ${flatsFor('arundelpet').length - 1} are ${flatsFor('arundelpet').some(f => f.status === 'booked') ? 'booked or sold' : 'sold'}.` : `${last.length} of ${flatsFor('arundelpet').length}. The board shows each one with its floor and side.`, 'See it on the tower', '#availability'],
    ['Can I walk through a flat before I decide?', 'Yes. The show flat is open on any day of the week, and we send a car from our office in Brodipet.', 'Book a visit', '#visit'],
    Q.carpet, Q.facing, price(), Q.hold],
  'amaravati-road': [
    ['When do I get the keys?', `The handover is in December 2027. The structure of Tower A stands at ${at('amaravati-road', 'Structure, Tower A')}% and Tower B at ${at('amaravati-road', 'Structure, Tower B')}% this month.`, 'See where the work stands', '#progress'],
    ['Can I see the site while it goes up?', 'Yes. Our engineer walks visitors round on Sunday mornings. Once you own a flat you get a site walk every quarter and photographs of your tower every month.', 'Book a visit', '#visit'],
    Q.finished, Q.carpet, Q.facing, Q.finishes, price(), Q.hold],
  gorantla: [
    ['When can I book?', 'Allotments begin in February 2027. Register now to pick a flat in the first round, at the price of the first round.', 'Register on WhatsApp', 'wa:Hello Tamala Homes, I would like to register for the first round of allotments at Tamala Gorantla.'],
    ['Is the project approved?', 'We take no booking until the Municipal Corporation approves the plans and AP RERA registers the project. Until then you can register your interest.'],
    Q.finished, Q.carpet, Q.facing, Q.finishes, price(' Those who register now pick at the price of the first round.')],
};

// the last list says which projects have it
export const AMENITIES = [
  ['Lap pool', 'A 25 metre pool with a shallow end for children.', 'pool-lawn.webp', 'A long outdoor lap pool between lawns', ['amaravati-road', 'gorantla']],
  ['Clubhouse', 'A hall for functions, a gym and an indoor pool for the colder months.', 'pool-club.webp', 'An indoor pool with lanes inside a glass hall', ['amaravati-road', 'gorantla']],
  ['Garden pavilion', 'Shade and seating beside the water for evenings outside.', 'pool-pavilion.webp', 'A pool beside a covered pavilion with a sunshade', ['gorantla']],
  ["Children's play area", 'Slides and climbing frames on soft ground, in sight of the towers.', 'playground.webp', "A children's slide in a park between apartment buildings", ORDER],
];
// what has no place of its own in the model's garden
export const ALSO = [['Gym', ORDER], ['Terrace garden', ['arundelpet']]];

export const HOURS = [['Monday to Saturday', '9:30 to 19:00'], ['Sunday', '10:00 to 14:00']];

// Every stand-in picture on the site, with its Pexels page (free to use under the Pexels licence).
export const CREDITS = [
  ['Film of a living room', 'video', 10135156],
  ['Arundelpet tower', 'photo', 37019051], ['Amaravati Road towers', 'photo', 33848325], ['Gorantla towers', 'photo', 36342575],
  ['Bright living room', 'photo', 9494898], ['Living room with white sofa', 'photo', 27164969],
  ['Open plan living room', 'photo', 2030037], ['Living room with teal wall', 'photo', 6585598], ['Living room with marble wall', 'photo', 39829283],
  ['Bedroom and kitchen island', 'photo', 6447384], ['Dark kitchen', 'photo', 7511695], ['Open plan with wooden wall', 'photo', 30973390],
  ['Breakfast counter with a view', 'photo', 6447390], ['Lap pool', 'photo', 7546653], ['Indoor pool', 'photo', 8328775],
  ['Pool pavilion', 'photo', 2155202], ['Playground', 'photo', 21077403], ['Courtyard playground', 'photo', 7401101],
  ['Building frame at sunset', 'photo', 9372231], ['Plans on site', 'photo', 24525165],
];

export const LEGAL = {
  privacy: {
    title: 'Privacy',
    blocks: [
      [null, 'When you book a site visit we receive your name, your phone number, the project and the day you chose. We use them only to call you about that visit and the flat you asked about.'],
      ['Who sees your details', 'Our sales office in Brodipet. We do not sell or pass your details to anyone else.'],
      ['How long we keep them', 'Twelve months after your last visit, unless you buy a flat, when they become part of your sale file.'],
      ['Maps', 'The town on our pages is our own model. A Google map loads only when you open the street map, and Google then receives your request.'],
      ['Removing your details', 'Ask us on WhatsApp or by phone and we delete them within a week.'],
    ],
  },
  terms: {
    title: 'Terms',
    blocks: [
      [null, 'Floor plans, sizes, flat availability and the 3D models on this website show what we plan to build. They help you choose; the sale agreement for your flat is what counts.'],
      ['Availability', 'Availability changes every day. A flat is held for you only once we confirm a booking in writing.'],
      ['Photographs', 'Some photographs show finished flats and amenities of the kind we build, not the project itself. See the credits page for each source.'],
    ],
  },
};
