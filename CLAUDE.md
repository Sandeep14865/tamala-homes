# Tamala Homes

A website for a fictional apartment builder in Guntur, Andhra Pradesh: three projects (Arundelpet, Amaravati Road, Gorantla), each with its own page, and a visit form. Tamala Homes is a coined name for now. The buildings and the town are our own 3D model; the photographs and the one film are Pexels stand-ins; phone numbers, addresses, prices and project facts are placeholders.

- **Live site:** https://sandeep14865.github.io/tamala-homes/
- **Repo:** https://github.com/Sandeep14865/tamala-homes (public). Every push to `main` deploys through `.github/workflows/pages.yml`.

## The idea

**One day in Guntur.** The whole site is lit by one real sun, worked out for Guntur and today's date. Scrolling the home page is a day passing over a live model of the town, in which TAMALA HOMES stands as two rows of buildings: one unbroken camera move from a muggu drawn before dawn, through the three projects in the morning, a tower built by noon, a flat opened in the afternoon, the garden before sunset, the town at dusk, to a visit booked at night. Everything that throws a shadow, on the model or on the page, takes it from that sun.

Two things make it useful and not only pretty: you drag the sun along its arc and see where it falls in the flat, and on a project page after dark **a lit window is a flat still free**.

## Stack and layout

React 18 single-page app built with Vite 6 (plain JSX, no TypeScript), three.js 0.170 for the model, Framer Motion for the page, Lenis for smooth wheel scrolling.

| File | What it holds |
|---|---|
| `src/App.jsx` | Router: one model behind every page, the loader, the nav, the pages over it |
| `src/World.jsx` | The canvas, the loader (the muggu), and the stills that stand in where WebGL is missing |
| `src/scripts.js` | **The camera's script for each page**: a list of shots |
| `src/beats.jsx` | `Beat` (a tall section that holds one screen while the camera moves), `Show` (words on stage from one point to another) |
| `src/Home.jsx`, `src/Project.jsx`, `src/Legal.jsx` | The pages |
| `src/components.jsx` | Photographs as prints, the visit form, the footer |
| `src/nav.jsx` | The nav: sections along the sun's arc; the phone menu |
| `src/suntool.jsx` | Drag the sun over the flat |
| `src/lib.jsx`, `src/smooth.js` | `BASE`, `Link`, `navigate`, `srcSet`, `useFocusTrap`; every scroll the site makes (`scrollToY`) |
| `src/content.js`, `src/data.js` | Page copy; flats, plans, drive times, contacts |
| `src/world/stage.js` | The director: turns the scroll into one set of values a frame, and lights the page (`--sky`, `--sun-x`, `--sun-y`, `--wide`, `data-sky`) |
| `src/world/sun.js` | Guntur's sun for any date and hour, and what its light does to the colours |
| `src/world/boot.js`, `engine.js`, `materials.js` | Starts and draws the model; the renderer (shadows, glow, tilt-shift, grain); the one plaster shader |
| `src/world/city.js`, `towers.js`, `garden.js`, `flora.js`, `flat.js`, `model.js` | What is built: the town and the letters, our towers, Gorantla's garden, trees and lamps, a furnished flat, all of it together |
| `src/world/mesher.js`, `muggu.js`, `places.js` | Plaster shapes into one geometry; the muggu's rule; where things stand |
| `src/styles.css` | All styles, one file |

Routes: `/`, `/projects/<key>`, `/privacy`, `/terms`, `/credits`.

## Commands

- `npm run dev`: dev server on http://localhost:5173/
- `npm run build`: builds to `dist/`, then `scripts/spa-pages.mjs` writes one `index.html` per route (own title, description and link preview) and `404.html`
- `node scripts/pictures.mjs [stills|share]`: photographs the live model for the stand-in stills (`public/media/day`) and the link previews (`public/share*.jpg`). **Run it after the model or a camera script changes.**
- `node scripts/brochures.mjs [key]`: prints the four PDF brochures (`public/brochures`), look in `scripts/brochure.css`. **Run it after a fact, a plan or the model changes.**
- `node scripts/sizes.mjs`: the 480, 800 and 1200 px copies of every photo in `public/media/img` (after adding or changing a photo)
- `node scripts/letters.mjs`, `palm.mjs`, `telugu.mjs`: the building letters, the palm shadow and the Telugu words as outlines (rarely needed)

`pictures` and `brochures` drive a headless Chrome (`scripts/chrome.mjs`) against the running dev server; `PORT=5174` if it is on another port. They take about a minute.

## Rules that must hold

