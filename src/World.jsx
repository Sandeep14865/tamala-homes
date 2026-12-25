// The model behind every page, and the loader in front of it. The canvas stays for the whole visit: going to a project
// moves the camera there instead of loading a new picture. Where WebGL is missing, stills of the same shots stand in.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { stage, run } from './world/stage.js';
import { muggu } from './world/muggu.js';
import { webglOK } from './world/gl.js';
import { BASE } from './lib.jsx';
import { ORDER } from './content.js';
import TE from './telugu.json';

export const useStage = pick => useSyncExternalStore(f => stage.on(f), () => pick(stage));

// the curvy nine-dot muggu; `draw` from 0 to 1 is how much of it the hand has finished
const WALL = (i, j, s) => (i === 4 && (s === 0 || s === 2) && j % 2 === 0) || (j === 4 && (s === 1 || s === 3) && i % 4 === 2);
export const PLAZA = muggu(9, { wall: WALL }), SMALL = muggu(5);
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

export function World() {
  const ref = useRef(null), calm = useReducedMotion();
  const state = useStage(s => s.state);
  useEffect(() => {
    stage.calm = !!calm; run();
    const c = navigator.connection, save = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
    if (stage.state !== 'idle') return;
    if (!webglOK() || save) { document.documentElement.dataset.world = 'off'; stage.tell({ state: 'none' }); return; }
    stage.tell({ state: 'building' });
    import('./world/boot.js').then(m => m.boot(ref.current)).then(() => { document.documentElement.dataset.world = 'on'; })
      .catch(e => { console.error('[tamala] the model did not start:', e); document.documentElement.dataset.world = 'off'; stage.tell({ state: 'none' }); });
  }, [calm]);
  return <canvas className={`world is-${state}`} ref={ref} aria-hidden="true" />;
}

// A muggu is drawn at the doorstep while the model is built; when both are done the drawing turns out to be on the ground
// of the model, and the camera lifts off it.
export function Loader({ onDone }) {
  const progress = useStage(s => s.progress), state = useStage(s => s.state);
  const [t, setT] = useState(0), calm = useReducedMotion(), ended = useRef(false);
  const px = useMemo(() => Math.round(Math.min(innerWidth * 0.8, innerHeight * 0.6, 520)), []);
  stage.mugguPx = px; stage.mugguY = 0.06;
  useEffect(() => { let r; const a = performance.now(), f = () => { setT(Math.min(1, (performance.now() - a) / 1900)); r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, []);
  const ready = state === 'live' || state === 'none', draw = calm ? 1 : Math.min(t, 0.25 + 0.75 * (ready ? 1 : progress));
  useEffect(() => {
    if (ended.current || !ready || (draw < 1 && !calm)) return;
    ended.current = true;
    const go = setTimeout(() => { if (stage.engine) (calm || scrollY > 200 ? stage.engine.skip() : stage.engine.open()); onDone(); }, calm ? 0 : 640);
    return () => clearTimeout(go);
  }, [ready, draw, calm, onDone]);
  useEffect(() => { const late = setTimeout(() => { if (!ended.current) { ended.current = true; stage.engine && stage.engine.skip(); onDone(); } }, 9000); return () => clearTimeout(late); }, [onDone]);
  return (
    <motion.div className="loader" aria-hidden="true" exit={{ opacity: 0 }} transition={{ duration: calm ? 0.3 : 1.1, ease: [0.4, 0, 0.6, 1] }}>
      <div className="loader__draw" style={{ width: px, height: px }}><Muggu draw={draw} time={0.25} /></div>
      <div className="loader__foot"><Te w="welcome" /></div>
    </motion.div>
  );
}

// without the model: one still for each scene (scripts/pictures.mjs takes them), crossfading as the page moves
const still = beat => { const i = ORDER.indexOf(stage.key); return { phero: `p${i}`, site: 'p1', plan: 'flat', avail: `night${i}`, sight: `view${i}`, tour: 'p0', visit: i < 0 ? 'visit' : `night${i}`, doc: 'hero' }[beat] || beat; };
export function Stills() {
  const off = useStage(s => s.state) === 'none', [at, setAt] = useState('hero');
  useEffect(() => {
    if (!off) return;
    const f = () => { let b = null; for (const el of document.querySelectorAll('[data-beat]')) if (!b || el.getBoundingClientRect().top < innerHeight * 0.5) b = el.dataset.beat; if (b) setAt(still(b)); };
    f(); const t = setInterval(f, 600); addEventListener('scroll', f, { passive: true }); return () => { clearInterval(t); removeEventListener('scroll', f); };
  }, [off]);
  if (!off) return null;
  const tall = innerWidth / innerHeight < 0.92;   // the plan's card stands higher on a project page than on the home page, so there the picture moves up
  return <div className="stills" aria-hidden="true"><AnimatePresence><motion.img key={at} src={`${BASE}/media/day/${at}-${tall ? 't' : 'w'}.webp`} alt="" style={{ objectPosition: tall && at === 'flat' && ORDER.includes(stage.key) ? '50% 100%' : '50% 50%' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} /></AnimatePresence></div>;
}
