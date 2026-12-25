// Choosing the finishes: three floors, three stones for the kitchen counter, three metals for the bathroom fittings. A pick takes the camera into
// that room and is put in there (boot.js and materials.js); the three picks together go to the office as one message.
import { useEffect, useState } from 'react';
import { Arrow, BASE, tick } from './lib.jsx';
import { useStage } from './World.jsx';
import { wa } from './components.jsx';
import { stage } from './world/stage.js';
import { PLANS } from './data.js';

// the names of the finishes are placeholders, like the rest of the facts
export const FINISHES = [
  { key: 'floor', short: 'Floor', title: 'Floor tiles', where: 'the living room', set: ['Oak plank', 'Ivory', 'Grey stone'] },
  { key: 'counter', short: 'Counter', title: 'Kitchen counter', where: 'the kitchen', set: ['Black granite', 'White quartz', 'Brown granite'] },
  { key: 'fittings', short: 'Fittings', title: 'Bathroom fittings', where: 'the bathroom', set: ['Chrome', 'Brass', 'Matt black'] },
];
const low = s => s[0].toLowerCase() + s.slice(1);

export function Finish({ page }) {
  const live = useStage(s => s.state) === 'live', [v, setV] = useState(() => FINISHES.map(f => stage.finish[f.key])), [part, setPart] = useState('floor');
  useEffect(() => { FINISHES.forEach((f, i) => { stage.finish[f.key] = v[i]; }); }, [v]);
  useEffect(() => { stage.finish.part = part; }, [part]);
  const pick = (i, n) => { tick(); setPart(FINISHES[i].key); setV(a => a.map((o, j) => (j === i ? n : o))); };
  const names = FINISHES.map((f, i) => low(f.set[v[i]]));
  return (
    <div className="tool tool--finish"><div className="slab avail finish">
      <h2 id="finish-h">Choose your finishes</h2>
      {/* a phone shows one part at a time, so the room above the card stays in sight */}
      <div className="seg seg--fill finish__parts" role="group" aria-label="Part of the flat">{FINISHES.map(f => <button key={f.key} type="button" aria-pressed={part === f.key} onClick={() => { tick(); setPart(f.key); }}>{f.short}</button>)}</div>
      {FINISHES.map((f, i) => (
        <fieldset key={f.key} className={part === f.key ? 'is-here' : undefined}>
          <legend><button type="button" className="finish__go" disabled={!live} aria-label={`${f.title}: show ${f.where}`} onClick={() => { tick(); setPart(f.key); }}>{f.title}</button><b aria-hidden="true">{f.set[v[i]]}</b></legend>
          <div className="finish__set">{f.set.map((name, n) => (
            <label key={name} className={v[i] === n ? 'is-on' : undefined}>
              <input type="radio" name={`finish-${f.key}`} checked={v[i] === n} onChange={() => pick(i, n)} onClick={() => setPart(f.key)} />
              <img className="swatch" src={`${BASE}/media/finish/${f.key}-${n}.webp`} alt="" width="360" height="196" loading="lazy" /><span className="finish__name">{name}</span>
            </label>))}</div>
        </fieldset>))}
      <a className="btn btn--wide" target="_blank" rel="noopener" href={wa(`Hello Tamala Homes, for a ${PLANS[stage.study.bhk].label} flat at Tamala ${page.short} I like ${names[0]} floor tiles, a ${names[1]} counter and ${names[2]} fittings. Can I see them at your office?`)}>Ask to see this set<Arrow /></a>
      <p className="avail__hint">Samples of all of them are at our office in Brodipet.</p>
    </div></div>
  );
}
