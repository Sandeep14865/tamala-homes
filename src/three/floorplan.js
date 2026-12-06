// Project pages: the 2 BHK and 3 BHK plans as furnished, cut-away 3D models, with a top-down layout view.
// One unit is one foot. Each plan is built once (plankit.js: a handful of draw calls however much is in it) and kept,
// so switching plans or views never rebuilds anything. The room list beside it (HTML) carries the sizes.
import { createViewer, addLights } from './viewer.js';
import { buildPlan } from './plankit.js';
import { PLANS } from '../data.js';

const VFOV = 30;

export function mountPlan(frame) {
  const v = createViewer(frame, { radius: 90, yaw: 0.5, pitch: 0.86, minPitch: 0.42, maxPitch: 1.3, fov: VFOV });
  const { THREE, scene, renderer } = v;
  // aim a little below the floor: seen from above, the near half of the flat looks bigger, and this centres it in the frame
  v.state.target.set(0, -5, 0);
  addLights(scene);
  const phone = window.matchMedia('(max-width: 639px)').matches;
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const built = new Map();
  let cur = null, curBhk = 0, layout = false;

  // room names (and, in the layout view, their sizes) over the canvas, and a compass that turns with the model
  const layer = document.createElement('div');
  layer.className = 'viz__labels'; layer.setAttribute('aria-hidden', 'true'); frame.appendChild(layer);
  const north = document.createElement('span');
  north.className = 'viz__north'; north.setAttribute('aria-hidden', 'true');
  north.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" /><path d="M20 6l5 14h-10z" /><path d="M20 34l5-14h-10z" /></svg><b>N</b>';
  frame.appendChild(north);
  let tags = [];
  const tag = (r, pos) => {
    const el = document.createElement('span');
    el.className = `viz__label viz__label--room${r.w * r.d < 45 ? ' is-small' : ''}`;
    const name = document.createElement('span'); name.textContent = r.name;
    const size = document.createElement('small'); size.textContent = `${r.w}′ × ${r.d}′`;
    el.append(name, size); layer.appendChild(el);
    return { el, pos, id: r.id };
  };
  v.afterRender(() => {
    for (const { el, pos } of tags) {
      const p = v.project(pos);
      el.style.transform = p ? `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` : 'translate(-999px, -999px)';
    }
    north.style.setProperty('--a', `${layout ? 0 : ((v.state.yaw * 180) / Math.PI).toFixed(1)}deg`);
  });

  // frame the plan whatever the stage's shape: the turning model never leaves it, the layout fills it
  v.fit((w, h, state) => {
    if (!cur) return;
    const a = w / h, vf = (VFOV * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * a);
    state.radius = (cur.extent.r / Math.sin(Math.min(vf, hf) / 2)) * 0.97;
    // the ortho size is the half height on a wide stage and the half width on a tall one (see viewer.js)
    state.orthoSize = (a >= 1 ? Math.max(cur.extent.d / 2, cur.extent.w / 2 / a) : Math.max(cur.extent.w / 2, (cur.extent.d / 2) * a)) * 1.06;
  });

  function show(bhk) {
    if (bhk === curBhk) return;
    if (cur) scene.remove(cur.group);
    if (!built.has(bhk)) built.set(bhk, buildPlan(PLANS[bhk], { px: phone ? 20 : 30, seed: bhk * 7 + 3, anisotropy }));
    cur = built.get(bhk); curBhk = bhk;
    cur.mark(null); cur.layout(layout);
    scene.add(cur.group);
    v.pickables.length = 0; v.pickables.push(cur.floor);
    layer.textContent = '';
    tags = PLANS[bhk].rooms.filter(r => r.list !== false).map(r => { const [x, z] = cur.centre(r); return tag(r, new THREE.Vector3(x, 0.4, z)); });
    v.refit();
  }

  function highlight(id) {
    if (!cur) return;
    cur.mark(id);
    tags.forEach(t => t.el.classList.toggle('is-on', t.id === id));
    v.invalidate();
  }

  show(3);
  return {
    show,
    highlight,
    setView(view) { layout = view === 'layout'; v.setOrtho(layout); if (cur) cur.layout(layout); },
    turn: d => v.turn(d),
    dispose() { built.forEach(p => p.dispose()); built.clear(); layer.remove(); north.remove(); v.dispose(); },
    set onPick(fn) { v.onPick = (o, hit) => fn(hit && cur ? cur.roomAt(hit.point) : null); },
  };
}
