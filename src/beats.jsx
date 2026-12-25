// Scenes: a tall section holds one screen still while the camera moves behind it, and its words come and go with the scroll.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { scrollToY } from './smooth.js';

const Progress = createContext(null);
export const useBeat = () => useContext(Progress);
// id names the scene for the camera's script; h is its length in screens; stop is where a link to it lands. A link or a
// control inside stays reachable by keyboard: tabbing to it brings the page to the point of the scene where it is on stage.
// lap is how much of a screen the scene comes in early, while the one before it, whose words have gone, is still leaving
export function Beat({ id, name, h = 2, lap = 0, stop = 0.2, className = '', label, children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const value = useMemo(() => ({ p: scrollYProgress }), [scrollYProgress]);
  const onFocus = e => {
    if (!e.target.matches(':focus-visible')) return;
    const el = e.target.closest('[data-on]'), [a, b] = el ? el.dataset.on.split(' ').map(Number) : [0, 1];
    // after the browser's own nudge, which only brings the edge of the control into the window
    setTimeout(() => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect(), len = r.height - innerHeight, v = -r.top / len;
      if (v < a - 0.02 || v > b + 0.02) scrollToY(r.top + scrollY + len * (a + b) / 2, { immediate: true });
    }, 0);
  };
  return (
    <section ref={ref} data-beat={id} className={`beat ${className}`} style={{ '--h': h, '--lap': lap }} aria-labelledby={label} onFocus={onFocus}>
      {name && <span className="beat__stop" id={name} style={{ top: `calc((var(--h) - 1) * ${stop} * 100svh)` }} />}
      <div className="beat__stick"><Progress.Provider value={value}>{children}</Progress.Provider></div>
    </section>
  );
}
// words on stage from one point of the scene to another
export function Show({ from = 0, to = 1, rise = 44, as = 'div', edge = 0.045, className, children, ...rest }) {
  const { p } = useBeat(), calm = useReducedMotion(), M = motion[as];
  // how far in the words are: -1 not yet, 0 on, 1 gone. Written as functions, since words may be on before the scene starts
  const where = v => (from > 0 && v < from ? -Math.min(1, (from - v) / edge) : to < 1 && v > to ? Math.min(1, (v - to) / edge) : 0);
  const opacity = useTransform(() => 1 - Math.abs(where(p.get())));
  const y = useTransform(() => (calm ? 0 : -where(p.get()) * rise));
  const pointerEvents = useTransform(() => (opacity.get() > 0.5 ? 'auto' : 'none'));
  return <M className={className} style={{ opacity, y, pointerEvents }} data-on={`${Math.max(0, from)} ${Math.min(1, to)}`} {...rest}>{children}</M>;
}
// the haze that words stand in: it gathers once a scene has settled and thins again before it goes, so it never has an edge
export const Mist = ({ from = 0.065, to = 0.935 }) => <Show from={from} to={to} rise={0} edge={0.06} className="mistside" aria-hidden="true" />;
// which step of a scene is on
export function useStep(n, from = 0, to = 1) {
  const { p } = useBeat(), [i, set] = useState(0);
  const f = v => Math.min(n - 1, Math.max(0, Math.floor(((v - from) / (to - from)) * n)));
  useMotionValueEvent(p, 'change', v => set(f(v)));
  useEffect(() => { set(f(p.get())); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return i;
}
