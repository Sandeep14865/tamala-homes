// The view from a floor. Pick a floor and a side of the tower: the camera stands on that balcony and looks out over the town, and the
// card says whose balcony it is, whether that flat is still available and what lies that way.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Arrow, project as coast, tick } from './lib.jsx';
import { useStage } from './World.jsx';
import { Signs } from './signs.jsx';
import { wa } from './components.jsx';
import { stage } from './world/stage.js';
import { AT, PIN, HOME } from './world/places.js';
import { PROJECTS, STATUS, LOOKS, MAP, flatsFor, nf } from './data.js';
import { PAGES, ORDER } from './content.js';
import { list } from './plan.js';

const SIDES = [['N', 'North'], ['E', 'East'], ['S', 'South'], ['W', 'West']], WAY = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const CALL = ['the railway station', 'the General Hospital', 'Brodipet', 'the Inner Ring Road', 'the NH-16 junction'];
// a project's towers stand in a row from west to east: whoever looks along the row looks at the next one
const across = (n, tower, side) => (side === 'E' && tower < n - 1 ? tower + 1 : side === 'W' && tower > 0 ? tower - 1 : -1);
// the balcony to start with: the flat's own, on the side nothing stands in front of
const best = (n, f) => ['S', 'W', 'E', 'N'].filter(s => LOOKS[s].includes(f.unit)).sort((a, b) => (across(n, f.towerIndex, a) >= 0) - (across(n, f.towerIndex, b) >= 0))[0];

// how far the structure of a project under construction has got: the same share of its floors the page gives for each tower
const reached = (page, proj, tower) => { const p = page.progress && page.progress.find(([k]) => k === `Structure, Tower ${proj.towers[tower]}`); return p ? Math.floor(proj.floors * p[1] / 100) : proj.floors; };

