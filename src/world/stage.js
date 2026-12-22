// The director. A page hands it a script: a list of shots, each tied to a place in the page (a section and how far
// through it). Between shots every value glides on a curve that never overshoots, so a scroll is one unbroken move of the
// camera, the sun, the building and the flat. It also runs where the model can't (no WebGL): the hour and the colours still
// follow the scroll. Light on its own; the model itself loads later (boot.js).
import { dayOf, lightAt, sunAt, css } from './sun.js';

const now = new Date();
const subs = new Set(), frames = new Set();
export const stage = {
  now, day: dayOf(now), state: 'idle', progress: 0, view: null, calm: false, tall: false,
  study: { hour: null, date: null, bhk: 3, plan: false, room: null }, avail: { key: null, flat: null, index: -1, bhk: 0 }, spin: 0, spun: 0, way: { from: 0, pick: -1 }, pointer: [0, 0], seen: -1e9,
  on(f) { subs.add(f); return () => subs.delete(f); }, onFrame(f) { frames.add(f); return () => frames.delete(f); },
  tell(patch) { Object.assign(stage, patch); subs.forEach(f => f()); },
  out: { hour: 7, night: 0 }, engine: null, opened: false,
};
if (import.meta.env.DEV) window.__stage = Object.assign(stage, { direct });   // for the scripts that photograph and test the page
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
const REST = { x: 0, y: 0, z: 360, yaw: 0, pitch: 55, w: 560, h: 0, fov: 32, sx: 0, sy: 0, hour: 'n0', r: 0, tilt: 0.6, build: 1, lines: 0, rise: 0, out: 0, kites: 0, birds: 0, hand: 0, study: 0, way: 0, near: 0.95, thick: 700, mist: 0.5, avail: 0, orbit: 0, rest: 0, cloud: 0.5 };
const KEYS = Object.keys(REST);
let script = null, curves = null, marks = [], walls = [], drift = null, watch = null;
export function direct(make, key) { script = make; stage.key = key; curves = null; measure(); }
export function measure() {
  if (!script) return;
  const before = curves && Y !== null && !stage.calm ? sample(Y) : null;
  const W = innerWidth, H = innerHeight; stage.tall = W / H < 0.92;
  const shots = script(stage.tall), last = { ...REST }, x = [], rows = [], docH = document.documentElement.scrollHeight - H; marks = [];
  for (const s of shots) {
    const el = document.querySelector(`[data-beat="${s.beat}"]`); if (!el) continue;
    const r = el.getBoundingClientRect(), top = r.top + scrollY, y = Math.min(docH, Math.max(0, s.from === 'enter' ? top - H + s.t * r.height : top + s.t * Math.max(0, r.height - H)));
    for (const k of KEYS) if (s[k] !== undefined) last[k] = s[k];
    if (stage.tall && s.p) for (const k of KEYS) if (s.p[k] !== undefined) last[k] = s.p[k];
    // on a phone a card takes the lower part of the screen: the subject is centred in what is left above it, and made smaller if it must be.
    // fit: the card, the subject's height over the screen's width, and how far its middle stands from the point looked at
    if (stage.tall && s.p && s.p.fit) { const [sel, need, off] = s.p.fit, c = document.querySelector(sel); if (c) { watch && watch.observe(c); const free = Math.max(120, H - c.offsetHeight - 78), k = Math.max(1, (need * W * 1.04) / free); last.w *= k; last.sy = (66 + free / 2 - (off * W) / k) / H - 0.5; } }
    x.push(x.length && y <= x[x.length - 1] ? x[x.length - 1] + 1 : y); rows.push({ ...last, w: Math.log(last.w), hour: num(last.hour), r: last.r || last.w * (stage.tall ? 0.95 : 0.62) }); marks.push([s.beat, y]);
  }
  // solid walls of the page: while one fills the screen there is nothing of the model to see, so nothing is drawn
  walls = [...document.querySelectorAll('.wall')].map(e => { const r = e.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; }).reduce((a, w) => { const l = a[a.length - 1]; if (l && w[0] <= l[1] + 2) l[1] = Math.max(l[1], w[1]); else a.push(w); return a; }, []);
  if (!x.length) return;
  curves = Object.fromEntries(KEYS.map(k => [k, curve(x, rows.map(r => r[k]))])); stage.holds = x;
  // the same page laid out anew (a font arrived, a card grew, the window changed): glide to the new framing, never jump
  if (before) { const after = sample(Y); drift = {}; for (const k of KEYS) drift[k] = k === 'w' ? Math.log(before.w / after.w) : before[k] - after[k]; }
}
export function sample(y) { if (!curves) return null; const o = {}; for (const k of KEYS) o[k] = curves[k](y); o.w = Math.exp(o.w); return o; }

