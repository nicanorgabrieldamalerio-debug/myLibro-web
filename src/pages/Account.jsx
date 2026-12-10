// Pages opened from the profile drop-down menu (all roles): Edit Profile, Settings & Privacy, Help & Support.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Alert, Avatar, Badge, Field, roleLabel } from '../ui.jsx';
import Icon from '../icons.jsx';

const Head = ({ title, sub }) => <><h1 className="text-2xl font-bold">{title}</h1><p className="mb-4 text-sm text-stone-600">{sub}</p></>;
const Section = ({ icon, title, sub, children }) => (
  <section className="card">
    <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name={icon} className="text-brand-ink" />{title}</h2>
    {sub && <p className="text-sm text-stone-600">{sub}</p>}{children}</section>);

/* ---------- Edit Profile ---------- */
export function Profile({ user, onUser }) {
  const start = { full_name: user.full_name, email: user.email };
  const [f, setF] = useState(start), [m, setM] = useState({}), [busy, setBusy] = useState(false);
  const dirty = f.full_name !== user.full_name || f.email !== user.email, admin = user.role === 'admin';
  async function save(e) {
    e.preventDefault(); setBusy(true); setM({});
    try { const d = await api('/me', { method: 'PATCH', body: f }); onUser(d.user); setF({ full_name: d.user.full_name, email: d.user.email }); setM({ ok: d.message }); }
    catch (x) { setM({ err: x.message }); } finally { setBusy(false); }
  }
  return <><Head title="Edit Profile" sub="Update your name and email." />
    <div className="card flex items-center gap-4">
      <Avatar user={user} size="lg" />
      <div className="min-w-0"><div className="truncate text-lg font-bold">{user.full_name}</div>
        <div className="text-sm text-stone-600">{roleLabel(user.role)} · {user.school_id}</div><div className="mt-1"><Badge s={user.status || 'Active'} /></div></div>
    </div>
    <form onSubmit={save}><Section icon="user" title="Personal information">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Full name" required autoComplete="name" value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} />
        <Field label="Email" type="email" required autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })}
          hint={admin ? 'You can sign in with your Admin ID or this email.' : 'You sign in with this email.'} />
        <Field label={admin ? 'Admin ID' : `${roleLabel(user.role)} ID`} value={user.school_id} readOnly />
        <Field label="Role" value={roleLabel(user.role)} readOnly />
      </div>
      <p className="mt-2 text-xs text-stone-600">{admin ? 'The Admin ID and role cannot be changed here.' : 'Your ID and role are set by the library. Ask the Admin if they are wrong.'}</p>
      <Alert>{m.err}</Alert><Alert type="o">{m.ok}</Alert>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn-p" disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        <button type="button" className="btn-t" disabled={!dirty || busy} onClick={() => { setF(start); setM({}); }}>Cancel</button></div>
    </Section></form></>;
}

/* ---------- Settings & Privacy ---------- */
const Preview = ({ dark }) => ( // small picture of the theme (fixed colors, so it looks the same in both modes)
  <div aria-hidden="true" className={`flex h-24 overflow-hidden rounded-lg border ${dark ? 'border-[#3a3633] bg-[#141211]' : 'border-[#e7e5e4] bg-[#fafaf9]'}`}>
    <div className={`w-1/4 ${dark ? 'bg-[#4A0E1A]' : 'bg-[#6E1424]'}`} />
    <div className="flex-1 space-y-1.5 p-2">
      <div className={`h-2 w-1/2 rounded ${dark ? 'bg-[#e7e5e4]' : 'bg-[#292524]'}`} />
      <div className={`h-9 rounded border ${dark ? 'border-[#3a3633] bg-[#1f1c1a]' : 'border-[#e7e5e4] bg-white'}`} />
      <div className="h-2 w-1/3 rounded bg-[#F2B705]" />
    </div>
  </div>);

