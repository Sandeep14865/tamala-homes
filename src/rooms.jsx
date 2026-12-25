// The flat, room by room. Pick a room from the card or tap it in the model: the camera comes up to it, its floor is tinted and its
// two sides are measured. "Walk through" goes round every room by itself. What the card says is read off the plan (data.js).
import { useEffect, useMemo, useRef, useState } from 'react';
import { stage, slid } from './world/stage.js';
import { useStage } from './World.jsx';
import { tick } from './lib.jsx';
import { PLANS } from './data.js';
import { roomsOf, about, title } from './plan.js';

const nf = v => Math.round(v).toLocaleString('en-IN');

export function RoomTool({ id, as: H = 'h2', extra }) {
  const live = useStage(s => s.state) === 'live', [bhk, setBhk] = useState(stage.study.bhk), [room, setRoom] = useState(null), [walk, setWalk] = useState(false), row = useRef(null);
  const p = PLANS[bhk], rooms = useMemo(() => roomsOf(bhk), [bhk]), r = rooms.find(q => q.id === room);
  const pick = k => { tick(); setWalk(false); setRoom(k); };
  useEffect(() => { stage.study.bhk = bhk; setRoom(k => (PLANS[bhk].rooms.some(q => q.id === k) ? k : null)); }, [bhk]);
  useEffect(() => { stage.study.room = room; stage.study.look = !!room; return () => { stage.study.room = null; stage.study.look = false; }; }, [room]);
  // a room tapped in the model is picked here too
  useEffect(() => { stage.study.tell = k => { setWalk(false); setRoom(o => (o === k ? null : k)); }; return () => { stage.study.tell = null; }; }, []);
  // the walk: three seconds in each room, then back to the whole flat
  useEffect(() => { if (!walk) return; const i = rooms.findIndex(q => q.id === room), t = setTimeout(() => { if (i === rooms.length - 1) { setRoom(null); setWalk(false); } else setRoom(rooms[i + 1].id); }, i < 0 ? 60 : 3000); return () => clearTimeout(t); }, [walk, room, rooms]);
  // the names stand in one long row on a phone: the chosen one, and the one the keyboard stands on, are brought into sight
  const bring = b => { const el = row.current; if (b && el && el.scrollWidth > el.clientWidth + 4) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: stage.calm ? 'auto' : 'smooth' }); };
  useEffect(() => { bring(row.current && row.current.querySelector('[aria-pressed="true"]')); }, [room]);
  return (
    <div className="slab look">
      <div className="look__top"><H id={id}>The flat, room by room</H><div className="seg" role="group" aria-label="Flat type">{[2, 3].map(n => <button key={n} type="button" aria-pressed={bhk === n} onClick={() => { setWalk(false); setBhk(n); }}>{PLANS[n].label}</button>)}</div></div>
      <div className="look__rooms" role="group" aria-label="Rooms" ref={row} onFocus={e => { if (e.target.matches(':focus-visible')) bring(e.target); }}>
        <button type="button" aria-pressed={!room} onClick={() => pick(null)}>Whole flat</button>
        {rooms.map(q => <button key={q.id} type="button" aria-pressed={room === q.id} onClick={() => pick(q.id)} onMouseEnter={() => { stage.study.over = q.id; }} onMouseLeave={() => { stage.study.over = null; }}>{q.name}</button>)}
      </div>
      <div className="look__say" aria-live={walk ? 'off' : 'polite'}>
        <h3>{r ? title(r) : `${p.label}, ${nf(p.area)} sq ft`}{r && <span className="num">{r.w} × {r.d} ft</span>}</h3>
        <p>{r ? about(p, r) : 'Laid out by Vastu: entrance in the east, pooja room north-east, kitchen south-east, master bedroom south-west.'}</p>
      </div>
      {live && <button type="button" className={`btn btn--quiet look__walk${walk ? ' is-on' : ''}`} onClick={() => { if (walk) setWalk(false); else { setRoom(null); setWalk(true); } }}><i aria-hidden="true" />{walk ? 'Stop here' : 'Walk through every room'}</button>}
      {extra}
    </div>
  );
}

