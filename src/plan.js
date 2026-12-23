// What a floor plan says about its rooms: their order, their names in a sentence, what they open to and where their windows look.
// Read off the plan itself (data.js), for the room tool on the page and for the printed brochures.
import { PLANS } from './data.js';

const CALL = { Living: 'the living room', Dining: 'the dining area' };
export const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const low = n => CALL[n] || (/^(Bedroom|Bath) \d/.test(n) ? n : `the ${n.toLowerCase()}`);
// the round of the walk: in by the front door, through the day rooms, then the bedrooms, and out to the balconies
const ROUND = ['foyer', 'pooja', 'living', 'dining', 'kitchen', 'utility', 'store', 'master', 'bath1', 'dress', 'bed2', 'bath2', 'bed3', 'bath3', 'balcony', 'balcony2', 'sitout'];
export const roomsOf = bhk => PLANS[bhk].rooms.filter(r => r.list !== false).sort((a, b) => ROUND.indexOf(a.id) - ROUND.indexOf(b.id));

// what a room opens to, and which way its windows look
export function about(p, r) {
  const at = (x, y) => p.rooms.find(q => x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.d), next = new Set(), side = new Set(); let main = false, vent = false;
  for (const d of p.doors) { const c = d.w / 2, [a, b] = d.v ? [at(d.x - 0.4, d.y + c), at(d.x + 0.4, d.y + c)] : [at(d.x + c, d.y - 0.4), at(d.x + c, d.y + 0.4)]; if (a !== r && b !== r) continue; if (d.main) main = true; else { const o = a === r ? b : a; if (o) next.add(low(o.name)); } }
  if (!r.open) for (const w of p.windows) { const c = w.w / 2, s = w.v ? (at(w.x + 0.4, w.y + c) === r ? 'west' : at(w.x - 0.4, w.y + c) === r ? 'east' : 0) : at(w.x + c, w.y + 0.4) === r ? 'north' : at(w.x + c, w.y - 0.4) === r ? 'south' : 0; if (!s) continue; if (w.vent) vent = true; else side.add(s); }
  return [main && 'The front door is here, facing east.', next.size > 0 && `Opens to ${list([...next])}.`, side.size > 0 && `${side.size > 1 ? 'Windows' : 'A window'} to the ${list([...side])}.`, vent && !side.size && 'Aired by a high window.'].filter(Boolean).join(' ');
}
export const title = r => (CALL[r.name] ? CALL[r.name].slice(4, 5).toUpperCase() + CALL[r.name].slice(5) : r.name);
