// The app: one model behind everything, the loader, the navigation, and the pages over it. Going from page to page fades
// the words and flies the camera; the model never reloads.
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { usePath, Ready, EASE, takeScroll } from './lib.jsx';
import { scrollToY } from './smooth.js';
import { World, Loader, Stills } from './World.jsx';
import { stage } from './world/stage.js';
import { PAGES } from './content.js';
import Home from './Home.jsx';
import Project from './Project.jsx';
import Legal from './Legal.jsx';

function route(path) {
  if (path === '/') return <Home />;
  const m = path.match(/^\/projects\/([a-z-]+?)(?:\.html)?$/);
  if (m && PAGES[m[1]]) return <Project page={PAGES[m[1]]} />;
  if (['/privacy', '/terms', '/credits'].includes(path.replace('.html', ''))) return <Legal kind={path.replace('.html', '').slice(1)} />;
  return <Legal kind="missing" />;
}
function Page({ children }) {
  const still = useReducedMotion();
  // a link such as /#build lands on its section once the new page stands
  useEffect(() => {
    if (!location.hash) return;
    const t = setTimeout(() => { const el = document.querySelector(location.hash); if (el) scrollToY(el.getBoundingClientRect().top + scrollY, { immediate: true }); }, 160);
    return () => clearTimeout(t);
  }, []);
  return <motion.div className="page" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: still ? 0.2 : 0.8, delay: still ? 0 : 0.55, ease: EASE } }} exit={{ opacity: 0, transition: { duration: still ? 0.15 : 0.35 } }}>{children}</motion.div>;
}
// after a page change: the top for a new page, or the remembered spot after Back or Forward. The new page may still be
// growing, so try for a few frames until the spot can be reached
function landAt() {
  const y = takeScroll();
  const go = (n = 0) => { stage.jump = true; scrollToY(y, { immediate: true }); if (Math.abs(scrollY - y) > 2 && n < 30) requestAnimationFrame(() => go(n + 1)); };
  go();
}
export default function App() {
  const path = usePath(), [ready, setReady] = useState(false), done = useCallback(() => setReady(true), []);
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: EASE }}>
      <Ready.Provider value={ready}>
        <World /><Stills />
        <AnimatePresence mode="wait" onExitComplete={landAt}><Page key={path}>{route(path)}</Page></AnimatePresence>
        <AnimatePresence>{!ready && <Loader key="loader" onDone={done} />}</AnimatePresence>
      </Ready.Provider>
    </MotionConfig>
  );
}
