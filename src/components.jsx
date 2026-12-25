// Shared pieces: photographs as prints, the visit form, the footer.
import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Link, BASE, Arrow, tick, srcSet } from './lib.jsx';
import { Muggu, Te, useStage } from './World.jsx';
import { PLAZA, SMALL } from './world/muggu.js';
import { stage } from './world/stage.js';
import { CONTACT } from './data.js';
import { PAGES, ORDER, HOURS } from './content.js';

export const wa = msg => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`;
export const gmaps = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

// a photograph as a print set down on the page, a little askew
export function Photo({ src, alt, pos, sizes = '50vw', tilt = 0, className = '', eager }) {
  const u = `${BASE}/media/img/${src}`;
  return <span className={`print ${className}`} style={{ '--tilt': `${tilt}deg` }}><img src={u} srcSet={srcSet(u)} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} style={{ objectPosition: pos }} draggable={false} /></span>;
}

// a plain stretch of the page between two scenes, with a muggu drawn on it
export function Wall({ id, label, className = '', children }) {
  return (
    <section className={`wall ${className}`} id={id} aria-labelledby={label}>
      <Drawn m={PLAZA} className="wall__muggu" />
      <div className="wrap wall__in">{children}</div>
    </section>
  );
}

/* ---------- the visit form ---------- */
export function VisitForm({ project }) {
  const [v, setV] = useState({ name: '', phone: '', project: project || 'Arundelpet', date: '' });
  const [err, setErr] = useState({}), [sent, setSent] = useState(false);
  // somebody who comes for a tower that is not finished can see a finished flat on the same day. A project's page ticks it for them (Tour in Project.jsx)
  const both = useStage(s => !!s.both), rising = v.project !== PAGES.arundelpet.short;
  const set = k => e => { setV(s => ({ ...s, [k]: e.target.value })); setErr(s => ({ ...s, [k]: undefined })); };
  const check = (k, val) => k === 'name' ? (val.trim().length < 2 && 'Write the name we should ask for when we call.')
    : k === 'phone' ? (val.replace(/\D/g, '').length < 10 && 'Write a 10 digit mobile number so we can call you.')
    : k === 'date' ? (!val && 'Choose the day you want to visit.') : false;
  // a field that was touched and left wrong says so at once, not only on submit
  const blur = k => e => { const m = e.target.value ? check(k, e.target.value) : false; setErr(s => ({ ...s, [k]: m || undefined })); };
  const submit = e => {
    e.preventDefault();
    const er = {}; for (const k of ['name', 'phone', 'date']) { const m = check(k, v[k]); if (m) er[k] = m; }
    setErr(er);
    if (Object.keys(er).length) { const first = e.currentTarget.querySelector(`[name="${Object.keys(er)[0]}"]`); first && first.focus(); return; }
    // the request goes out as a WhatsApp message, filled in and ready to send: that is how most families here reach us
    const day = new Date(v.date + 'T12:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const msg = `Hello Tamala Homes, I would like to book a site visit.\nName: ${v.name}\nPhone: ${v.phone}\nProject: ${v.project}${rising && both ? ', and the finished flat in Arundelpet' : ''}\nDay: ${day}`;
    const w = window.open(wa(msg), '_blank', 'noopener'); if (!w) window.location.href = wa(msg);
    setSent(true); stage.booked = true; tick();
  };
  const field = (k, label, props) => (
    <div className={`field${err[k] ? ' has-error' : ''}`}>
      <label htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} name={k} value={v[k]} onChange={set(k)} onBlur={blur(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? `f-${k}-err` : undefined} {...props} />
      <AnimatePresence>{err[k] && <motion.p className="field__error" id={`f-${k}-err`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{err[k]}</motion.p>}</AnimatePresence>
    </div>
  );
  const days = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + i);
    const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    return { iso, week: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : x.toLocaleDateString('en-IN', { weekday: 'short' }), day: x.getDate(), month: x.toLocaleDateString('en-IN', { month: 'short' }) };
  }), []);
  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form__two">{field('name', 'Name', { type: 'text', autoComplete: 'name' })}{field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}</div>
      {!project && <fieldset className="field"><legend>Project</legend><div className="seg seg--fill">{ORDER.map(k => <label key={k} className={v.project === PAGES[k].short ? 'is-on' : undefined}><input type="radio" name="project" value={PAGES[k].short} checked={v.project === PAGES[k].short} onChange={set('project')} />{PAGES[k].short}</label>)}</div></fieldset>}
      {/* the next twelve days as real radio buttons: arrow keys move between them */}
      <fieldset className={`field${err.date ? ' has-error' : ''}`}>
        <legend>Day of the visit</legend>
        <div className="days">{days.map(d => <label key={d.iso} className={`day${v.date === d.iso ? ' is-on' : ''}`}><input type="radio" name="date" value={d.iso} checked={v.date === d.iso} onChange={set('date')} aria-describedby={err.date ? 'f-date-err' : undefined} /><span className="day__w">{d.week}</span><span className="day__d num">{d.day}</span><span className="day__m">{d.month}</span></label>)}</div>
        <AnimatePresence>{err.date && <motion.p className="field__error" id="f-date-err" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{err.date}</motion.p>}</AnimatePresence>
      </fieldset>
      {rising && <label className="tickbox"><input type="checkbox" checked={both} onChange={e => { tick(); stage.tell({ both: e.target.checked }); }} /><i aria-hidden="true" />Also show me the finished flat in Arundelpet</label>}
      <div className="form__foot">
        <button className="btn btn--wide" type="submit">Book a site visit<Arrow /></button>
        <div className={`form__note${sent ? ' is-sent' : ''}`} role="status">{sent && <Drawn />}<p>{sent ? 'WhatsApp opens with your request filled in. Send it and we call you within a day.' : 'Opens WhatsApp with your request filled in. We call you within a day to fix the time.'}</p></div>
      </div>
    </form>
  );
}
// a small muggu that draws itself once, for a welcome
export function Drawn({ m = SMALL, className }) { const ref = useRef(null), seen = useInView(ref, { once: true }); return <span className={`drawn ${className || ''}`} ref={ref}><Muggu m={m} draw={seen ? 1 : 0} time={1.5} weight={0.09} /></span>; }

export function Visit({ project, heading, lead }) {
  const brochure = project ? Object.values(PAGES).find(p => p.short === project).key : 'tamala-homes';
  return (
    <section className="visit" id="visit" data-beat="visit" aria-labelledby="visit-h">
      <div className="mistside" aria-hidden="true" />
      <div className="visit__in wrap">
        <div className="slab visit__card">
          <h2 id="visit-h">{heading}</h2>
          <p className="visit__lead">{lead}</p>
          <VisitForm project={project} />
          <p className="visit__links"><a className="link" href={wa(project ? `Hello, I would like to know more about Tamala ${project}.` : 'Hello, I would like to visit a Tamala Homes project.')}>Chat on WhatsApp</a><a className="link" href={`tel:${CONTACT.phone}`}>Call us</a><a className="link" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('Site visit request')}`}>Email us</a><a className="link" href={`${BASE}/brochures/${brochure}.pdf`} download>Get the brochure</a></p>
        </div>
      </div>
    </section>
  );
}

