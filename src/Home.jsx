// The home page is one day in Guntur: the name as a house full of people, a flight through its O into the morning, three
// projects, a tower built by noon, a flat opened in the afternoon, the garden, the whole town at dusk, a visit booked at night.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useTransform } from 'framer-motion';
import { Link, Arrow, EASE, useReady, tick } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Beat, Show, Mist, useBeat, useStep } from './beats.jsx';
import { Visit, Footer, Photo, gmaps } from './components.jsx';
import { RoomTool, Rooms } from './rooms.jsx';
import { useStage } from './World.jsx';
import { stage, direct } from './world/stage.js';
import { AT } from './world/places.js';
import { home } from './scripts.js';
import { MAP, UNIT_TYPES, flatsFor } from './data.js';
import { PAGES, ORDER, STAGES, AMENITIES } from './content.js';

const LINKS = [['Projects', '#projects', 'p0'], ['Building', '#build', 'build'], ['Flats', '#flats', 'flat'], ['Amenities', '#amenities', 'life'], ['Locations', '#map', 'town']];

/* ---------- the first screen: the name, standing by the water with every flat lived in (world/homes.js) ---------- */
// what most people come for, answered at once: how many flats of a size are available, and where
const LEFT = Object.fromEntries(ORDER.map(k => [k, Object.fromEntries([2, 3].map(b => [b, flatsFor(k).filter(f => f.status === 'available' && f.bhk === b).length]))]));
function Finder() {
  const [bhk, setBhk] = useState(3), area = UNIT_TYPES.find(u => u.bhk === bhk).area.toLocaleString('en-IN');
  return (
    <div className="slab finder">
      <div className="finder__top">
        <h2>Flats available<span className="num">{area} sq ft each</span></h2>
        <div className="seg" role="group" aria-label="Size of the flat">{[2, 3].map(b => <button key={b} type="button" aria-pressed={bhk === b} onClick={() => { if (b !== bhk) tick(); setBhk(b); }}>{b} BHK</button>)}</div>
      </div>
      <ul>{ORDER.map((k, i) => (
        <li key={k}><Link className="finder__row" to={`/projects/${k}#availability`} onClick={() => { stage.ask = bhk; }}>
          <span className={`state state--${i}`} aria-hidden="true" /><span className="finder__name"><b>{PAGES[k].short}</b> {PAGES[k].status}</span>
          <span className="finder__n num"><AnimatePresence mode="popLayout" initial={false}><motion.b key={bhk} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.32, ease: EASE, delay: i * 0.05 }}>{LEFT[k][bhk]}</motion.b></AnimatePresence><span className="sr-only"> {LEFT[k][bhk] === 1 ? 'flat' : 'flats'} of {bhk} BHK</span></span><Arrow />
        </Link></li>))}</ul>
    </div>
  );
}
function Hero() {
  const ready = useReady(), calm = useReducedMotion(), first = useRef(!stage.opened).current;
  // the words come while the camera is still rising on the first visit, sooner on the way back, and at once where nothing flies
  const wait = calm || stage.state === 'none' ? 0 : first ? 2.1 : 1.2;
  const show = d => ({ initial: { opacity: 0, y: 26 }, animate: ready ? { opacity: 1, y: 0 } : {}, transition: { duration: 1, ease: EASE, delay: d } });
  return (
    <Beat id="hero" h={1.6} className="beat--hero" label="hero-h">
      <Show from={0} to={0.4} className="hero wrap">
        <div className="hero__say">
          <motion.h1 id="hero-h" {...show(wait)}><span className="sr-only">Tamala Homes: </span>2 and 3 BHK apartments in Guntur</motion.h1>
          <motion.div className="hero__go" {...show(wait + 0.2)}><a className="btn" href="#visit">Book a site visit<Arrow /></a><a className="link" href="#projects">See the projects</a></motion.div>
        </div>
        <motion.div className="hero__find" {...show(wait + 0.45)}><Finder /></motion.div>
      </Show>
    </Beat>
  );
}

/* ---------- over the water, through the O of the name, and out over the town ---------- */
function Dive() {
  return (
    <Beat id="dive" h={2.8} className="beat--dive" label="promise-h">
      <Show from={0.2} to={0.5} className="skytext"><h2 id="promise-h">We build only in Guntur</h2></Show>
      <Show from={0.62} to={0.93} className="skytext skytext--small">
        <p>Every flat is handed over with its approved plan, its title papers and one person at our office who answers your calls until the last key is given.</p>
      </Show>
    </Beat>
  );
}

