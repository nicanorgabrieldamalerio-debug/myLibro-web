import { useState } from 'react';
import { useLoad } from '../api.js';
import { Alert, Table } from '../ui.jsx';

export default function Reports() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data: d, err } = useLoad('/reports?month=' + month);
  const max = Math.max(1, ...(d?.perMonth || []).map(p => p.n));
  const card = (t, v, sub) => <div className="rounded-xl border bg-stone-100 p-3"><small className="text-stone-600">{t}</small><div className="font-bold">{v || '—'}</div><small className="text-stone-600">{sub}</small></div>;
  return <><h1 className="text-2xl font-bold">Reports & Analytics</h1><Alert>{err}</Alert>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">{[['Total Number of Borrowers', d?.borrowers], ['Total Number of Borrowed Books', d?.borrowed]].map(([t, n]) =>
      <div key={t} className="rounded-xl bg-brand p-4 text-white"><div>{t}</div><div className="text-4xl font-bold text-accent">{n ?? '…'}</div><small>Automatically calculated</small></div>)}</div>
    <div className="mb-2 mt-6 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Monthly Statistics</h2>
      <label className="text-sm">Month <input type="month" className="input ml-1 w-auto" value={month} onChange={e => e.target.value && setMonth(e.target.value)} /></label></div>
    <div className="grid gap-3 sm:grid-cols-2">{card('Top Borrower', d?.topBorrower?.name, d?.topBorrower ? `${d.topBorrower.n} books this month` : 'No data this month')}{card('Top User', d?.topUser?.name, d?.topUser ? `${d.topUser.n} requests this month` : 'No data this month')}
      {card('Most Borrowed Books', d?.mostBorrowed, 'This month')}{card('Most Visited Area', d?.area?.name, 'Shelf/section of books borrowed this month')}</div>
    <h2 className="mb-2 mt-6 text-lg font-bold">Books borrowed per month</h2>
    <div className="card"><div className="flex h-40 items-end gap-3 border-b-2 pt-6" role="img" aria-label={'Bar chart: ' + (d?.perMonth || []).map(p => `${p.label} ${p.n}`).join(', ')}>
      {(d?.perMonth || []).map((p, i, a) => <div key={p.month} className={`relative min-w-5 flex-1 rounded-t ${i === a.length - 1 ? 'bg-accent' : 'bg-brand dark:bg-brand-ink'}`} style={{ height: `${Math.max(p.n ? 4 : 1, (p.n / max) * 100)}%` }}><b className="absolute -top-5 w-full text-center text-xs">{p.n}</b></div>)}</div>
      <div className="mt-1 flex gap-3">{(d?.perMonth || []).map(p => <span key={p.month} className="flex-1 text-center text-xs text-stone-600">{p.label}</span>)}</div></div>
    <h2 className="mb-2 mt-6 text-lg font-bold">Book Level Usage</h2>
    <Table loading={!d} head={['Book Title', 'Times Borrowed This Month']} empty="No borrowing this month." rows={(d?.usage || []).map(u => [u.title, u.times])} />
    <h2 className="mb-2 mt-6 text-lg font-bold">Borrowed Books per Faculty</h2>
    <Table loading={!d} head={['Faculty', 'Borrowed Books', 'Total']} empty="No faculty borrowing this month." rows={(d?.perFaculty || []).map(f => [`${f.faculty} (${f.uid})`, f.books, f.total])} /></>;
}
