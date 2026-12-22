import { defineConfig } from 'vite';

// A React single-page app (JSX compiled by Vite's own esbuild, no Babel plugin needed).
// scripts/spa-pages.mjs copies index.html to every route after a build, so deep links work on any static host.
export default defineConfig({
  // GitHub Pages serves the site at /tamala-homes/; the deploy workflow sets BASE. Locally it is '/'.
  base: process.env.BASE || '/',
  esbuild: { jsx: 'automatic' },
  build: {
    assetsDir: '_app', chunkSizeWarningLimit: 700,
    // framer-motion marks its files "use client" for other frameworks; the bundler's notice about it is noise here
    rollupOptions: { onwarn(w, warn) { if (w.code !== 'MODULE_LEVEL_DIRECTIVE') warn(w); } },
  },
  server: { port: 5173, strictPort: true },
});
