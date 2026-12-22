// The way round the site is the sun's own path: the sections stand along an arc in the order of the day, and the sun
// moves over them as the page moves. After dark it is the moon.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, EASE, useFocusTrap } from './lib.jsx';
import { stage } from './world/stage.js';
import { clock } from './world/sun.js';
import { CONTACT } from './data.js';
import { wa } from './components.jsx';

export const Leafmark = () => <svg className="leafmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21C3 10 10 3 21 3c0 11-7 18-18 18z" /></svg>;

// links: [label, to, beat]; a link with a beat has a place on the arc
export function Nav({ links }) {
  const arc = useRef(null), sun = useRef(null), small = useRef(null), time = useRef(null), items = useRef([]);
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1), toggle = useRef(null), menu = useRef(null);
  useFocusTrap(open, () => [toggle.current, menu.current], () => setOpen(false));
  useEffect(() => { document.documentElement.classList.toggle('is-locked', open); return () => document.documentElement.classList.remove('is-locked'); }, [open]);
  const geo = useRef({ x: [], w: 1, y: [] });
  useLayoutEffect(() => {
    // where each section starts on the page, and where its name stands along the arc
    const fit = () => {
      const w = arc.current ? arc.current.clientWidth : 1, x = [], y = [];
      links.forEach(([, , beat], i) => { const el = items.current[i], s = beat && document.querySelector(`[data-beat="${beat}"], #${beat}`); if (!s) return; if (el) x.push(el.offsetLeft + el.offsetWidth / 2); else x.push(((i + 1) / (links.length + 1)) * w); y.push(s.getBoundingClientRect().top + scrollY); });
      geo.current = { x, y, w, end: Math.max(1, document.documentElement.scrollHeight - innerHeight) };
    };
    fit(); const t = setInterval(fit, 900); addEventListener('resize', fit); document.fonts?.ready.then(fit);
    return () => { clearInterval(t); removeEventListener('resize', fit); };
  }, [links]);
  useEffect(() => stage.onFrame(out => {
    const g = geo.current; if (!g.x.length) return;
    const y = scrollY + innerHeight * 0.4, X = [0, ...g.x, g.w], Y = [0, ...g.y, g.end + innerHeight * 0.4]; let i = 0; while (i < Y.length - 2 && Y[i + 1] <= y) i++;
    const f = Math.min(1, Math.max(0, (y - Y[i]) / (Y[i + 1] - Y[i] || 1))), k = (X[i] + (X[i + 1] - X[i]) * f) / g.w, H = 20;
    if (sun.current) sun.current.style.transform = `translate(${(k * g.w).toFixed(1)}px, ${(H - Math.sin(k * Math.PI) * H).toFixed(1)}px)`;
    if (small.current) { const all = Math.min(1, scrollY / g.end); small.current.style.transform = `translate(${(all * 88).toFixed(1)}px, ${(15 - Math.sin(all * Math.PI) * 15).toFixed(1)}px)`; }
    const c = clock(out.hour); if (time.current && time.current.textContent !== c) time.current.textContent = c;
    setAt(i - 1);
  }), []);
  return (
    <>
      <header className={`nav${open ? ' is-open' : ''}`}>
        <a className="skip" href="#main">Skip to content</a>
        <Link className="nav__logo" to="/" onClick={() => setOpen(false)}><Leafmark />Tamala Homes</Link>
        <nav className="path" aria-label="Main">
          <div className="path__arc" ref={arc} aria-hidden="true"><svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d={`M${Array.from({ length: 41 }, (_, i) => `${i * 2.5} ${(20 - Math.sin((i / 40) * Math.PI) * 20).toFixed(2)}`).join('L')}`} vectorEffect="non-scaling-stroke" /></svg><i className="sunmark" ref={sun} /></div>
          <ul>{links.map(([label, to], i) => <li key={label} ref={el => { items.current[i] = el; }}><Link to={to} aria-current={at === i ? 'location' : undefined}>{label}</Link></li>)}</ul>
        </nav>
        <div className="nav__small" aria-hidden="true"><svg viewBox="0 0 88 15"><path d={`M${Array.from({ length: 31 }, (_, i) => `${(i * 88 / 30).toFixed(1)} ${(15 - Math.sin((i / 30) * Math.PI) * 15).toFixed(1)}`).join('L')}`} /></svg><i className="sunmark" ref={small} /></div>
        <div className="nav__end"><span className="nav__time num" ref={time} aria-hidden="true" /><a className="btn btn--small" href="#visit">Book a site visit</a>
          <button className="nav__toggle" type="button" ref={toggle} aria-controls="menu" aria-expanded={open} aria-label={open ? 'Close the menu' : 'Open the menu'} onClick={() => setOpen(o => !o)}><span /><span /></button></div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="menu" id="menu" ref={menu} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <nav aria-label="Menu"><ul>
              {[...links, ['Book a site visit', '#visit']].map(([label, to], i) => (
                <motion.li key={label} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE, delay: 0.04 + i * 0.045 }}><Link to={to} onClick={() => setOpen(false)}>{label}</Link></motion.li>
              ))}
            </ul></nav>
            <p className="menu__foot"><a href={`tel:${CONTACT.phone}`}>Call the sales office</a><a href={wa('Hello, I would like to visit a Tamala Homes project.')}>Chat on WhatsApp</a></p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