/* ---------- morning: the three projects ---------- */
function ProjectScene({ k, i }) {
  const p = PAGES[k], fact = n => (p.facts.find(f => f[0] === n) || [, ''])[1];
  return (
    <Beat id={`p${i}`} name={i ? `project-${k}` : 'projects'} h={i ? 2.1 : 2.4} stop={0.22} className="beat--side" label={`p-${k}`}>
      <Mist from={i ? 0.07 : 0.13} />
      {i === 0 && <Show from={0} to={0} edge={0.07} className="skytext skytext--intro"><h2>Three projects.<br />{['One ready,', 'one rising,', 'one about to open.'].map(s => <span key={s}>{s} </span>)}</h2></Show>}
      <Show from={i ? 0.08 : 0.16} to={0.92} className="side wrap">
        <p className={`state state--${i}`}>{p.status}</p>
        <h3 id={`p-${k}`} className="name">{p.short}</h3>
        <p className="side__say">{p.card}</p>
        <dl className="factline"><div><dt>Flats</dt><dd>{fact('Flats')}</dd></div><div><dt>{fact('Towers') ? 'Towers' : 'Tower'}</dt><dd>{fact('Towers') || fact('Tower')}</dd></div><div><dt>Sizes</dt><dd>{fact('Sizes')}</dd></div></dl>
        <div className="side__go">
          <Link className="btn" to={`/projects/${k}`}>See {p.short}<Arrow /></Link>
          <Photo src={p.cardImg} alt={p.cardAlt} pos={p.cardPos} sizes="220px" tilt={i % 2 ? 2.5 : -3} />
        </div>
      </Show>
    </Beat>
  );
}

/* ---------- noon: a tower goes up ---------- */
function Steps() {
  const i = useStep(4, 0.06, 0.96), { p } = useBeat(), grow = useTransform(() => Math.min(1, Math.max(0, (p.get() - 0.04) / 0.94)));
  return (
    <>
    <Show from={0.07} to={0.94} rise={0} className="stageprint" aria-hidden="true"><AnimatePresence>{STAGES.map((s, n) => n === i && (
      <motion.div key={s[2]} initial={{ opacity: 0, y: 70, rotate: 7 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -26, rotate: -3 }} transition={{ duration: 0.7, ease: EASE }}><Photo src={s[2]} alt="" sizes="(max-width: 860px) 34vw, 260px" tilt={[2.6, -2, 2.2, -2.8][n]} /></motion.div>))}</AnimatePresence></Show>
    <Show from={0.02} to={0.955} className="side wrap build">
      <h2 id="build-h">Four stages from booking to keys</h2>
      <div className="steps">
        <span className="steps__line" aria-hidden="true"><motion.i style={{ scaleY: grow }} /></span>
        <ol>{STAGES.map((s, n) => (
          <li key={s[0]} className={n === i ? 'is-on' : n < i ? 'is-done' : undefined}>
            <h3>{s[0]}</h3>
            <div className="steps__more"><p>{s[1]}</p></div>
          </li>
        ))}</ol>
      </div>
    </Show>
    </>
  );
}
const Build = () => <Beat id="build" name="build" h={3.6} stop={0.08} className="beat--side" label="build-h"><Mist /><Steps /></Beat>;

/* ---------- a flat slides out of the tower, and can be looked at room by room ---------- */
function Flat() {
  return (
    <Beat id="flat" name="flats" h={3.4} stop={0.46} className="beat--side beat--flat" label="flat-h">
      <Mist to={0.26} />
      <Show from={0.03} to={0.27} className="side wrap"><h2 className="lift">One flat, taken out of the tower</h2></Show>
      <Rooms beat="flat" />
      <Show from={0.4} to={0.88} rise={30} className="tool"><RoomTool id="flat-h" /></Show>
    </Beat>
  );
}

