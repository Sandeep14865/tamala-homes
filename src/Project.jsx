// One project. Limewashed walls carry the words and the photographs; between them wide openings look onto the live model:
// the towers in daylight, one flat with the sun in it, and the towers after dark, where a lit window is a flat still free.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { Link, BASE, Arrow, EASE, FLICK, project as coast, tick, useNear, useFocusTrap, Counter } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Beat, Show, Mist } from './beats.jsx';
import { Visit, Footer, Photo, gmaps, wa } from './components.jsx';
import { SunTool, Rooms } from './suntool.jsx';
import { useStage } from './World.jsx';
import { stage, direct, slid } from './world/stage.js';
import { project as script } from './scripts.js';
import { PROJECTS, PLANS, MAP, STATUS, flatsFor } from './data.js';
import { PAGES, ORDER } from './content.js';

const LINKS = [['Floor plans', '#plans', 'plan'], ['Inside', '#gallery', 'gallery'], ['Location', '#location', 'location'], ['Availability', '#availability', 'avail']];

export function Wall({ id, label, className = '', children }) {
  return (
    <section className={`wall ${className}`} id={id} aria-labelledby={label}>
      <div className="wall__light" aria-hidden="true"><i /><img src={`${BASE}/media/light/palm.webp`} alt="" width="1000" height="867" decoding="async" /></div>
      <div className="wrap wall__in">{children}</div>
    </section>
  );
}

