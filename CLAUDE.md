# Tamala Homes

A website for a fictional apartment builder in Guntur, Andhra Pradesh: three projects (Arundelpet, Amaravati Road, Gorantla), each with its own page, and a visit form. Tamala Homes is a coined name for now. The buildings and the town are our own 3D model; the photographs and the one film are Pexels stand-ins; phone numbers, addresses, prices and project facts are placeholders.

- **Live site:** https://sandeep14865.github.io/tamala-homes/
- **Repo:** https://github.com/Sandeep14865/tamala-homes (public). Every push to `main` deploys through `.github/workflows/pages.yml`.

## The idea

**One day in Guntur.** The first screen is the company's name as one apartment house by the water at dusk: TAMALA over HOMES, every letter cut into floors and rooms, every room furnished and lived in. Scrolling is one unbroken move of the camera over a live model of the town: over the pool and the muggu, through the opening of the O and out into the morning with the three projects named over the roofs, past each of them, the three towers of Gorantla built in four stages (each stage names the project that stands there now), a flat that slides out of its floor and is shown room by room, the garden with a table of who has what, the town at night, the three projects side by side, a visit booked, and back to the name.

It is useful too. The first screen counts the flats available in each size. On a project page every flat is on a small board, and the tower behind it stays dark but for the one flat somebody picks: **its lights come on if it is available, and it turns red if it is booked or sold**, and then the card offers the nearest that can still be bought. From any flat you can step onto its balcony and look out over the town from that floor (`sight.jsx`), and at the two projects still to be finished you choose the floor, the counter and the fittings and see them laid in the model (`finish.jsx`).

