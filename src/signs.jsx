// Names held to places in the model. Each stands over its place on a thin line, as high as it must to keep clear of the others;
// a place that is behind the camera, under the card or off the screen has none.
import { useEffect, useRef } from 'react';
import { stage, slid } from './world/stage.js';
import { useStage } from './World.jsx';
import { Link } from './lib.jsx';

// items: [{ id, at: [x, y, z], body, to, first, lean }]; on() says how much of them is on stage, 0 to 1; beat is the scene they belong to, whole the
// part of it they are on stage for; lifts are the heights a name can stand at, on a wide and on a tall screen; lean moves a name sideways on its
// line, in widths of itself; under names the words on stage that no name may reach
const LIFTS = [[30, 62, 94, 126], [20, 46, 72]];
export function Signs({ items, on, beat, whole, lifts = LIFTS, under, className = '' }) {
  const live = useStage(s => s.state) === 'live', box = useRef(null), els = useRef({}), show = useRef(on); show.current = on;
  useEffect(() => { if (!live) return; let size = {}, level = {}, wait = 0, limit = [0, 0], roof = 0; const lean = Object.fromEntries(items.map(i => [i.id, i.lean || 0])), over = { ...lean }, seen = {}, place = (q, s, l) => Math.min(innerWidth - s[0] / 2 - 10, Math.max(limit[0] + s[0] / 2 + 10, q[0] + l * s[0])),
    // a name the keyboard stands on is never hidden (that would drop the focus), and it is given its place first
    held = id => !!els.current[id] && els.current[id].contains(document.activeElement), again = () => { size = {}; wait = 0; }; addEventListener('resize', again);
    const off = stage.engine.label(() => {
      const k = show.current(), root = box.current; if (!root) return; root.style.opacity = k; root.classList.toggle('is-off', k < 0.5); if (k < 0.01) { if (wait >= 0) for (const i of items) if (els.current[i.id]) els.current[i.id].style.visibility = ''; wait = -1; return; }   // off stage a name can still be reached with the keyboard, which brings the page to it
      const lift = lifts[stage.tall || innerHeight < 500 ? 1 : 0];
      // on a wide screen the card stands to the left of them, on a tall one below
      if (wait <= 0) { const c = root.parentElement.querySelector('.slab'), r = c && c.getBoundingClientRect(); limit = r && r.width ? (stage.tall ? [0, r.top] : [r.right, innerHeight]) : [0, innerHeight];
        // no name goes up behind the bar, or into the words
        const w = under && root.parentElement.querySelector(under); roof = Math.max(stage.tall ? 58 : 84, w ? w.getBoundingClientRect().bottom - slid(beat) + 8 : 0); }
      const top = slid(beat), at = {}; for (const { id, at: p } of items) { const q = stage.engine.where(p), el = els.current[id]; if (!el) continue; const out = !q || q[0] < limit[0] + 14 || q[0] > innerWidth - 10 || q[1] - top > limit[1] - 6; if (out || !(id in level)) { el.style.opacity = 0; el.style.visibility = held(id) ? '' : 'hidden'; } if (!out) at[id] = q; }
      if (wait-- <= 0) { wait = 18; const put = []; level = {};
        for (const { id } of [...items].sort((a, b) => (b.first || 0) + 9 * held(b.id) - (a.first || 0) - 9 * held(a.id))) { const q = at[id]; if (!q) continue; const el = els.current[id].firstChild, s = size[id] = size[id] || [el.offsetWidth, el.offsetHeight];
          const y = n => q[1] - top - lift[n] - s[1], free = (n, x) => y(n) > roof && !put.some(o => Math.abs(o[0] - x) < (o[2] + s[0]) / 2 + 8 && Math.abs(o[1] - y(n)) < s[1] + 5), was = seen[id]; let x = 0, n = -1;
          // where every height is taken, it moves over to one side of its line, or to the other
          for (const l of [over[id], lean[id], -0.44, 0.44]) { x = place(q, s, l); n = was !== undefined && free(was, x) ? was : lift.findIndex((_, i) => free(i, x)); if (n >= 0) { over[id] = l; break; } }
          if (n < 0) continue; put.push([x, y(n), s[0]]); level[id] = seen[id] = n; } }
      for (const { id } of items) { const q = at[id]; if (!q || !(id in level)) continue; const el = els.current[id], s = size[id] || [0, 0], x = place(q, s, over[id]), n = level[id]; el.style.opacity = 1; el.style.visibility = ''; el.style.transform = `translate(${q[0].toFixed(1)}px, ${(q[1] - top).toFixed(1)}px)`; const f = `${lift[n]}px`; if (el.lift !== f) { el.lift = f; el.style.setProperty('--lift', f); } el.style.setProperty('--dx', `${(x - q[0]).toFixed(1)}px`); }
    });
    return () => { off(); removeEventListener('resize', again); };
  }, [live, items, beat, lifts, under]);
  return <div className={`signs ${className}${live ? '' : ' is-flat'}`} ref={box} data-on={whole}>{items.map(({ id, body, to }, i) => <div key={id} className="sign" style={{ '--i': i }} ref={el => { els.current[id] = el; }}>{to ? <Link className="sign__on" to={to}>{body}</Link> : <div className="sign__on">{body}</div>}</div>)}</div>;
}
