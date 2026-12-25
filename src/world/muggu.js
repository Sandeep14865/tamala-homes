// The muggu: the line drawing made at the doorstep each morning. A strand runs diagonally between a grid of dots and
// turns back wherever there is a wall, looping round every dot, and ends where it began. These follow the same rule, so
// each one is a true pattern, not a picture of one. Used by the loader, the plaza in the model and the page's dividers.
// grid: rows of dots, widest in the middle; wall(i, j, side) can close a gap to change the pattern
export function muggu(size = 7, { wall = () => false, shape = 'diamond' } = {}) {
  const n = size, c = (n - 1) / 2;
  const dot = (i, j) => i >= 0 && j >= 0 && i < n && j < n && (shape === 'square' || Math.abs(i - c) + Math.abs(j - c) <= c + 0.01);
  const dots = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (dot(i, j)) dots.push([i, j]);
  // a gap between two dots is open when both are there and no wall stands in it. Sides: 0 north, 1 east, 2 south, 3 west
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], id = (i, j, s) => (s === 0 ? `h${i},${j}` : s === 2 ? `h${i},${j + 1}` : s === 1 ? `v${i + 1},${j}` : `v${i},${j}`);
  const openAt = (i, j, s) => dot(i + D[s][0], j + D[s][1]) && !wall(i, j, s) && !wall(i + D[s][0], j + D[s][1], (s + 2) % 4);
  // walk: enter a dot's cell through side s turning clockwise or not, round the dot past every closed side, out of the next open one
  const seen = new Set(), loops = [];
  for (const [si, sj] of dots) for (let s0 = 0; s0 < 4; s0++) for (const w0 of [1, -1]) {
    if (!openAt(si, sj, s0) || seen.has(`${si},${sj},${s0},${w0}`)) continue;
    let i = si, j = sj, s = s0, w = w0; const pts = [];
    while (!seen.has(`${i},${j},${s},${w}`)) {
      seen.add(`${i},${j},${s},${w}`);
      let q = (s + w + 4) % 4, turns = 0; const from = s;
      while (!openAt(i, j, q)) { q = (q + w + 4) % 4; turns++; }
      pts.push({ i, j, from, to: q, w, turns: turns === 3 || q === from ? 3 : turns });
      seen.add(`${i},${j},${q},${-w}`);
      i += D[q][0]; j += D[q][1]; s = (q + 2) % 4; w = -w;
    }
    loops.push(pts);
  }
  // each step becomes one smooth curve; R is how far a loop stands off its dot
  const f = v => +v.toFixed(3), R = 0.5, mid = (i, j, s) => [i + D[s][0] * R, j + D[s][1] * R];
  const dir = (s, w) => { const a = D[s], b = D[(s + w + 4) % 4]; return [(-a[0] + b[0]) * Math.SQRT1_2, (-a[1] + b[1]) * Math.SQRT1_2]; };
  const paths = loops.map(pts => {
    let d = '';
    pts.forEach((p, k) => {
      const a = mid(p.i, p.j, p.from), b = mid(p.i, p.j, p.to), u = dir(p.from, p.w), e = dir(p.to, -p.w), v = [-e[0], -e[1]];
      const h = [0.26, 0.6, 0.98, 1.5][p.turns];
      if (!k) d += `M${f(a[0])} ${f(a[1])}`;
      d += `C${f(a[0] + u[0] * h)} ${f(a[1] + u[1] * h)} ${f(b[0] - v[0] * h)} ${f(b[1] - v[1] * h)} ${f(b[0])} ${f(b[1])}`;
    });
    return d + 'Z';
  });
  return { dots, paths, box: [-1, -1, n + 1, n + 1], size: n };
}
// the one on the plaza in front of the name, which is also the one the loader draws; and the small one between sections
export const PLAZA = muggu(9, { wall: (i, j, s) => (i === 4 && (s === 0 || s === 2) && j % 2 === 0) || (j === 4 && (s === 1 || s === 3) && i % 4 === 2) }), SMALL = muggu(5);
// paint one on a canvas for the plaza in the model
export function paintMuggu(px, m) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d', { willReadFrequently: true }), [x, y, w] = m.box, k = px / w;
  g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.scale(k, k); g.translate(-x, -y); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 0.1; g.lineJoin = g.lineCap = 'round';
  for (const d of m.paths) g.stroke(new Path2D(d));
  for (const [i, j] of m.dots) { g.beginPath(); g.arc(i, j, 0.1, 0, 7); g.fill(); }
  return c;
}
