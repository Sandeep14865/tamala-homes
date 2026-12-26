// The director. A page hands it a script: a list of shots, each tied to a place in the page (a section and how far
// through it). Between shots every value glides on a curve that never overshoots, so a scroll is one unbroken move of the
// camera, the light, the building and the flat. It also runs where the model can't (no WebGL): the colours still follow the
// scroll. Light on its own; the model itself loads later (boot.js).
import { dayOf, lightAt, css } from './sun.js';
import { scrollToY } from '../smooth.js';

const now = new Date();
const subs = new Set(), frames = new Set();
export const stage = {
  now, day: dayOf(now), state: 'idle', view: null, calm: false, tall: false,
  study: { bhk: 3, plan: false, room: null, look: false, over: null, tell: null }, avail: { key: null, flat: null, index: -1, near: false }, sight: { key: null, tower: 0, floor: 1, side: 'W', unit: 'A', turn: 0 }, finish: { part: null, floor: 0, counter: 0, fittings: 0 }, ask: 0, high: null, spin: 0, spun: 0, way: { from: 0, pick: -1 }, pointer: [0, 0], seen: -1e9,
  on(f) { subs.add(f); return () => subs.delete(f); }, onFrame(f) { frames.add(f); return () => frames.delete(f); },
  tell(patch) { Object.assign(stage, patch); subs.forEach(f => f()); },
  out: { hour: 7, night: 0 }, engine: null, opened: false, entered: false, risen: false, late: false,   // entered: the loader is going; opened: the camera may leave the ground; risen: it is up far enough for the first words
};
if (import.meta.env.DEV) window.__stage = Object.assign(stage, { direct, sample });   // for the scripts that photograph and test the page
const num = v => { if (typeof v !== 'string') return v; const k = v[0], d = stage.day; return (k === 'r' ? d.rise : k === 'n' ? d.noon : d.set) + (parseFloat(v.slice(1)) || 0); };

/* ---------- curves ---------- */
function curve(x, v) {
  const n = x.length; if (n === 1) return () => v[0];
  const h = [], d = []; for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (v[i + 1] - v[i]) / h[i]; }
  const m = Array(n).fill(0); m[0] = 0; m[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  return X => {
    if (X <= x[0]) return v[0]; if (X >= x[n - 1]) return v[n - 1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; x[k] > X ? (hi = k) : (lo = k); }
    const t = (X - x[lo]) / h[lo], t2 = t * t, t3 = t2 * t;
    return v[lo] * (2 * t3 - 3 * t2 + 1) + h[lo] * m[lo] * (t3 - 2 * t2 + t) + v[hi] * (3 * t2 - 2 * t3) + h[lo] * m[hi] * (t3 - t2);
  };
}