/* ---------- before sunset: the shared ground ---------- */
function Life() {
  return (
    <Beat id="life" name="amenities" h={3.5} stop={0.1} className="beat--life" label="life-h">
      <Mist side="foot" />
      <h2 id="life-h" className="sr-only">Amenities: pool, clubhouse, pavilion and play area</h2>
      {AMENITIES.map((m, i) => (
        <Show key={m[0]} from={[0.06, 0.345, 0.6, 0.855][i]} to={[0.255, 0.53, 0.785, 0.95][i]} edge={0.035} className="life wrap">
          <div><h3>{m[0]}</h3><p>{m[1]}</p></div>
          <Photo src={m[2]} alt={m[3]} sizes="(max-width: 700px) 40vw, 300px" tilt={i % 2 ? 2 : -2.4} />
        </Show>
      ))}
    </Beat>
  );
}

/* ---------- dusk: the town, and how long it takes to get around it ---------- */
const PIN = ['station', 'hospital', 'brodipet', 'ring', 'nh16'];
const PLACE = { arundelpet: [AT.arundelpet[0] + 4, 34, AT.arundelpet[1]], 'amaravati-road': [AT.amaravati[0], 44, AT.amaravati[1]], gorantla: [-16, 56, -716] };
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
        const q = stage.engine.where(PLACE[k] || [AT[k][0], 12, AT[k][1]]), hid = !q || q[0] < card + 8; el.style.opacity = hid ? 0 : on; if (!q) continue;
        el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; if (!hid) at[k] = q;
      }
      if (!on || wait-- > 0) return; wait = 20;
      // the three projects choose first, then the place that was picked, then the rest
      const put = [], picked = k => refs.current[k].classList.contains('is-on'), order = Object.keys(at).sort((a, b) => (picked(b) - picked(a)) || (!!PLACE[b] - !!PLACE[a]));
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
function Town() {
  const [sel, setSel] = useState('arundelpet'), [to, setTo] = useState(-1), [map, setMap] = useState(false);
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
          <h2 id="map-h">Where we build in Guntur</h2>
          <div className="seg" role="tablist" aria-label="Projects" onKeyDown={keys}>{ORDER.map(k => <button key={k} id={`map-tab-${k}`} type="button" role="tab" aria-selected={sel === k} aria-controls="map-panel" tabIndex={sel === k ? 0 : -1} onClick={() => pick(k)}>{PAGES[k].short}</button>)}</div>
          <div id="map-panel" role="tabpanel" aria-labelledby={`map-tab-${sel}`}>
            <p className="town__lead">Drive times from {p.short}</p>
            <ul className="rows">{MAP.landmarks.map((l, i) => <li key={l.name} className={to === i ? 'is-on' : undefined}><button type="button" className="rows__btn" aria-pressed={to === i} onClick={() => setTo(t => (t === i ? -1 : i))}><span>{l.name}</span><span className="num">{l.min[sel]} min</span></button></li>)}</ul>
          </div>
          <p className="town__links"><button type="button" className="link" aria-expanded={map} onClick={() => setMap(m => !m)}>{map ? 'Close the street map' : 'Open the street map'}</button><a className="link" href={dest ? `https://www.google.com/maps/dir/?api=1&origin=${enc(from)}&destination=${enc(inGuntur(dest.name))}` : gmaps(from)} target="_blank" rel="noopener">Google Maps<Arrow /></a></p>
          <p className="town__note">The town here is a model, not a survey. Times are for a weekday morning.</p>
        </div>
        <AnimatePresence>{map && <motion.div className="slab town__map" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.4, ease: EASE }}><iframe key={src} src={src} title={dest ? `Google map: the way from ${p.short} to ${dest.name}` : `Google map of ${p.place}, Guntur`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></motion.div>}</AnimatePresence>
      </Show>
    </>
  );
}

export default function Home() {
  useLayoutEffect(() => { document.title = 'Tamala Homes: 2 and 3 BHK apartments in Guntur'; direct(home, 'home'); }, []);
  return (
    <>
      <Nav links={LINKS} />
      <main id="main">
        <Hero />
        <Dive />
        {ORDER.map((k, i) => <ProjectScene key={k} k={k} i={i} />)}
        <Build />
        <Flat />
        <Life />
        <Beat id="town" name="map" h={2.5} stop={0.34} className="beat--town" label="map-h"><Town /></Beat>
        <Visit heading="Site visits, seven days a week" lead="Tell us the project and a day. We call to confirm a time and send a car from the office in Brodipet." />
      </main>
      <Footer />
    </>
  );
}