**Amaravati Road is shown finished where its flats are chosen, and from their balconies** (the client's wish, Dec 26, 2026: "just like Gorantla"). As the camera comes down to the board, the missing floors go up, the scaffold and the crane leave, and the garden, the pool and the clubhouse unfold. The card says so ("Shown finished, as in December 2027") and leads to the site now. Every other scene, on this page and the home page, shows the two towers as they stand today.

The order of a project page: the project with its four facts (flat types, sizes, handover, flats available), the overview, **getting around**, **which flats are available**, the view from your floor, photographs, the site now (Amaravati Road), the plan room by room, finishes and "See a finished flat first" (Amaravati Road and Gorantla), common questions, a visit, the other two projects. Location comes second and the facts first because that is what buyers ask first (researched Dec 25, 2026).

What the client likes most (Dec 23, 2026), so keep it as it is: the loader, the three projects on the home page, the building going up in four stages, the flat coming out of the tower, the locations scene, the 3D floor plans. What they did not like, so don't bring it back: a plain first screen, anything that explains the sun, and "We build only in Guntur" (to them it makes no sense as a selling point). They want suggestions section by section.

## Stack and layout

React 18 single-page app built with Vite 6 (plain JSX, no TypeScript), three.js 0.170 for the model, Framer Motion for the page, Lenis for smooth wheel scrolling.

| File | What it holds |
|---|---|
| `src/doorstep.js`, `scripts/doorstep.mjs` | **The loader**: the muggu drawn line by line and the Telugu word. Written into `index.html`, so it shows with the first bytes; it also starts the thread that works out the model |
| `src/main.jsx`, `src/opening.js`, `src/pages.jsx` | From the loader into the town: starts the model, sends for the pages, closes the drawing, hands over to the camera |
| `src/App.jsx` | Router: the nav, and the pages over the one model |
| `src/World.jsx` | The muggu and the Telugu words as drawings, and the stills that stand in where WebGL is missing |
| `src/scripts.js` | **The camera's script for each page**: a list of shots |
| `src/beats.jsx` | `Beat` (a tall section that holds one screen while the camera moves), `Show` (words on stage from one point to another) |
| `src/Home.jsx`, `src/Project.jsx`, `src/Legal.jsx` | The pages |
| `src/components.jsx` | `Wall`, photographs as prints, the visit form, the footer |
| `src/nav.jsx` | The bar, with a line under the section in view; the phone menu; `Dock`, the bar along the foot of a phone (WhatsApp, Call, Book a visit), which makes way for the visit form |
| `src/avail.jsx` | The board of flats of a project, tied to the windows of its towers |
| `src/sight.jsx` | The view from your floor: tower, floor and side; drag to look around; the names of what you see |
| `src/finish.jsx` | Choose your finishes: `FINISHES` (names are placeholders), and a message with the chosen set |
| `src/signs.jsx` | `Signs`: names on thin lines that stand over places in the model (the flight, the balcony); a name with no height left steps to the side of its line |
| `src/town.jsx` | The town at night with its drives: all three projects on the home page, one on a project page |
| `src/compare.jsx` | The three projects side by side: a square for every flat, and a real table |
| `src/rooms.jsx`, `src/plan.js` | The flat room by room: the card, the names and measures over the model; what a plan says about a room |
| `src/lib.jsx`, `src/smooth.js` | `BASE`, `Link`, `navigate`, `srcSet`, `useFocusTrap`; every scroll the site makes (`scrollToY`) |
| `src/content.js`, `src/data.js` | Page copy, the four stages (`STAGES`), the overview table (`details()`), the common questions (`QUESTIONS`); flats, plans, drive times, contacts |
| `src/world/stage.js` | The director: turns the scroll into one set of values a frame, and colours the page (`--sky`, `data-sky`) |
| `src/world/sun.js` | The light of every hour: where the sun stands, and the colours of sky, haze and page |
| `src/world/boot.js`, `engine.js`, `materials.js` | Starts and draws the model; the renderer (shadows, glow, tilt-shift, grain) and what is drawn when; the one plaster shader |
| `src/world/parts.js`, `parts.worker.js`, `shape.js` | The model worked out as numbers in a thread of its own; what Amaravati Road still lacks, in a second run that only its own page asks for (`complete()`, the worker by that name); the numbers as geometry for three.js |
| `src/world/homes.js` | The house that is the name: letters cut into floors, rooms and balconies; twice the floors and simpler rooms on a tall screen |
| `src/world/city.js`, `towers.js`, `garden.js`, `flora.js`, `flat.js`, `balcony.js`, `model.js` | What else is built: the town, our towers, Gorantla's garden, trees, sky and lamps, a furnished flat, the balcony you stand on, all of it together |
| `src/world/swatches.js` | Draws the small samples of the finishes with the same shader code (only for `pictures.mjs finishes`) |
| `src/world/mesher.js`, `muggu.js`, `places.js` | Plaster shapes into one geometry; the muggu's rule; where things stand |
| `src/styles.css` | All styles, one file |

Routes: `/`, `/projects/<key>`, `/privacy`, `/terms`, `/credits`.

## Commands

- `npm run dev`: dev server on http://localhost:5173/
- `npm run build`: builds to `dist/`, then `scripts/spa-pages.mjs` writes one `index.html` per route (own title, description and link preview) and `404.html`
- `node scripts/pictures.mjs [stills|share|finishes]`: photographs the live model for the stand-in stills (`public/media/day`), the link previews (`public/share*.jpg`) and the samples of the finishes (`public/media/finish`). **Run it after the model or a camera script changes.**
- `node scripts/brochures.mjs [key]`: prints the four PDF brochures (`public/brochures`), look in `scripts/brochure.css`. **Run it after a fact, a plan or the model changes.**
- `node scripts/sizes.mjs`: the 480, 800 and 1200 px copies of every photo in `public/media/img` (after adding or changing a photo)
- `node scripts/letters.mjs`, `telugu.mjs`: the letters of the house and the Telugu words as outlines (rarely needed)

`pictures` and `brochures` drive a headless Chrome (`scripts/chrome.mjs`) against the running dev server; `PORT=5174` if it is on another port. They take one to two minutes.

## Rules that must hold

- **Paths go through `BASE`.** The site is served from the `/tamala-homes/` sub-folder. Write files as `` `${BASE}/media/...` `` and links with `Link`. A bare `/media/...` breaks the live site.
- **Text selection is off site-wide** (`user-select: none`). This is deliberate.
- **One yellow, `#e0a526`,** for every accent on every page.
- **The light is scenery.** It changes from scene to scene, but no word, control or page talks about the sun: the client asked for that.
- **Say "available", not "free",** and show the three states the same way everywhere (`STATUS` in `data.js`, `.cell--*` in the CSS, `status` in `model.js`): available yellow, booked half filled, sold struck through, both in a quiet grey. **Only the picked flat is marked in colour on the tower** (the user's own wish, Dec 26, 2026: never the whole building): lit if it is available, red (`--taken`, one red for booked and sold: cell, chip, tag, frame and windows) if it is not. Never light a taken flat in a warm colour. A taken flat is never a dead end: it offers the nearest one that can still be bought. In print, where nobody can pick, all available flats are lit (`status.show(key, flats, true)`).
- **It never depends on the model.** With no WebGL the stills stand in, with less motion the camera holds still at each scene and views change by a fade, and every fact is in the page as words. New scenes need all three: a picture in `scripts/pictures.mjs` and `still()` in `World.jsx` (Amaravati Road has two of its towers at night: `night1` finished, for the board, and `visit1` as they stand), a shot that is not `pass`, and the facts as words.
- **Keyboard and screen readers work everywhere.** Anything you click is a real `<button>` or link. Tabbing to a control inside a scene brings the page to the point where it is on stage (`Beat` does this). Layers that cover the page (phone menu, photo viewer) use `useFocusTrap`. Groups that swap a view are real tabs or radio buttons. Style state from `aria-selected` / `aria-pressed`.
- **Phones are first-class.** "Tall" means one thing everywhere: width over height under 0.92 (`stage.tall`, and `max-aspect-ratio: 92/100` in the CSS). A phone on its side gets the wide layout in small, not the phone layout. The end of `styles.css` holds the sizes down: short, narrow, sideways. Turning the phone keeps the visitor's place in the day.
- **It goes easy on the machine.** The model has three levels of detail and a governor that lowers its sharpness when frames come late (`TIERS` in `engine.js`, `boot.js`), and draws every other frame once nobody has touched the page for 20 seconds. The model is worked out in a thread of its own, so the page never waits for it. Photos go through `srcSet()` with a `sizes` that matches the slot; the film plays only on screen.
- **Each page has its own title and link preview** (`scripts/spa-pages.mjs`). A new route goes in its list.
- **Copy:** plain and specific, only facts we have, no em dashes. Numbers in plans add up: carpet area is worked out from the drawn rooms, balconies apart.

## The opening, and how it stays fast

The client likes the loader and asked for it to be fast, and then for a clean hand-over from the drawing to the page (both Dec 26, 2026). On a first visit the drawing used to stand still for more than two seconds in all, and the headline came after six. Now the lines close after 1.2 seconds on a laptop, and the headline is up after 3.7, when the name stands. What happens, in this order:

1. The first bytes of the page hold the loader, so it shows before any other file has come. A worker draws the lines on the canvas, where nothing the page does can make them stutter. A second worker starts on the numbers of the model.
2. `opening.js` starts the model. As soon as the graphics chip has its first programs to prepare, the page is built, so the two happen side by side.
3. The first picture stands, and the lines close. The word of welcome goes, and the ground appears under the drawing, which seems to stay where it is: the model's muggu lies under it line for line, and for this moment it has the loader's own colour (`uMugguAt.w`). The camera holds still while the loader fades (`LIE` in `boot.js`), or two drawings would be seen.
4. The camera lifts off (`RISE`), and the lines take on the light of the place. When the muggu has left the spot where the words stand, `stage.risen` is told, and only then the first words, the card and the phone's bar come (`useReady`; `data-up` in the CSS). Where nothing flies (less motion, no 3D, a late model, a page opened further down) they come at once, and never later than `WORDS` in `opening.js`.
5. While the camera rises, what the first picture did without comes in piece by piece (`E.late` in `model.js`). After that the flat and the balcony are made and drawn once unseen, one step at a time, while the visitor is not scrolling (`later` in `model.js`, `E.once` in `engine.js`).

What to know before changing any of it:

- **Order goes before speed.** For half a day the words came with the fade, to win two seconds. They stood on a drawing that was still there, and the client saw at once that something was off. Nothing comes onto the screen where the drawing still lies.
- **Shader programs are what costs time.** The first stroke of each one stops the whole screen, on an M1 for 40 to 160 milliseconds. So there are few: one for everything outdoors (`plaster`), one for the open house (`rooms`), one for the flat and the balcony (`inner`), one for all passes over the screen (`SCREEN` in `engine.js`). What differs between two things is told by a uniform or an attribute, never by a new `define`, a new `side` or a new material class.
- **The mirror's target has as many samples as the main one** (`tier.msaa`). With another number the chip prepares every program a second time.
- **Something new in the model** uses a paint that is there already. If the first second does without it, it goes to `E.late`; if it belongs further down the page, to `later`.
- **Heavy sums stay off the page's thread** (`parts.js`), and nothing is painted with the canvas's own blur: the soft shadows on the flat's floor took half a second that way; worked out directly they take less than a twentieth of one (`flat.js`).
- **Measure as a first visitor.** Browser and system keep prepared programs, so a second visit always looks fast. Put something random in every shader's text before timing (a wrapped `shaderSource` does it), and measure alone.

## Adding a section

Two kinds, taking turns. A `Beat` is a window onto the model; its shots go in `scripts.js`, and the first shot after a wall gets `cut: 1`: the scene before it holds until the wall fills the screen, and light and camera change there, unseen. So a `Wall` between two scenes must fill the screen (the CSS sees to it). `lap` lets a scene come in early, that share of a screen, while the last one is still leaving: it shortens the scroll, and never stands next to a wall. A `Show` begins at 0.046 or later, or its words ghost over the scene before. Which project has which amenity is the fifth value of `AMENITIES` and `ALSO` in `content.js`; the garden table, the comparison and the project facts all read it from there.

## Changing what the camera does

A shot in `src/scripts.js` says where the camera looks at one point of the scroll: `beat` and `t` (which section, how far through it), `x y z` what it looks at in metres (x east, z south), `yaw`, `pitch`, `w` how many metres fit across the screen, `sx sy` where the subject sits, `hour` (`r2.5` is two and a half hours after sunrise; `n` noon, `s` sunset), and what is on (`build`, `out` for the flat sliding out, `kites`, `birds`, `way` for the drives, `avail` for picking a flat: the towers' own lights go out, `uQuiet`, and the picked flat is marked; `done` for Amaravati Road finished). A shot only names what changes. `p: {…}` holds what a tall screen does differently. On a tall screen the words take the foot of the page, so `fit: [selector, height, offset]` measures them and stands the subject in what is left above: its height over the screen's width, and how far its middle hangs below the point looked at. It holds for the rest of the scene, and `w` is then only the closest the camera may come. The haze behind the words is made exactly as tall as they are (`--words`). On a wide screen the words stand to the left, and `beside: [left, right]` says how far the subject reaches either side of the point looked at, over the screen's width: it then begins 26 px to the right of the longest line, smaller if there is no room. The big names are measured at the width they have at that shot's hour. A scene with words across its whole width (the four stages) uses `fit` on a wide screen too; a fourth value names words above the subject that it must stay clear of. Whatever stands at the foot of a phone's screen adds `--foot`, the room the phone bar takes. Values glide between shots on a curve that never overshoots.

The way through the O is told the other way round: `from([camera], [target], fov)` puts the camera at one exact place on every shape of screen. A shot marked `pass` is only flown through, so nobody who asked for less motion is left standing there. The opening is 6.4 m wide (`AT.gate`); close to it the pointer lets go of the camera and what is beside the lens is still drawn (`gate` in `boot.js`).

In the dev server `window.__stage` is the live director; `__stage.direct(() => [shot], __stage.key)` tries a shot at once.

When each floor of Gorantla's towers goes up is told once, in `WHEN` (`places.js`): the model builds by it, and the tag over the middle tower counts by it.

How far Amaravati Road's two towers have come is told in `RISING` (`parts.js`); when the site moves on, change it there, and the words in `content.js` with it. What is still missing follows by itself: `complete()` builds exactly the parts that `RISING` leaves out, each with its moment (`step`), and `M.whole` in `model.js` lets them rise and the site sink as the track `done` goes from 0 to 1. It follows the scroll but never runs faster than one can watch, and what changes behind a wall or on the way to another page is simply there. The light under the two towers comes with it (`uFeet`).

A new piece of furniture goes in `ITEMS` in `flat.js`; a plan is changed in `PLANS` in `data.js` (the format is explained above it). Every shape has a kind (`K` in `mesher.js`): floors, stone counters and metal fittings are laid by the shader from the chosen finish (`FINISH` in `materials.js`), so a new finish is one entry in `FINISHES` and one branch there. While finishes are chosen, walls that stand between the camera and the room sink (`uCutX`, `uCutZ`; the spots are `CHOOSE` in `boot.js`).

## Look (third revamp, Dec 22, 2026, with what the client asked for on Dec 23 and 24; the current choices, not fixed rules)

- **Light and colour:** limewash plaster and tamala green under the hour's own sky. By day ink `#0f231d` on warm white slabs, after dark cream on deep green; the two cross over together (`data-sky`, registered colour properties). Turmeric `#e0a526` for the main button and the chosen thing.
- **The first screen:** words in cream on the dark water, and one light card, "Flats available", that leads to the board of each project with the size already picked. On a phone the card gives way to the picture and a link.
- **Type:** Anek Latin only, extra condensed and heavy for names, normal width for text. A few words are in Telugu, drawn as outlines.
- **Slabs and prints:** words that need a ground sit on plain slabs that stand clear of the page, with a deep soft shadow; photographs are prints set down a little askew. No glass.
- **Project pages** alternate limewashed walls (`.wall`: words and photographs, with the muggu large and faint on them) and wide openings onto the model.
- **The muggu** opens the site, stands in the plaza in front of the house and draws itself beside a confirmed booking. It follows the true rule (`muggu.js`), so it always closes.
- **Enquiries go through WhatsApp:** the visit form and "Ask about 6D on WhatsApp" open a filled-in message; email is only a fallback.
- **Status is a ring:** full with a tick for ready, part full for under construction, empty for launching soon.

Earlier looks are one step away: tags `before-fast-loader` (the same look with the slow opening), `before-revamp`, `before-revamp-2`, `before-revamp-3` (the film-in-letters home page with serif headings), `before-revamp-4` (the name lying on the ground at sunrise, the sun slider) `before-revamp-5` (before the balcony view, the finishes and the comparison) `before-revamp-6` (before the phone bar, location second on project pages, the new four stages and the common questions) and `before-finished-amaravati` (its towers half built in every scene).

## How to check a change

1. Run the dev server and look at 1440×900 and at phones as people see them, with the browser's bars taking their share: 390×664, 360×640, 844×390 on its side, and 283×757 (a narrow window). On the home page and on a project page. No building or flat may stand behind words.
2. No errors in the console, and `__stage.state` is `live`: when the model breaks, the stills step in so well that a picture alone does not show it.
3. Scroll right through, including a fast flick and a jump with End; one still frame doesn't show motion problems. Then again with less motion switched on.
4. Tab through what you changed.
5. Before a risky experiment, tag the current commit so going back is one step.
6. After a change to the model, a shader or the loader: time the opening as a first visitor, before and after (see "The opening").
7. After pushing, confirm the Pages run passed (`gh run list -L1`) and the change is in the live page.
