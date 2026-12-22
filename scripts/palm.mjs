// Draws the shadow of coconut palms that moves over the page's walls: fronds from the maths of a frond, blurred as sunlight
// blurs them. Run: node scripts/palm.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const W = 1500, H = 1300; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const frond = (x, y, a, L, droop, w) => {
  let d = ''; const N = 44; const P = t => { const b = a + droop * t * t; return [x + Math.cos(a + droop * t * 0.5) * L * t, y + Math.sin(a + droop * t * 0.6) * L * t, b]; };
  let spine = `M${x} ${y}`; for (let i = 1; i <= N; i++) { const [px, py] = P(i / N); spine += `L${px.toFixed(1)} ${py.toFixed(1)}`; }
  for (let i = 3; i <= N; i++) { const t = i / N, [px, py, b] = P(t), l = w * Math.sin(Math.PI * Math.min(0.97, 0.1 + t * 0.88)) * (0.85 + rnd() * 0.3); for (const q of [-1, 1]) { const c = b + q * (1.02 - t * 0.45) + (rnd() - 0.5) * 0.1, ex = px + Math.cos(c) * l, ey = py + Math.sin(c) * l + l * 0.22, n = 7; d += `M${px.toFixed(1)} ${py.toFixed(1)}Q${(px + Math.cos(c) * l * 0.5 - Math.sin(c) * n).toFixed(1)} ${(py + Math.sin(c) * l * 0.5 + Math.cos(c) * n).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}Q${(px + Math.cos(c) * l * 0.5 + Math.sin(c) * n).toFixed(1)} ${(py + Math.sin(c) * l * 0.5 - Math.cos(c) * n).toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}Z`; } }
  return `<path d="${d}"/><path d="${spine}" fill="none" stroke="#16352b" stroke-width="9"/>`;
};
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g fill="#16352b">${[[1500, 60, 2.75, 1180, 0.5, 250], [1520, 20, 2.2, 1120, 0.35, 260], [1480, -40, 3.12, 980, -0.32, 220], [1540, 90, 1.78, 1000, 0.18, 240]].map(a => frond(...a)).join('')}</g></svg>`;
mkdirSync('public/media/light', { recursive: true });
await sharp(Buffer.from(svg)).blur(7).resize(1000).webp({ quality: 46, alphaQuality: 60 }).toFile('public/media/light/palm.webp');
console.log('ok');