/* ---------- the footer: goodbye, the office, and the name again with its windows lit ---------- */
export function Footer() {
  return (
    <footer className="foot" id="contact" data-beat="foot">
      <div className="foot__top wrap">
        <div className="foot__bye"><Te w="again" /><p>See you in Guntur. The sales office is open seven days a week.</p></div>
        <div className="foot__cols">
          <div><h3>Sales office</h3><address>Brodipet, Guntur</address><p lang="te">తమల హోమ్స్, గుంటూరు</p><p><a className="link" href={gmaps('Brodipet, Guntur, Andhra Pradesh')} target="_blank" rel="noopener">Open in Google Maps<Arrow /></a></p></div>
          <div><h3>Hours</h3><dl>{HOURS.map(([d, t]) => <div key={d}><dt>{d}</dt><dd className="num">{t}</dd></div>)}</dl></div>
          <div><h3>Projects</h3><ul>{ORDER.map(k => <li key={k}><Link to={`/projects/${k}`}>{PAGES[k].short}</Link></li>)}</ul></div>
          <div><h3>Talk to us</h3><ul><li><a href={wa('Hello, I would like to visit a Tamala Homes project.')}>Chat on WhatsApp</a></li><li><a href={`tel:${CONTACT.phone}`}>Call the sales office</a></li><li><a href={`${BASE}/brochures/tamala-homes.pdf`} download>Download the brochure</a></li></ul></div>
        </div>
      </div>
      <div className="foot__legal wrap"><span>&copy; 2026 Tamala Homes</span><span><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/credits">Credits</Link></span></div>
    </footer>
  );
}
