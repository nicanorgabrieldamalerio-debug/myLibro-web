import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Alert } from '../ui.jsx';

const LOGO = '/msun-ids-logo.jpg';
const SCHOOL = 'MSU at Naawan · Integrated Developmental School';

const Page = ({ children }) => (
  <div className="flex min-h-screen items-start justify-center px-4 py-10 sm:items-center">
    <div className="w-full max-w-[420px] rounded-2xl border border-stone-200 bg-surface p-6 shadow-sm sm:p-8">{children}</div>
  </div>);

const Eye = ({ off }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M3 3l18 18" />}</svg>);

function TextField({ id, label, ...p }) {
  return <div className="mt-4"><label htmlFor={id} className="block text-sm font-semibold">{label} <i className="not-italic text-red-700 dark:text-red-400">*</i></label>
    <input id={id} required className="input mt-1 font-normal" {...p} /></div>;
}
function PasswordField({ id = 'password', value, onChange, auto }) {
  const [show, setShow] = useState(false);
  return <div className="mt-4"><label htmlFor={id} className="block text-sm font-semibold">Password <i className="not-italic text-red-700 dark:text-red-400">*</i></label>
    <div className="relative mt-1"><input id={id} required type={show ? 'text' : 'password'} autoComplete={auto} className="input pr-11 font-normal" value={value} onChange={onChange} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
        className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-stone-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-pink-600"><Eye off={!show} /></button></div></div>;
}

/* role: 'student' | 'faculty' | 'admin' */
export function Login({ role, onLogin }) {
  const nav = useNavigate(), isAdmin = role === 'admin', isFac = role === 'faculty';
  const [f, setF] = useState({ id: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      onLogin(isAdmin ? await api('/auth/admin-login', { method: 'POST', body: { username: f.id, password: f.password } })
        : await api('/auth/login', { method: 'POST', body: { email: f.id, password: f.password, role } }));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return <Page><form onSubmit={submit} noValidate={false}>
    <img src={LOGO} alt="MSUN Integrated Developmental School logo" className="mx-auto h-[68px] w-[68px] rounded-full" />
    <h1 className="mt-4 text-center text-2xl font-bold">{isAdmin ? 'Admin portal login' : 'Welcome to myLibro'}</h1>
    <p className="mt-1 text-center text-sm text-stone-600">{isAdmin ? 'myLibro · MSU-Naawan IDS' : SCHOOL}</p>
    {!isAdmin && <p className="mt-1 text-center text-xs font-bold uppercase tracking-wide text-brand-ink">{isFac ? 'Faculty login' : 'Student login'}</p>}
    <Alert>{err}</Alert>
    {isAdmin ? <TextField id="id" label="Username or Admin ID" placeholder="e.g. admin01" autoComplete="username" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} />
      : <TextField id="id" label="Email" type="email" autoComplete="email" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} />}
    <PasswordField auto="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    <p className="my-4 text-center text-sm text-stone-600">“Bring the Library with you”</p>
    <button className="btn-p w-full" disabled={busy}>{busy ? 'Please wait…' : isAdmin ? 'Sign in to Admin portal' : 'Sign in to myLibro'}</button>
    {!isAdmin && <div className="mt-5 border-t border-stone-200 pt-5 text-center text-sm text-stone-600">Don’t have an account yet?
      <button type="button" className="btn-t mt-3 w-full text-stone-900" onClick={() => nav(isFac ? '/faculty/signup' : '/signup')}>Create account</button></div>}
  </form>
  <nav aria-label="Other logins" className="mt-5 flex justify-center gap-4 text-sm">
    {role !== 'student' && <a className="text-brand underline" href="/login">Student login</a>}
    {role !== 'faculty' && <a className="text-brand underline" href="/faculty/login">Faculty login</a>}
    {role !== 'admin' && <a className="text-brand underline" href="/admin/login">Admin portal</a>}
  </nav></Page>;
}

export function SignUp({ role }) {
  const nav = useNavigate(), isFac = role === 'faculty', T = isFac ? 'Faculty' : 'Student';
  const blank = { school_id: '', full_name: '', email: '', password: '' };
  const [f, setF] = useState(blank), [err, setErr] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try { const d = await api('/auth/signup', { method: 'POST', body: { ...f, role } }); setOk(d.message); setF(blank); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return <Page><form onSubmit={submit}>
    <button type="button" className="btn-t btn-sm" onClick={() => nav(isFac ? '/faculty/login' : '/login')}>← Back to Login</button>
    <h1 className="mt-4 text-2xl font-bold">{T} Sign-Up</h1>
    <p className="mt-1 text-sm text-stone-600">{SCHOOL}</p>
    <TextField id="sid" label={`${T} ID`} value={f.school_id} onChange={set('school_id')} />
    <TextField id="fn" label="Full name" autoComplete="name" value={f.full_name} onChange={set('full_name')} />
    <TextField id="em" label={isFac ? 'Institutional email' : 'Email'} type="email" autoComplete="email" value={f.email} onChange={set('email')} />
    <PasswordField id="pw" auto="new-password" value={f.password} onChange={set('password')} />
    <Alert>{err}</Alert><Alert type="o">{ok}</Alert>
    <button className="btn-p mt-4 w-full" disabled={busy}>{busy ? 'Please wait…' : `Submit ${T} Application`}</button>
    <p className="mt-3 text-center text-sm text-stone-600">Your account stays Pending until the Admin approves it.</p>
  </form></Page>;
}
