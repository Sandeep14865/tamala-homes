// The bar at the top: the sections of the page, with one line that slides under the one you are in. On a phone, a menu.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, EASE, useFocusTrap } from './lib.jsx';
import { stage } from './world/stage.js';
import { CONTACT } from './data.js';
import { wa } from './components.jsx';

export const Leafmark = () => <svg className="leafmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21C3 10 10 3 21 3c0 11-7 18-18 18z" /></svg>;

// links: [label, to, beat]; the beat is the scene the link stands for
export function Nav({ links }) {
  const line = useRef(null), items = useRef([]), tops = useRef([]);
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1), toggle = useRef(null), menu = useRef(null);
  useFocusTrap(open, () => [toggle.current, menu.current], () => setOpen(false));
  useEffect(() => { document.documentElement.classList.toggle('is-locked', open); return () => document.documentElement.classList.remove('is-locked'); }, [open]);
  useLayoutEffect(() => {
    // where each section starts on the page; the booking at the end belongs to none of them
    const fit = () => { tops.current = links.map(([, , beat]) => { const s = beat && document.querySelector(`[data-beat="${beat}"], #${beat}`); return s ? s.getBoundingClientRect().top + scrollY : Infinity; }); const v = document.getElementById('visit'); tops.current.end = v && !links.some(l => l[2] === 'visit') ? v.getBoundingClientRect().top + scrollY : Infinity; };
    fit(); const t = setInterval(fit, 900); addEventListener('resize', fit); document.fonts?.ready.then(fit);
    return () => { clearInterval(t); removeEventListener('resize', fit); };
  }, [links]);
  useEffect(() => stage.onFrame(() => { const y = scrollY + innerHeight * 0.4; let i = -1; tops.current.forEach((t, n) => { if (t <= y) i = n; }); setAt(tops.current.end <= y ? -1 : i); }), []);
  // the line slides to the section in view, as wide as its name; above the first one it is not there
  useLayoutEffect(() => {
    const fit = () => { const l = line.current, li = items.current[at], a = li && li.firstChild; if (!l) return; if (!a) { l.style.scale = '0 1'; return; } const pad = parseFloat(getComputedStyle(a).paddingLeft); l.style.translate = `${li.offsetLeft + pad}px 0`; l.style.scale = `${(a.offsetWidth - 2 * pad) / 100} 1`; };
    fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit); return () => removeEventListener('resize', fit);
  }, [at, links]);
  return (
    <>
      <header className={`nav${open ? ' is-open' : ''}`}>
        <a className="skip" href="#main">Skip to content</a>
        <Link className="nav__logo" to="/" onClick={() => setOpen(false)}><Leafmark />Tamala Homes</Link>
        <nav className="path" aria-label="Main">
          <ul>{links.map(([label, to], i) => <li key={label} ref={el => { items.current[i] = el; }}><Link to={to} aria-current={at === i ? 'location' : undefined}>{label}</Link></li>)}</ul>
          <i className="path__line" ref={line} aria-hidden="true" />
        </nav>
        <div className="nav__end"><a className="btn btn--small" href="#visit">Book a site visit</a>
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
