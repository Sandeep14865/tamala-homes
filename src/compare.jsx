// The three projects side by side: each drawn as its towers, one square for every flat, over a table of what a buyer compares.
import { useRef } from 'react';
import { useInView } from 'framer-motion';
import { Link, Arrow } from './lib.jsx';
import { Wall } from './components.jsx';
import { MAP, PROJECTS, UNIT_TYPES, flatsFor } from './data.js';
import { PAGES, ORDER, AMENITIES, ALSO } from './content.js';

// a flat, the gap to the next one, a tower four flats wide, the ground between two towers; every project is drawn at the same scale
const F = 9, G = 2.4, TOWER = 4 * F + 3 * G, YARD = 12, STILT = 8, HIGH = 14 * (F + G) + STILT + 8, WIDE = 3 * TOWER + 2 * YARD;
function Towers({ k }) {
  const { towers, floors } = PROJECTS[k], flats = flatsFor(k), x = t => t * (TOWER + YARD), y = f => HIGH - STILT - f * (F + G);
  return (
    <svg className="cmp__towers" viewBox={`0 0 ${WIDE} ${HIGH}`} preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      {towers.map((t, i) => <path key={t} className="cmp__frame" style={{ '--f': floors }} d={`M${x(i) + 1} ${HIGH}v-${STILT}M${x(i) + TOWER / 3} ${HIGH}v-${STILT}M${x(i) + (TOWER * 2) / 3} ${HIGH}v-${STILT}M${x(i) + TOWER - 1} ${HIGH}v-${STILT}`} />)}
      {towers.map((t, i) => <rect key={t} className="cmp__tank" style={{ '--f': floors + 1 }} x={x(i) + TOWER * 0.36} y={y(floors) - 6} width={TOWER * 0.28} height="4.2" rx=".8" />)}
      {Array.from({ length: floors }, (_, n) => <g key={n} style={{ '--f': n }}>{flats.filter(f => f.floor === n + 1).map(f => <rect key={f.id} className={f.status === 'available' ? 'is-open' : undefined} x={x(f.towerIndex) + f.unitIndex * (F + G)} y={y(n + 1)} width={F} height={F} rx="1.2" />)}</g>)}
    </svg>
  );
}
const fact = (k, n) => (PAGES[k].facts.find(f => f[0] === n) || [])[1], left = (k, b) => flatsFor(k).filter(f => f.status === 'available' && f.bhk === b).length;
const ROWS = [
  ['Status', (k, i) => <span className={`state state--${i}`}>{PAGES[k].status}</span>],
  ['Handover', k => ({ arundelpet: 'Ready now', gorantla: 'Allotments from February 2027' }[k] || fact(k, 'Handover'))],
  ['Towers', k => fact(k, 'Towers') || `1, ${fact(k, 'Tower').toLowerCase()}`],
  ...[2, 3].map(b => UNIT_TYPES.find(u => u.bhk === b)).map(u => [`${u.bhk} BHK, ${u.area.toLocaleString('en-IN')} sq ft`, k => { const n = left(k, u.bhk); return n ? <><b className="num">{n}</b> available</> : 'None left'; }]),
  ['Drive to the railway station', k => `${MAP.landmarks[0].min[k]} minutes`],
  ['Amenities', k => { const l = [...AMENITIES.map(m => [m[0], m[4]]), ...ALSO].filter(m => m[1].includes(k)).map(m => m[0].replace("Children's play", 'Play').toLowerCase()).join(', '); return l[0].toUpperCase() + l.slice(1); }],
];
export function Compare() {
  const box = useRef(null), seen = useInView(box, { once: true, margin: '0px 0px -30% 0px' });
  return (
    <Wall id="compare" label="compare-h" className="wall--compare">
      <h2 id="compare-h">Three projects, side by side</h2>
      <p className="lead">Every square is one flat. The yellow ones are available.</p>
      {/* the roles are written out because a phone lays the rows out as a grid, and a browser may then forget they are a table */}
      <table ref={box} className={`slab cmp${seen ? ' is-in' : ''}`} role="table" aria-labelledby="compare-h">
        <thead role="rowgroup"><tr role="row"><td role="cell" />{ORDER.map(k => <th key={k} role="columnheader" scope="col"><Link to={`/projects/${k}`}><Towers k={k} /><span className="cmp__name">{PAGES[k].short}<Arrow /></span></Link></th>)}</tr></thead>
        <tbody role="rowgroup">{ROWS.map(([name, say]) => <tr key={name} role="row"><th role="rowheader" scope="row">{name}</th>{ORDER.map((k, i) => <td key={k} role="cell">{say(k, i)}</td>)}</tr>)}</tbody>
      </table>
      <p className="cmp__promise">Every flat is handed over with its approved plan, its title papers and one person at our office who answers your calls until the last key is given.</p>
    </Wall>
  );
}
