// E-Book page for Students and Faculty (/app/ebooks and /app/ebooks/:id):
// available e-books + reader, reading history, pending requests, and borrowed/unreturned books.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, useLoad } from '../api.js';
import { Alert, Badge } from '../ui.jsx';
import { dueStatus, fmtDate, fmtDateTime, fmtShort } from '../lib/dueDate.js';
import Icon from '../icons.jsx';

const PdfReader = lazy(() => import('../PdfReader.jsx'));
const UNRETURNED_AFTER_DAYS = 7; // past due by more than this = "Unreturned"

const Box = ({ title, icon, action, children, className = '' }) => (
  <section className={`overflow-hidden rounded-xl border border-stone-200 bg-surface ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
      <h2 className="flex items-center gap-2 font-bold"><Icon name={icon} size={18} className="text-brand-ink" />{title}</h2>{action}
    </div>
    {children}
  </section>);
const Empty = ({ children }) => <p className="px-4 py-6 text-center text-sm text-stone-500">{children}</p>;
const Cover = ({ title }) => (
  <span aria-hidden className="relative flex h-[68px] w-[52px] shrink-0 flex-col justify-end overflow-hidden rounded bg-[#163f3a] p-1.5 shadow-sm">
    <span className="absolute left-1.5 top-2 h-0.5 w-5 rounded bg-accent" />
    <span className="line-clamp-3 text-[8px] font-bold leading-tight text-white">{title}</span>
  </span>);

/* ---------- reader (right of the list) ---------- */
function Reader({ id, user, onSaved }) {
  const [book, setBook] = useState(null), [err, setErr] = useState(''), [saved, setSaved] = useState(null);
  useEffect(() => { // record "opened" (reading history) and get the page to continue from
    let alive = true; setBook(null); setErr(''); setSaved(null);
    api(`/ebooks/${id}/open`, { method: 'POST' }).then(b => { if (alive) { setBook(b); setSaved(b.progress); onSaved(); } }).catch(e => alive && setErr(e.message));
    return () => { alive = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const onPage = useCallback((page, total) => {
    api(`/ebooks/${id}/progress`, { method: 'PATCH', body: { page, total } }).then(d => { setSaved(d.progress); onSaved(); }).catch(() => {});
  }, [id, onSaved]);
  if (err) return <div className="p-4"><Alert>{err}</Alert><Link to="/app/ebooks" className="font-semibold text-brand-ink underline">Back to the e-book list</Link></div>;
  if (!book) return <Empty>Opening e-book…</Empty>;
  return <div className="p-3 sm:p-4">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><h2 className="text-xl font-bold leading-tight">{book.title}</h2>
        <p className="text-sm text-stone-600">{book.author}{saved && <> · <span aria-live="polite">Saved at page {saved.last_page}{saved.total_pages ? ` of ${saved.total_pages}` : ''} · {saved.status}</span></>}</p></div>
      <Link to="/app/ebooks" className="btn-t btn-sm gap-1"><Icon name="x" size={16} />Close</Link>
    </div>
    <Suspense fallback={<Empty>Loading reader…</Empty>}>
      <PdfReader key={book.id} ebook={book} startPage={book.progress?.last_page || 1} watermark={`MSU at Naawan-IDS · ${user.full_name} · ${user.school_id}`} onPage={onPage} />
    </Suspense>
    <p className="mt-3 flex items-start gap-2 text-xs text-stone-600"><Icon name="lock" size={14} className="mt-0.5 shrink-0" />
      For MSU at Naawan-IDS students and faculty only. Read online: downloading, printing and copying are turned off. A browser cannot block screenshots, so please respect the license.</p>
  </div>;
}

/* ---------- borrowed and unreturned books, grouped by status ---------- */
const TABS = ['Pending', 'Approved', 'Borrowed', 'Overdue', 'Unreturned', 'Returned'];
const NOTE = {
  Pending: 'Requests waiting for the librarian\'s approval.',
  Approved: 'Approved and reserved for you. Pick the book up at the library.',
  Borrowed: 'Released to you and not yet due.',
  Overdue: `Past the due date (up to ${UNRETURNED_AFTER_DAYS} days). Please return it as soon as possible.`,
  Unreturned: `Still not returned more than ${UNRETURNED_AFTER_DAYS} days after the due date.`,
  Returned: 'Books you have returned.',
};
const groupOf = l => l.status === 'Released'
  ? (!l.overdue ? 'Borrowed' : Date.now() - Date.parse(l.due_at) > UNRETURNED_AFTER_DAYS * 864e5 ? 'Unreturned' : 'Overdue')
  : TABS.includes(l.status) ? l.status : null;

function LoanRow({ l, g }) {
  const [open, setOpen] = useState(false);
  const sub = l.due_at ? `Due ${fmtDateTime(l.due_at)}` : l.status === 'Approved' ? `Approved ${fmtShort(l.approved_at)}` : `Requested ${fmtShort(l.requested_at)}`;
  const facts = [['Request type', l.request_type], ...(l.borrow_on ? [['Borrow date', fmtDate(l.borrow_on)]] : []), ['Requested', fmtShort(l.requested_at)], ['Approved', fmtShort(l.approved_at)], ['Released', fmtShort(l.borrowed_at)],
    ['Due', l.due_at ? fmtDateTime(l.due_at) : l.due_expected ? `${fmtDateTime(l.due_expected)} (when released)` : '—'], ['Returned', fmtShort(l.returned_at)],
    ...(l.status === 'Released' ? [['Time left', dueStatus(l.due_at).label]] : [])];
  return <li className="border-t border-stone-100 first:border-0">
    <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:outline-none">
      <span className="min-w-0"><span className="block truncate font-semibold">{l.title}</span><span className="block text-xs text-stone-600">{sub} · tap for details</span></span>
      <span className="flex shrink-0 items-center gap-2"><Badge s={g} /><Icon name="chevronDown" size={18} className={`text-stone-500 transition-transform ${open ? 'rotate-180' : ''}`} /></span>
    </button>
    {open && <dl className="grid gap-x-6 gap-y-1 px-4 pb-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
      {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-2 border-b border-stone-100 py-1"><dt className="text-stone-600">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
    </dl>}
  </li>;
}

function BorrowedBooks({ loans }) {
  const L = loans.data || [], count = Object.fromEntries(TABS.map(t => [t, L.filter(l => groupOf(l) === t).length]));
  const urgent = ['Unreturned', 'Overdue', 'Borrowed', 'Approved', 'Pending', 'Returned'].find(t => count[t]) || 'Borrowed';
  const [tab, setTab] = useState(null), cur = tab || urgent, rows = L.filter(l => groupOf(l) === cur);
  return <Box title="Borrowed and unreturned books" icon="bookOpen" className="mt-4"
    action={<Link to="/app/mine" className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-brand-ink hover:underline"><span className="hidden sm:inline">Clearance and History</span><span className="sm:hidden">View all</span><Icon name="chevronRight" size={16} /></Link>}>
    <div className="px-4 pt-3">
      <div role="tablist" aria-label="Loan status" className="flex flex-wrap gap-2">
        {TABS.map(t => <button key={t} role="tab" type="button" aria-selected={cur === t} onClick={() => setTab(t)}
          className={`rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold ${cur === t ? 'border-brand bg-brand text-white' : 'border-stone-300 bg-surface hover:border-stone-500'}`}>
          {t} <span className={cur === t ? 'text-white/80' : 'text-stone-500'}>({loans.data ? count[t] : '…'})</span></button>)}
      </div>
      <p className="mb-1 mt-3 text-sm text-stone-600">{NOTE[cur]}</p>
    </div>
    {!loans.data ? <Empty>Loading…</Empty> : rows.length
      ? <ul className="border-t border-stone-100">{rows.map(l => <LoanRow key={l.id} l={l} g={cur} />)}</ul>
      : <Empty>No {cur.toLowerCase()} books.</Empty>}
  </Box>;
}

/* ---------- the page ---------- */
export function EBookPage({ user }) {
  const { id } = useParams();
  const lib = useLoad('/ebooks/library'), hist = useLoad('/ebooks/history/mine'), loans = useLoad('/loans/mine');
  const [q, setQ] = useState(''), readerRef = useRef(null);
  const all = lib.data || [], s = q.trim().toLowerCase();
  const list = all.filter(b => !s || b.title.toLowerCase().includes(s) || b.author.toLowerCase().includes(s));
  const refresh = useCallback(() => { lib.reload(); hist.reload(); }, [lib.reload, hist.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // on phones the reader is below the list: bring it into view when a book is picked
    if (id && window.innerWidth < 1024) readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [id]);
  const pending = (loans.data || []).filter(l => l.status === 'Pending');

  return <>
    <h1 className="text-2xl font-bold">E-Book</h1>
    <p className="mb-4 text-sm text-stone-600">Search the digital collection and read inside myLibro.</p>
    <Alert>{lib.err || hist.err || loans.err}</Alert>

    <div className="grid items-start gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <Box title="Available e-books" icon="tablet" action={<span className="text-sm text-stone-600">{lib.data ? `${list.length} of ${all.length}` : '…'}</span>}>
        <div className="p-3">
          <label className="relative block"><span className="sr-only">Search e-books by title or author</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
            <input className="input pl-10" type="search" placeholder="Search title or author" value={q} onChange={e => setQ(e.target.value)} /></label>
        </div>
        <ul className="space-y-2 px-3 pb-3 lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto">
          {!lib.data ? <li><Empty>Loading e-books…</Empty></li>
            : !list.length ? <li><Empty>{s ? `No e-books match “${q}”.` : 'No e-books yet.'}</Empty></li>
            : list.map(b => { const on = String(b.id) === id, p = b.progress;
              return <li key={b.id}><Link to={`/app/ebooks/${b.id}`} aria-current={on ? 'true' : undefined}
                className={`flex gap-3 rounded-xl border-2 p-3 ${on ? 'border-brand bg-amber-50 dark:border-accent dark:bg-amber-950/30' : 'border-stone-200 hover:border-stone-400'}`}>
                <Cover title={b.title} />
                <span className="min-w-0 py-0.5"><span className="block font-bold leading-snug">{b.title}</span><span className="block text-sm text-stone-600">{b.author}</span>
                  {p && <span className="mt-1 block text-xs text-stone-600">{p.status === 'Completed' ? '✓ Completed' : `Reading · page ${p.last_page}${p.total_pages ? ` of ${p.total_pages}` : ''}`}</span>}</span>
              </Link></li>; })}
        </ul>
      </Box>
      <div ref={readerRef} className="scroll-mt-20">
        <Box title="Reader" icon="bookOpen">
          {id ? <Reader id={id} user={user} onSaved={refresh} />
            : <div className="grid min-h-[160px] place-items-center p-6 text-center lg:min-h-[320px]">
              <div><span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-stone-100 text-brand-ink"><Icon name="bookOpen" size={26} /></span>
                <p className="font-semibold">Select an e-book to start reading</p>
                <p className="mt-1 text-sm text-stone-600">Choose a title from Available e-books. Your last page is saved, so you can continue later.</p></div>
            </div>}
        </Box>
      </div>
    </div>

    <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      <Box title="Reading history" icon="history">
        {!hist.data ? <Empty>Loading…</Empty> : !hist.data.length ? <Empty>You haven't opened any e-books yet.</Empty>
          : <ul>{hist.data.map(h => {
            const body = <><span className="min-w-0"><span className="block truncate font-semibold">{h.title}{!h.available && <small className="font-normal text-stone-500"> (no longer available)</small>}</span>
              <span className="block text-xs text-stone-600">{h.author} · Page {h.last_page}{h.total_pages ? ` of ${h.total_pages}` : ''} · Last read {fmtShort(h.last_opened_at)}</span></span>
              <span className="shrink-0"><Badge s={h.status} /></span></>;
            return <li key={h.ebook_id} className="border-t border-stone-100 first:border-0">{h.available
              ? <Link to={`/app/ebooks/${h.ebook_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50">{body}</Link>
              : <div className="flex items-center justify-between gap-3 px-4 py-3">{body}</div>}</li>; })}</ul>}
      </Box>
      <Box title="Pending requests" icon="clock">
        {!loans.data ? <Empty>Loading…</Empty> : !pending.length ? <Empty>No pending borrowing requests.</Empty>
          : <ul>{pending.map(l => <li key={l.id} className="flex items-center justify-between gap-3 border-t border-stone-100 px-4 py-3 first:border-0">
            <span className="min-w-0"><span className="block truncate font-semibold">{l.title}</span><span className="block text-xs text-stone-600">{l.request_type} · {l.borrow_on ? `Borrow on ${fmtDate(l.borrow_on)}` : `Requested ${fmtShort(l.requested_at)}`}</span></span>
            <Badge s="Pending" /></li>)}</ul>}
      </Box>
    </div>

    <BorrowedBooks loans={loans} />
  </>;
}