// the names of the rooms, over the flat. Where the flat is drawn small they are cut short, and one that would still lie on another
// is left out: the larger room keeps its name. The picked room is measured along two of its walls
const brief = n => n.replace(' bedroom', '').replace('Bedroom', 'Bed');
const lie = (a, b, w) => Math.abs(a.q[0] - b.q[0]) < (a[w] + b[w]) / 2 + 4 && Math.abs(a.q[1] - b.q[1]) < a.h + 2;
export function Rooms({ beat }) {
  const live = useStage(s => s.state) === 'live', box = useRef(null), rule = useRef(null), touch = useRef(null);
  useEffect(() => { if (!live) return; let shown = 0, all = [], wait = 0, seen = 0, last = null;
    const E = stage.engine, M = E.M, S = stage.study;
    const off = E.label(() => {
      const el = box.current, on = stage.view ? Math.min(1, Math.max(0, stage.view.study * 3 - 2)) : 0; if (!el) return; el.style.opacity = on; touch.current.style.pointerEvents = on > 0.9 ? 'auto' : 'none'; if (!on) { if (seen) { seen = 0; rule.current.style.opacity = 0; } return; }
      const F = M.flats[S.bhk]; if (!F) return;
      if (shown !== S.bhk) { shown = S.bhk; wait = 0; last = null; el.textContent = '';
        all = F.rooms.filter(r => r.list !== false).sort((a, b) => b.w * b.d - a.w * a.d).map(r => { const s = document.createElement('span'); s.textContent = brief(r.name); el.append(s); return { s, id: r.id, big: r.w * r.d > 70, name: r.name, at: F.centre(r) }; });
        for (const l of all) { l.short = l.s.offsetWidth; l.h = l.s.offsetHeight; } for (const l of all) l.s.textContent = l.name; for (const l of all) l.long = l.s.offsetWidth; }
      // the scene may still be sliding in while the model behind it stands still: its own place on the screen is taken off
      const D = M.drawer.position, top = slid(beat), put = (x, z, y = 0.05) => { const q = E.where([D.x + x, D.y + y, D.z + z]) || [-999, -999]; return [q[0], q[1] - top]; };
      for (const l of all) { l.q = put(l.at[0], l.at[1]); l.s.style.transform = `translate(${l.q[0].toFixed(1)}px, ${l.q[1].toFixed(1)}px) translate(-50%, -50%)`; }
      // two rules along the walls of the picked room, a tick at each end, the feet in the middle
      const room = S.look && F.rooms.find(r => r.id === S.room), G = rule.current; seen += ((room ? 1 : 0) - seen) * 0.12; if (seen < 0.02 && !room) seen = 0; G.style.opacity = (seen * on).toFixed(2);
      if (room) { const b = F.box(room), x0 = b.x - b.w / 2 + 0.18, x1 = b.x + b.w / 2 - 0.18, z0 = b.z - b.d / 2 + 0.22, z1 = b.z + b.d / 2 - 0.18;
        // the wall in front hides the last of the floor: there the rule ends on top of it
        const far = PLANS[S.bhk].doors.some(d => d.arch && !d.v && d.y === room.y + room.d && d.x < room.x + 2) || room.open ? 0.05 : F.cut;
        [[[x0, z0], [x1, z0], room.w], [[x0, z0], [x0, z1, far], room.d]].forEach(([a, c, ft], i) => { const A = put(...a), C = put(...c), n = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1, u = [(C[1] - A[1]) / n * 6, -(C[0] - A[0]) / n * 6], g = G.children[i], f = v => v.toFixed(1);
          g.children[0].setAttribute('d', `M${f(A[0])} ${f(A[1])}L${f(C[0])} ${f(C[1])}M${f(A[0] + u[0])} ${f(A[1] + u[1])}L${f(A[0] - u[0])} ${f(A[1] - u[1])}M${f(C[0] + u[0])} ${f(C[1] + u[1])}L${f(C[0] - u[0])} ${f(C[1] - u[1])}`);
          const t = g.children[1]; if (t.textContent !== `${ft} ft`) t.textContent = `${ft} ft`; t.setAttribute('x', f((A[0] + C[0]) / 2 + (i ? 9 : 0))); t.setAttribute('y', f((A[1] + C[1]) / 2 + (i ? 5 : 19))); t.setAttribute('text-anchor', i ? 'start' : 'middle'); }); }
      if (S.room !== last) { last = S.room; wait = 0; for (const l of all) l.s.classList.toggle('is-on', l.id === last); }
      if (wait-- > 0) return; wait = 12;
      const w = all.some((a, i) => a.big && all.some((b, j) => b.big && j > i && lie(a, b, 'long'))) ? 'short' : 'long', kept = [], first = all.filter(l => l.id === last), rest = all.filter(l => l.id !== last && (l.big || S.look));
      for (const l of all) if (!first.includes(l) && !rest.includes(l)) l.s.style.opacity = 0;
      for (const l of [...first, ...rest]) { const clear = !kept.some(k => lie(k, l, w)), name = w === 'long' || l.id === last ? l.name : brief(l.name); if (clear) kept.push(l); if (l.s.textContent !== name) l.s.textContent = name; l.s.style.opacity = clear ? (S.look && l.id !== last ? 0.55 : 1) : 0; }
    });
    return off;
  }, [live, beat]);
  const at = e => (live && !stage.study.plan && stage.engine.M.flats[stage.study.bhk] ? stage.engine.roomAt(e.clientX, e.clientY) : null), known = k => PLANS[stage.study.bhk].rooms.some(r => r.id === k && r.list !== false);
  return (
    <>
      <div className="touchflat" ref={touch} aria-hidden="true" onPointerMove={e => { if (e.pointerType !== 'mouse') return; const k = at(e), ok = k && known(k); stage.study.over = ok ? k : null; e.currentTarget.style.cursor = ok ? 'pointer' : ''; }} onPointerLeave={() => { stage.study.over = null; }} onClick={e => { const k = at(e); if (k && known(k) && stage.study.tell) { tick(); stage.study.tell(k); } }} />
      <div className="rooms" ref={box} aria-hidden="true" />
      <svg className="rules" ref={rule} aria-hidden="true"><g><path /><text /></g><g><path /><text /></g></svg>
    </>
  );
}