/* ---------- availability: pick a flat on the towers, or from the lists ---------- */
function Availability({ page }) {
  const proj = PROJECTS[page.key], live = useStage(s => s.state) === 'live';
  const flats = useMemo(() => flatsFor(page.key), [page.key]), byId = useMemo(() => new Map(flats.map((f, i) => [f.id, [f, i]])), [flats]);
  const [id, setId] = useState(() => ([...flats].reverse().find(f => f.status === 'available' && f.bhk === 3) || flats[flats.length - 1]).id), [filter, setFilter] = useState(0);
  const [f, index] = byId.get(id), box = useRef(null), tag = useRef(null), drag = useRef(null);
  useEffect(() => { if (live) stage.engine.M.status.show(page.key, flats); }, [live, page.key, flats]);
  useEffect(() => { stage.avail = { key: page.key, flat: f, index, bhk: filter }; }, [page.key, f, index, filter]);
  useEffect(() => { stage.spin = stage.spun = 0; }, [page.key]);
  // the chosen flat's own label, held to it as the tower turns
  useEffect(() => { if (!live) return; return stage.engine.label(() => { const el = tag.current; if (!el) return; const on = stage.view ? stage.view.avail : 0; el.style.opacity = on > 0.7 ? 1 : 0; if (on < 0.7) return; const a = stage.avail, c = stage.engine.M.status.cell(a.key, a.flat.towerIndex, a.flat.floor, a.flat.unit), q = stage.engine.where([c.x, c.y + c.h / 2, c.z]); if (q) el.style.transform = `translate(${Math.min(innerWidth - 84, Math.max(84, q[0])).toFixed(1)}px, ${(Math.max(stage.tall ? 104 : 120, q[1]) - slid('avail')).toFixed(1)}px)`; }); }, [live]);
  // when a flat is chosen from the lists the model turns to show its side of the tower
  const face = x => { const want = { A: -128, B: -34, C: 136, D: 30 }[x.unit]; let d = (want + 30 - stage.spin) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; stage.spin += d; };
  const show = x => { setId(x.id); face(x); };
  const pick = patch => { const n = { tower: f.tower, floor: f.floor, unit: f.unit, ...patch }; show(byId.get(`${n.tower}-${n.floor}${n.unit}`)[0]); };
  // one size only: the flat on the card is then one of that size too, a free one as near as there is
  const only = b => {
    setFilter(b); if (!b || f.bhk === b) return;
    const far = x => (x.status === 'available' ? 0 : x.status === 'booked' ? 1000 : 2000) + (x.tower === f.tower ? 0 : 100) + Math.abs(x.floor - f.floor);
    show(flats.filter(x => x.bhk === b).reduce((a, x) => (far(x) < far(a) ? x : a)));
  };
  // nothing of this size left here: say where there is
  const none = f.status === 'sold' && !flats.some(x => x.bhk === f.bhk && x.status === 'available'), next = none && ORDER.map(k => [k, flatsFor(k).filter(x => x.bhk === f.bhk && x.status === 'available').length]).find(([, n]) => n);
  const down = e => { drag.current = { x: e.clientX, spin: stage.spin, far: 0, last: [e.clientX, performance.now()], v: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { const d = drag.current; if (!d) return; const n = performance.now(); d.v = (e.clientX - d.last[0]) / Math.max(1, n - d.last[1]); d.last = [e.clientX, n]; d.far = Math.max(d.far, Math.abs(e.clientX - d.x)); stage.spin = d.spin - (e.clientX - d.x) * 0.28; };
  const up = e => { const d = drag.current; drag.current = null; if (!d) return; if (d.far > 5) { stage.spin -= coast(d.v * 1000, 0.99) * 0.28; return; } if (!live) return; const h = stage.engine.pick(e.clientX, e.clientY); if (h) { const k = `${proj.towers[h.tower]}-${h.floor}${h.unit}`; tick(); setId(k); if (filter && byId.get(k)[0].bhk !== filter) setFilter(0); } };
  const name = `Flat ${f.floor}${f.unit}${proj.towers.length > 1 ? `, Tower ${f.tower}` : ''}`, free = b => flats.filter(x => x.bhk === b && x.status === 'available').length;
  return (
    <>
      <div className="grab" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />
      <span className={`flattag flattag--${f.status}`} ref={tag} aria-hidden="true"><b>{f.floor}{f.unit} {STATUS[f.status].label.toLowerCase()}</b></span>
      <div className="tool tool--avail"><div className="slab avail">
        <h2 id="availability-h">A lit window is a flat still free</h2>
        <p className="avail__count"><span><b className="num">{free(2)}</b> free, 2 BHK</span><span><b className="num">{free(3)}</b> free, 3 BHK</span></p>
        <div className="seg seg--fill" role="group" aria-label="Show flats">{[[0, 'All'], [2, '2 BHK'], [3, '3 BHK']].map(([v, l]) => <button key={v} type="button" aria-pressed={filter === v} onClick={() => only(v)}>{l}</button>)}</div>
        <div className="picker">
          {proj.towers.length > 1 && <label>Tower<select value={f.tower} onChange={e => pick({ tower: e.target.value })}>{proj.towers.map(t => <option key={t}>{t}</option>)}</select></label>}
          <label>Floor<select value={f.floor} onChange={e => pick({ floor: +e.target.value })}>{Array.from({ length: proj.floors }, (_, i) => proj.floors - i).map(n => <option key={n}>{n}</option>)}</select></label>
          <label>Flat<select value={f.unit} onChange={e => pick({ unit: e.target.value })}>{(filter === 2 ? ['A', 'B'] : filter === 3 ? ['C', 'D'] : ['A', 'B', 'C', 'D']).map(u => <option key={u}>{u}</option>)}</select></label>
        </div>
        <div className="flat" aria-live="polite">
          <h3>{name}</h3>
          <p><i className={`lamp lamp--${f.status}`} />{STATUS[f.status].label}. {f.bhk} BHK, {f.area.toLocaleString('en-IN')} sq ft, {f.facing} facing.</p>
          {f.status !== 'sold' ? <a className="btn btn--wide" target="_blank" rel="noopener" href={wa(`Hello Tamala Homes, I'm interested in ${name} at Tamala ${page.short} (${f.bhk} BHK, ${f.area.toLocaleString('en-IN')} sq ft, ${f.facing} facing). Please share the price and a time to see it.`)}>Ask about {f.floor}{f.unit} on WhatsApp<Arrow /></a> : <p className="flat__gone">{none ? <>Every {f.bhk} BHK flat here is taken.{next && <> <Link className="link" to={`/projects/${next[0]}#availability`}>{PAGES[next[0]].short} has {next[1]} free</Link></>}</> : 'This one has gone. The lit windows are free.'}</p>}
        </div>
        <p className="avail__hint">{live ? 'Drag the towers to turn them. Tap a window to see its flat.' : 'Choose a floor and a flat above.'}</p>
      </div></div>
    </>
  );
}

/* ---------- the flat: the sun tool, plus the numbers a buyer compares ---------- */
function PlanFacts() {
  const [bhk, setBhk] = useState(stage.study.bhk), [plan, setPlan] = useState(false), [room, setRoom] = useState(null), live = useStage(s => s.state) === 'live';
  useEffect(() => stage.onFrame(() => { if (stage.study.bhk !== bhk) { setBhk(stage.study.bhk); setRoom(null); } }), [bhk]);
  useEffect(() => { stage.study.plan = plan; return () => { stage.study.plan = false; }; }, [plan]);
  useEffect(() => { stage.study.room = room; return () => { stage.study.room = null; }; }, [room]);
  const p = PLANS[bhk], sq = l => Math.round(l.reduce((s, r) => s + r.w * r.d, 0)).toLocaleString('en-IN'), rooms = p.rooms.filter(r => r.list !== false);
  return (
    <div className="planfacts">
      <dl><div><dt>Carpet</dt><dd className="num">{sq(p.rooms.filter(r => !r.open))}</dd></div><div><dt>Balconies</dt><dd className="num">{sq(p.rooms.filter(r => r.open))}</dd></div><div><dt>Super built-up</dt><dd className="num">{p.area.toLocaleString('en-IN')}</dd></div></dl>
      <p className="planfacts__unit">All in square feet.</p>
      {live && <button type="button" className="link" aria-pressed={plan} onClick={() => setPlan(v => !v)}>{plan ? 'Back to the model' : 'See the drawn plan'}</button>}
      <details className="roomlist"><summary>Every room's size</summary><ul onMouseLeave={() => setRoom(null)}>{rooms.map(r => <li key={r.id}><button type="button" className={room === r.id ? 'is-on' : undefined} aria-pressed={room === r.id} onMouseEnter={() => setRoom(r.id)} onFocus={() => setRoom(r.id)} onClick={() => setRoom(r.id)}><span>{r.name}</span><span className="num">{r.w} × {r.d} ft</span></button></li>)}</ul></details>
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
      <h2 id="gallery-h">Inside a finished flat</h2>
      <div className="hang"><div className="hang__item"><Film /></div>{g.map(([src, alt], i) => <motion.button key={src} type="button" className="hang__item" onClick={() => setOpen(i)} aria-label={`Open the photograph: ${alt}`} initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.9, ease: EASE, delay: 0.05 * (i % 3) }}><Photo src={src} alt={alt} sizes="(max-width: 700px) 92vw, 46vw" tilt={[1.3, 0.8, -1.1, 1.8, -1.3][i % 5]} /></motion.button>)}</div>
      {createPortal(<AnimatePresence>{open >= 0 && <Lightbox g={g} open={open} setOpen={setOpen} />}</AnimatePresence>, document.body)}
    </Wall>
  );
}

