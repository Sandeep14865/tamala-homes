// Guntur's sun, worked out for any date and hour (the NOAA solar equations, good to about a minute), and what its light
// does to the colours of the model and the page. Everything on the site that has a shadow takes it from here.
const LAT = 16.3067, LON = 80.4365, TZ = 5.5, D = Math.PI / 180;

function orbit(date, hour) {
  const n = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (n - 1 + (hour - 12) / 24);
  return {
    eq: 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)),
    dec: 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g),
  };
}
// height above the horizon and compass bearing, in radians, at a local hour (6.5 is half past six)
export function sunAt(date, hour) {
  const { eq, dec } = orbit(date, hour), la = LAT * D;
  const ha = ((hour * 60 + eq + 4 * LON - 60 * TZ) / 4 - 180) * D;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(ha));
  return { alt, az: (az + 2 * Math.PI) % (2 * Math.PI) };
}
export function dayOf(date) {
  const { eq, dec } = orbit(date, 12);
  const h = Math.acos(Math.cos(90.833 * D) / (Math.cos(LAT * D) * Math.cos(dec)) - Math.tan(LAT * D) * Math.tan(dec)) / D;
  const noon = (720 - 4 * LON - eq) / 60 + TZ;
  return { rise: noon - h / 15, noon, set: noon + h / 15 };
}
// x east, y up, z south
export const toVec = ({ alt, az }) => [Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)];

/* ---------- the colours of the hours ---------- */
// Each row is a moment. fog, top, glow, paper and ink are colours as seen on screen (the page uses the same ones, so the
// model's haze and the page behind the text are one surface); sun, sky, side and bounce are light, in linear units.
// at: hours from sunrise (r), from noon (n) or from sunset (s).
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = h => hex(h).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const light = (h, k) => lin(h).map(v => v * k);
const ROWS = [
  { at: ['r', -1.6], fog: '#0c241e', top: '#04100d', glow: '#1b4a3f', sun: light('#a9cfe6', 0.62), sky: light('#5f9aa6', 0.2), side: light('#2a5450', 0.13), bounce: light('#e0a526', 0.03), night: 1, mist: 0.35, ink: 1 },
  { at: ['r', -0.55], fog: '#54505f', top: '#10302f', glow: '#de8a54', sun: light('#c9b7d8', 0.42), sky: light('#86a8c2', 0.46), side: light('#c98a72', 0.32), bounce: light('#b98a5a', 0.08), night: 0.75, mist: 0.8, ink: 1 },
  // the first screen: warm along the ground, blue above, every lamp on. page is what the page itself wears then (else it is the fog)
  { at: ['r', -0.3], fog: '#e9a688', top: '#3f5a80', glow: '#ffc78c', page: '#2f3a5c', sun: light('#ffe2d6', 1.35), sky: light('#9fb6e2', 0.7), side: light('#e0a4a0', 0.42), bounce: light('#e9b98c', 0.16), night: 0.8, mist: 0.45, ink: 1 },
  { at: ['r', 0.1], fog: '#e9b79a', top: '#6c9aa3', glow: '#ffd18c', page: '#b4aca6', sun: light('#ff9d4d', 2.9), sky: light('#9dc0da', 0.72), side: light('#efb69a', 0.4), bounce: light('#f3b877', 0.2), night: 0.18, mist: 0.9, ink: 0 },
  { at: ['r', 1.0], fog: '#efd8c4', top: '#93bcc4', glow: '#ffe6b4', sun: light('#ffc887', 4.2), sky: light('#b0d2ea', 0.86), side: light('#f0d6c0', 0.38), bounce: light('#f5cf9a', 0.26), night: 0, mist: 0.6, ink: 0 },
  { at: ['r', 2.6], fog: '#efebe0', top: '#b0d0d4', glow: '#fff2d0', sun: light('#ffe0b2', 4.6), sky: light('#aed0ea', 0.86), side: light('#dfe2dd', 0.34), bounce: light('#f4e2c2', 0.3), night: 0, mist: 0.2, ink: 0 },
  { at: ['n', 0], fog: '#f1f2ec', top: '#c0dbdd', glow: '#fffbee', sun: light('#fff0d6', 4.5), sky: light('#b6d6ea', 0.88), side: light('#e2e8e4', 0.34), bounce: light('#f6ecd6', 0.34), night: 0, mist: 0.08, ink: 0 },
  { at: ['s', -2.4], fog: '#f2e9d4', top: '#b5d1d0', glow: '#fff0c2', sun: light('#ffdca4', 4.5), sky: light('#abcbe2', 0.82), side: light('#e9dcc6', 0.34), bounce: light('#f6dcae', 0.32), night: 0, mist: 0.12, ink: 0 },
  { at: ['s', -0.9], fog: '#f2cd9c', top: '#8db0b2', glow: '#ffd982', sun: light('#ffb65e', 4.1), sky: light('#a2c0d6', 0.76), side: light('#f4c290', 0.4), bounce: light('#f5bf7a', 0.3), night: 0.05, mist: 0.25, ink: 0 },
  { at: ['s', -0.1], fog: '#df8b62', top: '#466a7c', glow: '#ffb35c', sun: light('#ff7d38', 3.0), sky: light('#8aa0cc', 0.62), side: light('#e58a63', 0.4), bounce: light('#e89a5f', 0.18), night: 0.45, mist: 0.4, ink: 1 },
  { at: ['s', 0.13], fog: '#a4707b', top: '#2d4c5e', glow: '#f2925c', sun: light('#d2aecb', 0.6), sky: light('#8197c6', 0.54), side: light('#bd7a80', 0.34), bounce: light('#e69a5c', 0.12), night: 0.72, mist: 0.4, ink: 1 },
  { at: ['s', 0.45], fog: '#574459', top: '#122c38', glow: '#d06b4d', sun: light('#b9a6d8', 0.44), sky: light('#7089b8', 0.42), side: light('#9a6470', 0.28), bounce: light('#e0a526', 0.08), night: 0.92, mist: 0.4, ink: 1 },
  { at: ['s', 1.3], fog: '#0f2a25', top: '#051512', glow: '#1f5145', sun: light('#a9cfe6', 0.5), sky: light('#5a93a4', 0.19), side: light('#28524e', 0.13), bounce: light('#e0a526', 0.05), night: 1, mist: 0.25, ink: 1 },
  { at: ['s', 6], fog: '#0d221c', top: '#040e0b', glow: '#17382f', sun: light('#a9cfe6', 0.44), sky: light('#5a93a4', 0.17), side: light('#264e4a', 0.12), bounce: light('#e0a526', 0.04), night: 1, mist: 0.25, ink: 1 },
].map(r => ({ ...r, fog: hex(r.fog), top: hex(r.top), glow: hex(r.glow), page: hex(r.page || r.fog) }));
const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);

export function lightAt(date, hour, day = dayOf(date)) {
  const when = ([k, h]) => (k === 'r' ? day.rise : k === 'n' ? day.noon : day.set) + h;
  let i = 0;
  while (i < ROWS.length - 2 && when(ROWS[i + 1].at) < hour) i++;
  const a = ROWS[i], b = ROWS[i + 1], x = Math.min(1, Math.max(0, (hour - when(a.at)) / (when(b.at) - when(a.at)))), t = x * x * (3 - 2 * x);
  const out = {};
  for (const k of ['fog', 'page', 'top', 'glow', 'sun', 'sky', 'side', 'bounce', 'night', 'mist', 'ink']) out[k] = mix(a[k], b[k], t);
  return out;
}
export const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
