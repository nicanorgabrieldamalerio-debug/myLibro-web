import { useState, useEffect } from 'react';
import { api, useLoad } from '../api.js';
import { Alert, Badge, Table } from '../ui.jsx';
import { useAct } from './Admin.jsx';

export default function Disposal() {
  const { data, reload } = useLoad('/disposals'); const [m, act] = useAct(reload);
  const [q, setQ] = useState(''), [hits, setHits] = useState([]), [book, setBook] = useState(null), [reason, setReason] = useState(''), [other, setOther] = useState(''), [err, setErr] = useState('');
  useEffect(() => { if (!q.trim() || book) return setHits([]); const t = setTimeout(() => api('/accessions/search?q=' + encodeURIComponent(q)).then(setHits).catch(() => {}), 250); return () => clearTimeout(t); }, [q, book]);
  const clear = () => { setQ(''); setBook(null); setReason(''); setOther(''); setErr(''); };
  async function save() {
    setErr('');
    if (!book) return setErr('Select a book first.');
    if (!reason) return setErr('No reason selected.');
    if (!confirm(`Dispose book ${book.accession_no} (${book.title})? This marks it as Disposed.`)) return;
    if (await act('/disposals', 'POST', { accession_no: book.accession_no, reason, other_reason: other })) clear();
  }
  return <><h1 className="text-2xl font-bold">Disposal Records</h1><p className="mb-3 text-sm text-stone-600">Record disposal reason</p>
    <div className="card">
      <label className="block text-sm font-semibold" htmlFor="bk">Book <i className="text-red-700 dark:text-red-400">*</i></label>
      <input id="bk" className="input mt-1" type="search" placeholder="Search by accession/log number or title" value={book ? `${book.accession_no} · ${book.title}` : q} onChange={e => { setBook(null); setQ(e.target.value); }} />
      {hits.length > 0 && <ul className="mt-1 max-h-48 overflow-auto rounded-lg border">{hits.map(h => <li key={h.accession_no}><button type="button" className="flex w-full justify-between px-3 py-2 text-left hover:bg-amber-50 dark:hover:bg-amber-950/40" onClick={() => { setBook(h); setHits([]); }}><span>{h.accession_no} · {h.title}</span><Badge s={h.status} /></button></li>)}</ul>}
      <fieldset className="mt-4"><legend className="text-sm font-semibold">Reason <i className="text-red-700 dark:text-red-400">*</i></legend>
        {['Damaged', 'Lost', 'Outdated', 'Other'].map(r => <label key={r} className="mr-5 mt-1 inline-flex items-center gap-1.5"><input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />{r}</label>)}</fieldset>
      <label className="mt-3 block text-sm font-semibold">Other reason (if Other is selected)<input className="input mt-1 font-normal disabled:bg-stone-100" disabled={reason !== 'Other'} placeholder="Reason based on the disposal policy" value={other} onChange={e => setOther(e.target.value)} /></label>
      <Alert>{err || m.err}</Alert><Alert type="o">{m.ok}</Alert>
      <div className="mt-4 flex gap-2"><button className="btn-d" onClick={save}>Save reason</button><button className="btn-t" onClick={clear}>Cancel</button></div>
      <p className="mt-2 text-sm text-stone-600">The disposal letter is submitted outside the system.</p></div>
    <h2 className="mb-2 text-lg font-bold">Disposed Books</h2>
    <Table loading={!data} head={['Accession/Log No.', 'Book Title', 'Reason', 'Status']} empty="No disposed books yet." rows={(data || []).map(d => [d.accession_no, d.title, d.reason, <Badge s="Disposed" />])} /></>;
}
