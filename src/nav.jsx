// The bar at the top: the sections of the page, with one line that slides under the one you are in. On a phone, a menu, and at the
// foot of the screen the three things people come to do: ask, call, book.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, BASE, EASE, useFocusTrap, useReady } from './lib.jsx';
import { stage } from './world/stage.js';
import { CONTACT } from './data.js';
import { wa } from './components.jsx';

export const Leafmark = () => <svg className="leafmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21C3 10 10 3 21 3c0 11-7 18-18 18z" /></svg>;

// It steps aside while the booking form itself is on the screen. What stands at the foot of a phone's screen leaves room for it (--foot in the CSS)
function Dock({ ask, visit }) {
  const ready = useReady(), [away, setAway] = useState(false);
  useEffect(() => { const form = document.querySelector('.visit__card'); if (!form) return; const io = new IntersectionObserver(([e]) => setAway(e.isIntersecting), { rootMargin: '0px 0px -18% 0px' }); io.observe(form); return () => io.disconnect(); }, []);
  return (
    <div className={`slab dock${ready && !away ? ' is-on' : ''}`} role="group" aria-label="Talk to us">
      <a href={wa(ask)} target="_blank" rel="noopener"><img src={`${BASE}/media/whatsapp.svg`} alt="" width="22" height="22" />WhatsApp</a>
      <a href={`tel:${CONTACT.phone}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.7 3.4 9 3a1.1 1.1 0 0 1 1.2.6l1.2 2.9a1.1 1.1 0 0 1-.3 1.3L9.5 9.2a12.4 12.4 0 0 0 5.3 5.3l1.4-1.6a1.1 1.1 0 0 1 1.3-.3l2.9 1.2a1.1 1.1 0 0 1 .6 1.2l-.4 2.3a2.1 2.1 0 0 1-2.1 1.7A15.4 15.4 0 0 1 5 5.5a2.1 2.1 0 0 1 1.7-2.1z" fill="currentColor" /></svg>Call</a>
      <Link className="btn" to={visit}>Book a visit</Link>
    </div>
  );
}

// links: [label, to, beat]; the beat is the scene the link stands for. ask: the first line of a WhatsApp message from this page; visit: where its booking form is
export function Nav({ links, ask = 'Hello, I would like to visit a Tamala Homes project.', visit = '#visit' }) {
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
        <div className="nav__end"><Link className="btn btn--small" to={visit}>Book a site visit</Link>
          <button className="nav__toggle" type="button" ref={toggle} aria-controls="menu" aria-expanded={open} aria-label={open ? 'Close the menu' : 'Open the menu'} onClick={() => setOpen(o => !o)}><span /><span /></button></div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="menu" id="menu" ref={menu} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <nav aria-label="Menu"><ul>
              {[...links, ['Book a site visit', visit]].map(([label, to], i) => (
                <motion.li key={label} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE, delay: 0.04 + i * 0.045 }}><Link to={to} onClick={() => setOpen(false)}>{label}</Link></motion.li>
              ))}
            </ul></nav>
            <p className="menu__foot"><a href={`tel:${CONTACT.phone}`}>Call the sales office</a><a href={wa(ask)}>Chat on WhatsApp</a></p>
          </motion.div>
        )}
      </AnimatePresence>
      <Dock ask={ask} visit={visit} />
    </>
  );
}
