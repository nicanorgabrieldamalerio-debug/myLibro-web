// E-Book Management. Head Librarian: full control. Librarian: view, search, details and eligibility only.
import { useState, lazy, Suspense } from 'react';
import { useLoad } from '../api.js';
import { Table } from '../ui.jsx';
import { useAct, Msg } from './Admin.jsx';
import { EBOOK_CATEGORIES } from '../lib/categories.js';

const PdfReader = lazy(() => import('../PdfReader.jsx'));
const WHO = { all: 'Students and faculty', student: 'Students only', faculty: 'Faculty only' };
const BLANK = { title: '', author: '', description: '', category: 'Textbooks', access: 'all' };

export default function EBooks() {
  const { data, reload } = useLoad('/ebooks'); const [m, act] = useAct(reload);
  const [f, setF] = useState({ title: '', author: '', category: 'Textbooks' }), [file, setFile] = useState(null), [edit, setEdit] = useState(null), [view, setView] = useState(null), [key, setKey] = useState(0);
  const reset = () => { setF({ title: '', author: '', category: 'Textbooks' }); setFile(null); setEdit(null); setKey(k => k + 1); };
  async function save(e) {
    e.preventDefault();
    const fd = new FormData(); fd.append('title', f.title); fd.append('author', f.author); fd.append('category', f.category); if (file) fd.append('file', file);
    if (await act(edit ? `/ebooks/${edit.id}` : '/ebooks', edit ? 'PUT' : 'POST', fd)) reset();
  }
  return <><h1 className="text-2xl font-bold">E-Book Management</h1><p className="mb-3 text-sm text-stone-600">{edit ? `Update E-Book: ${edit.title}` : 'Add or update E-Book'}</p>
    <form onSubmit={save} className="card">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Title <i className="text-red-700 dark:text-red-400">*</i><input className="input mt-1 font-normal" required placeholder="E-Book title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Author <i className="text-red-700 dark:text-red-400">*</i><input className="input mt-1 font-normal" required placeholder="Author name" value={f.author} onChange={e => setF({ ...f, author: e.target.value })} /></label></div>
      <label className="mt-3 block text-sm font-semibold">Category<select className="input mt-1 font-normal" value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{EBOOK_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label className="mt-3 block text-sm font-semibold">File (PDF, max 25 MB){!edit && <i className="text-red-700 dark:text-red-400"> *</i>}<input key={key} type="file" accept="application/pdf" required={!edit} className="input mt-1 py-2 font-normal" onChange={e => setFile(e.target.files[0] || null)} /></label>
      {edit && <small className="text-stone-600">Leave the file empty to keep the current PDF.</small>}
      <Msg m={m} /><div className="mt-3 flex gap-2"><button className="btn-p">Save E-Book</button><button type="button" className="btn-t" onClick={reset}>Cancel</button></div></form>
    <h2 className="mb-2 text-lg font-bold">Digital Collection</h2>
    <Table loading={!data} head={['Title', 'Author', 'Category', 'Actions']} empty="No e-books yet. Upload a PDF above." rows={(data || []).map(b => [b.title, b.author, b.category,
      <span className="flex flex-wrap gap-2"><button className="btn-t btn-sm" onClick={() => setView(b)}>View</button>
        <button className="btn-t btn-sm" onClick={() => { setEdit(b); setF({ title: b.title, author: b.author, category: b.category }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Update</button>
        <button className="btn-d btn-sm" onClick={() => confirm(`Remove "${b.title}"?`) && act(`/ebooks/${b.id}`, 'DELETE').then(() => view?.id === b.id && setView(null))}>Remove</button></span>])} />
    <h2 className="mb-2 mt-6 text-lg font-bold">E-Book Viewer</h2>
    {view ? <Viewer book={view} onClose={() => setView(null)} /> : <div className="card text-center text-stone-500">Select “View” on a title to read it here.</div>}</>;
}
