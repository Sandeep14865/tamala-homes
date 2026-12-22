// The home page is one day in Guntur: the name at sunrise, three projects through the morning, a tower built by noon, a flat
// opened in the afternoon, the garden before sunset, the whole town at dusk, a visit booked at night.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useTransform, useMotionValueEvent } from 'framer-motion';
import { Link, BASE, Arrow, EASE, srcSet, useNear, useReady } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Beat, Show, useBeat, useStep } from './beats.jsx';
import { Visit, Footer, Photo, gmaps } from './components.jsx';
import { SunTool } from './suntool.jsx';
import { useStage } from './World.jsx';
import { stage, direct } from './world/stage.js';
import { AT } from './world/places.js';
import { clock } from './world/sun.js';
import { home } from './scripts.js';
import { PROJECTS, MAP } from './data.js';
import { PAGES, ORDER, STAGES, AMENITIES } from './content.js';

const LINKS = [['Projects', '#projects', 'p0'], ['Building', '#build', 'build'], ['Flats', '#flats', 'flat'], ['Amenities', '#amenities', 'life'], ['Locations', '#map', 'town']];
const TOWERS = Object.values(PROJECTS).reduce((a, p) => a + p.towers.length, 0), FLATS = Object.values(PROJECTS).reduce((a, p) => a + p.towers.length * p.floors * p.perFloor, 0);