/* ---------- the script ---------- */
// what every value is until a shot says otherwise
const REST = { x: 0, y: 0, z: 360, yaw: 0, pitch: 55, w: 560, h: 0, fov: 32, sx: 0, sy: 0, hour: 'n0', r: 0, tilt: 0.6, build: 1, lines: 0, rise: 0, out: 0, kites: 0, birds: 0, study: 0, way: 0, near: 0.95, thick: 700, mist: 0.5, avail: 0, orbit: 0, rest: 0, cloud: 0.5, mid: 0, sight: 0, fin: 0, done: 0 };
const KEYS = Object.keys(REST);
let script = null, curves = null, marks = [], walls = [], drift = null, watch = null, kept = null, spans = {}, tallness = 0;
export function direct(make, key) {
  script = make; stage.key = key; curves = kept = null; bar = null;   // bar: a new page has a new bar, still without its colour
  // the page a visitor arrives on gets the colours of its first scene before it is laid out, or all of it would be styled twice
  if (dark === null) { const h = num(make(stage.tall)[0].hour ?? REST.hour); paint(h, 0, lightAt(now, h, stage.day)); if (!location.hash) root.toggleAttribute('data-top', atTop = true); }
  measure();
}
const root = document.documentElement;
// how far to the right the words of a scene reach: by the letters themselves, not by their boxes
const letters = document.createRange();
function reach(el) {
  const walk = document.createTreeWalker(el, 4); let far = 0;
  while (walk.nextNode()) { const n = walk.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('.sr-only, .print, [aria-hidden=true]')) continue; letters.selectNodeContents(n); for (const q of letters.getClientRects()) far = Math.max(far, q.right); }
  return far;
}
export function measure() {
  if (!script) return;
  const before = curves && Y !== null && !stage.calm ? sample(Y) : null;
  // the model is drawn as tall as the window gets when a phone's browser puts its bars away (100lvh)
  const W = innerWidth, H = innerHeight, full = document.querySelector('.world')?.clientHeight || H; stage.tall = W / H < 0.92;
  const shots = script(stage.tall), last = { ...REST }, x = [], rows = [], stops = [], docH = document.documentElement.scrollHeight - H; marks = []; spans = {}; tallness = H;
  // solid walls of the page: while one fills the screen there is nothing of the model to see, so nothing is drawn
  walls = [...document.querySelectorAll('.wall')].map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; }).reduce((a, w) => { const l = a[a.length - 1]; if (l && w[0] <= l[1] + 2) l[1] = Math.max(l[1], w[1]); else a.push(w); return a; }, []);
  let beat = null, fit = null, low = null, beside = null, far = 0, stick = null; const foot = parseFloat(getComputedStyle(root).getPropertyValue('--foot')) || 12;   // what the cards at the foot of a tall screen leave free below them
  for (const s of shots) {
    const el = document.querySelector(`[data-beat="${s.beat}"]`); if (!el) continue;
    const r = el.getBoundingClientRect(), top = r.top + scrollY, y = Math.min(docH, Math.max(0, s.from === 'enter' ? top - H + s.t * r.height : top + s.t * Math.max(0, r.height - H)));
    for (const k of KEYS) if (s[k] !== undefined) last[k] = s[k];
    if (stage.tall && s.p) for (const k of KEYS) if (s.p[k] !== undefined) last[k] = s.p[k];
    // on a phone the words take the lower part of the screen. The haze behind them is made as tall as they are (--words), and
    // the subject is centred in what is left above them, smaller if it must be. fit holds for the whole scene: the words, the
    // subject's height over the screen's width, and how far its middle stands below the point looked at (scripts.js)
    if (s.beat !== beat) { beat = s.beat; fit = low = beside = null; far = 0; spans[beat] = [top, r.height]; stick = el.querySelector('.beat__stick'); const c = stick && stick.querySelector(':scope > .side'); if (c) { stick.style.setProperty('--words', `${c.offsetHeight}px`); if (watch) watch.observe(c); } }
    const row = { ...last, mid: last.sy };
    // A fourth value names words that stand above the subject: then it has the room between them and the card. A wide screen whose
    // card lies along the bottom does the same, with a fit of its own
    if (s.fit !== undefined) low = s.fit; if (s.p && s.p.fit !== undefined) fit = s.p.fit;
    const on = stage.tall ? fit : low, c = on && el.querySelector(on[0]);
    if (c) {
      if (watch) watch.observe(c); stick.style.setProperty('--card', `${c.offsetHeight}px`);
      const above = on[3] && el.querySelector(on[3]), roof = above ? above.offsetTop + above.offsetHeight + (above.offsetParent === stick ? 0 : above.offsetParent.offsetTop) + 8 : 66;
      const under = stage.tall ? (c.matches('.side') ? 12 : foot) : parseFloat(getComputedStyle(c).bottom) + 14;
      const free = Math.max(110, stick.offsetHeight - c.offsetHeight - under - roof), k = Math.max(1, (on[1] * W * 1.04) / free); row.w *= k; row.mid = (roof + free / 2) / full - 0.5; row.sy = row.mid - (on[2] * W) / k / full;
    }
    // on a wide screen the words stand to the left, and the subject begins a little to the right of the longest line, smaller if it
    // must be. beside: how far the subject reaches to the left and to the right of the point looked at, over the screen's width
    if (s.beside) beside = s.beside;
    if (!stage.tall && beside) { const c = el.querySelector('.side'); if (!far) far = reach(c); const from = (far + 26) / W, [l, r] = beside, at = 0.5 + row.sx; if (from > at - l) { const k = Math.max(1, (l + r) / (Math.max(0.985, at + r) - from)); row.w *= k; row.sx = from - 0.5 + l / k; } }
    const now = { ...row, w: Math.log(row.w), hour: num(row.hour), r: row.r || row.w * (stage.tall ? 0.95 : 0.62) }, put = (at, v) => { x.push(x.length && at <= x[x.length - 1] ? x[x.length - 1] + 1 : at); rows.push(v); };
    // cut: the scene comes after a wall. The one before it holds its last view until the wall fills the screen, and there the light and the camera change unseen
    if (s.cut && rows.length) { const w = walls.find(w => Math.abs(w[1] - top) < 4); if (w) { const at = (w[0] + Math.max(w[0], w[1] - H)) / 2; put(at, rows[rows.length - 1]); put(at + 1, now); } }
    put(y, now); marks.push([s.beat, y]); if (!s.pass) stops.push(x[x.length - 1]);
  }
  if (!x.length) return;
  curves = Object.fromEntries(KEYS.map(k => [k, curve(x, rows.map(r => r[k]))])); stage.holds = x; stage.stops = stops;   // stops: where the camera may stand still for people who asked for less motion
  // a phone turned on its side, or a window made another shape: every scene has a new length, so the visitor is taken to the point of the day they were at
  if (kept !== null) { const i = Math.min(x.length - 2, Math.floor(kept)), y = x[i] + (kept - i) * (x[i + 1] - x[i]); kept = null; if (Math.abs(y - scrollY) > 4) { scrollToY(y, { immediate: true }); was = Y = y; } }
  // the same page laid out anew (a font arrived, a card grew, the window changed): glide to the new framing, never jump
  if (before) { const after = sample(Y); drift = {}; for (const k of KEYS) drift[k] = k === 'w' ? Math.log(before.w / after.w) : before[k] - after[k]; }
}
export function sample(y) { if (!curves) return null; const o = {}; for (const k of KEYS) o[k] = curves[k](y); o.w = Math.exp(o.w); return o; }

