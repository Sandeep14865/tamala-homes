// What the page shows of the model besides the model itself (opening.js puts that behind every page, where it stays for the whole visit):
// the muggu as a drawing, the Telugu words, and the stills that stand in where there is no WebGL or the model is still on its way.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { stage } from './world/stage.js';
import { PLAZA } from './world/muggu.js';
import { BASE } from './lib.jsx';
import { ORDER } from './content.js';
import TE from './telugu.json';

export const useStage = pick => useSyncExternalStore(f => stage.on(f), () => pick(stage));

// the curvy nine-dot muggu; `draw` from 0 to 1 is how much of it the hand has finished
// a browser measures a line's length too roughly when its units are tiny, and the stroke would stop short of closing: drawn 100 times larger
const BIG = new WeakMap(), big = m => { if (!BIG.has(m)) BIG.set(m, { box: m.box.map(v => v * 100).join(' '), dots: m.dots.map(d => d.map(v => v * 100)), paths: m.paths.map(d => d.replace(/-?\d*\.?\d+/g, v => String(Math.round(v * 1000) / 10))) }); return BIG.get(m); };
export function Muggu({ m = PLAZA, draw = 1, className, weight = 0.1, time }) {
  const M = big(m);
  return (
    <svg className={`muggu ${className || ''}`} viewBox={M.box} aria-hidden="true">
      {M.dots.map(([i, j], k) => <circle key={k} cx={i} cy={j} r="10" style={{ opacity: draw > (k / M.dots.length) * 0.3 ? 1 : 0, transition: 'opacity .3s' }} />)}
      {M.paths.map((d, k) => { const a = 0.12 + (k / M.paths.length) * 0.5; return <path key={k} d={d} pathLength="1" strokeWidth={weight * 100} style={{ strokeDasharray: '1 1', strokeDashoffset: 1 - Math.min(1, Math.max(0, (draw - a) / 0.38)), transition: `stroke-dashoffset ${time || 0.5}s cubic-bezier(.4,0,.3,1)` }} />; })}
    </svg>
  );
}
export const Te = ({ w, className }) => <svg className={`te ${className || ''}`} viewBox={TE[w].box.join(' ')} role="img" aria-label={TE[w].text}><path d={TE[w].d} /></svg>;

// without the model: one still for each scene (scripts/pictures.mjs takes them), crossfading as the page moves
const still = beat => { const i = ORDER.indexOf(stage.key); return { phero: `p${i}`, site: 'p1', plan: 'flat', avail: `night${i}`, sight: `view${i}`, tour: 'p0', visit: i < 0 ? 'visit' : i === 1 ? 'visit1' : `night${i}`, doc: 'hero' }[beat] || beat; };
export function Stills() {
  const off = useStage(s => s.state === 'none' || (!!s.late && s.state !== 'live')), [at, setAt] = useState('hero');
  useEffect(() => {
    if (!off) return;
    const f = () => { let b = null; for (const el of document.querySelectorAll('[data-beat]')) if (!b || el.getBoundingClientRect().top < innerHeight * 0.5) b = el.dataset.beat; if (b) setAt(still(b)); };
    f(); const t = setInterval(f, 600); addEventListener('scroll', f, { passive: true }); return () => { clearInterval(t); removeEventListener('scroll', f); };
  }, [off]);
  const tall = innerWidth / innerHeight < 0.92;   // the plan's card stands higher on a project page than on the home page, so there the picture moves up
  return <AnimatePresence>{off && <motion.div className="stills" aria-hidden="true" key="stills" exit={{ opacity: 0 }} transition={{ duration: 0.8, delay: 0.25 }}><AnimatePresence><motion.img key={at} src={`${BASE}/media/day/${at}-${tall ? 't' : 'w'}.webp`} alt="" style={{ objectPosition: tall && at === 'flat' && ORDER.includes(stage.key) ? '50% 100%' : '50% 50%' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} /></AnimatePresence></motion.div>}</AnimatePresence>;
}
