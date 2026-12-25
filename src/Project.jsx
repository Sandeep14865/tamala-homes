// One project. Plain walls carry the words and the photographs; between them wide openings look onto the live model: the towers in
// daylight, then after dark, where a lit window is a flat still available, the view from a balcony of it, one flat with its rooms and
// finishes, and the town with the ways to the places people go.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { Link, BASE, Arrow, EASE, FLICK, project as coast, tick, useFocusTrap, Counter } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Beat, Show, Mist } from './beats.jsx';
import { Visit, Footer, Photo, Wall } from './components.jsx';
import { Town } from './town.jsx';
import { RoomTool, Rooms } from './rooms.jsx';
import { Availability } from './avail.jsx';
import { Sight } from './sight.jsx';
import { Finish } from './finish.jsx';
import { useStage } from './World.jsx';
import { stage, direct } from './world/stage.js';
import { project as script } from './scripts.js';
import { PLANS } from './data.js';
import { PAGES, ORDER } from './content.js';

const LINKS = key => [['Availability', '#availability', 'avail'], ['View', '#view', 'sight'], ['Photos', '#gallery', 'gallery'], ['Floor plans', '#plans', 'plan'], ...(key === 'arundelpet' ? [] : [['Finishes', '#finishes', 'finish']]), ['Location', '#location', 'town']];

/* ---------- the flat: its rooms, plus the numbers a buyer compares ---------- */
function PlanFacts() {
  const [bhk, setBhk] = useState(stage.study.bhk), [plan, setPlan] = useState(false), live = useStage(s => s.state) === 'live';
  useEffect(() => stage.onFrame(() => { if (stage.study.bhk !== bhk) setBhk(stage.study.bhk); }), [bhk]);
  useEffect(() => { stage.study.plan = plan; return () => { stage.study.plan = false; }; }, [plan]);
  const p = PLANS[bhk], sq = l => Math.round(l.reduce((s, r) => s + r.w * r.d, 0)).toLocaleString('en-IN');
  return (
    <div className="planfacts">
      <dl><div><dt>Carpet</dt><dd className="num">{sq(p.rooms.filter(r => !r.open))} sq ft</dd></div><div><dt>Balconies</dt><dd className="num">{sq(p.rooms.filter(r => r.open))} sq ft</dd></div><div><dt>Super built-up</dt><dd className="num">{p.area.toLocaleString('en-IN')} sq ft</dd></div></dl>
      {live && <button type="button" className="link" aria-pressed={plan} onClick={() => setPlan(v => !v)}>{plan ? 'Back to the model' : 'See the drawn plan'}</button>}
    </div>
  );
}

/* ---------- photographs on the wall; one opens large, and can be thrown away to close ---------- */
function Lightbox({ g, open, setOpen }) {
  const x = useMotionValue(0), y = useMotionValue(0), dim = useTransform(y, [-360, 0, 360], [0.3, 1, 0.3]), box = useRef(null), closeBtn = useRef(null);
  const step = n => { tick(); setOpen(o => (o + n + g.length) % g.length); };
  const end = (_, i) => { const px = i.offset.x + coast(i.velocity.x), py = i.offset.y + coast(i.velocity.y); if (Math.abs(py) > 220 && Math.abs(py) > Math.abs(px)) { tick(); setOpen(-1); } else if (px < -180) step(1); else if (px > 180) step(-1); };
  useFocusTrap(true, () => [box.current], () => setOpen(-1), () => closeBtn.current);
  useEffect(() => { const k = e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }; document.documentElement.classList.add('is-locked'); addEventListener('keydown', k); return () => { removeEventListener('keydown', k); document.documentElement.classList.remove('is-locked'); }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const Chev = ({ d }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
  return (
    <motion.div className="lightbox" ref={box} role="dialog" aria-modal="true" aria-label={`Photograph ${open + 1} of ${g.length}`} onClick={() => setOpen(-1)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div className="lightbox__scrim" style={{ opacity: dim }} />
      <motion.img key={open} src={`${BASE}/media/img/${g[open][0]}`} alt={g[open][1]} draggable={false} style={{ x, y }} drag dragDirectionLock dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={0.62} onDragEnd={end} onClick={e => e.stopPropagation()} initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={FLICK} />
      <div className="lightbox__bar" onClick={e => e.stopPropagation()}><button type="button" onClick={() => step(-1)} aria-label="Previous photograph"><Chev d="M10 3 5 8l5 5" /></button><span className="num" aria-live="polite">{open + 1} / {g.length}</span><button type="button" onClick={() => step(1)} aria-label="Next photograph"><Chev d="m6 3 5 5-5 5" /></button><button type="button" ref={closeBtn} onClick={() => setOpen(-1)}>Close</button></div>
    </motion.div>
  );
}
// one of the prints moves: a walk into a living room, playing only while it is on screen
function Film() {
  const ref = useRef(null);
  useEffect(() => { const v = ref.current; if (stage.calm) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!v.src) v.src = `${BASE}/media/living.mp4`; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.2 }); io.observe(v); return () => io.disconnect(); }, []);
  return <span className="print" style={{ '--tilt': '-1.6deg' }}><video ref={ref} muted loop playsInline preload="none" poster={`${BASE}/media/living.webp`} aria-label="A slow walk into a living room with a long sofa and a balcony" /></span>;
}
function Gallery({ page }) {
  const [open, setOpen] = useState(-1), g = page.gallery;
  return (
    <Wall id="gallery" label="gallery-h" className="wall--gallery">
      <h2 id="gallery-h">{page.galleryH}</h2>
      <div className={`hang${g.length === 3 ? ' hang--three' : ''}`}>{page.film && <div className="hang__item"><Film /></div>}{g.map(([src, alt], i) => <motion.button key={src} type="button" className="hang__item" onClick={() => setOpen(i)} aria-label={`Open the photograph: ${alt}`} initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.9, ease: EASE, delay: 0.05 * (i % 3) }}><Photo src={src} alt={alt} sizes="(max-width: 700px) 92vw, 46vw" tilt={[1.3, 0.8, -1.1, 1.8, -1.3][i % 5]} /></motion.button>)}</div>
      {createPortal(<AnimatePresence>{open >= 0 && <Lightbox g={g} open={open} setOpen={setOpen} />}</AnimatePresence>, document.body)}
    </Wall>
  );
}

