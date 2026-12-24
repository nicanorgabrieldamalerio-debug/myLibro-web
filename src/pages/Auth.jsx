import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { Alert } from '../ui.jsx';

const LOGO = '/msun-ids-logo.jpg';
const SCHOOL = 'MSU at Naawan · Integrated Developmental School';

// Login and sign-up screens: library photo with a plum overlay, school details on the left, bookmark card on the right.
const Page = ({ children }) => (
  <div className="relative flex min-h-screen items-center justify-center px-4 py-8 lg:px-[102px]">
    <div aria-hidden="true" className="fixed inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/dashboard-banner.jpg')" }} />
    <div aria-hidden="true" className="fixed inset-0 bg-[#4A0E2A]/60 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#56163a]/95 lg:via-[#56163a]/70 lg:to-[#56163a]/20" />
    <div className="relative flex w-full max-w-[1076px] flex-col items-center gap-6 lg:flex-row lg:justify-between lg:gap-10">
      <div className="max-w-[600px] text-center text-white lg:text-left">
        <div className="flex items-center justify-center gap-4 lg:justify-start">
          <img src={LOGO} alt="MSUN Integrated Developmental School logo" className="h-16 w-16 rounded-full lg:h-[104px] lg:w-[104px]" />
          <p className="text-left text-sm font-bold lg:text-base">MSU Naawan<br />Integrated Developmental School</p>
        </div>
        <p className="mt-4 whitespace-nowrap font-serif text-[min(7vw,1.75rem)] font-bold leading-tight lg:mt-6 lg:whitespace-normal lg:text-6xl lg:leading-[1.1]">Bring the Library with you.</p>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed lg:mx-0 lg:mt-5 lg:text-xl">Your space for the library catalog, book borrowing and e-books.</p>
        <p className="mt-6 hidden items-center gap-3 text-sm lg:flex"><span className="h-4 w-1.5 bg-accent" />myLibro · Library Information System</p>
      </div>
      <div className="relative w-full max-w-[420px] shrink-0 lg:max-w-[450px] rounded-l-lg rounded-r-[28px] border-l-[14px] border-accent bg-surface p-6 shadow-2xl sm:p-9">
        <span aria-hidden="true" className="absolute -top-2 right-9 h-[68px] w-[30px] bg-[#8B1253] [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]" />
        {children}
      </div>
    </div>
  </div>);

function TextField({ id, label, ...p }) {
  return <div className="mt-4"><label htmlFor={id} className="block text-sm font-semibold">{label} <i className="not-italic text-red-700 dark:text-red-400">*</i></label>
    <input id={id} required className="input mt-1 font-normal" {...p} /></div>;
}
function PasswordField({ id = 'password', value, onChange, auto }) {
  const [show, setShow] = useState(false);
  return <div className="mt-4"><label htmlFor={id} className="block text-sm font-semibold">Password <i className="not-italic text-red-700 dark:text-red-400">*</i></label>
    <div className="mt-1 flex items-center gap-2"><input id={id} required type={show ? 'text' : 'password'} autoComplete={auto} placeholder={auto === 'current-password' ? 'Enter your password' : undefined} className="input min-w-0 flex-1 font-normal" value={value} onChange={onChange} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
        className="grid h-11 w-14 shrink-0 place-items-center rounded-lg text-sm font-semibold text-brand-ink focus-visible:outline focus-visible:outline-4 focus-visible:outline-pink-600">{show ? 'Hide' : 'Show'}</button></div></div>;
}

/* two login pages: /login (students and faculty) and /admin-login (library staff) */
export function Login({ staff, onLogin }) {
  const nav = useNavigate(), isAdmin = !!staff;
  const [f, setF] = useState({ id: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      onLogin(isAdmin ? await api('/auth/admin-login', { method: 'POST', body: { username: f.id, password: f.password } })
        : await api('/auth/login', { method: 'POST', body: { email: f.id, password: f.password } }));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return <Page><form onSubmit={submit} noValidate={false}>
    <p className="pr-16 text-sm font-bold text-brand-ink">{isAdmin ? 'myLibro admin portal' : isFac ? 'myLibro faculty login' : 'myLibro student login'}</p>
    <h1 className="mt-2 text-3xl font-bold">Welcome back</h1>
    <p className="mt-2 text-stone-600 lg:whitespace-nowrap">Sign in with your library account to continue.</p>
    <Alert>{err}</Alert>
    {isAdmin ? <TextField id="id" label="Username or Admin ID" placeholder="Enter your username or Admin ID" autoComplete="username" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} />
      : <TextField id="id" label="Email" type="email" placeholder="Enter your email" autoComplete="email" value={f.id} onChange={e => setF({ ...f, id: e.target.value })} />}
    <PasswordField auto="current-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
    <button className="btn-p mt-6 w-full" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}</button>
    {!isAdmin && <div className="mt-5 border-t border-dashed border-accent pt-4 text-center text-sm">Don’t have an account yet?
      <button type="button" className="btn mt-3 w-full border border-brand-ink text-brand-ink hover:bg-stone-100" onClick={() => nav(isFac ? '/faculty/signup' : '/signup')}>Create account</button></div>}
    <p className="mt-4 text-center text-sm text-stone-600">Trouble signing in? Contact the school librarian.</p>
  </form>
  <nav aria-label="Other logins" className="mt-3 flex justify-center gap-6 text-sm">
    {role !== 'student' && <a className="text-brand-ink underline" href="/login">Student login</a>}
    {role !== 'faculty' && <a className="text-brand-ink underline" href="/faculty/login">Faculty login</a>}
    {role !== 'admin' && <a className="text-brand-ink underline" href="/admin/login">Admin portal</a>}
  </nav></Page>;
}

export function SignUp() {
  const nav = useNavigate(), [role, setRole] = useState('');
  const isFac = role === 'faculty', T = isFac ? 'Faculty' : role ? 'Student' : '';
  const blank = { school_id: '', full_name: '', email: '', password: '' };
  const [f, setF] = useState(blank), [err, setErr] = useState(''), [ok, setOk] = useState(''), [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try { const d = await api('/auth/signup', { method: 'POST', body: { ...f, role } }); setOk(d.message); setF(blank); setRole(''); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return <Page><form onSubmit={submit}>
    <button type="button" className="btn-t btn-sm" onClick={() => nav('/login')}>← Back to Login</button>
    <h1 className="mt-4 text-2xl font-bold">Create Account</h1>
    <p className="mt-1 text-sm text-stone-600">{SCHOOL}</p>
    <label className="mt-4 block text-sm font-semibold">Account type <span className="text-red-700">*</span>
      <select className="input mt-1 font-normal" required value={role} onChange={e => setRole(e.target.value)}><option value="" disabled>Select Student or Faculty</option><option value="student">Student</option><option value="faculty">Faculty</option></select></label>
    <TextField id="sid" label={T ? `${T} ID` : 'School ID'} value={f.school_id} onChange={set('school_id')} />
    <TextField id="fn" label="Full name" autoComplete="name" value={f.full_name} onChange={set('full_name')} />
    <TextField id="em" label={isFac ? 'Institutional email' : 'Email'} type="email" autoComplete="email" value={f.email} onChange={set('email')} />
    <PasswordField id="pw" auto="new-password" value={f.password} onChange={set('password')} />
    <Alert>{err}</Alert><Alert type="o">{ok}</Alert>
    <button className="btn-p mt-4 w-full" disabled={busy}>{busy ? 'Please wait…' : 'Create Account'}</button>
    <p className="mt-3 text-center text-sm text-stone-600">Use the ID and full name on your school enrolment record.</p>
  </form></Page>;
}