- **Paths go through `BASE`.** The site is served from the `/tamala-homes/` sub-folder. Write files as `` `${BASE}/media/...` `` and links with `Link`. A bare `/media/...` breaks the live site.
- **Text selection is off site-wide** (`user-select: none`). This is deliberate.
- **One yellow, `#e0a526`,** for every accent on every page.
- **The sun is real.** Light, shadow and the sentence under the sun slider come from `sun.js` and the flat's real openings. Never paint a patch of sun where the sum says there is none.
- **It never depends on the model.** With no WebGL the stills stand in, with less motion the camera holds still at each scene and views change by a fade, and every fact is in the page as words. New scenes need all three.
- **Keyboard and screen readers work everywhere.** Anything you click is a real `<button>` or link. Tabbing to a control inside a scene brings the page to the point where it is on stage (`Beat` does this). Layers that cover the page (phone menu, photo viewer) use `useFocusTrap`. Groups that swap a view are real tabs or radio buttons. Style state from `aria-selected` / `aria-pressed`.
- **Phones are first-class.** "Tall" means one thing everywhere: width over height under 0.92 (`stage.tall`, and `max-aspect-ratio: 92/100` in the CSS). A phone on its side gets the wide layout in small, not the phone layout. The end of `styles.css` holds the sizes down: short, narrow, sideways. Turning the phone keeps the visitor's place in the day.
- **It goes easy on the machine.** The model has three levels of detail and a governor that lowers its sharpness when frames come late (`TIERS` in `engine.js`, `boot.js`), and draws every other frame once nobody has touched the page for 20 seconds. three.js and the model load after the page. Photos go through `srcSet()` with a `sizes` that matches the slot; the film plays only on screen.
- **Each page has its own title and link preview** (`scripts/spa-pages.mjs`). A new route goes in its list.
- **Copy:** plain and specific, only facts we have, no em dashes. Numbers in plans add up: carpet area is worked out from the drawn rooms, balconies apart.

## Changing what the camera does

A shot in `src/scripts.js` says where the camera looks at one point of the scroll: `beat` and `t` (which section, how far through it), `x y z` what it looks at in metres (x east, z south), `yaw`, `pitch`, `w` how many metres fit across the screen, `sx sy` where the subject sits, `hour` (`r2.5` is two and a half hours after sunrise; `n` noon, `s` sunset), and what is on (`build`, `out` for the flat sliding out, `kites`, `birds`, `way` for the drives, `avail` for lit windows). A shot only names what changes. `p: {…}` holds what a tall screen does differently. On a tall screen the words take the foot of the page, so `fit: [selector, height, offset]` measures them and stands the subject in what is left above: its height over the screen's width, and how far its middle hangs below the point looked at. It holds for the rest of the scene, and `w` is then only the closest the camera may come. The haze behind the words is made exactly as tall as they are (`--words`). On a wide screen the words stand to the left, and `beside: [left, right]` says how far the subject reaches either side of the point looked at, over the screen's width: it then begins 26 px to the right of the longest line, smaller if there is no room. The big names are measured at the width they have at that shot's hour. Values glide between shots on a curve that never overshoots.

In the dev server `window.__stage` is the live director; `__stage.direct(() => [shot], __stage.key)` tries a shot at once.

A new piece of furniture goes in `ITEMS` in `flat.js`; a plan is changed in `PLANS` in `data.js` (the format is explained above it).

## Look (third revamp, Dec 22, 2026; the client gave free rein, so these are the current choices, not fixed rules)

- **Light and colour:** limewash plaster and tamala green under the hour's own sky. By day ink `#0f231d` on warm white slabs, after dark cream on deep green; the two cross over together (`data-sky`, registered colour properties). Turmeric `#e0a526` for the main button, the sun and the chosen thing.
- **Type:** Anek Latin only, extra condensed and heavy for names, normal width for text. Big words stretch with the sun as shadows do (`.stretch`, `--wide`). Three words are in Telugu, drawn as outlines.
- **Slabs and prints:** words that need a ground sit on plain slabs lit by the sun (`--cast`); photographs are prints set down a little askew. No glass, no decorative gradients.
- **Project pages** alternate limewashed walls (`.wall`: words and photographs, with palm shadows moving over them) and wide openings onto the model.
- **The muggu** opens the site, stands in the plaza of the model and draws itself beside a confirmed booking. It follows the true rule (`muggu.js`), so it always closes.
- **Enquiries go through WhatsApp:** the visit form and "Ask about this flat" open a filled-in message; email is only a fallback.
- **Status is a sun:** full for ready, half for under construction, a ring for launching soon.

Earlier looks are one step away: tags `before-revamp`, `before-revamp-2` and `before-revamp-3` (the film-in-letters home page with serif headings).

## How to check a change

1. Run the dev server and look at 1440×900 and at phones as people see them, with the browser's bars taking their share: 390×664, 360×640, 844×390 on its side, and 283×757 (a narrow window). On the home page and on a project page. No building or flat may stand behind words.
2. No errors in the console.
3. Scroll right through, including a fast flick and a jump with End; one still frame doesn't show motion problems. Then again with less motion switched on.
4. Tab through what you changed.
5. Before a risky experiment, tag the current commit so going back is one step.
6. After pushing, confirm the Pages run passed (`gh run list -L1`) and the change is in the live page.
