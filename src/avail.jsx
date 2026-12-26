// Availability: every flat of a project on one small board, in the order they stand in the tower. What can still be bought is yellow
// there. The tower behind it stays dark but for the flat somebody picked: its lights come on if it is available, and it turns red if
// it is booked or sold. A taken flat says so, and offers the nearest ones that are not.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Arrow, project as coast, tick } from './lib.jsx';
import { useStage } from './World.jsx';
import { wa } from './components.jsx';
import { stage, slid } from './world/stage.js';
import { PROJECTS, STATUS, UNIT_TYPES, flatsFor, nf } from './data.js';
import { PAGES, ORDER } from './content.js';

const UNITS = UNIT_TYPES.map(u => u.code), open = x => x.status === 'available';
// which way the model turns to show a flat's side of the tower
const SIDE = { A: -128, B: -34, C: 136, D: 30 };
// the flat that is picked when somebody arrives is the one light on the tower: in the middle of the picture, and high enough for a view
// from its balcony, which comes next. Tower, floor
const FIRST = { 'amaravati-road': ['B', 6], gorantla: ['B', 9] };

export function Availability({ page, onPick }) {
  const proj = PROJECTS[page.key], many = proj.towers.length > 1, live = useStage(s => s.state) === 'live';
  const flats = useMemo(() => flatsFor(page.key), [page.key]), byId = useMemo(() => new Map(flats.map((f, i) => [f.id, [f, i]])), [flats]);
  // the size somebody chose on the first screen of the site comes along
  const ask = useRef(stage.ask || 0).current; useEffect(() => { stage.ask = 0; }, []);
  const [id, setId] = useState(() => {
    const [t, k] = FIRST[page.key] || [proj.towers[0], proj.floors], far = x => (x.tower === t ? 0 : 40) + Math.abs(x.floor - k) + ({ B: 0, D: 0.5 }[x.unit] ?? 6);   // B and D are the sides the camera sees
    const best = list => [...list].sort((a, b) => far(a) - far(b))[0], size = flats.filter(x => !ask || x.bhk === ask); return (best(size.filter(open)) || best(size)).id;
  }), [filter, setFilter] = useState(ask), [near, setNear] = useState(false);
  const [f, index] = byId.get(id), tag = useRef(null), drag = useRef(null), board = useRef(null), keyed = useRef(false);
  const left = b => flats.filter(x => open(x) && (!b || x.bhk === b)).length, area = x => nf(x.area);
  useEffect(() => { if (live) stage.engine.M.status.show(page.key, flats); }, [live, page.key, flats]);
  useEffect(() => { stage.avail = { key: page.key, flat: f, index, near }; }, [page.key, f, index, near]);
  useEffect(() => { onPick && onPick(f); }, [f, onPick]);
  useEffect(() => { stage.spin = stage.spun = 0; return () => { stage.avail.near = false; }; }, [page.key]);
  // the chosen flat's own label, held to it as the tower turns
  useEffect(() => { if (!live) return; return stage.engine.label(() => { const el = tag.current; if (!el) return; const on = stage.view ? stage.view.avail : 0; el.style.opacity = on > 0.7 && stage.avail.flat ? 1 : 0; if (on < 0.7 || !stage.avail.flat) return; const a = stage.avail, c = stage.engine.M.status.cell(a.key, a.flat.towerIndex, a.flat.floor, a.flat.unit), q = stage.engine.where([c.x, c.y + c.h / 2, c.z]); if (q) el.style.transform = `translate(${Math.min(innerWidth - 84, Math.max(84, q[0])).toFixed(1)}px, ${(Math.max(stage.tall ? 116 : 122, q[1]) - slid('avail')).toFixed(1)}px)`; }); }, [live]);

  const face = x => { let d = (SIDE[x.unit] + 30 - stage.spin) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; stage.spin += d; };
  const show = (x, turn = true) => { if (x.id !== id) tick(); setId(x.id); setNear(true); if (filter && x.bhk !== filter) setFilter(0); if (turn) face(x); };
  // the flats most like this one that can still be bought: the same size, the same tower first, the closest floor
  const like = (x, n, tower) => flats.filter(y => open(y) && y.bhk === x.bhk && (!tower || y.tower === tower)).map(y => [y, (y.tower === x.tower ? 0 : 20) + Math.abs(y.floor - x.floor) + (y.unit === x.unit ? 0 : 0.5)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(y => y[0]);
  const only = b => { setFilter(b); if (b && f.bhk !== b) { const x = like({ ...f, bhk: b }, 1)[0] || byId.get(`${f.tower}-${f.floor}${b === 2 ? 'A' : 'C'}`)[0]; setId(x.id); face(x); } };
  const rest = open(f) ? [] : like(f, 3), other = !open(f) && !rest.length && ORDER.map(k => [k, flatsFor(k).filter(x => open(x) && x.bhk === f.bhk).length]).find(([k, n]) => n && k !== page.key);

  // a finger can slide along the board, and the frame on the tower follows it
  const slide = e => { if (!(e.buttons & 1)) return; const el = document.elementFromPoint(e.clientX, e.clientY), k = el && el.closest('[data-flat]'); if (k && k.dataset.flat !== id && board.current.contains(k)) show(byId.get(k.dataset.flat)[0]); };
  const keys = e => {
    const u = f.unitIndex, n = proj.floors, to = { ArrowRight: [f.floor + 1, u], ArrowLeft: [f.floor - 1, u], ArrowUp: [f.floor, u - 1], ArrowDown: [f.floor, u + 1], Home: [1, u], End: [n, u] }[e.key]; if (!to) return; e.preventDefault();
    const x = byId.get(`${f.tower}-${Math.min(n, Math.max(1, to[0]))}${UNITS[Math.min(3, Math.max(0, to[1]))]}`)[0]; keyed.current = true; show(x);
  };
  useEffect(() => { if (keyed.current) { keyed.current = false; board.current.querySelector('.is-on').focus({ preventScroll: true }); } }, [id]);

  const down = e => { drag.current = { x: e.clientX, spin: stage.spin, far: 0, last: [e.clientX, performance.now()], v: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { const d = drag.current; if (!d) return; const n = performance.now(); d.v = (e.clientX - d.last[0]) / Math.max(1, n - d.last[1]); d.last = [e.clientX, n]; d.far = Math.max(d.far, Math.abs(e.clientX - d.x)); stage.spin = d.spin - (e.clientX - d.x) * 0.28; };
  const up = e => { const d = drag.current; drag.current = null; if (!d) return; if (d.far > 5) { stage.spin -= coast(d.v * 1000, 0.99) * 0.28; return; } if (!live) return; const h = stage.engine.pick(e.clientX, e.clientY); if (h) show(byId.get(`${proj.towers[h.tower]}-${h.floor}${h.unit}`)[0], false); };

  const code = `${f.floor}${f.unit}`, name = `Flat ${code}${many ? `, Tower ${f.tower}` : ''}`, floors = Array.from({ length: proj.floors }, (_, i) => i + 1), n = left(0);
  return (
    <>
      <div className="grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />
      <span className={`flattag flattag--${f.status}`} ref={tag} aria-hidden="true"><b>{code} {STATUS[f.status].label.toLowerCase()}</b></span>
      {live && <button type="button" className={`avail__far${near ? ' is-on' : ''}`} tabIndex={near ? 0 : -1} aria-hidden={!near} onClick={() => setNear(false)}>{many ? 'See all the towers' : 'See the whole tower'}</button>}
      <div className="tool tool--avail"><div className={`slab avail${many ? ' avail--many' : ''}${page.progress ? ' avail--soon' : ''}`}>
        <h2 id="availability-h">{n === flats.length ? <>All <span className="num">{n}</span> flats are available</> : <><span className="num">{n}</span> of <span className="num">{flats.length}</span> flats <span className="avail__are">{n === 1 ? 'is' : 'are'} </span>available</>}</h2>
        {/* towers that are still going up stand finished behind this card, so it says so */}
        {page.progress && <p className="avail__as">Shown finished, as in {page.when[1]}. <a className="link" href="#progress">See the site now</a></p>}
        <div className="avail__row">
          <div className="seg" role="group" aria-label="Flat type">{[0, 2, 3].map(b => <button key={b} type="button" aria-pressed={filter === b} onClick={() => only(b)}>{b ? <>{b} BHK<span className="num">{left(b)}<span className="sr-only"> available</span></span></> : 'All'}</button>)}</div>
          {many && <div className="seg avail__towers" role="group" aria-label="Tower">{proj.towers.map(t => <button key={t} type="button" aria-label={`Tower ${t}`} aria-pressed={f.tower === t} onClick={() => { if (t !== f.tower) show(like(f, 1, t)[0] || byId.get(`${t}-${code}`)[0]); }}><span className="avail__word">Tower&nbsp;</span>{t}</button>)}</div>}
        </div>
        <div className="board" role="grid" aria-label={`Every flat ${many ? `in Tower ${f.tower}` : 'in the tower'}, by floor`} ref={board} style={{ '--n': proj.floors }} onKeyDown={keys} onPointerMove={slide}>
          {UNITS.map((u, r) => (
            <div key={u} role="row" className={`board__row${r === 2 ? ' is-apart' : ''}`}>
              <span role="rowheader">{u}</span>
              {floors.map(k => { const x = byId.get(`${f.tower}-${k}${u}`)[0], on = x.id === id; return <span key={k} role="gridcell" aria-selected={on}><button type="button" data-flat={x.id} tabIndex={on ? 0 : -1} className={`cell cell--${x.status}${on ? ' is-on' : ''}${filter && x.bhk !== filter ? ' is-dim' : ''}`} aria-label={`${k}${u}, ${x.bhk} BHK, ${STATUS[x.status].label.toLowerCase()}`} onClick={() => show(x)} /></span>; })}
            </div>
          ))}
          <div className="board__row board__floors" aria-hidden="true"><span />{floors.map(k => <span key={k} className="num">{k}</span>)}</div>
        </div>
        <p className="legend" aria-hidden="true">{Object.entries(STATUS).filter(([k]) => flats.some(x => x.status === k)).map(([k, s]) => <span key={k}><i className={`cell cell--${k}`} />{s.label}</span>)}<span className="legend__axis">Floors 1 to {proj.floors}</span></p>
        <div className="flat" aria-live="polite">
          <div className="flat__head"><h3>{name}</h3><b className={`chip chip--${f.status}`}>{STATUS[f.status].label}</b></div>
          <p>{f.bhk} BHK, {area(f)} sq ft, {f.facing.toLowerCase()} facing. <a className="link" href="#view">See its view</a></p>
          {open(f) ? <a className="btn btn--wide" target="_blank" rel="noopener" href={wa(`Hello Tamala Homes, I'm interested in ${name} at Tamala ${page.short} (${f.bhk} BHK, ${area(f)} sq ft, ${f.facing} facing). Please share the price and a time to see it.`)}>Ask about {code} on WhatsApp<Arrow /></a>
            : rest.length ? <div className="instead"><p>{rest.length > 1 ? 'Nearest available' : 'Still available'}</p><div>{rest.map(x => <button key={x.id} type="button" onClick={() => show(x)}>{x.floor}{x.unit}{x.tower !== f.tower && <small>Tower {x.tower}</small>}</button>)}</div></div>
            : <p className="instead instead--none">Every {f.bhk} BHK flat here is taken.{other && <> <Link className="link" to={`/projects/${other[0]}#availability`}>{PAGES[other[0]].short} has {other[1]} available</Link></>}</p>}
        </div>
        <p className="avail__hint">{live ? 'Tap any flat. It lights up if it is available and turns red if it is not. Drag the tower to turn it.' : 'Pick any flat on the board to see its size and side.'}</p>
      </div></div>
    </>
  );
}
