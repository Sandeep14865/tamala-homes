// Privacy, terms, credits, and the page for an address that does not exist.
import { useLayoutEffect } from 'react';
import { Link, Arrow } from './lib.jsx';
import { Nav } from './nav.jsx';
import { Footer, Drawn } from './components.jsx';
import { Wall } from './components.jsx';
import { direct } from './world/stage.js';
import { quiet } from './scripts.js';
import { LEGAL, CREDITS } from './content.js';

const LINKS = [['Projects', '/#projects'], ['Building', '/#build'], ['Flats', '/#flats'], ['Amenities', '/#amenities'], ['Locations', '/#map'], ['Compare', '/#compare']];
export default function Legal({ kind }) {
  const title = kind === 'credits' ? 'Credits' : kind === 'missing' ? 'This page does not exist' : LEGAL[kind].title;
  useLayoutEffect(() => { document.title = `${title}: Tamala Homes, Guntur`; direct(quiet, kind); }, [title, kind]);
  return (
    <>
      <Nav links={LINKS} visit="/#visit" />
      <main id="main" data-beat="doc">
        <Wall label="doc-h" className="wall--doc">
          <h1 id="doc-h">{title}</h1>
          {kind === 'missing' && <><Drawn className="doc__muggu" /><p><Link className="btn" to="/">Go to the home page<Arrow /></Link></p></>}
          {LEGAL[kind] && LEGAL[kind].blocks.map(([h, p], i) => <div key={i}>{h && <h2>{h}</h2>}<p>{p}</p></div>)}
          {kind === 'credits' && <>
            <p>The photographs on this website come from Pexels and are used under the Pexels licence. They stand in until our own photographs of each project are ready. The town, the towers and the flats in the moving pictures are our own model. Set in Anek by Ek Type.</p>
            <ul className="rows">{CREDITS.map(([what, type, id]) => <li key={id}><span>{what}</span><a className="link" href={`https://www.pexels.com/${type}/${id}/`} target="_blank" rel="noopener">Pexels {type} {id}</a></li>)}</ul>
          </>}
        </Wall>
      </main>
      <Footer />
    </>
  );
}
