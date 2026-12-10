import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useLoad } from '../api.js';
import { Alert, Avatar, Badge, Table, roleLabel } from '../ui.jsx';
import Icon from '../icons.jsx';

export function Catalog({ user, readOnly }) {
  const { data, err, reload } = useLoad('/books'); const [sel, setSel] = useState(null);
  const [type, setType] = useState('Loan-out'); const [m, setM] = useState({}); const [q, setQ] = useState('');
  const books = (data || []).filter(b => (b.title + b.author).toLowerCase().includes(q.toLowerCase()));
  async function send() {
    try { const d = await api('/loans', { method: 'POST', body: { book_id: sel.id, request_type: type } }); setM({ ok: d.message }); setSel(null); reload(); }
    catch (e) { setM({ err: e.message }); }
  }
  if (sel) return (
    <div className="max-w-xl"><h1 className="mb-3 text-2xl font-bold">Request to Borrow</h1>
      <div className="card"><b>{sel.title}</b><br /><small>{sel.author}</small><div className="mt-1"><Badge s={sel.status} /> <small>{sel.copies_left} copies left</small></div></div>
      <h2 className="mb-2 font-bold">Request Type</h2>
      {[['Room-use', 'Read the book in the library'], ['Loan-out', user.role === 'faculty' ? '30 days (1 month)' : 'Overnight only']].map(([t, d]) =>
        <label key={t} className={`mb-2 block cursor-pointer rounded-lg border-2 p-3 font-semibold ${type === t ? 'border-brand bg-amber-50 dark:border-accent dark:bg-amber-950/40' : 'border-stone-200'}`}><input type="radio" className="mr-2" checked={type === t} onChange={() => setType(t)} />{t}<small className="block font-normal text-stone-600">{d}</small></label>)}
      <p className="text-sm text-stone-600">{user.role === 'faculty' ? 'Faculty limit: up to 3 books per semester.' : 'Student limit: 1 book for overnight use.'}</p>
      <h2 className="mb-2 mt-4 font-bold">Review My Information</h2>
      <div className="card text-sm">{[['Name', user.full_name], ['ID', user.school_id], ['Email', user.email], ['Role', user.role]].map(([k, v]) => <div key={k} className="flex justify-between border-t py-1.5 first:border-0"><span>{k}</span><b>{v}</b></div>)}</div>
      <Alert>{m.err}</Alert>
      <button className="btn-p w-full" disabled={!sel.copies_left} onClick={send}>Send request</button>
      <button className="btn-t mt-2 w-full" onClick={() => setSel(null)}>Cancel</button>
      <p className="mt-2 text-center text-sm text-stone-600">Your request stays Pending until the Admin approves it.</p></div>);
  return <><h1 className="text-2xl font-bold">{readOnly ? 'Book Catalog' : 'Library Catalog'}</h1><p className="mb-3 text-sm text-stone-600">Availability of each title</p>
    <Alert>{err}</Alert><Alert type="o">{m.ok}</Alert>
    <input className="input mb-3" type="search" placeholder="Search title or author" aria-label="Search books" value={q} onChange={e => setQ(e.target.value)} />
    {readOnly ? <Table loading={!data} head={['Title', 'Author', 'Status', 'Copies Left']} rows={books.map(b => [b.title, b.author, <Badge s={b.status} />, b.copies_left])} /> :
      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{books.map(b => (
        <button key={b.id} onClick={() => { setSel(b); setM({}); }} className="flex items-center gap-3 rounded-xl border bg-surface p-3 text-left">
          <span className="grid h-[68px] w-[52px] place-items-center rounded bg-blue-100 text-2xl dark:bg-blue-950" aria-hidden>📖</span>
          <span><b>{b.title}</b><br /><small>{b.author}</small><br /><Badge s={b.status} /> <small>{b.copies_left} copies left</small></span></button>))}
        {!books.length && <div className="card col-span-full text-center text-stone-500">No books found.</div>}</div>}</>;
}
export function MyLoans() {
  const { data } = useLoad('/loans/mine'); const L = data || [];
  const open = L.filter(l => l.status === 'Approved'); const unret = open.length;
  return <><h1 className="text-2xl font-bold">Clearance and History</h1>
    <div className={`my-3 rounded-lg border-2 p-3 text-sm ${unret ? 'border-blue-800 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950 dark:text-blue-200' : 'border-green-800 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950 dark:text-green-200'}`}>{unret ? `ℹ You have ${unret} unreturned book(s). Return them to stay cleared.` : '✓ You have no unreturned books. You are cleared.'}</div>
    <h2 className="mb-2 mt-4 text-lg font-bold">My Unreturned Books</h2>
    <Table loading={!data} head={['Book', 'Borrowed', 'Due', 'Status']} empty="No unreturned books." rows={open.map(l => [l.title, l.borrowed_at?.slice(0, 10), l.due_date, <Badge s={l.overdue ? 'Overdue' : 'Borrowed'} />])} />
    <h2 className="mb-2 mt-4 text-lg font-bold">My Borrowing History</h2>
    <Table loading={!data} head={['Book', 'Type', 'Status']} rows={L.map(l => [l.title, l.request_type, <Badge s={l.status} />])} /></>;
}

/* ---------- Student / Faculty dashboard ---------- */
const Panel = ({ title, icon, action, children }) => (
  <section className="overflow-hidden rounded-xl border border-stone-200 bg-surface">
    <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
      <h2 className="flex items-center gap-2 font-bold"><Icon name={icon} size={18} className="text-brand-ink" />{title}</h2>{action}
    </div>
    <div className="px-4">{children}</div>
  </section>);
