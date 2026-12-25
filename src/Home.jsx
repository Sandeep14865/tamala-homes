// The home page is one day in Guntur: the name as a house full of people, a flight through its O into the morning, three
// projects, a tower built by noon, a flat opened in the afternoon, the garden, the whole town at night, the three projects side by side, a visit booked.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, Arrow, EASE, useReady, tick } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Beat, Show, Mist, useBeat, useStep } from './beats.jsx';
import { Visit, Footer, Photo } from './components.jsx';
import { Town } from './town.jsx';
import { Compare } from './compare.jsx';
import { scrollToY } from './smooth.js';
import { RoomTool, Rooms } from './rooms.jsx';
import { useStage } from './World.jsx';
import { stage, direct, slid } from './world/stage.js';
import { HOME, GOR, GF, WHEN, FH, STILT } from './world/places.js';
import { Signs } from './signs.jsx';
import { home } from './scripts.js';
import { UNIT_TYPES, flatsFor } from './data.js';
import { PAGES, ORDER, STAGES, AMENITIES, ALSO } from './content.js';

const LINKS = [['Projects', '#projects', 'p0'], ['Building', '#build', 'build'], ['Flats', '#flats', 'flat'], ['Amenities', '#amenities', 'life'], ['Locations', '#map', 'town'], ['Compare', '#compare', 'compare']];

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
    <Beat id="hero" h={1.55} className="beat--hero" label="hero-h">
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

/* ---------- over the water, through the O of the name, and up over the town until all three projects are in sight ---------- */
const LIFTS = [[34, 100, 166], [22, 72, 122]], count = n => `${n} ${n === 1 ? 'flat' : 'flats'} available`;
function Dive() {
  const signs = useMemo(() => ORDER.map((k, i) => ({ id: k, at: HOME[k], first: 3 - i, lean: [0.1, 0.24, -0.26][i], to: `/projects/${k}`, body: <><b>{PAGES[k].short}</b><span><i>{PAGES[k].status}, </i><em>{count(LEFT[k][2] + LEFT[k][3])}</em></span></> })), []);
  return (
    <Beat id="dive" h={2.1} className="beat--dive" label="three-h">
      <Show from={0.44} to={0.94} className="skytext skytext--three"><h2 id="three-h">Three projects. {['One ready,', 'one rising,', 'one about to open.'].map(s => <span key={s}>{s} </span>)}</h2></Show>
      <Flight signs={signs} />
    </Beat>
  );
}
function Flight({ signs }) { const { p } = useBeat(); return <Signs items={signs} beat="dive" whole="0.45 0.95" lifts={LIFTS} under=".skytext--three h2" className="signs--go" on={() => { const v = p.get(); return v > 0.47 ? Math.min(1, Math.max(0, (0.975 - v) * 25)) : 0; }} />; }