// after the visit form, so nobody is led to another project before they have seen this one
function Others({ page }) {
  return (
    <Wall id="others" label="others-h" className="wall--others">
      <div className="others__top"><h2 id="others-h">Our other two projects</h2><Link className="link" to="/#compare">Compare all three</Link></div>
      <div className="others">{ORDER.filter(k => k !== page.key).map((k, i) => <Link key={k} to={`/projects/${k}`} className="others__one"><Photo src={PAGES[k].cardImg} alt="" pos={PAGES[k].cardPos} sizes="(max-width: 860px) 92vw, 44vw" tilt={i ? 2.4 : -2.2} /><span><b>{PAGES[k].short}</b><span className={`state state--${ORDER.indexOf(k)}`}>{PAGES[k].status}</span><span className="others__say">{PAGES[k].card}</span></span></Link>)}</div>
    </Wall>
  );
}

export default function Project({ page }) {
  useLayoutEffect(() => { document.title = `${page.name}: ${page.title}`; direct(script(page.key), page.key); }, [page]);
  const i = ORDER.indexOf(page.key), [flat, setFlat] = useState(null);
  return (
    <>
      <Nav links={LINKS(page.key)} />
      <main id="main">
        <Beat id="phero" h={1.45} className="beat--side" label="p-h">
          <Mist from={0} to={0.8} />
          <Show from={0} to={0.8} className="side wrap">
            <p className={`state state--${i}`}>{page.status}</p>
            <h1 id="p-h" className={`name${page.short.length > 11 ? ' name--long' : ''}`}><span className="sr-only">Tamala </span>{page.short}</h1>
            <p className="side__say">{page.overviewH}.</p>
            <div className="side__go"><a className="btn" href="#availability">See available flats<Arrow /></a><a className="link" href={`${BASE}/brochures/${page.key}.pdf`} download>Download the brochure</a></div>
          </Show>
        </Beat>
        <Wall id="overview" label="overview-h" className="wall--overview">
          <div className="duo">
            <div>
              <h2 id="overview-h">{page.overviewP}</h2>
              <ul className="rows">{page.facts.map(([k, v]) => <li key={k}><span>{k}</span><span>{v}</span></li>)}</ul>
            </div>
            <div className="pair"><Photo src={page.cardImg} alt={page.cardAlt} pos={page.cardPos} sizes="(max-width: 860px) 70vw, 34vw" tilt={-2} /><Photo src={page.overviewImg[0]} alt={page.overviewImg[1]} sizes="(max-width: 860px) 56vw, 24vw" tilt={3} /></div>
          </div>
        </Wall>
        <Beat id="avail" name="availability" h={2} stop={0.3} className="beat--side beat--avail" label="availability-h"><Availability page={page} onPick={setFlat} /></Beat>
        <Beat id="sight" name="view" h={2.1} stop={0.35} className="beat--side beat--sight" label="view-h"><Sight page={page} flat={flat} /></Beat>
        <Gallery page={page} />
        {page.progress && (
          <Beat id="site" name="progress" h={1.9} stop={0.3} className="beat--side" label="progress-h">
            <Mist />
            <Show from={0.05} to={0.94} className="side wrap progress">
              <h2 id="progress-h">Where the work stands this month</h2>
              <ul>{page.progress.map(([k, v]) => <li key={k}><span>{k}</span><span className="num"><Counter to={v} suffix="%" /></span><motion.i aria-hidden="true" initial="empty" whileInView="full" viewport={{ once: true }}><motion.b variants={{ empty: { scaleX: 0 }, full: { scaleX: v / 100 } }} transition={{ duration: 1.3, ease: EASE, delay: 0.1 }} /></motion.i></li>)}</ul>
              <div className="progress__walk"><Photo src={page.progressImg[0]} alt={page.progressImg[1]} sizes="180px" tilt={-2.4} /><p>Owners get a site walk with our engineer every quarter.</p></div>
            </Show>
          </Beat>
        )}
        <Beat id="plan" name="plans" h={2.1} stop={0.3} className="beat--side beat--flat" label="plans-h"><Rooms beat="plan" /><div className="tool"><RoomTool id="plans-h" extra={<PlanFacts />} /></div></Beat>
        {/* a finished tower has its finishes: only the two that are still to be fitted out let a buyer choose */}
        {page.key !== 'arundelpet' && <Beat id="finish" name="finishes" h={2} stop={0.3} className="beat--side beat--finish" label="finish-h"><Finish page={page} /></Beat>}
        <Beat id="town" name="location" h={2.3} stop={0.34} className="beat--town" label="location-h"><Town page={page} /></Beat>
        <Visit project={page.short} heading={`Visit ${page.short} this week`} lead="Tell us a day. We call to confirm a time and send a car from our office in Brodipet." />
        <Others page={page} />
      </main>
      <Footer />
    </>
  );
}
