// Scenes: a tall section holds one screen still while the camera moves behind it, and its words come and go with the scroll.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { scrollToY } from './smooth.js';

const Progress = createContext(null);
export const useBeat = () => useContext(Progress);
// id names the scene for the camera's script; h is its length in screens; stop is where a link to it lands
export function Beat({ id, name, h = 2, stop = 0.2, className = '', label, children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  return (
    <section ref={ref} data-beat={id} className={`beat ${className}`} style={{ '--h': h }} aria-labelledby={label}>
      {name && <span className="beat__stop" id={name} style={{ top: `calc((var(--h) - 1) * ${stop} * 100svh)` }} />}
      <div className="beat__stick"><Progress.Provider value={{ p: scrollYProgress, ref }}>{children}</Progress.Provider></div>
    </section>
  );
}
// words on stage from one point of the scene to another. A link inside stays reachable by keyboard: focusing it brings the
// page to where it can be seen
export function Show({ from = 0, to = 1, rise = 44, as = 'div', edge = 0.045, className, children, ...rest }) {
  const { p, ref } = useBeat(), calm = useReducedMotion(), M = motion[as];
  // how far in the words are: -1 not yet, 0 on, 1 gone. Written as functions, since words may be on before the scene starts
  const where = v => (from > 0 && v < from ? -Math.min(1, (from - v) / edge) : to < 1 && v > to ? Math.min(1, (v - to) / edge) : 0);
  const opacity = useTransform(() => 1 - Math.abs(where(p.get())));
  const y = useTransform(() => (calm ? 0 : -where(p.get()) * rise));
  const pointerEvents = useTransform(() => (opacity.get() > 0.5 ? 'auto' : 'none'));
  const onFocus = () => { if (opacity.get() > 0.5 || !ref.current) return; const r = ref.current.getBoundingClientRect(); setTimeout(() => scrollToY(r.top + scrollY + (r.height - innerHeight) * ((Math.max(0, from) + Math.min(1, to)) / 2)), 0); };
  return <M className={className} style={{ opacity, y, pointerEvents }} onFocus={onFocus} {...rest}>{children}</M>;
}
// the haze that words stand in: it gathers once a scene has settled and thins again before it goes, so it never has an edge
export const Mist = ({ side = 'side', from = 0.065, to = 0.935 }) => <Show from={from} to={to} rise={0} edge={0.06} className={`mist${side}`} aria-hidden="true" />;
// which step of a scene is on
export function useStep(n, from = 0, to = 1) {
  const { p } = useBeat(), [i, set] = useState(0);
  const f = v => Math.min(n - 1, Math.max(0, Math.floor(((v - from) / (to - from)) * n)));
  useMotionValueEvent(p, 'change', v => set(f(v)));
  useEffect(() => { set(f(p.get())); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return i;
}