/* ---------- sunrise ---------- */
// on the first scene the pointer is the sun: a small light rides under it and the shadows of the city follow
function HandSun() {
  const ref = useRef(null), live = useStage(s => s.state) === 'live';
  useEffect(() => {
    if (!live || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let x = innerWidth * 0.7, y = innerHeight * 0.3;
    return stage.onFrame((out, p) => { const el = ref.current; if (!el) return; const tx = (stage.pointer[0] * 0.5 + 0.5) * innerWidth, ty = (stage.pointer[1] * 0.5 + 0.5) * innerHeight; x += (tx - x) * 0.16; y += (ty - y) * 0.16; const on = stage.opened && performance.now() - stage.seen < 5000 ? Math.min(1, p.hand) : 0; el.style.opacity = on; if (on > 0.01) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; });
  }, [live]);
  return <i className="handsun" ref={ref} aria-hidden="true" />;
}
function Hero() {
  const ready = useReady();
  const show = d => ({ initial: { opacity: 0, y: 26 }, animate: ready ? { opacity: 1, y: 0 } : {}, transition: { duration: 1, ease: EASE, delay: d } });
  return (
    <Beat id="hero" h={1.6} className="beat--hero" label="hero-h">
      <Show from={0} to={0.42} className="hero wrap">
        <motion.h1 id="hero-h" {...show(2.5)}><span className="sr-only">Tamala Homes: </span>2 and 3 BHK apartments in Guntur</motion.h1>
        <motion.p className="hero__sun" {...show(3.1)}>The sun came up here at {clock(stage.day.rise)} today. <span className="only-fine">Move your pointer to move it.</span></motion.p>
        <motion.div {...show(2.8)}><a className="btn" href="#visit">Book a site visit<Arrow /></a></motion.div>
      </Show>
      <HandSun />
    </Beat>
  );
}

/* ---------- down between the letters and up the road ---------- */
function Dive() {
  return (
    <Beat id="dive" h={2.8} className="beat--dive" label="promise-h">
      <Show from={0.2} to={0.5} className="skytext"><h2 id="promise-h" className="stretch">We build only in Guntur</h2></Show>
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
      <div className="mistside" aria-hidden="true" />
      {i === 0 && <Show from={0} to={0} edge={0.07} className="skytext skytext--intro"><h2>Three projects.<br />One ready, one rising, one about to open.</h2></Show>}
      <Show from={i ? 0.08 : 0.16} to={0.92} className="side wrap">
        <p className={`state state--${i}`}>{p.status}</p>
        <h3 id={`p-${k}`} className="name stretch">{p.short}</h3>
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
    <div className="side wrap build">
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
    </div>
  );
}
const Build = () => <Beat id="build" name="build" h={3.6} stop={0.08} className="beat--side" label="build-h"><div className="mistside" aria-hidden="true" /><Steps /></Beat>;

/* ---------- afternoon: a flat slides out of the tower, and the sun can be moved ---------- */
function Flat() {
  return (
    <Beat id="flat" name="flats" h={3.4} stop={0.46} className="beat--side beat--flat" label="flat-h">
      <Show from={0.02} to={0.27} rise={0} className="mistside" aria-hidden="true" />
      <Show from={0.03} to={0.27} className="side wrap"><h2 className="lift">One flat, taken out of the tower</h2></Show>
      <Rooms />
      <Show from={0.4} to={0.88} rise={30} className="tool"><SunTool head="Watch the sun cross your flat" id="flat-h" /></Show>
    </Beat>
  );
}

// the names of the rooms, over the flat while the sun is being moved
function Rooms() {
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

/* ---------- before sunset: the shared ground ---------- */
function Life() {
  return (
    <Beat id="life" name="amenities" h={3.5} stop={0.1} className="beat--life" label="life-h">
      <div className="mistfoot" aria-hidden="true" />
      <h2 id="life-h" className="sr-only">Amenities: pool, clubhouse, pavilion and play area</h2>
      {AMENITIES.map((m, i) => (
        <Show key={m[0]} from={[0.06, 0.345, 0.6, 0.855][i]} to={[0.255, 0.53, 0.785, 1][i]} edge={0.035} className="life wrap">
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
function Pins({ sel, to }) {
  const refs = useRef({}), live = useStage(s => s.state) === 'live', { p } = useBeat();
  useEffect(() => { if (!live) return; return stage.engine.label(() => {
    const v = p.get(), on = v > 0.2 && v < 1 ? Math.min(1, (v - 0.2) * 9) : 0;
    for (const k in refs.current) { const el = refs.current[k]; if (!el) continue; if (!on) { el.style.opacity = 0; continue; } const a = PLACE[k] || [AT[k][0], 12, AT[k][1]], q = stage.engine.where(a); el.style.opacity = q ? on : 0; if (q) { el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`; el.classList.toggle('is-left', q[0] > innerWidth * (innerWidth < 700 ? 0.56 : 0.86)); } }
  }); }, [live, p]);
  return <div className="pins" aria-hidden="true">{ORDER.map(k => <span key={k} className={`pin pin--home${sel === k ? ' is-on' : ''}`} ref={el => { refs.current[k] = el; }}><b>{PAGES[k].short}</b></span>)}
    {MAP.landmarks.map((l, i) => <span key={l.name} className={`pin${to === i ? ' is-on' : to >= 0 ? ' is-off' : ''}`} ref={el => { refs.current[PIN[i]] = el; }}><b>{l.name}<em className="num">{l.min[sel]} min</em></b></span>)}</div>;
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
      <Pins sel={sel} to={to} />
      <Show from={0.16} to={0.97} className="town wrap">
        <div className="slab town__card">
          <h2 id="map-h">Where we build in Guntur</h2>
          <div className="seg" role="tablist" aria-label="Projects" onKeyDown={keys}>{ORDER.map(k => <button key={k} id={`map-tab-${k}`} type="button" role="tab" aria-selected={sel === k} aria-controls="map-panel" tabIndex={sel === k ? 0 : -1} onClick={() => pick(k)}>{PAGES[k].short}</button>)}</div>
          <div id="map-panel" role="tabpanel" aria-labelledby={`map-tab-${sel}`}>
            <p className="town__lead">Drive times from {p.short}</p>
            <ul className="rows">{MAP.landmarks.map((l, i) => <li key={l.name} className={to === i ? 'is-on' : undefined}><button type="button" className="rows__btn" aria-pressed={to === i} onClick={() => setTo(t => (t === i ? -1 : i))}><span>{l.name}</span><span className="num">{l.min[sel]} min</span></button></li>)}</ul>
          </div>
          <p className="town__links"><button type="button" className="link" aria-expanded={map} onClick={() => setMap(m => !m)}>{map ? 'Close the street map' : 'Open the street map'}</button><a className="link" href={dest ? `https://www.google.com/maps/dir/?api=1&origin=${enc(from)}&destination=${enc(inGuntur(dest.name))}` : gmaps(from)} target="_blank" rel="noopener">Google Maps<Arrow /></a></p>
        </div>
        <AnimatePresence>{map && <motion.div className="slab town__map" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.4, ease: EASE }}><iframe key={src} src={src} title={dest ? `Google map: the way from ${p.short} to ${dest.name}` : `Google map of ${p.place}, Guntur`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></motion.div>}</AnimatePresence>
      </Show>
      <p className="town__note">A model of the town, not a survey. Drive times are for a weekday morning.</p>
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
