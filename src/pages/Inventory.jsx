import { useState } from 'react';
import { api } from '../api.js';
import { Alert, Badge, Table } from '../ui.jsx';

export default function Inventory() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [num, setNum] = useState(''), [nums, setNums] = useState([]), [m, setM] = useState({}), [res, setRes] = useState(null), [saved, setSaved] = useState(null), [busy, setBusy] = useState(false);
  async function add() {
    const n = num.trim();
    if (!/^\d+$/.test(n)) return setM({ err: 'Unknown accession/log number.' });
    if (nums.includes(n)) return setM({ err: 'This number is already in the list.' });
    try { await api('/inventory/check', { method: 'POST', body: { number: n } }); setNums([...nums, n]); setNum(''); setSaved(null); setRes(null); setM({}); }
    catch (e) { setM({ err: e.message }); }
  }
  async function save() {
    try { const d = await api('/inventory/count', { method: 'POST', body: { count_date: date, numbers: nums } }); setSaved(d.id); setM({ ok: d.message }); return d.id; }
    catch (e) { setM({ err: e.message }); }
  }
  async function reconcile() {
    setBusy(true);
    try { const id = saved || await save(); if (id) setRes(await api('/inventory/reconcile/' + id)); } finally { setBusy(false); }
  }
  const stat = (t, n, s, warn) => <div className={`rounded-xl border border-t-4 bg-surface p-4 ${warn ? 'border-t-accent' : 'border-t-brand'}`}><div className="text-sm">{warn && '⚠ '}{t}</div><div className="text-3xl font-bold text-brand-ink">{n.toLocaleString()}</div><small className="text-stone-600">{s}</small></div>;
  return <><h1 className="text-2xl font-bold">Inventory Records</h1><p className="mb-3 text-sm text-stone-600">Physical count entry</p>
    <div className="card">
            <label className="flex flex-col items-start gap-2 text-sm font-semibold">Date of count<input type="date" className="input max-w-[220px] font-normal" value={date} onChange={e => setDate(e.target.value)} /></label>
      <label className="mt-3 block text-sm font-semibold" htmlFor="n">Accession/log number</label>
      <div className="mt-1 flex gap-2"><input id="n" className="input" inputMode="numeric" placeholder="Type an accession/log number" value={num} onChange={e => setNum(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" className="btn-s shrink-0" onClick={add}>Add number</button></div>
      <Alert>{m.err}</Alert><Alert type="o">{m.ok}</Alert>
      <p className="mt-3 text-sm text-stone-600">Numbers entered ({nums.length})</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{nums.map(n => <button key={n} className="rounded border border-blue-800 bg-blue-50 px-2 py-0.5 text-sm text-blue-900 dark:border-blue-500 dark:bg-blue-950 dark:text-blue-200" title="Remove" onClick={() => { setNums(nums.filter(x => x !== n)); setSaved(null); }}>{n} ✕</button>)}</div>
      <div className="mt-4 flex gap-2"><button className="btn-p" disabled={!nums.length} onClick={save}>Save count</button><button className="btn-t" disabled={!nums.length || busy} onClick={reconcile}>{busy ? 'Reconciling…' : 'Reconcile count'}</button></div>
    </div>
    {res ? <><h2 className="mb-2 text-lg font-bold">Reconciliation Result</h2>
      <div className="grid gap-3 sm:grid-cols-3">{stat('Recorded Books', res.recorded, 'In the book records')}{stat('Found in Count', res.found, 'Entered in the count')}{stat('Missing Items', res.missing, 'Recorded, not found', true)}</div>
      <h2 className="mb-2 mt-5 text-lg font-bold">List of Missing Items</h2>
      <Table head={['Accession/Log No.', 'Book Title', 'Collection Type', 'Discrepancy']} empty="No missing items. Everything recorded was found." rows={res.items.map(i => [i.accession_no, i.title, i.collection_type, <span className="flex items-center gap-2"><Badge s="Missing" /> Not found in count</span>])} /></>
      : <div className="card text-center text-stone-500">Press “Reconcile count” to compare the count with the book records.</div>}</>;
}
