// The first thing a visitor sees, before any of the site's code has arrived: a muggu being drawn at the doorstep. These two functions are
// written into index.html as they stand (scripts/doorstep.mjs), so neither may use anything from outside itself.

// The hand that draws: first the dots, then the lines round them, each loop a little after the last. It draws at its own pace, slower and
// slower if the model behind takes its time, but it never stands still; told that all is ready (shut), it closes the lines and says so.
// It draws on a canvas by numbers alone, so it can run in a thread of its own, where nothing the page is busy with makes it stutter.
export function hand(canvas, { dots, paths, calm }, done) {
  const g = canvas.getContext('2d'), k = canvas.width / 10, lines = paths.map(([d, long]) => [new Path2D(d), long]);
  const next = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
  const TIME = 1.05, START = 0.09, LAST = 0.46, LONG = 0.45;   // seconds for all of it; when the first and the last loop begin, and how much of the time each one takes
  let u = calm ? 1 : 0, usual = 1 / TIME, pace = usual, goal = 0.55, ready = 0, before = 0, spent = 0;
  function draw() {
    g.setTransform(k, 0, 0, k, k, k); g.clearRect(-1, -1, 10, 10); g.fillStyle = g.strokeStyle = '#f7f4eb'; g.lineWidth = 0.1; g.lineCap = g.lineJoin = 'round';
    dots.forEach(([x, y], i) => { const a = Math.min(1, (u - (i / dots.length) * 0.3) / 0.12); if (a <= 0) return; g.globalAlpha = a; g.beginPath(); g.arc(x, y, 0.1, 0, 7); g.fill(); });
    g.globalAlpha = 1;
    lines.forEach(([p, long], i) => { let t = (u - START - (i / (lines.length - 1)) * LAST) / LONG; if (t <= 0) return; t = Math.min(1, t); t = (t + t * t * (3 - 2 * t)) / 2; g.setLineDash(t < 1 ? [long * t, long * 2] : []); g.stroke(p); });
  }
  function frame(now) {
    const dt = Math.min(0.12, (now - (before || now)) / 1000); before = now; spent += dt;
    // while the model is being made: at its usual pace, slower only when it comes near to what is known to be done. All ready: on to the end
    const want = ready || usual * Math.max(0.05, Math.min(1, (goal - u) / 0.25));
    pace += (want - pace) * (1 - Math.exp(-dt / 0.07)); u = Math.min(ready ? 1 : 0.985, u + pace * dt);
    draw(); if (u < 1) next(frame); else done();
  }
  draw(); if (!calm) next(frame);
  // ready in good time, it finishes at its usual pace; late, it has a quarter of a second
  return { at(p) { goal = Math.max(goal, 0.55 + 0.43 * p); }, shut() { if (calm) done(); ready = spent < TIME - 0.25 ? Math.max(usual, (1 - u) / (TIME - spent)) : Math.max(1.25 * usual, (1 - u) / 0.25); } };
}

// Runs as soon as the browser reads it: looks at the screen and the machine once, for everybody, starts the thread that works out the
// model, and sets the hand to work. What it finds stands in window.doorstep; opening.js takes over from there
export function begin(hand, { dots, paths, parts }) {
  const c = document.querySelector('.loader canvas'), W = innerWidth, H = innerHeight, touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, net = navigator.connection;
  // how much this machine is asked to do. Safari hides how many cores there are; its chips are quick
  const tier = new URLSearchParams(location.search).get('tier') || (touch && /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'mid' : touch || cores < 6 || mem < 4 ? (cores >= 6 && mem >= 4 ? 'mid' : 'low') : 'high');
  const door = window.doorstep = { px: Math.round(Math.min(W * 0.8, H * 0.6, 520)), tall: W / H < 0.92, tier, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, save: !!net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || '')) };
  c.style.width = c.style.height = `${door.px}px`; c.width = c.height = Math.round(door.px * Math.min(3, devicePixelRatio || 1));

  let pen = null;
  door.closed = new Promise(ok => {
    const kit = { dots, paths, calm: door.calm };
    if (c.transferControlToOffscreen && window.Worker) try {
      const w = new Worker(URL.createObjectURL(new Blob([`const hand=${hand};let h;onmessage=({data:d})=>{if(d.canvas)h=hand(d.canvas,d,()=>postMessage(1));else h[d[0]](d[1])}`], { type: 'text/javascript' }))), far = c.transferControlToOffscreen();
      w.onmessage = () => { ok(); w.terminate(); }; w.onerror = () => ok(); w.postMessage({ ...kit, canvas: far }, [far]); pen = (what, v) => w.postMessage([what, v]);
    } catch { /* drawn here instead */ }
    if (!pen) { const h = hand(c, kit, ok); pen = (what, v) => h[what](v); }
  });
  door.at = p => pen('at', p); door.shut = () => pen('shut');

  // the thread that works out the model (world/parts.worker.js): it is on its way before the site's own code is, and tells the hand how far it has come
  door.work = (url, type, name = `${door.tall ? 'tall' : 'wide'} ${tier}`) => new Promise((ok, no) => {
    const w = new Worker(url, { type, name });
    w.onmessage = ({ data }) => { if (data.step) return door.at(data.step / 13 * 0.4); w.terminate(); if (data.parts) ok(data.parts); else no(new Error(data.error)); };
    w.onerror = e => no(new Error(e.message || 'the thread did not start'));
  });
  if (parts.url && !door.save && window.Worker) { door.parts = door.work(parts.url, parts.type); door.parts.catch(() => {}); }   // whoever needs it hears of it (boot.js)
}
