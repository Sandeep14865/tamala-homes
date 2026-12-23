// Small shared pieces: a history router, and the helpers every page uses.
import { useSyncExternalStore, useRef, useEffect, useState, createContext, useContext } from 'react';
import { useInView, useReducedMotion, animate } from 'framer-motion';
import { scrollToY } from './smooth.js';

export const EASE = [0.2, 0.7, 0.2, 1];
// a little bounce, only after a flick or a drag
export const FLICK = { type: 'spring', bounce: 0.2, duration: 0.45 };
// where a release at v px/s comes to rest (the scroll-deceleration projection)
export const project = (v, d = 0.992) => (v / 1000) * d / (1 - d);
// one short haptic on a commit or a snap, where the device has one
export const tick = () => { try { navigator.vibrate && navigator.vibrate(8); } catch {} };

/* ---------- router ---------- */
const subs = new Set();
const notify = () => subs.forEach(f => f());
// Back and forward return to where you were on that page: each history entry remembers its scroll position,
// and the page transition hands it back once the old page has left (see takeScroll in App.jsx)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let landY = 0;
window.addEventListener('popstate', () => { landY = (history.state && history.state.y) || 0; notify(); });
export const takeScroll = () => { const y = landY; landY = 0; return y; };
// The site may live under a folder (GitHub Pages serves it at /tamala-homes/). App paths stay '/projects/x';
// BASE is added on the way out to the address bar and to files, and taken off on the way in.
export const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');
const strip = p => (BASE && p.startsWith(BASE) ? p.slice(BASE.length) : p).replace(/\/+$/, '') || '/';
const clean = () => strip(location.pathname);
// every photo in media/img also comes 1200, 800 and 480 px wide (made by scripts/sizes.mjs); the browser picks the
// smallest that fills the slot at the screen's pixel density (a 390 px phone at 3x wants 1200). The full-size file is
// 1100 to 1800 px; it is listed as 1800w, so only wide, sharp screens fetch it.
export const srcSet = src => {
  const m = typeof src === 'string' && src.match(/^(.*\/media\/img\/)([^/]+\.webp)$/);
  return m ? `${m[1]}480/${m[2]} 480w, ${m[1]}800/${m[2]} 800w, ${m[1]}1200/${m[2]} 1200w, ${src} 1800w` : undefined;
};
const full = to => (to.startsWith('/') ? BASE + to : to);
export function navigate(to) {
  const [p, h] = to.split('#');
  // the same page without a section (the logo after a #map link, say): go to the top and drop the section from the address
  if (!h && strip(full(p || '/')) === clean()) {
    scrollToY(0);
    if (location.hash) history.replaceState(history.state, '', full(p || '/'));
    return;
  }
  history.replaceState({ ...(history.state || {}), y: scrollY }, '');   // remember where we were, for Back
  history.pushState({}, '', full(to)); notify();
}
export function usePath() {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, clean);
}
export function Link({ to, children, onClick, ...rest }) {
  return (
    <a href={full(to)} {...rest} onClick={e => {
      onClick && onClick(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const u = new URL(full(to), location.href);
      if (u.origin !== location.origin) return;
      if (u.pathname.replace(/\/+$/, '') === location.pathname.replace(/\/+$/, '') && u.hash) return;   // same-page anchor: the browser scrolls
      // the smooth scrolling listens on the window for links to a section: this one belongs to the next page, it is not here yet
      e.preventDefault(); e.nativeEvent.stopPropagation(); navigate(strip(u.pathname) + u.hash);
    }}>{children}</a>
  );
}

/* ---------- the opening has finished: the first words wait for this ---------- */
export const Ready = createContext(true);
export const useReady = () => useContext(Ready);

/* ---------- a number that counts up once ---------- */
export function Counter({ to, suffix = '', duration = 1.6 }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!seen || reduce) return;
    const c = animate(0, to, { duration, ease: EASE, onUpdate: v => setN(Math.round(v)) });
    return () => c.stop();
  }, [seen, to, duration, reduce]);
  return <span ref={ref} className="num">{n}{suffix}</span>;
}

export const Arrow = () => (
  <svg className="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h9M6 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
);

// true once the element comes within a screen or so of the viewport, and stays true: heavy embeds (a Google map,
// with its own scripts) mount only then, so they cost nothing to visitors who never scroll that far
export const useNear = (ref, margin = '600px 0px') => useInView(ref, { once: true, margin });

// Keeps the keyboard inside an open layer (the phone menu, the photo viewer): Tab and Shift+Tab go round its controls
// only, Escape closes it, and focus goes back where it was when it closes. `els` lists the layer's own elements
// (a container, or a button that sits outside it, like the menu's close button in the bar).
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
export function useFocusTrap(active, els, onClose, first) {
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!active) return;
    const before = document.activeElement;
    const list = () => els().filter(Boolean).flatMap(e => (e.matches(FOCUSABLE) ? [e] : [...e.querySelectorAll(FOCUSABLE)]))
      .filter(e => e.offsetParent !== null || e === document.activeElement);
    { const f = (first && first()) || list()[0]; f && f.focus({ preventScroll: true }); }   // the layer is in the page by now: focus it at once
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const l = list(); if (!l.length) return;
      const i = l.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === l.length - 1)) { e.preventDefault(); l[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      if (before && before.focus && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [active]);   // eslint-disable-line react-hooks/exhaustive-deps
}
