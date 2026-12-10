import { useState, useEffect } from 'react';
import { apiBlob, useLoad } from '../api.js';
import { Alert, Table } from '../ui.jsx';
import { useAct, Msg } from './Admin.jsx';

function Viewer({ book, onClose }) {
  const [url, setUrl] = useState(''), [page, setPage] = useState(1), [err, setErr] = useState('');
  useEffect(() => { let u; setUrl(''); setPage(1); setErr(''); apiBlob(`/ebooks/${book.id}/file`).then(b => { u = URL.createObjectURL(b); setUrl(u); }).catch(e => setErr(e.message)); return () => u && URL.revokeObjectURL(u); }, [book.id]);
  return <div className="rounded-xl border bg-stone-200 p-3">
    <div className="mb-2 flex items-center justify-between"><b>Viewing: {book.title}</b><button className="btn-t btn-sm" onClick={onClose}>Close</button></div>
    <Alert>{err}</Alert>
    {url ? <iframe key={page} title={book.title} src={`${url}#page=${page}&toolbar=0&navpanes=0`} className="h-[520px] w-full rounded bg-white" /> : !err && <div className="grid h-40 place-items-center text-stone-600">Loading…</div>}
    <div className="mt-2 flex items-center justify-center gap-3"><button className="btn-t btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button><span className="text-sm">Page {page}</span><button className="btn-t btn-sm" onClick={() => setPage(page + 1)}>Next →</button></div>
    <p className="mt-2 text-center text-sm text-stone-600">View only. This viewer has no download button.</p></div>;
}

export default function EBooks() {
  const { data, reload } = useLoad('/ebooks'); const [m, act] = useAct(reload);
  const [f, setF] = useState({ title: '', author: '' }), [file, setFile] = useState(null), [edit, setEdit] = useState(null), [view, setView] = useState(null), [key, setKey] = useState(0);
  const reset = () => { setF({ title: '', author: '' }); setFile(null); setEdit(null); setKey(k => k + 1); };
  async function save(e) {
    e.preventDefault();
    const fd = new FormData(); fd.append('title', f.title); fd.append('author', f.author); if (file) fd.append('file', file);
    if (await act(edit ? `/ebooks/${edit.id}` : '/ebooks', edit ? 'PUT' : 'POST', fd)) reset();
  }
  return <><h1 className="text-2xl font-bold">e-Book Management</h1><p className="mb-3 text-sm text-stone-600">{edit ? `Update e-Book: ${edit.title}` : 'Add or update e-Book'}</p>
    <form onSubmit={save} className="card">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Title <i className="text-red-700 dark:text-red-400">*</i><input className="input mt-1 font-normal" required placeholder="e-Book title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Author <i className="text-red-700 dark:text-red-400">*</i><input className="input mt-1 font-normal" required placeholder="Author name" value={f.author} onChange={e => setF({ ...f, author: e.target.value })} /></label></div>
      <label className="mt-3 block text-sm font-semibold">File (PDF, max 25 MB){!edit && <i className="text-red-700 dark:text-red-400"> *</i>}<input key={key} type="file" accept="application/pdf" required={!edit} className="input mt-1 py-2 font-normal" onChange={e => setFile(e.target.files[0] || null)} /></label>
      {edit && <small className="text-stone-600">Leave the file empty to keep the current PDF.</small>}
      <Msg m={m} /><div className="mt-3 flex gap-2"><button className="btn-p">Save e-book</button><button type="button" className="btn-t" onClick={reset}>Cancel</button></div></form>
    <h2 className="mb-2 text-lg font-bold">Digital Collection</h2>
    <Table loading={!data} head={['Title', 'Author', 'Actions']} empty="No e-books yet. Upload a PDF above." rows={(data || []).map(b => [b.title, b.author,
      <span className="flex flex-wrap gap-2"><button className="btn-t btn-sm" onClick={() => setView(b)}>View</button>
        <button className="btn-t btn-sm" onClick={() => { setEdit(b); setF({ title: b.title, author: b.author }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Update</button>
        <button className="btn-d btn-sm" onClick={() => confirm(`Remove "${b.title}"?`) && act(`/ebooks/${b.id}`, 'DELETE').then(() => view?.id === b.id && setView(null))}>Remove</button></span>])} />
    <h2 className="mb-2 mt-6 text-lg font-bold">e-Book Viewer</h2>
    {view ? <Viewer book={view} onClose={() => setView(null)} /> : <div className="card text-center text-stone-500">Select “View” on a title to read it here.</div>}</>;
}
