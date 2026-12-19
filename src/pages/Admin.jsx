import { useState } from 'react';
import { api, useLoad } from '../api.js';
import { Alert, Badge, Table, Field } from '../ui.jsx';
import { dueStatus, fmtDate, fmtDateTime, fmtShort } from '../lib/dueDate.js';

export const useAct = reload => { const [m, setM] = useState({}); return [m, async (path, method = 'PATCH', body) => {
  try { const d = await api(path, { method, body }); setM({ ok: d.message }); reload?.(); return d; } catch (e) { setM({ err: e.message }); } }]; };
export const Msg = ({ m }) => <><Alert>{m.err}</Alert><Alert type="o">{m.ok}</Alert></>;

export function Dashboard() {
  const { data } = useLoad('/stats');
  return <><h1 className="text-2xl font-bold">Dashboard</h1><p className="mb-4 text-sm text-stone-600">Overview of the library today.</p>
    <div className="grid gap-3 sm:grid-cols-2">{[['Total Number of Borrowers', data?.borrowers, 'Verified Students & Faculty'], ['Total Number of Borrowed Books', data?.borrowed, 'Calculated from the records']].map(([t, n, s]) =>
      <div key={t} className="rounded-xl bg-brand p-4 text-white"><div>{t}</div><div className="text-4xl font-bold text-accent">{n ?? '…'}</div><small>{s}</small></div>)}</div></>;
}
export function Accounts() {
  const { data, reload } = useLoad('/accounts'); const [m, act] = useAct(reload);
  return <><h1 className="mb-3 text-2xl font-bold">Account Approvals</h1><Msg m={m} />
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
export function Circulation() {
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
  return <><h1 className="text-2xl font-bold">Circulation & Loans</h1>
    <p className="mb-3 text-sm text-stone-600">Approve a request to reserve a copy, then click Release when the borrower picks it up. The due date is set at release. Faculty Loan-out books are due at the end of the school year.</p>
    <Msg m={m} />
    <h2 className="mb-2 mt-5 text-lg font-bold">Pending Requests</h2>
    <Table loading={!data} head={['Request ID', 'Book Title', 'Borrower', 'Type', 'Requested', 'Borrow date', 'Due date', 'Action']} empty="No pending requests."
      rows={L.filter(l => l.status === 'Pending').map(l => [`R${l.id}`, l.title, who(l), l.request_type, fmtShort(l.requested_at), borrowCell(l), dueCell(l),
        <span className="flex flex-wrap gap-2">{btn(l.id, 'approve', 'Approve', 'btn-s')}{btn(l.id, 'reject', 'Reject', 'btn-d')}</span>])} />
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
        fmtShort(l.borrowed_at), l.due_at ? fmtDateTime(l.due_at) : '—', fmtShort(l.returned_at), <Badge s={l.status} />])} /></>;
}
export function Logs() {
  const { data } = useLoad('/logs');
  return <><h1 className="text-2xl font-bold">Log History</h1><p className="mb-3 text-sm text-stone-600">Who added, edited, updated, or deleted a record, and when</p>
    <Table loading={!data} head={['Admin', 'Action', 'Record', 'Date', 'Time']} rows={(data || []).map(l => [l.admin, l.action, l.record, l.date, l.time])} /></>;
}