/* ---------- one loop for everything that follows the scroll ---------- */
let raf = 0, last = 0, woke = 0, skip = false, Y = null, was = 0, dark = null, painted = -9, lastFog = '', bar = null, atTop = null, onWall = null;
function paint(hour, night, L) {
  // the page wears the colours of the scene behind it; written only when they have really moved, a style change is never free
  if (dark !== (L.ink > 0.5)) { dark = L.ink > 0.5; root.dataset.sky = dark ? 'night' : 'day'; }
  // the bar at the top wears the sky it stands on
  const h = stage.high; if (h && (!bar || h.some((v, i) => Math.abs(v - bar[i]) > 0.012))) { bar = h; const n = document.querySelector('.nav'); n && n.style.setProperty('--high', css(h)); }
  if (Math.abs(hour - painted) < 0.035) return; painted = hour;
  const fog = css(L.page); if (fog !== lastFog) { lastFog = fog; root.style.setProperty('--sky', fog); }
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  if (document.hidden) return;   // some windows go on asking for pictures nobody can see
  // nobody has touched the page for a while: the model goes on living at half the frames, and the machine stays cool
  stage.resting = t - woke > 20000; if (stage.resting && (skip = !skip)) return;
  const dt = Math.min(0.05, (t - (last || t)) / 1000 || 0.016); last = t;
  const y = scrollY;
  // a leap of more than a screen in one frame (the End key, tabbing to the next button): the page is simply there, and the camera flies after it
  if (curves && Y !== null && !stage.jump && !stage.calm && Math.abs(y - was) > innerHeight * 1.4) { const a = sample(Y), b = sample(y), d = drift || {}; drift = {}; for (const k of KEYS) drift[k] = (d[k] || 0) + (k === 'w' ? Math.log(a.w / b.w) : a[k] - b[k]); Y = y; }
  const hidden = walls.some(w => w[0] <= y - 2 && w[1] >= y + innerHeight + 2);   // a wall fills the screen: what is behind it need not glide
  was = stage.y = y; Y = Y === null || stage.jump || hidden ? y : Y + (y - Y) * (1 - Math.exp(-dt / 0.075)); if (Math.abs(y - Y) < 0.3) Y = y; stage.jump = false;
  // on the first screen the page's own button is right there, so the one in the bar steps aside
  const top = y < innerHeight * 0.45; if (top !== atTop) { atTop = top; root.toggleAttribute('data-top', top); }
  // while a wall is under the bar at the top, the bar takes the wall's colour
  const wall = walls.some(w => w[0] <= y + 44 && w[1] >= y + 44); if (wall !== onWall) { onWall = wall; root.toggleAttribute('data-wall', wall); }
  if (!curves) return;
  let at = Y;
  if (stage.calm && stage.stops) at = stage.stops.reduce((a, b) => (Math.abs(b - Y) < Math.abs(a - Y) ? b : a));
  const p = sample(at); stage.view = p;
  if (drift) { const f = Math.exp(-dt / 0.22); let any = 0; for (const k of KEYS) { drift[k] *= f; any = Math.max(any, Math.abs(drift[k])); if (k === 'w') p.w *= Math.exp(drift.w); else p[k] += drift[k]; } if (any < 1e-3 || stage.calm) drift = null; }
  let hour = p.hour;
  if (stage.engine && stage.opened && !hidden) hour = stage.engine.frame(p, hour, dt, t / 1000);
  const L = lightAt(stage.now, hour, stage.day); stage.out.hour = hour; stage.out.night = L.night;
  paint(hour, L.night, L); frames.forEach(f => f(stage.out, p));
}
export function run() {
  if (raf) return; raf = requestAnimationFrame(loop);
  let tm = 0; const again = () => { clearTimeout(tm); tm = setTimeout(measure, 120); };
  let W = innerWidth, H = innerHeight; const touch = matchMedia('(pointer: coarse)').matches;
  // a phone's address bar comes and goes as you scroll: only a real change of size counts
  addEventListener('resize', () => { if (touch && innerWidth === W && Math.abs(innerHeight - H) < 170) return; W = innerWidth; H = innerHeight;
    // between which two shots, and how far: not on a page of text, where the browser holds the line being read
    const x = stage.holds; if (kept === null && curves && Y > 4 && x.length > 1 && marks[0][0] !== 'doc') { let i = 0; while (i < x.length - 2 && x[i + 1] <= Y) i++; kept = i + Math.min(1, Math.max(0, (Y - x[i]) / (x[i + 1] - x[i]))); }
    again(); }); watch = new ResizeObserver(again); watch.observe(document.body);
  let state = stage.state; stage.on(() => { if (stage.state !== state) { state = stage.state; again(); } });
  for (const e of ['scroll', 'wheel', 'pointermove', 'pointerdown', 'touchstart', 'keydown']) addEventListener(e, () => { woke = performance.now(); }, { passive: true, capture: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { stage.pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; stage.seen = performance.now(); } }, { passive: true });
  document.fonts?.ready.then(measure);
}
// how far a scene still has to slide before it stands still (or has slid away since): what is held to the model takes it off.
// Worked out from what is known, because asking the page for it in every frame would make it lay itself out twice
export const slid = beat => { const s = spans[beat]; if (!s) return 0; const d = stage.y - s[0], run = Math.max(0, s[1] - tallness); return d < 0 ? -d : d > run ? run - d : 0; };
