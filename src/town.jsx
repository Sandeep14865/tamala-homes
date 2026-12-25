// Dusk: the whole town, and how long it takes to get around it. On the home page and, with its project already picked, on every project's page.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Arrow, EASE } from './lib.jsx';
import { Show, useBeat } from './beats.jsx';
import { gmaps } from './components.jsx';
import { useStage } from './World.jsx';
import { stage } from './world/stage.js';
import { AT, HOME, PIN } from './world/places.js';
import { MAP } from './data.js';
import { PAGES, ORDER } from './content.js';

function Pins({ sel, to, away }) {
  const refs = useRef({}), live = useStage(s => s.state) === 'live', { p } = useBeat();
  // each name stands to the right of its place, or to the left where it would run off the screen or into another name. Where
  // there is room on neither side only the light stays, unless it was picked. A place the card covers is left out
  useEffect(() => { if (!live) return; let size = {}, card = null, seen = 0, wait = 0; const side = {}, again = () => { size = {}; seen = wait = 0; }; addEventListener('resize', again);
    const off = stage.engine.label(() => {
      const v = p.get(), on = v > 0.2 && v < 1 ? Math.min(1, (v - 0.2) * 9) : 0;
      if (on && !seen++) { const c = document.querySelector('.town__card'); card = c && innerWidth > innerHeight * 0.92 ? c.getBoundingClientRect().right : 0; }
      const at = {}, names = Object.keys(refs.current).filter(k => refs.current[k]);
      for (const k of names) {
        const el = refs.current[k]; if (!on) { el.style.opacity = 0; continue; }
        const q = stage.engine.where(HOME[k] || [AT[k][0], 12, AT[k][1]]), hid = !q || q[0] < card + 8; el.style.opacity = hid ? 0 : on; if (!q) continue;
        el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; if (!hid) at[k] = q;
      }
      if (!on || wait-- > 0) return; wait = 20;
      // the three projects choose first, then the place that was picked, then the rest
      const put = [], picked = k => refs.current[k].classList.contains('is-on'), order = Object.keys(at).sort((a, b) => (picked(b) - picked(a)) || (!!HOME[b] - !!HOME[a]));
      for (const k of order) {
        const el = refs.current[k], b = el.firstChild, [x, y] = at[k], s = size[k] = size[k] || [b.offsetWidth, b.offsetHeight];
        const box = left => (left ? [x - 12 - s[0], x - 12] : [x + 12, x + 12 + s[0]]), free = left => { const [l, r] = box(left); return l > card + 6 && r < innerWidth - (stage.tall ? 6 : 20) && !put.some(o => l < o[1] + 4 && r > o[0] - 4 && Math.abs(y - o[2]) < s[1] + 1); };
        const was = side[k] || 0, now = free(was) ? was : free(!was) ? !was : null, left = now === null ? x + 18 + s[0] > innerWidth : now;
        el.classList.toggle('is-shy', now === null && !picked(k)); el.classList.toggle('is-left', !!left); if (now !== null) side[k] = now; if (now !== null || picked(k)) put.push([...box(left), y]);
      }
    });
    return () => { off(); removeEventListener('resize', again); };
  }, [live, p, sel]);
  return <div className="pins" aria-hidden="true" style={away ? { visibility: 'hidden' } : undefined}>{ORDER.map(k => <span key={k} className={`pin pin--home${sel === k ? ' is-on' : ''}`} ref={el => { refs.current[k] = el; }}><b>{PAGES[k].short}</b></span>)}
    {MAP.landmarks.map((l, i) => <span key={l.name} className={`pin${to === i ? ' is-on' : to >= 0 ? ' is-off' : ''}`} ref={el => { refs.current[PIN[i]] = el; }}><b>{l.name.startsWith('Government ') && <i>Government </i>}{l.name.replace('Government ', '')}<em className="num">{l.min[sel]} min</em></b></span>)}</div>;
}
const enc = encodeURIComponent, inGuntur = q => `${q}, Guntur, Andhra Pradesh`;
// page: the project whose page this is; the home page has none and lets a visitor choose
export function Town({ page }) {
  const [sel, setSel] = useState(page ? page.key : 'arundelpet'), [to, setTo] = useState(-1), [map, setMap] = useState(false);
  const p = PAGES[sel], from = inGuntur(p.place), dest = to >= 0 ? MAP.landmarks[to] : null;
  useEffect(() => { stage.way.from = ORDER.indexOf(sel); stage.way.pick = to; }, [sel, to]);
  const src = dest ? `https://www.google.com/maps?saddr=${enc(from)}&daddr=${enc(inGuntur(dest.name))}&output=embed` : `https://www.google.com/maps?q=${p.ll}&z=15&output=embed`;
  const pick = k => { setSel(k); setTo(-1); };
  const keys = e => { const i = ORDER.indexOf(sel), n = ORDER.length, j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]; if (j === undefined) return; e.preventDefault(); pick(ORDER[j]); document.getElementById(`map-tab-${ORDER[j]}`).focus(); };
  return (
    <>
      <Pins sel={sel} to={to} away={map} />
      <Show from={0.16} to={0.97} className="town wrap">
        <div className="slab town__card">
          <h2 id={page ? 'location-h' : 'map-h'}>{page ? `Getting around from ${page.short}` : 'Where we build in Guntur'}</h2>
          {!page && <div className="seg" role="tablist" aria-label="Projects" onKeyDown={keys}>{ORDER.map(k => <button key={k} id={`map-tab-${k}`} type="button" role="tab" aria-selected={sel === k} aria-controls="map-panel" tabIndex={sel === k ? 0 : -1} onClick={() => pick(k)}>{PAGES[k].short}</button>)}</div>}
          <div id="map-panel" {...(page ? {} : { role: 'tabpanel', 'aria-labelledby': `map-tab-${sel}` })}>
            <p className="town__lead">{page ? 'Drive times on a weekday morning' : `Drive times from ${p.short}`}</p>
            <ul className="rows">{MAP.landmarks.map((l, i) => <li key={l.name} className={to === i ? 'is-on' : undefined}><button type="button" className="rows__btn" aria-pressed={to === i} onClick={() => setTo(t => (t === i ? -1 : i))}><span>{l.name}</span><span className="num">{l.min[sel]} min</span></button></li>)}</ul>
          </div>
          <p className="town__links"><button type="button" className="link" aria-expanded={map} onClick={() => setMap(m => !m)}>{map ? 'Close the street map' : 'Open the street map'}</button><a className="link" href={dest ? `https://www.google.com/maps/dir/?api=1&origin=${enc(from)}&destination=${enc(inGuntur(dest.name))}` : gmaps(from)} target="_blank" rel="noopener">Google Maps<Arrow /></a></p>
          <p className="town__note">The town here is a model, not a survey.{!page && ' Times are for a weekday morning.'}</p>
        </div>
        <AnimatePresence>{map && <motion.div className="slab town__map" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.4, ease: EASE }}><iframe key={src} src={src} title={dest ? `Google map: the way from ${p.short} to ${dest.name}` : `Google map of ${p.place}, Guntur`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></motion.div>}</AnimatePresence>
      </Show>
    </>
  );
}