/* ---------- one loop for everything that follows the scroll ---------- */
let raf = 0, last = 0, Y = null, was = 0, dark = null, painted = -9, lastFog = '', atTop = null, onWall = null;
const root = document.documentElement;
function paint(hour, night, L) {
  // the page wears the colours of the hour; written only when they have really moved, a style change is never free
  if (dark !== (L.ink > 0.5)) { dark = L.ink > 0.5; root.dataset.sky = dark ? 'night' : 'day'; }
  if (Math.abs(hour - painted) < 0.035) return; painted = hour;
  const fog = css(L.fog); if (fog !== lastFog) { lastFog = fog; root.style.setProperty('--sky', fog); }
  const s = sunAt(stage.now, hour), up = Math.max(0.16, s.alt), side = -Math.sin(s.az), len = Math.min(2.6, 0.55 / Math.tan(up));
  // which way and how far everything on the page throws its shadow
  root.style.setProperty('--sun-x', (side * len).toFixed(3)); root.style.setProperty('--sun-y', (0.35 + len * 0.34).toFixed(3)); root.style.setProperty('--wide', (75 + 50 * Math.min(1, Math.max(0, (len - 0.35) / 1.5))).toFixed(1));
}
function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (t - (last || t)) / 1000 || 0.016); last = t;
  const y = scrollY;
  // a leap of more than a screen in one frame (the End key, tabbing to the next button): the page is simply there, and the camera flies after it
  if (curves && Y !== null && !stage.jump && !stage.calm && Math.abs(y - was) > innerHeight * 1.4) { const a = sample(Y), b = sample(y), d = drift || {}; drift = {}; for (const k of KEYS) drift[k] = (d[k] || 0) + (k === 'w' ? Math.log(a.w / b.w) : a[k] - b[k]); Y = y; }
  was = y; Y = Y === null || stage.jump ? y : Y + (y - Y) * (1 - Math.exp(-dt / 0.075)); if (Math.abs(y - Y) < 0.3) Y = y; stage.jump = false;
  // on the first screen the page's own button is right there, so the one in the bar steps aside
  const top = y < innerHeight * 0.45; if (top !== atTop) { atTop = top; root.toggleAttribute('data-top', top); }
  // while a wall is under the bar at the top, the bar takes the wall's colour
  const wall = walls.some(w => w[0] <= y + 44 && w[1] >= y + 44); if (wall !== onWall) { onWall = wall; root.toggleAttribute('data-wall', wall); }
  if (!curves) return;
  let at = Y;
  if (stage.calm && stage.holds) { let best = 0; stage.holds.forEach((h, i) => { if (Math.abs(h - Y) < Math.abs(stage.holds[best] - Y)) best = i; }); at = stage.holds[best]; }
  const p = sample(at); stage.view = p;
  if (drift) { const f = Math.exp(-dt / 0.22); let any = 0; for (const k of KEYS) { drift[k] *= f; any = Math.max(any, Math.abs(drift[k])); if (k === 'w') p.w *= Math.exp(drift.w); else p[k] += drift[k]; } if (any < 1e-3 || stage.calm) drift = null; }
  let hour = p.hour; if (p.study > 0.02 && stage.study.hour !== null) hour += (stage.study.hour - hour) * Math.min(1, p.study * 1.4);
  const hidden = walls.some(w => w[0] <= y - 2 && w[1] >= y + innerHeight + 2);
  if (stage.engine && (!hidden || !stage.opened)) hour = stage.engine.frame(p, hour, dt, t / 1000);
  const L = lightAt(stage.now, hour, stage.day); stage.out.hour = hour; stage.out.night = L.night;
  paint(hour, L.night, L); frames.forEach(f => f(stage.out, p));
}
export function run() {
  if (raf) return; raf = requestAnimationFrame(loop);
  let tm = 0; const again = () => { clearTimeout(tm); tm = setTimeout(measure, 120); };
  let W = innerWidth, H = innerHeight; const touch = matchMedia('(pointer: coarse)').matches;
  // a phone's address bar comes and goes as you scroll: only a real change of size counts
  addEventListener('resize', () => { if (touch && innerWidth === W && Math.abs(innerHeight - H) < 170) return; W = innerWidth; H = innerHeight; again(); }); watch = new ResizeObserver(again); watch.observe(document.body);
  let state = stage.state; stage.on(() => { if (stage.state !== state) { state = stage.state; again(); } });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { stage.pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]; stage.seen = performance.now(); } }, { passive: true });
  document.fonts?.ready.then(measure);
}
export const beatY = id => { const el = document.querySelector(`[data-beat="${id}"]`); return el ? el.getBoundingClientRect().top + scrollY : 0; };