/* ---------- morning: the three projects ---------- */
function ProjectScene({ k, i }) {
  const p = PAGES[k], fact = n => (p.facts.find(f => f[0] === n) || [, ''])[1];
  return (
    <Beat id={`p${i}`} name={i ? `project-${k}` : 'projects'} h={1.9} lap={0.4} stop={0.22} className="beat--side" label={`p-${k}`}>
      <Mist from={0.07} />
      <Show from={0.08} to={0.92} className="side wrap">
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

/* ---------- noon: three towers go up in four stages, over a board that says what happens in each and which project is there now ---------- */
const TURN = [0.17, 0.42, 0.65, 0.9];   // where in the scene each stage is best seen
// what the middle tower is at, said on top of it: the tag rides up on the floors as they are laid
const [RX, RZ] = GOR[1], ROOF = STILT + GF * FH, due = WHEN(1), upTo = (part, b) => { let n = 0; while (n < GF && b > due(part, n + 1) + 0.024) n++; return n; };
function Riser({ step }) {
  const live = useStage(s => s.state) === 'live', tag = useRef(null), now = useRef(step); now.current = step;
  useEffect(() => { if (!live) return; let y = ROOF, last = 0, said = '';
    return stage.engine.label(() => {
      const el = tag.current, away = slid('build'); if (!el || !stage.view || Math.abs(away) > innerHeight) return;
      const b = stage.view.build, i = now.current, laid = upTo('slab', b), n = i === 2 ? Math.max(1, upTo('glass', b)) : laid;
      const say = i === 0 ? 'The plan is approved' : i === 3 ? 'Ready for the keys' : n ? `${i === 1 ? 'Floor' : 'Finishing floor'} ${n} of ${GF}` : 'Ground floor';
      if (say !== said) { said = say; el.firstChild.textContent = say; }
      const t = performance.now(), to = i ? STILT + laid * FH : ROOF; y += (to - y) * (stage.calm || t - last > 400 ? 1 : 1 - Math.exp(-(t - last) / 130)); last = t;
      const q = stage.engine.where([RX, y + 1.6, RZ]); if (q) el.style.transform = `translate(${q[0].toFixed(1)}px, ${(q[1] - away).toFixed(1)}px)`;
    });
  }, [live]);
  return <Show from={0.05} to={0.94} rise={0} className="riser" aria-hidden="true"><span className="riser__tag" ref={tag}><b /></span></Show>;
}
function Stages() {
  const i = useStep(4, 0.06, 0.96), box = useRef(null);
  const go = n => { tick(); const r = box.current.closest('.beat').getBoundingClientRect(); scrollToY(r.top + scrollY + (r.height - innerHeight) * TURN[n]); };
  return (
    <>
      <Show from={0.046} to={0.954} className="skytext skytext--build"><h2 id="build-h">From approved plans to your keys</h2></Show>
      <Riser step={i} />
      <Show from={0.046} to={0.954} rise={70} className="stages">
        <div className="slab stages__in" ref={box}>
          <i className="stages__on" style={{ '--i': i }} aria-hidden="true" />
          <ol>{STAGES.map(([title, text, , , short, [k, here, fact, to]], n) => (
            <li key={title} className={n === i ? 'is-on' : undefined}>
              <h3><button type="button" aria-current={n === i ? 'step' : undefined} onClick={() => go(n)}><span className="stages__long">{title}</span><span className="stages__short">{short}</span></button></h3>
              <div className="stages__say">
                <p className="stages__title">{title}</p>
                <p>{text}</p>
                <Link className="stages__now" to={to}><span className={`state state--${ORDER.indexOf(k)}`} aria-hidden="true" /><span><b>{here}</b><span>{fact}</span></span><Arrow /></Link>
              </div>
            </li>))}</ol>
        </div>
      </Show>
    </>
  );
}
const Build = () => <Beat id="build" name="build" h={3.4} lap={0.4} stop={0.1} className="beat--build" label="build-h"><Stages /></Beat>;

/* ---------- a flat slides out of the tower, and can be looked at room by room ---------- */
function Flat() {
  return (
    <Beat id="flat" name="flats" h={3} lap={0.4} stop={0.46} className="beat--side beat--flat" label="flat-h">
      <Mist to={0.26} />
      <Show from={0.046} to={0.27} className="side wrap"><h2 className="lift">One flat, taken out of the tower</h2></Show>
      <Rooms beat="flat" />
      <Show from={0.4} to={0.88} rise={30} className="tool"><RoomTool id="flat-h" /></Show>
    </Beat>
  );
}

/* ---------- afternoon: the shared ground, place by place, and which project has what ---------- */
const MID = [0.17, 0.45, 0.7, 0.95];   // where in the scene each place stands still
const Has = ({ yes }) => (yes ? <><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.6 3.3 3.3L13 4.6" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg><span className="sr-only">Yes</span></> : <><span aria-hidden="true" className="shared__no" /><span className="sr-only">No</span></>);
function Shared() {
  const i = useStep(4, 0.04, 1.1), box = useRef(null), row = (name, list) => ORDER.map(k => <td key={k}><Has yes={list.includes(k)} /></td>);
  const go = n => { tick(); const r = box.current.closest('.beat').getBoundingClientRect(); scrollToY(r.top + scrollY + (r.height - innerHeight) * MID[n]); };
  return (
    <>
      <div className="tool tool--life" ref={box}><div className="slab avail shared">
        <h2 id="life-h">Amenities by project</h2>
        <table>
          <thead><tr><td />{ORDER.map(k => <th key={k} scope="col">{PAGES[k].short}</th>)}</tr></thead>
          <tbody>
            {AMENITIES.map((m, n) => <tr key={m[0]} className={n === i ? 'is-on' : undefined}><th scope="row"><button type="button" aria-label={`${m[0]}: show it`} aria-current={n === i ? 'true' : undefined} onClick={() => go(n)}>{m[0].replace("Children's play", 'Play')}</button></th>{row(m[0], m[4])}</tr>)}
            {ALSO.map(([name, list]) => <tr key={name}><th scope="row">{name}</th>{row(name, list)}</tr>)}
          </tbody>
        </table>
        <div className="shared__say"><AnimatePresence mode="popLayout" initial={false}><motion.p key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}><b>{AMENITIES[i][0]}.</b> {AMENITIES[i][1]}</motion.p></AnimatePresence></div>
        <p className="avail__hint">The model shows the garden at Gorantla.</p>
      </div></div>
      <div className="stageprint stageprint--life" aria-hidden="true"><AnimatePresence>{AMENITIES.map((m, n) => n === i && (
        <motion.div key={m[2]} initial={{ opacity: 0, y: 60, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -24, rotate: -3 }} transition={{ duration: 0.65, ease: EASE }}><Photo src={m[2]} alt="" sizes="(max-width: 860px) 34vw, 300px" tilt={[2.2, -2, 2.4, -2.6][n]} /></motion.div>))}</AnimatePresence></div>
    </>
  );
}
const Life = () => <Beat id="life" name="amenities" h={2.3} lap={0.4} stop={0.15} className="beat--side beat--life" label="life-h"><Shared /></Beat>;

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
        <Beat id="town" name="map" h={2.1} lap={0.4} stop={0.34} className="beat--town" label="map-h"><Town /></Beat>
        <Compare />
        <Visit heading="Site visits, seven days a week" lead="Tell us the project and a day. We call to confirm a time and send a car from the office in Brodipet." />
      </main>
      <Footer />
    </>
  );
}
