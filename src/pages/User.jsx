import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useLoad } from '../api.js';
import { Alert, Avatar, Badge, Table, roleLabel } from '../ui.jsx';
import Icon from '../icons.jsx';
import { closedReason, dueStatus, fmtDate, fmtDateTime, fmtShort } from '../lib/dueDate.js';

/** Badge text for a loan, from the borrower's point of view. */
export const loanBadge = l => l.status === 'Released' ? (l.overdue ? 'Overdue' : dueStatus(l.due_at).dueToday ? 'Due today' : 'Borrowed')
  : l.status === 'Approved' ? 'Ready for pick-up' : l.status;

/** Why a faculty borrow date can't be used (or '' if it's fine), using the same rules as the server. */
function borrowDateProblem(date, policy) {
  if (!date) return 'Choose the date you want to borrow the book.';
  if (policy.error || !policy.first_borrow_day) return policy.error || `${policy.school_year.name} has ended.`;
  if (date < policy.today) return 'The borrow date cannot be in the past.';
  if (date > policy.last_day || date < policy.school_year.start_date) return `Choose a date within ${policy.school_year.name}, up to ${fmtDate(policy.last_day)}.`;
  const why = closedReason(date, policy.calendar);
  return why ? `The library is closed on ${fmtDate(date)} (${why}). Choose another date.` : '';
}