export function Settings({ user, theme, setTheme }) {
  const blank = { current: '', next: '', confirm: '' };
  const [p, setP] = useState(blank), [show, setShow] = useState(false), [m, setM] = useState({}), [busy, setBusy] = useState(false);
  const set = k => e => setP({ ...p, [k]: e.target.value });
  async function change(e) {
    e.preventDefault(); setM({});
    if (p.next !== p.confirm) return setM({ err: 'The new passwords do not match.' });
    setBusy(true);
    try { const d = await api('/me/password', { method: 'PATCH', body: { current: p.current, next: p.next } }); setP(blank); setM({ ok: d.message }); }
    catch (x) { setM({ err: x.message }); } finally { setBusy(false); }
  }
  const type = show ? 'text' : 'password';
  return <><Head title="Settings & Privacy" sub="Appearance, password, and who can see your information." />
    <Section icon={theme === 'dark' ? 'moon' : 'sun'} title="Appearance" sub="Choose a theme. It is saved for your account on this device.">
      <fieldset className="mt-3"><legend className="sr-only">Theme</legend>
        <div className="grid gap-3 sm:grid-cols-2">{[['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']].map(([v, label, icon]) => (
          <label key={v} className={`cursor-pointer rounded-xl border-2 p-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-pink-600 ${theme === v ? 'border-brand dark:border-accent' : 'border-stone-200 hover:border-stone-400'}`}>
            <input type="radio" name="theme" value={v} className="sr-only" checked={theme === v} onChange={() => setTheme(v)} />
            <Preview dark={v === 'dark'} />
            <span className="mt-2 flex items-center gap-2 font-semibold"><Icon name={icon} size={18} />{label}
              {theme === v && <span className="ml-auto inline-flex items-center gap-1 text-xs text-brand-ink"><Icon name="check" size={14} />Selected</span>}</span>
          </label>))}</div>
      </fieldset>
    </Section>

    <form onSubmit={change}><Section icon="lock" title="Change password" sub="Use at least 6 characters.">
      <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
      <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Current password" type={type} required autoComplete="current-password" value={p.current} onChange={set('current')} />
        <Field label="New password" type={type} required minLength={6} autoComplete="new-password" value={p.next} onChange={set('next')} />
        <Field label="Confirm new password" type={type} required minLength={6} autoComplete="new-password" value={p.confirm} onChange={set('confirm')} />
      </div>
      <label className="mt-3 inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} />Show passwords</label>
      <Alert>{m.err}</Alert><Alert type="o">{m.ok}</Alert>
      <div className="mt-4"><button className="btn-p" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button></div>
    </Section></form>

    <Section icon="shield" title="Privacy" sub="Who can see your information in myLibro.">
      <ul className="mt-3 space-y-2 text-sm">
        {(user.role === 'admin'
          ? ['Only Admin accounts can open the admin pages (accounts, circulation, inventory, reports, logs).', 'Every add, update, and delete you make is recorded in the Log History with your name and the time.', 'Students and faculty only see their own information and borrowing history.']
          : ['Your name, ID, and email are seen only by you and the library Admin.', 'Your borrowing history and clearance are seen only by you and the library Admin.', 'Other students and faculty cannot see your account or your loans.']
        ).map(t => <li key={t} className="flex gap-2"><Icon name="check" size={18} className="mt-0.5 text-green-700 dark:text-green-400" /><span>{t}</span></li>)}
      </ul>
      <p className="mt-3 text-xs text-stone-600">Demo note: this version keeps its data in your browser only. Signing out clears your session on this device.</p>
    </Section></>;
}

/* ---------- Help & Support ---------- */
const Q = ({ q, children }) => (
  <details className="group border-t py-3 first:border-0">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">{q}
      <Icon name="chevronDown" size={18} className="text-stone-500 transition-transform group-open:rotate-180" /></summary>
    <div className="mt-2 text-sm text-stone-700">{children}</div>
  </details>);

export function Help({ user }) {
  const r = user.role, base = r === 'admin' ? '/admin' : '/app';
  const L = ({ to, children }) => <Link to={base + to} className="font-semibold text-brand-ink underline">{children}</Link>;
  const faq = r === 'admin' ? <>
    <Q q="How do I approve a new student or faculty account?">Open <L to="/accounts">Account Approvals</L>. Pending accounts are listed first. Press <b>Approve</b>. Use <b>Deactivate</b> to block an account.</Q>
    <Q q="How do I add newly received books?">Open the <L to="/accession">Accession Module</L>, fill in the book details and the quantity, then press <b>Save accession</b>. Accession/log numbers are assigned automatically.</Q>
    <Q q="How do I approve a borrow request or mark a book as returned?">Open <L to="/circulation">Circulation & Loans</L>. Approve or reject requests under <b>Pending Requests</b>, and press <b>Mark Returned</b> under <b>Borrowed Books</b>.</Q>
    <Q q="How do I do a physical inventory count?">Open <L to="/inventory">Inventory Records</L>, type each accession/log number you find on the shelf, then press <b>Reconcile count</b> to see the missing items.</Q>
    <Q q="How do I record a damaged or lost book?">Open <L to="/disposal">Disposal Records</L>, search the book, choose a reason, and press <b>Save reason</b>.</Q>
  </> : <>
    <Q q="How do I borrow a book?">Open the <L to="/catalog">Library Catalog</L>, select a book, choose <b>Room-use</b> or <b>Loan-out</b>, then press <b>Send request</b>. Your request stays Pending until the Admin approves it.</Q>
    <Q q="How long can I keep a book?">{r === 'faculty' ? 'Faculty can borrow on Loan-out for 30 days (1 month), up to 3 books per semester.' : 'Students can borrow 1 book on Loan-out for overnight use only.'} Room-use books are read inside the library.</Q>
    <Q q="How do I know if I am cleared?">Open <L to="/mine">Clearance and History</L>. If you have no unreturned books, it says you are cleared.</Q>
    <Q q="Why can't I sign in?">Your account may still be <b>Pending</b> (waiting for the Admin to approve it) or <b>Deactivated</b>. Ask the library Admin to check your account.</Q>
  </>;
  return <><Head title="Help & Support" sub={`Quick answers for ${roleLabel(r).toLowerCase()} accounts.`} />
    <Section icon="help" title="Frequently asked questions"><div className="mt-2">{faq}
      <Q q="How do I switch between Light and Dark mode?">Open your profile menu (top right) → <b>Appearance</b>, then choose <b>Light</b> or <b>Dark</b>. You can also change it in <L to="/settings">Settings & Privacy</L>.</Q>
      <Q q="How do I change my name, email, or password?">Use <L to="/profile">Edit Profile</L> for your name and email, and <L to="/settings">Settings & Privacy</L> for your password.</Q>
    </div></Section>
    <Section icon="user" title="Still need help?" sub={r === 'admin' ? 'Contact the system developers of myLibro.' : 'Visit the school library and talk to the librarian (library Admin).'} /></>;
}