function Location({ page }) {
  const box = useRef(null), near = useNear(box), place = `${page.place}, Guntur, Andhra Pradesh`, others = ORDER.filter(k => k !== page.key);
  return (
    <Wall id="location" label="location-h" className="wall--location">
      <div className="duo">
        <div>
          <h2 id="location-h">Getting around from {page.short}</h2>
          <p className="lead">Drive times on a weekday morning.</p>
          <ul className="rows">{MAP.landmarks.map(l => <li key={l.name}><span>{l.name}</span><span className="num">{l.min[page.key]} min</span></li>)}</ul>
          <p className="visit__links"><a className="link" href={gmaps(place)} target="_blank" rel="noopener">Open in Google Maps<Arrow /></a><a className="link" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`} target="_blank" rel="noopener">Get directions<Arrow /></a></p>
        </div>
        <div className="slab gmap" ref={box}>{near && <iframe title={`Google map of ${page.place}, Guntur`} src={`https://www.google.com/maps?q=${page.ll}&z=15&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />}</div>
      </div>
      <div className="others"><h2>Our other two projects</h2>{others.map((k, i) => <Link key={k} to={`/projects/${k}`} className="others__one"><Photo src={PAGES[k].cardImg} alt="" pos={PAGES[k].cardPos} sizes="300px" tilt={i ? 2.4 : -2.2} /><span><b>{PAGES[k].short}</b>{PAGES[k].status}</span></Link>)}</div>
    </Wall>
  );
}

export default function Project({ page }) {
  useLayoutEffect(() => { document.title = `${page.name}: ${page.title}`; direct(script(page.key), page.key); }, [page]);
  const i = ORDER.indexOf(page.key);
  return (
    <>
      <Nav links={LINKS} />
      <main id="main">
        <Beat id="phero" h={1.45} className="beat--side" label="p-h">
          <Mist from={0} to={0.8} />
          <Show from={0} to={0.8} className="side wrap">
            <p className={`state state--${i}`}>{page.status}</p>
            <h1 id="p-h" className={`name stretch${page.short.length > 11 ? ' name--long' : ''}`}><span className="sr-only">Tamala </span>{page.short}</h1>
            <p className="side__say">{page.overviewH}.</p>
            <div className="side__go"><a className="btn" href="#availability">See free flats<Arrow /></a><a className="link" href={`${BASE}/brochures/${page.key}.pdf`} download>Download the brochure</a></div>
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
        <Beat id="plan" name="plans" h={2.1} stop={0.3} className="beat--side beat--flat" label="plans-h"><Rooms beat="plan" /><div className="tool"><SunTool head="Watch the sun cross your flat" id="plans-h" extra={<PlanFacts />} /></div></Beat>
        <Gallery page={page} />
        <Location page={page} />
        <Beat id="avail" name="availability" h={2} stop={0.3} className="beat--side beat--avail" label="availability-h"><Availability page={page} /></Beat>
        <Visit project={page.short} heading={`Visit ${page.short} this week`} lead="Tell us a day. We call to confirm a time and send a car from our office in Brodipet." />
      </main>
      <Footer />
    </>
  );
}
