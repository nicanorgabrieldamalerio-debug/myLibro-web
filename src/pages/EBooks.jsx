// E-Book Management. Head Librarian: full control. Librarian: view, search, details and eligibility only.
import { useState, lazy, Suspense } from 'react';
import { useLoad } from '../api.js';
import { Table } from '../ui.jsx';
import { useAct, Msg } from './Admin.jsx';

const PdfReader = lazy(() => import('../PdfReader.jsx'));
const WHO = { all: 'Students and faculty', student: 'Students only', faculty: 'Faculty only' };
const BLANK = { title: '', author: '', description: '', category: 'Textbooks', access: 'all' };

export default function EBooks({ head }) {
  const books = useLoad('/ebooks'), cats = useLoad('/ebooks/categories');
  const [m, act] = useAct(() => { books.reload(); cats.reload(); });
  const [f, setF] = useState(BLANK), [file, setFile] = useState(null), [edit, setEdit] = useState(null), [key, setKey] = useState(0);
  const [view, setView] = useState(null), [q, setQ] = useState(''), [cat, setCat] = useState(''), [name, setName] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const reset = () => { setF(BLANK); setFile(null); setEdit(null); setKey(k => k + 1); };
  async function save(e) {
    e.preventDefault();
    const fd = new FormData(); Object.keys(BLANK).forEach(k => fd.append(k, f[k])); if (file) fd.append('file', file);
    if (await act(edit ? `/ebooks/${edit.id}` : '/ebooks', edit ? 'PUT' : 'POST', fd)) reset();
  }
  const list = (books.data || []).filter(b => (!cat || b.category === cat) && `${b.title} ${b.author} ${b.description}`.toLowerCase().includes(q.toLowerCase()));
  const label = 'block text-sm font-semibold';
  return <><h1 className="mb-3 text-2xl font-bold">E-Book Management</h1>
    {head && <form onSubmit={save} className="card grid gap-3 sm:grid-cols-2">
      <h2 className="text-lg font-bold sm:col-span-2">{edit ? `Edit E-Book: ${edit.title}` : 'Add E-Book'}</h2>
      <label className={label}>Title<input className="input mt-1" required value={f.title} onChange={set('title')} /></label>
      <label className={label}>Author<input className="input mt-1" required value={f.author} onChange={set('author')} /></label>
      <label className={`${label} sm:col-span-2`}>Description<textarea className="input mt-1 py-2" rows={2} value={f.description} onChange={set('description')} /></label>
      <label className={label}>Category<select className="input mt-1" value={f.category} onChange={set('category')}>{(cats.data || []).map(c => <option key={c}>{c}</option>)}</select></label>
      <label className={label}>Who can access<select className="input mt-1" value={f.access} onChange={set('access')}>{Object.entries(WHO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label className={`${label} sm:col-span-2`}>File (PDF, max 25 MB){edit && ', leave empty to keep the current one'}<input key={key} type="file" accept="application/pdf" required={!edit} className="input mt-1 py-2" onChange={e => setFile(e.target.files[0] || null)} /></label>
      <button className="btn-p">Save E-Book</button><button type="button" className="btn-t" onClick={reset}>Cancel</button></form>}
    <Msg m={m} />
    <h2 className="mb-2 text-lg font-bold">E-Book Catalog</h2>
    <div className="mb-3 grid gap-2 sm:grid-cols-3">
      <input className="input sm:col-span-2" type="search" aria-label="Search e-books" placeholder="Search title, author or description" value={q} onChange={e => setQ(e.target.value)} />
      <select className="input" aria-label="Filter by category" value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{(cats.data || []).map(c => <option key={c}>{c}</option>)}</select></div>
    <Table loading={!books.data} head={['Title', 'Author', 'Category', 'Eligible users', 'Actions']} empty="No e-books match." rows={list.map(b => [b.title, b.author, b.category, WHO[b.access],
      <span className="flex flex-wrap gap-2"><button className="btn-t btn-sm" onClick={() => setView(b)}>Details</button>
        {head && <><button className="btn-t btn-sm" onClick={() => { setEdit(b); setF({ ...BLANK, ...b }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>
          <button className="btn-d btn-sm" onClick={() => confirm(`Delete "${b.title}"?`) && act(`/ebooks/${b.id}`, 'DELETE').then(() => view?.id === b.id && setView(null))}>Delete</button></>}</span>])} />
    {view && <div className="card mt-4">
      <div className="mb-2 flex justify-between gap-2"><b>{view.title}</b><button className="btn-t btn-sm" onClick={() => setView(null)}>Close</button></div>
      <p className="mb-2 text-sm">{view.author} · {view.category}<br />{view.description || 'No description yet.'}<br />Availability: Available online. Eligible: {WHO[view.access]}.</p>
      <Suspense fallback={<p>Loading reader…</p>}><PdfReader key={view.id} ebook={view} watermark="MSU at Naawan-IDS · Library staff preview" height="min(60vh, 600px)" /></Suspense></div>}
    {head && <>
      <h2 className="mb-2 mt-6 text-lg font-bold">E-Book Categories</h2>
      <form className="card" onSubmit={async e => { e.preventDefault(); if (await act('/ebooks/categories', 'POST', { name })) setName(''); }}>
        <div className="mb-3 flex flex-wrap gap-2">{(cats.data || []).map(c => <button type="button" key={c} className="btn-t btn-sm" aria-label={`Remove ${c}`} onClick={() => confirm(`Remove category "${c}"?`) && act(`/ebooks/categories/${encodeURIComponent(c)}`, 'DELETE')}>{c} ✕</button>)}</div>
        <div className="flex gap-2"><input className="input" required aria-label="New category" placeholder="New category" value={name} onChange={e => setName(e.target.value)} /><button className="btn-p">Add</button></div></form>
      <Activity /></>}
  </>;
}
function Activity() {
  const { data } = useLoad('/ebooks/activity');
  return <><h2 className="mb-2 mt-6 text-lg font-bold">E-Book Activity</h2>
    <Table loading={!data} head={['Reader', 'E-Book', 'Times opened', 'Last page', 'Last opened']} empty="No reading activity yet." rows={(data || []).map(r => [r.name, r.title, r.opens, r.page, r.last])} /></>;
}
