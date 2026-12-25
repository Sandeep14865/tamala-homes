// Loaded first and small: it starts the model, and sends for the pages. The two arrive side by side. The page is put up as soon as the graphics chip has
// its first work, so that the chip is busy while the page is built; it waits for that half a second at most.
import '@fontsource-variable/anek-latin/standard.css';
import './styles.css';
import { opening } from './opening.js';
import { startSmooth } from './smooth.js';

startSmooth();
const asked = opening();
import('./pages.jsx').then(m => Promise.race([asked, new Promise(ok => setTimeout(ok, 500))]).then(m.show));
