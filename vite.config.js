import { defineConfig } from 'vite';
import { doorstep } from './scripts/doorstep.mjs';

// A React single-page app (JSX compiled by Vite's own esbuild, no Babel plugin needed).
// scripts/spa-pages.mjs copies index.html to every route after a build, so deep links work on any static host.
const base = process.env.BASE || '/';
// the loader is part of the page itself, so it shows before any file has come (scripts/doorstep.mjs). The stylesheet stands after it: a browser
// paints what comes before one without waiting for it. In a build, spa-pages.mjs fills in the name of the thread's file
const loader = { name: 'doorstep', transformIndexHtml: { order: 'post', async handler(html, { server }) {
  const { style, body } = await doorstep(server ? { url: `${base}src/world/parts.worker.js?worker_file&type=module`, type: 'module' } : { url: '%PARTS%', type: 'classic' }), css = html.match(/<link rel="stylesheet"[^>]*>/g) || [];
  return css.reduce((h, l) => h.replace(l, ''), html).replace('<!--doorstep:style-->', style).replace('<!--doorstep-->', () => [body, ...css].join('\n'));
} } };

export default defineConfig({
  plugins: [loader],
  // GitHub Pages serves the site at /tamala-homes/; the deploy workflow sets BASE. Locally it is '/'.
  base,
  esbuild: { jsx: 'automatic' },
  build: {
    assetsDir: '_app', chunkSizeWarningLimit: 700,
    // framer-motion marks its files "use client" for other frameworks; the bundler's notice about it is noise here
    rollupOptions: { onwarn(w, warn) { if (w.code !== 'MODULE_LEVEL_DIRECTIVE') warn(w); } },
  },
  server: { port: 5173, strictPort: true },
});