export function Sight({ page, flat }) {
  const proj = PROJECTS[page.key], n = proj.towers.length, live = useStage(s => s.state) === 'live', flats = useMemo(() => flatsFor(page.key), [page.key]);
  const [at, setAt] = useState(() => ({ tower: 0, floor: proj.floors, side: 'S', unit: 'D' })), drag = useRef(null), [told, setTold] = useState(false);
  // the flat picked on the board above is the one to look out from
  useEffect(() => { if (flat) setAt({ tower: flat.towerIndex, floor: flat.floor, side: best(n, flat), unit: flat.unit }); }, [flat, n]);
  const find = (a, u) => flats.find(x => x.towerIndex === a.tower && x.floor === a.floor && x.unit === u);
  // of the two flats on that side: the one we are in, else one that can still be bought
  const set = to => setAt(a => { const b = { ...a, ...to }, two = LOOKS[b.side]; return { ...b, unit: two.includes(b.unit) ? b.unit : two.find(u => find(b, u).status === 'available') || two[0] }; });
  const f = find(at, at.unit), code = `${f.floor}${f.unit}`, name = `Flat ${code}${n > 1 ? `, Tower ${f.tower}` : ''}`; const block = across(n, at.tower, at.side);
  useEffect(() => { stage.sight = { ...stage.sight, key: page.key, tower: at.tower, floor: at.floor, side: at.side, unit: at.unit, turn: stage.sight.side === at.side && stage.sight.key === page.key ? stage.sight.turn : 0 }; }, [page.key, at]);

  const here = HOME[page.key], signs = useMemo(() => [
    ...MAP.landmarks.map((l, i) => ({ id: PIN[i], at: [AT[PIN[i]][0], 9, AT[PIN[i]][1]], body: <>{l.name.replace('Government ', '')}<em className="num">{l.min[page.key]} min</em></> })),
    ...ORDER.filter(k => k !== page.key).map(k => ({ id: k, first: 1, at: HOME[k], body: <b>{PAGES[k].name}</b> }))], [page.key]);
  const that = MAP.landmarks.map((l, i) => [CALL[i], AT[PIN[i]][0] - here[0], AT[PIN[i]][1] - here[2]]).filter(([, x, z]) => { const [a, b] = WAY[at.side], u = x * a + z * b; return u > 0 && u >= Math.abs(x * b - z * a); }).sort((a, b) => Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2])).map(p => p[0]);
  const yard = at.side === 'S' && { gorantla: 'the garden and the pool', 'amaravati-road': ['the play area and the pool', 'the clubhouse and the pool'][at.tower] }[page.key], low = at.floor < 4, look = yard ? `${low ? 'Onto' : 'Over'} ${yard}` : low ? `Level with the houses of ${page.place}` : `Over the rooftops of ${page.place}`;
  const say = block >= 0 ? `Tower ${proj.towers[block]} stands across on this side.` : `${look}${that.length && !low ? `, towards ${list(that.slice(0, 2))}` : ''}.`;
  const top = reached(page, proj, at.tower);
  // looking round: the town follows the finger, and a flick carries on a little
  const deg = () => { const fov = stage.tall ? 66 : 47; return (2 * Math.atan(Math.tan(fov * Math.PI / 360) * innerWidth / innerHeight) * 180 / Math.PI) / innerWidth; }, hold = v => { const m = 56, o = Math.abs(v) - m; return o > 0 ? Math.sign(v) * (m + (o * 14) / (o + 14)) : v; };
  const down = e => { setTold(true); drag.current = { x: e.clientX, turn: stage.sight.turn, last: [e.clientX, performance.now()], v: 0, k: deg() }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { const d = drag.current; if (!d) return; const t = performance.now(); d.v = (e.clientX - d.last[0]) / Math.max(1, t - d.last[1]); d.last = [e.clientX, t]; stage.sight.turn = hold(d.turn - (e.clientX - d.x) * d.k); };
  const up = () => { const d = drag.current; drag.current = null; if (d) stage.sight.turn = Math.min(56, Math.max(-56, stage.sight.turn - coast(d.v * 1000, 0.99) * d.k)); };
  return (
    <>
      <div className="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />
      <Signs items={signs} beat="sight" on={() => (stage.view ? Math.max(0, stage.view.sight * 10 - 9) : 0)} className="signs--sky" />
      {live && <p className={`sight__drag${told ? ' is-told' : ''}`} aria-hidden="true"><svg viewBox="0 0 26 12"><path d="M6 1 1 6l5 5M20 1l5 5-5 5M1.5 6h23" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>Drag to look around</p>}
      <div className="tool tool--sight"><div className="slab avail sight">
        <div className="sight__top"><h2 id="view-h">The view from your floor</h2>
          {n > 1 && <div className="seg" role="group" aria-label="Tower">{proj.towers.map((t, i) => <button key={t} type="button" aria-label={`Tower ${t}`} aria-pressed={at.tower === i} onClick={() => { tick(); set({ tower: i }); }}>{t}</button>)}</div>}</div>
        <div className="pickfloor" style={{ '--at': (at.floor - 1) / (proj.floors - 1) }}>
          <label htmlFor="view-floor">Floor <b className="num">{at.floor}</b></label>
          <input id="view-floor" type="range" min="1" max={proj.floors} step="1" value={at.floor} onChange={e => { tick(); set({ floor: +e.target.value }); }} />
          <p className="pickfloor__ends num" aria-hidden="true"><span>1</span><span>{proj.floors}</span></p>
        </div>
        <div className="seg seg--fill" role="group" aria-label="Side of the tower">{SIDES.map(([k, l]) => <button key={k} type="button" aria-pressed={at.side === k} onClick={() => { tick(); set({ side: k }); }}>{l}</button>)}</div>
        <div className="flat" aria-live="polite">
          <div className="flat__head"><h3>{name}</h3><b className={`chip chip--${f.status}`}>{STATUS[f.status].label}</b></div>
          <p>{say}{at.floor > top && ` Tower ${proj.towers[at.tower]} has reached floor ${top} so far.`}</p>
          {f.status === 'available' ? <a className="btn btn--wide" target="_blank" rel="noopener" href={wa(`Hello Tamala Homes, I'm interested in ${name} at Tamala ${page.short} (${f.bhk} BHK, ${nf(f.area)} sq ft). Please share the price and a time to see it.`)}>Ask about {code} on WhatsApp<Arrow /></a> : <a className="btn btn--wide btn--quiet" href="#availability">See which flats are available</a>}
        </div>
        <p className="avail__hint">{live ? 'Drag the picture to look around. ' : ''}The town is our model, not a survey.</p>
      </div></div>
    </>
  );
}
