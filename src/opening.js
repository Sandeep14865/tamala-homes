// From the doorstep into the town. The first lines of the page have begun the drawing and the model's numbers (doorstep.js). This starts
// the model itself, before the page is built, because nothing in it waits for the page. When it stands, the lines close, the drawing turns
// out to lie on the ground of the model, and the camera lifts off it.
import { stage, run } from './world/stage.js';

// nobody waits longer than this (milliseconds) for the model: after it the page opens on a still of the same view, and the model comes in behind the words.
// And the first words wait no longer than this for the camera, however slow the machine is
const LATE = 4200, WORDS = 2800;

// Gives back a promise: from then on nothing here waits for the processor, and the page can build itself (main.jsx)
export function opening() {
  const door = window.doorstep, root = document.documentElement, canvas = document.createElement('canvas');
  canvas.className = 'world'; canvas.setAttribute('aria-hidden', 'true'); document.body.prepend(canvas);
  stage.calm = door.calm; stage.tall = door.tall; stage.mugguPx = door.px; stage.mugguY = 0.06; run();

  const enter = () => {
    if (stage.entered) return;
    const loader = document.querySelector('.loader'), E = stage.engine, gone = () => { loader.remove(); root.toggleAttribute('data-in', true); };
    if (E) (stage.calm || scrollY > 200 ? E.skip() : E.open());
    stage.tell({ entered: true, risen: !E || stage.calm || scrollY > 200 });   // with a flight, the first words wait until the camera is up (boot.js); without one they come now
    setTimeout(() => { if (!stage.risen) stage.tell({ risen: true }); }, WORDS);
    // the word of welcome goes first. Then the ground appears under the drawing, which seems to stay: the camera holds still for as long (LIE in boot.js)
    loader.querySelector('svg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
    loader.animate([{ opacity: 0.999 }, { opacity: 0 }], { duration: stage.calm ? 250 : 520, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' }).onfinish = gone; setTimeout(gone, 1200);
  };
  const close = () => { door.shut(); door.closed.then(enter); }, up = stage.on(() => { if (stage.risen) { up(); root.toggleAttribute('data-up', true); } });   // data-up: for the words that wait in the CSS
  const off = stage.on(() => {
    if (stage.state !== 'live' && stage.state !== 'none') return;
    off(); if (stage.entered && stage.engine) stage.engine.skip(); else close();
  });
  const none = () => { root.dataset.world = 'off'; stage.tell({ state: 'none' }); };

  // no 3D here, or a visitor who saves data: the stills stand in (World.jsx)
  const gl = door.save ? null : canvas.getContext('webgl2', { alpha: true, depth: false, stencil: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { none(); return Promise.resolve(); }
  stage.tell({ state: 'building' });
  const asked = new Promise(ok => { import('./world/boot.js').then(m => m.boot(canvas, gl, ok)).then(() => { root.dataset.world = 'on'; }).catch(e => { console.error('[tamala] the model did not start:', e); ok(); none(); }); });
  const waiting = () => stage.state === 'building' && !stage.entered, limit = ms => {
    setTimeout(() => { if (waiting()) stage.tell({ late: true }); }, ms - 900);   // the still is fetched first, only now that it is needed
    setTimeout(() => { if (waiting()) close(); }, ms);
  };
  // the time counts from the moment somebody looks: a tab opened in the background has not drawn a line yet
  if (document.hidden) document.addEventListener('visibilitychange', () => limit(LATE), { once: true }); else limit(LATE - performance.now());
  return asked;
}