const Row = ({ left, sub, right }) => (
  <div className="flex items-center justify-between gap-3 border-t border-stone-100 py-3 first:border-0">
    <div className="min-w-0"><div className="truncate font-semibold">{left}</div>{sub && <div className="text-xs text-stone-600">{sub}</div>}</div>
    <div className="shrink-0">{right}</div>
  </div>);
const None = ({ children }) => <p className="py-6 text-center text-sm text-stone-500">{children}</p>;
const More = ({ to, children }) => <Link to={to} className="inline-flex shrink-0 items-center gap-0.5 rounded text-sm font-semibold text-brand-ink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-600">{children}<Icon name="chevronRight" size={16} /></Link>;

const TONES = { blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300', red: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  green: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300', amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
const Stat = ({ icon, label, value, sub, tone }) => (
  <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-surface p-4 sm:flex-row sm:items-center sm:gap-3">
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${TONES[tone]}`}><Icon name={icon} /></span>
    <div className="min-w-0">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-600">{label}</div>
      <div className={`font-bold leading-tight ${typeof value === 'number' ? 'text-2xl' : 'text-lg'}`}>{value}</div>
      <div className="text-xs text-stone-600">{sub}</div>
    </div>
  </div>);

export function UserDashboard({ user }) {
  const books = useLoad('/books'), loans = useLoad('/loans/mine');
  const B = (books.data || []).slice(0, 6), L = loans.data || [], wait = !loans.data;
  const open = L.filter(l => l.status === 'Approved'), late = open.filter(l => l.overdue), pending = L.filter(l => l.status === 'Pending');
  const d = s => (s || '').slice(0, 10), today = new Date().toISOString().slice(0, 10);
  const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const due = l => { const n = days(today, l.due_date); return l.overdue ? `Due ${l.due_date} · ${plural(-n, 'day')} overdue` : `Due ${l.due_date} · ${n === 0 ? 'today' : `in ${plural(n, 'day')}`}`; };
  const when = l => d(l.returned_at || l.borrowed_at || l.requested_at);
  const history = [...L].sort((a, b) => when(b).localeCompare(when(a)) || b.id - a.id).slice(0, 6); // newest first
  const hist = l => l.status === 'Returned' ? [`${d(l.borrowed_at)} to ${d(l.returned_at)}`, 'Returned']
    : l.status === 'Approved' ? [`Borrowed ${d(l.borrowed_at)}`, l.overdue ? 'Overdue' : 'Not returned'] : [`Requested ${d(l.requested_at)}`, l.status];
  const n = v => (wait ? '…' : v);

  return <>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Dashboard</h1><p className="text-sm text-stone-600">Welcome back, {user.full_name}.</p></div>
      <Link to="/app/catalog" className="btn-p gap-2"><Icon name="bookOpen" size={18} />Borrow a book</Link>
    </div>
    <Alert>{books.err || loans.err}</Alert>

    {/* summary cards: 2 per row on phones and tablets, 4 per row on wide screens */}
    <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Stat icon="bookOpen" tone="blue" label="Borrowed now" value={n(open.length)} sub="Not yet returned" />
      <Stat icon="alert" tone={late.length ? 'red' : 'green'} label="Overdue" value={n(late.length)} sub={late.length ? 'Return as soon as possible' : 'Nothing overdue'} />
      <Stat icon="clock" tone="amber" label="Pending requests" value={n(pending.length)} sub="Waiting for Admin approval" />
      <Stat icon="clearance" tone={open.length ? 'amber' : 'green'} label="Clearance" value={n(open.length ? 'Not cleared' : 'Cleared')} sub={open.length ? 'Return all books first' : 'No unreturned books'} />
    </div>

    {/* one column, in this order: My Information → My Unreturned Books → Books → My Borrowing History */}
    <div className="space-y-6">
      <Panel title="My Information" icon="user" action={<More to="/app/profile">Edit</More>}>
        <div className="flex items-center gap-3 py-4">
          <Avatar user={user} />
          <div className="min-w-0 flex-1"><div className="truncate font-bold">{user.full_name}</div><div className="text-xs text-stone-600">{roleLabel(user.role)} · {user.school_id}</div></div>
          <Badge s={user.status || 'Active'} />
        </div>
        {[['Email', user.email], ['ID', user.school_id], ['Role', roleLabel(user.role)]].map(([k, v]) =>
          <div key={k} className="flex justify-between gap-3 border-t border-stone-100 py-2.5 text-sm"><span className="text-stone-600">{k}</span><b className="min-w-0 truncate">{v}</b></div>)}
      </Panel>
      <Panel title="My Unreturned Books" icon="bookOpen" action={<More to="/app/mine">Clearance</More>}>
        {wait ? <None>Loading…</None> : open.length ? open.map(l => <Row key={l.id} left={l.title} sub={due(l)} right={<Badge s={l.overdue ? 'Overdue' : 'Borrowed'} />} />) : <None>No unreturned books. You are cleared.</None>}
      </Panel>
      <Panel title="Books" icon="library" action={<More to="/app/catalog">Catalog</More>}>
        {!books.data ? <None>Loading…</None> : B.length ? B.map(b => <Row key={b.id} left={b.title} sub={`${b.copies_left} ${b.copies_left === 1 ? 'copy' : 'copies'} left`} right={<Badge s={b.status} />} />) : <None>No books yet.</None>}
      </Panel>
      <Panel title="My Borrowing History" icon="history" action={<More to="/app/mine">View all</More>}>
        {wait ? <None>Loading…</None> : history.length ? history.map(l => { const [sub, st] = hist(l); return <Row key={l.id} left={l.title} sub={sub} right={<Badge s={st} />} />; }) : <None>No borrowing history yet.</None>}
      </Panel>
    </div>
  </>;
}
