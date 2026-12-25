// The thread that works out the model's numbers while the page is still arriving. What to build is in its name: "tall mid" is a tall
// screen and a machine that is asked for some of the town (doorstep.js). The lists are handed over, not copied.
import { buildParts } from './parts.js';
import { DENSE } from './places.js';

const lists = new Set(), gather = o => { if (ArrayBuffer.isView(o)) lists.add(o.buffer); else if (o && typeof o === 'object') for (const k in o) gather(o[k]); };
let n = 0;
buildParts({ dense: DENSE[self.name.split(' ')[1]] || 1, step: async () => self.postMessage({ step: ++n }) })
  .then(parts => { gather(parts); self.postMessage({ parts }, [...lists]); }, e => self.postMessage({ error: String(e && e.stack || e) }));