export function Catalog({ user, readOnly }) {
  const { data, err, reload } = useLoad('/books'); const [sel, setSel] = useState(null);
  const pol = useLoad(readOnly ? null : '/loans/policy'), policy = pol.data;
  const [type, setType] = useState('Loan-out'); const [m, setM] = useState({}); const [q, setQ] = useState('');
  const [borrowOn, setBorrowOn] = useState('');
  const books = (data || []).filter(b => (b.title + b.author).toLowerCase().includes(q.toLowerCase()));
  const faculty = user?.role === 'faculty', facultyLoan = faculty && type === 'Loan-out';
  const used = policy?.loanout.used ?? 0, limit = policy?.loanout.limit ?? (faculty ? 3 : 1), full = type === 'Loan-out' && policy && used >= limit;
  const dateProblem = facultyLoan && policy ? borrowDateProblem(borrowOn, policy) : '';
  const pick = b => { setSel(b); setM({}); setBorrowOn(policy?.first_borrow_day || ''); };
  useEffect(() => { if (policy && !borrowOn) setBorrowOn(policy.first_borrow_day || ''); }, [policy]); // eslint-disable-line react-hooks/exhaustive-deps
  async function send() {
    if (dateProblem) { setM({ err: dateProblem }); return; }
    try {
      const d = await api('/loans', { method: 'POST', body: { book_id: sel.id, request_type: type, ...(facultyLoan ? { borrow_on: borrowOn } : {}) } });
      setM({ ok: d.message }); setSel(null); reload(); pol.reload?.();
    } catch (e) { setM({ err: e.message }); }
  }
  const eosy = policy?.due ? fmtDateTime(policy.due.due_at) : null; // faculty Loan-out due date (end of the school year)
  if (sel) return <>
    <h1 className="mb-1 text-2xl font-bold">Request to Borrow</h1>
    <p className="mb-4 text-sm text-stone-600">Check the book, choose how you will use it, then send your request.</p>
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section aria-label="Book and request type">
        <h2 className="mb-2 font-bold">Book</h2>
        <div className="card flex items-center gap-3">
          <span className="grid h-[68px] w-[52px] shrink-0 place-items-center rounded bg-blue-100 text-2xl dark:bg-blue-950" aria-hidden>📖</span>
          <div className="min-w-0"><b className="block">{sel.title}</b><small className="block text-stone-600">{sel.author}</small>
            <div className="mt-1 flex flex-wrap items-center gap-2"><Badge s={sel.status} /><small>{sel.copies_left} {sel.copies_left === 1 ? 'copy' : 'copies'} left</small></div></div>
        </div>
        <h2 className="mb-2 font-bold">Request Type</h2>
        {[['Room-use', 'Read the book in the library; return it by 5:00 PM the same day'],
          ['Loan-out', faculty ? (policy?.error || `Return by the end of the school year${eosy ? `: ${eosy}` : ''}`) : 'Overnight; due at 9:00 AM the next school day']].map(([t, d]) =>
          <label key={t} className={`mb-2 block cursor-pointer rounded-lg border-2 p-3 font-semibold ${type === t ? 'border-brand bg-amber-50 dark:border-accent dark:bg-amber-950/40' : 'border-stone-200 bg-surface'}`}><input type="radio" name="reqtype" className="mr-2" checked={type === t} onChange={() => setType(t)} />{t}<small className="block font-normal text-stone-600">{d}</small></label>)}
        {facultyLoan && <div className="mb-3 rounded-lg border border-stone-200 bg-surface p-3">
          <label htmlFor="borrow-on" className="block font-semibold">When do you want to borrow it? <i className="text-red-700 dark:text-red-400">*</i></label>
          <small className="block text-stone-600">The day you will pick up the book at the library. Weekends and School Calendar holidays are closed.</small>
          <input id="borrow-on" type="date" className="input mt-2" value={borrowOn} min={policy?.first_borrow_day || undefined} max={policy?.last_day || undefined}
            aria-invalid={!!dateProblem} aria-describedby="borrow-on-note" onChange={e => setBorrowOn(e.target.value)} />
          <p id="borrow-on-note" role={dateProblem ? 'alert' : undefined} className={`mt-1 text-sm ${dateProblem ? 'font-semibold text-red-800 dark:text-red-300' : 'text-stone-600'}`}>
            {!policy ? 'Loading the school year…' : dateProblem || `Borrow on ${fmtDate(borrowOn)}. Due ${eosy} (end of ${policy.school_year.name}).`}</p>
        </div>}
        <p className="text-sm text-stone-600">{faculty
          ? <>Faculty limit: <b>{limit} Loan-out books per school year</b>{policy && <> ({policy.school_year.name}): you have used <b>{used} of {limit}</b></>}. Rejected or cancelled requests don't count. Loan-out books are due by 5:00 PM on the last school day of the school year.</>
          : <>Student limit: 1 book for overnight use. The due date is set when the librarian releases the book to you. If it falls on a weekend, holiday or school closed day, it moves to the next school day at 9:00 AM.</>}</p>
        {full && <p role="alert" className="mt-2 rounded-lg border-2 border-amber-600 bg-amber-50 p-2 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {faculty ? `You have reached ${limit} Loan-out books for ${policy.school_year.name}. You can still request Room-use.` : 'You already have a Loan-out book or request. You can still request Room-use.'}</p>}
      </section>
      <section aria-label="Review and send">
        <h2 className="mb-2 font-bold">Review My Information</h2>
        <div className="card text-sm">{[['Name', user.full_name], ['ID', user.school_id], ['Email', user.email], ['Role', roleLabel(user.role)]].map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t py-2 first:border-0"><span className="text-stone-600">{k}</span><b className="min-w-0 truncate">{v}</b></div>)}</div>
        <h2 className="mb-2 font-bold">Your Request</h2>
        <div className="card text-sm">{[['Book', sel.title], ['Request type', type],
          ...(facultyLoan ? [['Borrow date', borrowOn && !dateProblem ? fmtDate(borrowOn) : '—'], ['Due date', eosy ? `${eosy} (end of school year)` : '—']] : [])]
          .map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t py-2 first:border-0"><span className="shrink-0 text-stone-600">{k}</span><b className="min-w-0 text-right">{v}</b></div>)}</div>
        <Alert>{m.err}</Alert>
        <button className="btn-p w-full" disabled={!sel.copies_left || full || (facultyLoan && !!dateProblem)} onClick={send}>Send request</button>
        <button className="btn-t mt-2 w-full" onClick={() => setSel(null)}>Cancel</button>
        <p className="mt-2 text-center text-sm text-stone-600">Your request stays Pending until the Admin approves it. You'll get a notification at each step.</p>
      </section>
    </div>
  </>;
  return <><h1 className="text-2xl font-bold">{readOnly ? 'Book Catalog' : 'Library Catalog'}</h1><p className="mb-3 text-sm text-stone-600">Availability of each title</p>
    <Alert>{err}</Alert><Alert type="o">{m.ok}</Alert>
    <input className="input mb-3" type="search" placeholder="Search title or author" aria-label="Search books" value={q} onChange={e => setQ(e.target.value)} />
    {readOnly ? <Table loading={!data} head={['Title', 'Author', 'Status', 'Copies Left']} rows={books.map(b => [b.title, b.author, <Badge s={b.status} />, b.copies_left])} /> :
      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{books.map(b => (
        <button key={b.id} onClick={() => pick(b)} className="flex items-center gap-3 rounded-xl border bg-surface p-3 text-left">
          <span className="grid h-[68px] w-[52px] place-items-center rounded bg-blue-100 text-2xl dark:bg-blue-950" aria-hidden>📖</span>
          <span><b>{b.title}</b><br /><small>{b.author}</small><br /><Badge s={b.status} /> <small>{b.copies_left} copies left</small></span></button>))}
        {!books.length && <div className="card col-span-full text-center text-stone-500">No books found.</div>}</div>}</>;
}
export function MyLoans() {
  const { data, err } = useLoad('/loans/mine'); const L = data || [];
  const pending = L.filter(l => ['Pending', 'Approved'].includes(l.status));
  const open = L.filter(l => l.status === 'Released'), late = open.filter(l => l.overdue).length, unret = open.length;
  const last = l => l.returned_at || l.borrowed_at || l.approved_at || l.requested_at || '';
  const history = [...L].sort((a, b) => last(b).localeCompare(last(a)) || b.id - a.id); // newest activity first
  return <><h1 className="text-2xl font-bold">Clearance and History</h1>
    <p className="text-sm text-stone-600">Your borrowing requests, unreturned books and full borrowing history.</p>
    <Alert>{err}</Alert>
    <div className={`my-3 rounded-lg border-2 p-3 text-sm ${unret ? (late ? 'border-red-800 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950 dark:text-red-200' : 'border-blue-800 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950 dark:text-blue-200') : 'border-green-800 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950 dark:text-green-200'}`}>
      {!data ? 'Checking your clearance…' : unret ? `ℹ You have ${unret} unreturned book(s)${late ? `, ${late} overdue` : ''}. Return them to be cleared.` : '✓ You have no unreturned books. You are cleared.'}</div>
    <h2 className="mb-2 mt-4 text-lg font-bold">Pending Borrowing Requests</h2>
    <Table loading={!data} head={['Book', 'Request date', 'Request type', 'Request status', 'Approval status']} empty="No pending requests."
      rows={pending.map(l => [l.title, fmtShort(l.requested_at),
        l.borrow_on ? <span>{l.request_type}<small className="block text-stone-600">Borrow on {fmtDate(l.borrow_on)}{l.due_expected ? ` · due ${fmtDateTime(l.due_expected)}` : ''}</small></span> : l.request_type, <Badge s={l.status} />,
        l.status === 'Pending' ? 'Waiting for the librarian to approve' : <span><Badge s="Ready for pick-up" /><small className="block text-stone-600">Approved {fmtShort(l.approved_at)}. Pick it up at the library.</small></span>])} />
    <h2 className="mb-2 mt-6 text-lg font-bold">Unreturned Books</h2>
    <Table loading={!data} head={['Book', 'Date borrowed', 'Due date', 'Time left', 'Status']} empty="No unreturned books."
      rows={open.map(l => [l.title, fmtShort(l.borrowed_at), fmtDateTime(l.due_at), dueStatus(l.due_at).label, <Badge s={loanBadge(l)} />])} />
    <h2 className="mb-2 mt-6 text-lg font-bold">Borrowing History</h2>
    <Table loading={!data} head={['Book', 'Type', 'Requested', 'Borrowed', 'Due date', 'Returned', 'Status']} empty="No borrowing history yet."
      rows={history.map(l => [l.title, l.request_type, fmtShort(l.requested_at), fmtShort(l.borrowed_at),
        l.due_at ? fmtDateTime(l.due_at) : '—', fmtShort(l.returned_at), <Badge s={loanBadge(l)} />])} /></>;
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
  const open = L.filter(l => l.status === 'Released'), late = open.filter(l => l.overdue), pending = L.filter(l => ['Pending', 'Approved'].includes(l.status));
  const d = s => (s || '').slice(0, 10);
  const due = l => `Due ${fmtDateTime(l.due_at)} · ${dueStatus(l.due_at).label}`;
  const when = l => d(l.returned_at || l.borrowed_at || l.requested_at);
  const history = [...L].sort((a, b) => when(b).localeCompare(when(a)) || b.id - a.id).slice(0, 6); // newest first
  const hist = l => l.status === 'Returned' ? [`${d(l.borrowed_at)} to ${d(l.returned_at)}`, 'Returned']
    : l.status === 'Released' ? [`Borrowed ${d(l.borrowed_at)}`, l.overdue ? 'Overdue' : 'Not returned']
    : l.status === 'Approved' ? [`Approved ${d(l.approved_at)} · pick it up at the library`, 'Ready for pick-up'] : [`Requested ${d(l.requested_at)}`, l.status];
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
      <Stat icon="clock" tone="amber" label="Pending requests" value={n(pending.length)} sub="Waiting for approval or pick-up" />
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
        {wait ? <None>Loading…</None> : open.length ? open.map(l => <Row key={l.id} left={l.title} sub={due(l)} right={<Badge s={loanBadge(l)} />} />) : <None>No unreturned books. You are cleared.</None>}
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
