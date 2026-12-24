import { myBase } from '../lib/routes.js';
import { useState } from 'react';
import { api, useLoad } from '../api.js';
import { Alert, Badge, Table, Field, Banner, StatCard } from '../ui.jsx';
import { Link } from 'react-router-dom';
import { dueStatus, fmtDate, fmtDateTime, fmtShort } from '../lib/dueDate.js';

export const useAct = reload => { const [m, setM] = useState({}); return [m, async (path, method = 'PATCH', body) => {
  try { const d = await api(path, { method, body }); setM({ ok: d.message }); reload?.(); return d; } catch (e) { setM({ err: e.message }); } }]; };
export const Msg = ({ m }) => <><Alert>{m.err}</Alert><Alert type="o">{m.ok}</Alert></>;

export function Dashboard() {
  const stats = useLoad('/stats'), loans = useLoad('/loans');
  const S = stats.data, L = loans.data || [], n = k => S?.[k] ?? '…';
  const recent = L.filter(l => l.borrowed_at).sort((a, b) => b.borrowed_at.localeCompare(a.borrowed_at)).slice(0, 5);
  const late = L.filter(l => l.status === 'Released' && l.overdue);
  // released loans in each of the last 6 months
  const months = [5, 4, 3, 2, 1, 0].map(back => {
    const now = new Date(), m = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const count = L.filter(l => { if (!l.borrowed_at) return false; const d = new Date(l.borrowed_at); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); }).length;
    return { name: m.toLocaleString('en-US', { month: 'short' }), count };
  });
  const max = Math.max(1, ...months.map(m => m.count));

  return <>
    <Banner title="Dashboard" sub="Library overview for the school librarian" />
    <Alert>{stats.err || loans.err}</Alert>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
      <StatCard label="Total Books" value={n('books')} />
      <StatCard label="Borrowed Books" value={n('borrowed')} />
      <StatCard label="Overdue Books" value={n('overdue')} />
      <StatCard label="Registered Users" value={n('borrowers')} />
      <StatCard label="Pending Requests" value={n('pending')} />
    </div>
    <div className="my-4 flex flex-wrap gap-2">
      <Link to="/admin/accession" className="btn-p">Add Book</Link>
      <Link to="/admin/circulation" className="btn-p">Record Borrowing</Link>
      <Link to="/admin/circulation" className="btn-p">Record Return</Link>
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-5">
      <section className="min-w-0 rounded-2xl bg-surface p-4 shadow-sm xl:col-span-3">
        <h2 className="text-lg font-bold">Recent borrowing transactions</h2>
        <Table loading={!loans.data} head={['Borrower', 'Book title', 'Borrowed', 'Due', 'Status']} empty="No borrowing transactions yet."
          rows={recent.map(l => [l.full_name, l.title, fmtDate(l.borrowed_at.slice(0, 10)), l.due_at ? fmtDate(l.due_at.slice(0, 10)) : '—', <Badge s={l.status === 'Released' && l.overdue ? 'Overdue' : l.status === 'Released' ? 'Borrowed' : l.status} />])} />
      </section>
      <div className="space-y-4 xl:col-span-2">
        <section className="rounded-2xl bg-surface p-4 shadow-sm">
          <h2 className="text-lg font-bold">Books borrowed per month</h2>
          <div className="mt-3 flex h-32 items-end gap-2">{months.map(m =>
            <div key={m.name} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
              <span>{m.count}</span><div className="rounded-t-md bg-accent" style={{ height: `${(m.count / max) * 70}%` }} /><span className="mt-1">{m.name}</span>
            </div>)}</div>
        </section>
        <section className="rounded-2xl bg-surface p-4 shadow-sm">
          <h2 className="text-lg font-bold">Overdue books</h2>
          {!loans.data ? <p className="text-sm">Loading…</p> : late.length ? late.map(l => <p key={l.id} className="mt-2 text-sm">{l.full_name} · {l.title} · {dueStatus(l.due_at).label}</p>) : <p className="mt-2 text-sm">No overdue books.</p>}
        </section>
      </div>
    </div>
  </>;
}
export function Accounts() {
  const { data, reload } = useLoad('/accounts'); const [m, act] = useAct(reload);
  return <><h1 className="mb-3 text-2xl font-bold">Account Management</h1><Msg m={m} />
    <Table loading={!data} head={['User ID', 'Name', 'Role', 'Email', 'Status', 'Actions']} rows={(data || []).map(u => [`U-${u.id}`, u.full_name, u.role, u.email, <Badge s={u.status} />,
      u.status === 'Active' ? <button className="btn-t btn-sm" onClick={() => confirm('Deactivate this account?') && act(`/accounts/${u.id}/status`, 'PATCH', { status: 'Deactivated' })}>Deactivate</button>
        : <button className="btn-s btn-sm" onClick={() => act(`/accounts/${u.id}/status`, 'PATCH', { status: 'Active' })}>{u.status === 'Pending' ? 'Approve' : 'Activate'}</button>])} /></>;
}
export function Accession() {
  const blank = { title: '', author: '', publisher: '', quantity: '', rightful_place: '', collection_type: '', lending_type: 'Loan-out' };
  const [f, setF] = useState(blank); const [m, act] = useAct(); const [res, setRes] = useState(null);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const save = async e => { e.preventDefault(); const d = await act('/books/accession', 'POST', f); if (d) { setRes(d); setF(blank); } };
  return <form onSubmit={save}><h1 className="text-2xl font-bold">Accession Module</h1><p className="mb-3 text-sm text-stone-600">Record newly received books</p>
    <div className="card"><Field label="Title" required value={f.title} onChange={set('title')} />
      <div className="grid gap-x-4 sm:grid-cols-2"><Field label="Author" required value={f.author} onChange={set('author')} /><Field label="Publisher" value={f.publisher} onChange={set('publisher')} />
        <Field label="Quantity received" type="number" min="1" required value={f.quantity} onChange={set('quantity')} /><Field label="Rightful place" value={f.rightful_place} onChange={set('rightful_place')} />
        <label className="mt-3 block text-sm font-semibold">Collection type<i className="text-red-700 dark:text-red-400"> *</i><select className="input mt-1 font-normal" value={f.collection_type} onChange={set('collection_type')}><option value="">Select type</option>{['Textbooks', 'Reference', 'Computer station', 'Research materials'].map(o => <option key={o}>{o}</option>)}</select></label>
        <fieldset className="mt-3 text-sm"><legend className="font-semibold">Lending type</legend>{['Room-use only', 'Loan-out'].map(o => <label key={o} className="mr-4 mt-2 inline-flex items-center gap-1"><input type="radio" checked={f.lending_type === o} onChange={() => setF({ ...f, lending_type: o })} />{o}</label>)}</fieldset></div></div>
    <div className="rounded-xl border-2 border-dashed border-stone-400 p-3"><h3 className="text-sm font-semibold text-stone-600">🔒 Filled in by the system</h3>
      <p className="text-sm">Accession/log numbers are assigned automatically on save{res && <>: <b>{res.first} to {res.last}</b> · Total copies: <b>{res.total_books}</b></>}.</p></div>
    <Msg m={m} />
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn-p">Save accession</button><button type="button" className="btn-t" onClick={() => setF(blank)}>Clear form</button></div></form>;
}
export function Circulation({ mode }) { // 'requests', 'borrowing', or both
  const { data, reload } = useLoad('/loans'); const [m, act] = useAct(reload); const L = data || [];
  const btn = (id, a, label, cls, ask) => <button className={`${cls} btn-sm`} onClick={() => confirm(ask || `${label} request R${id}?`) && act(`/loans/${id}/${a}`)}>{label}</button>;
  const who = l => <span>{l.full_name}<small className="block text-stone-600">{l.user_id} · {l.role === 'faculty' ? 'Faculty' : 'Student'}</small></span>;
  const state = l => l.overdue ? 'Overdue' : dueStatus(l.due_at).dueToday ? 'Due today' : 'Borrowed';
  // when the borrower wants the book (faculty Loan-out), and the due date it will get at Release (same rule as the server)
  const borrowCell = l => l.borrow_on ? <b>{fmtDate(l.borrow_on)}</b> : <span className="text-stone-600">{l.request_type === 'Room-use' ? 'Same day' : 'When released'}</span>;
  const dueCell = l => { const d = l.due_if_released; if (!d) return '—';
    if (d.error) return <small className="font-semibold text-red-800 dark:text-red-300">{d.error}</small>;
    return <span>{fmtDateTime(d.due_at)}<small className="block text-stone-600">{d.end_of_school_year ? 'End of the school year'
      : d.adjusted ? `If released today; moved past ${[...new Set(d.skipped.map(x => x.reason))].join(', ')}` : 'If released today'}</small></span>; };
  return <><h1 className="text-2xl font-bold">{mode === 'requests' ? 'Book Requests' : mode === 'borrowing' ? 'Borrowing and Returning' : 'Book Requests'}</h1>
    <p className="mb-3 text-sm text-stone-600">Approve a request to reserve a copy, then click Release when the borrower picks it up. The due date is set at release. Faculty Loan-out books are due at the end of the school year.</p>
    <Msg m={m} />
    {mode !== 'borrowing' && <>
    <h2 className="mb-2 mt-5 text-lg font-bold">Pending Requests</h2>
    <Table loading={!data} head={['Request ID', 'Book Title', 'Borrower', 'Type', 'Requested', 'Borrow date', 'Due date', 'Action']} empty="No pending requests."
      rows={L.filter(l => l.status === 'Pending').map(l => [`R${l.id}`, l.title, who(l), l.request_type, fmtShort(l.requested_at), borrowCell(l), dueCell(l),
        <span className="flex flex-wrap gap-2">{btn(l.id, 'approve', 'Approve', 'btn-s')}{btn(l.id, 'reject', 'Reject', 'btn-d')}</span>])} />
    </>}
    {mode !== 'requests' && <>
    <h2 className="mb-2 mt-5 text-lg font-bold">Approved: Waiting for Release</h2>
    <Table loading={!data} head={['Request ID', 'Book Title', 'Borrower', 'Type', 'Approved', 'Borrow date', 'Due date', 'Action']} empty="No approved requests waiting for pick-up."
      rows={L.filter(l => l.status === 'Approved').map(l => [`R${l.id}`, l.title, who(l), l.request_type, fmtShort(l.approved_at), borrowCell(l), dueCell(l),
        <span className="flex flex-wrap gap-2">{btn(l.id, 'release', 'Release', 'btn-s', `Release "${l.title}" to ${l.full_name} now? ${l.due_if_released?.end_of_school_year ? 'It is due at the end of the school year.' : 'The due date starts now.'}`)}{btn(l.id, 'cancel', 'Cancel', 'btn-t', `Cancel the reservation for "${l.title}"? The copy goes back to the shelf.`)}</span>])} />
    <h2 className="mb-2 mt-5 text-lg font-bold">Borrowed Books</h2>
    <Table loading={!data} head={['Borrow ID', 'Book Title', 'Borrower', 'Released', 'Due Date', 'Status', 'Action']} empty="No borrowed books."
      rows={L.filter(l => l.status === 'Released').map(l => [`B-${l.id}`, l.title, who(l), fmtShort(l.borrowed_at), fmtDateTime(l.due_at),
        <span><Badge s={state(l)} /><small className="block text-stone-600">{dueStatus(l.due_at).label}</small></span>, btn(l.id, 'return', 'Mark Returned', 'btn-t')])} />
    <h2 className="mb-2 mt-5 text-lg font-bold">Borrowing History</h2>
    <Table loading={!data} head={['Borrower', 'Book Title', 'Requested', 'Released', 'Due', 'Returned', 'Status']}
      rows={L.filter(l => ['Returned', 'Rejected', 'Cancelled'].includes(l.status)).map(l => [who(l), l.title, fmtShort(l.requested_at),
        fmtShort(l.borrowed_at), l.due_at ? fmtDateTime(l.due_at) : '—', fmtShort(l.returned_at), <Badge s={l.status} />])} />
    </>}</>;
}
export function Logs() {
  const { data } = useLoad('/logs');
  return <><h1 className="text-2xl font-bold">Log History</h1><p className="mb-3 text-sm text-stone-600">Who added, edited, updated, or deleted a record, and when</p>
    <Table loading={!data} head={['Staff', 'Action', 'Record', 'Date', 'Time']} rows={(data || []).map(l => [l.admin, l.action, l.record, l.date, l.time])} /></>;
}
