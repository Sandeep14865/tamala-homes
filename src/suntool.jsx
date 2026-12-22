// Drag the sun along its arc and see where it falls in the flat. The light on the model is worked out from Guntur's real
// sun for the chosen day; the sentence under it comes from the same sum, room by room.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { stage } from './world/stage.js';
import { clock, dayOf } from './world/sun.js';
import { useStage } from './World.jsx';
import { PLANS } from './data.js';

const YEAR = new Date().getFullYear();
const DAYS = [['Today', null], ['May', new Date(YEAR, 4, 15)], ['December', new Date(YEAR, 11, 21)]];
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const low = n => (/^(Bedroom|Bath) \d/.test(n) ? n : `the ${n.toLowerCase()}`);

export function SunTool({ head, lead, id, as: H = 'h2', extra }) {
  const live = useStage(s => s.state) === 'live', uid = useId();
  const [bhk, setBhk] = useState(stage.study.bhk), [when, setWhen] = useState(0), [hour, setHour] = useState(15.4), [sun, setSun] = useState([]), touched = useRef(false), arc = useRef(null);
  const date = DAYS[when][1] || stage.now, day = useMemo(() => dayOf(date), [date]);
  useEffect(() => { stage.study.bhk = bhk; }, [bhk]);
  useEffect(() => { stage.study.date = DAYS[when][1]; }, [when]);
  useEffect(() => { stage.study.hour = hour; }, [hour]);
  useEffect(() => () => { stage.study.hour = null; stage.study.date = null; }, []);
  useEffect(() => { if (!live) return; const t = setTimeout(() => setSun((stage.engine.sunIn(hour, date) || []).filter(r => r.share > 0.035).sort((a, b) => b.share - a.share)), 50); return () => clearTimeout(t); }, [live, hour, date, bhk]);
  // until someone takes hold of it, the sun drifts by itself, so the idea is clear at a glance
  useEffect(() => { if (stage.calm) return; let dir = 1; const t = setInterval(() => { if (touched.current || !stage.view || stage.view.study < 0.6) return; setHour(h => { if (h > day.set - 0.7) dir = -1; if (h < day.rise + 0.7) dir = 1; return +(h + dir * 0.05).toFixed(2); }); }, 60); return () => clearInterval(t); }, [day]);
  const k = Math.min(1, Math.max(0, (hour - day.rise) / (day.set - day.rise))), x = 4 + k * 92, y = 44 - Math.sin(k * Math.PI) * 38;
  const move = useCallback(e => { const r = arc.current.getBoundingClientRect(), v = Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width - 0.04) / 0.92)); touched.current = true; setHour(+(day.rise + v * (day.set - day.rise)).toFixed(2)); }, [day]);
  const inside = sun.filter(r => !r.open), out = sun.filter(r => r.open);
  const say = !sun.length ? 'No direct sun inside at this hour.' : inside.length ? `Direct sun in ${list(inside.slice(0, 3).map(r => low(r.name)))}.` : `Sun only on ${list(out.map(r => low(r.name)))}.`;
  const types = <div className="seg" role="group" aria-label="Flat type">{[2, 3].map(n => <button key={n} type="button" aria-pressed={bhk === n} onClick={() => setBhk(n)}>{PLANS[n].label}</button>)}</div>;
  // where the model can't run there is no sun to move: the card says how the flat is laid out instead
  if (!live) return <div className="slab suntool"><H id={id}>How your flat is laid out</H>{extra && <div className="suntool__row">{types}</div>}<p className="suntool__plain">Both flats follow Vastu: the entrance faces east, the pooja room sits in the north-east, the kitchen in the south-east and the master bedroom in the south-west.</p>{extra}</div>;
  return (
    <div className="slab suntool">
      <H id={id}>{head}</H>{lead && <p className="suntool__lead">{lead}</p>}
      <div className="suntool__row">
        {types}
        <div className="seg" role="group" aria-label="Day of the year">{DAYS.map(([l], i) => <button key={l} type="button" aria-pressed={when === i} onClick={() => { setWhen(i); const d = dayOf(DAYS[i][1] || stage.now); setHour(h => Math.min(d.set - 0.1, Math.max(d.rise + 0.1, h))); }}>{l}</button>)}</div>
      </div>
      <div className="sunarc" ref={arc} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={e => { if (e.buttons) move(e); }}>
        <svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path d={`M${Array.from({ length: 41 }, (_, i) => `${(4 + (i / 40) * 92).toFixed(2)} ${(44 - Math.sin((i / 40) * Math.PI) * 38).toFixed(2)}`).join('L')}`} vectorEffect="non-scaling-stroke" /><path className="sunarc__ground" d="M0 44H100" vectorEffect="non-scaling-stroke" /></svg>
        <i className="sunarc__sun" style={{ left: `${x}%`, top: `${y * 2}%` }} aria-hidden="true" />
        <label className="sr-only" htmlFor={uid}>Hour of the day</label>
        <input id={uid} type="range" min={day.rise.toFixed(2)} max={day.set.toFixed(2)} step="0.05" value={hour} aria-valuetext={`${clock(hour)}. ${say}`} onChange={e => { touched.current = true; setHour(+e.target.value); }} />
        <span className="sunarc__e" aria-hidden="true">East {clock(day.rise)}</span><span className="sunarc__w" aria-hidden="true">West {clock(day.set)}</span>
      </div>
      <p className="suntool__say" aria-live="off"><b className="num">{clock(hour)}</b>{say}</p>
      {extra}
      <p className="suntool__note">Worked out for a flat with nothing built in front of it.</p>
    </div>
  );
}

// the names of the rooms, over the flat while the sun is being moved
export function Rooms() {
  const live = useStage(s => s.state) === 'live', box = useRef(null);
  useEffect(() => { if (!live) return; let shown = 0, els = [];
    const off = stage.engine.label(() => {
      const el = box.current, on = stage.view ? Math.min(1, Math.max(0, stage.view.study * 3 - 2)) : 0, M = stage.engine.M; if (!el) return; el.style.opacity = on; if (!on) return;
      if (shown !== stage.study.bhk && M.flats[stage.study.bhk]) { shown = stage.study.bhk; el.textContent = ''; els = M.flats[shown].rooms.filter(r => r.w * r.d > 70 && r.list !== false).map(r => { const s = document.createElement('span'); s.textContent = r.name; el.append(s); return [s, M.flats[shown].centre(r)]; }); }
      const D = M.drawer.position; for (const [s, [x, z]] of els) { const q = stage.engine.where([D.x + x, D.y + 0.2, D.z + z]); if (q) s.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px) translate(-50%, -50%)`; }
    });
    return off;
  }, [live]);
  return <div className="rooms" ref={box} aria-hidden="true" />;
}

