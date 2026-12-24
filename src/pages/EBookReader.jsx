import { myBase } from '../lib/routes.js';
// E-Book page for Students and Faculty (/app/ebooks and /app/ebooks/:id):
// search, categories, continue reading, book cards, reader, My Shelf and reading history.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, useLoad } from '../api.js';
import { Alert, Badge, Banner } from '../ui.jsx';
import { EBOOK_CATEGORIES } from '../lib/categories.js';
import { fmtShort } from '../lib/dueDate.js';
import Icon from '../icons.jsx';

const PdfReader = lazy(() => import('../PdfReader.jsx'));

const Box = ({ title, icon, action, children, className = '' }) => (
  <section className={`overflow-hidden rounded-xl border border-stone-200 bg-surface ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-4 py-3">
      <h2 className="flex items-center gap-2 font-bold"><Icon name={icon} size={18} className="text-brand-ink" />{title}</h2>{action}
    </div>
    {children}
  </section>);
const Empty = ({ children }) => <p className="px-4 py-6 text-center text-sm text-stone-500">{children}</p>;
const COVERS = ['bg-[#FFC2DC]', 'bg-[#DAD3F5]', 'bg-[#CFE3F7]', 'bg-[#FFE4B8]'];

/* ---------- reader (above the book cards) ---------- */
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
  if (err) return <div className="p-4"><Alert>{err}</Alert><Link to={`${myBase()}/ebooks`} className="font-semibold text-brand-ink underline">Back to the e-book list</Link></div>;
  if (!book) return <Empty>Opening e-book…</Empty>;
  return <div className="p-3 sm:p-4">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0"><h2 className="text-xl font-bold leading-tight">{book.title}</h2>
        <p className="text-sm text-stone-600">{book.author}{saved && <> · <span aria-live="polite">Saved at page {saved.last_page}{saved.total_pages ? ` of ${saved.total_pages}` : ''} · {saved.status}</span></>}</p></div>
      <Link to={`${myBase()}/ebooks`} className="btn-t btn-sm gap-1"><Icon name="x" size={16} />Close</Link>
    </div>
    <Suspense fallback={<Empty>Loading reader…</Empty>}>
      <PdfReader key={book.id} ebook={book} startPage={book.progress?.last_page || 1} watermark={`MSU at Naawan-IDS · ${user.full_name} · ${user.school_id}`} onPage={onPage} />
    </Suspense>
    <p className="mt-3 flex items-start gap-2 text-xs text-stone-600"><Icon name="lock" size={14} className="mt-0.5 shrink-0" />
      For MSU at Naawan-IDS students and faculty only. Read online: downloading, printing and copying are turned off. A browser cannot block screenshots, so please respect the license.</p>
  </div>;
}

/* ---------- the page ---------- */
export function EBookPage({ user }) {
  const { id } = useParams();
  const lib = useLoad('/ebooks/library'), hist = useLoad('/ebooks/history/mine');
  const [q, setQ] = useState(''), [cat, setCat] = useState('All'), readerRef = useRef(null);
  const shelfKey = `shelf:${user.id}`; // My Shelf is remembered in this browser, per user
  const [shelf, setShelf] = useState(() => { try { return JSON.parse(localStorage.getItem(shelfKey)) || []; } catch { return []; } });
  const toggle = bookId => {
    const next = shelf.includes(bookId) ? shelf.filter(x => x !== bookId) : [...shelf, bookId];
    setShelf(next); try { localStorage.setItem(shelfKey, JSON.stringify(next)); } catch { /* storage full or blocked */ }
  };
  const all = lib.data || [], s = q.trim().toLowerCase();
  const list = all.filter(b => (cat === 'All' || (cat === 'My Shelf' ? shelf.includes(b.id) : b.category === cat))
    && (!s || [b.title, b.author, b.category].some(v => v.toLowerCase().includes(s))))
    .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at) || b.id - a.id);
  const last = (hist.data || []).filter(h => h.available && h.status === 'Reading').sort((a, b) => b.last_opened_at.localeCompare(a.last_opened_at))[0];
  const refresh = useCallback(() => { lib.reload(); hist.reload(); }, [lib.reload, hist.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (id) readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [id]);

  return <>
    <Banner title="E-books" sub="Digital books for students and faculty">
      <input className="mt-3 min-h-[42px] w-full max-w-md rounded-lg bg-surface px-3 text-sm text-stone-900" type="search" aria-label="Search by title, author or subject"
        placeholder="Search by title, author or subject" value={q} onChange={e => setQ(e.target.value)} />
    </Banner>
    <Alert>{lib.err || hist.err}</Alert>

    <div className="mb-4 flex flex-wrap gap-2">{['All', ...EBOOK_CATEGORIES, 'My Shelf'].map(c =>
      <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
        className={`rounded-full border border-brand-ink px-3.5 py-1.5 text-sm ${cat === c ? 'bg-[#8B1253] font-bold text-white' : 'bg-surface text-brand-ink'}`}>{c}</button>)}</div>

    {last && <Link to={`/app/ebooks/${last.ebook_id}`} className="mb-4 block rounded-lg border-l-[6px] border-accent bg-surface px-4 py-3 text-sm shadow-sm">
      <b>Continue reading:</b> {last.title} · Page {last.last_page}</Link>}

    {id && <div ref={readerRef} className="mb-4 scroll-mt-20"><Box title="Reader" icon="bookOpen"><Reader id={id} user={user} onSaved={refresh} /></Box></div>}

    <h2 className="mb-3 text-xl font-bold">{cat === 'All' && !s ? 'Recently added' : 'E-books'}</h2>
    {!lib.data ? <Empty>Loading e-books…</Empty> : !list.length
      ? <Empty>{cat === 'My Shelf' && !s ? 'Your shelf is empty. Tap “Save to My Shelf” on a book.' : 'No e-books match.'}</Empty>
      : <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">{list.map(b =>
        <li key={b.id} className="flex flex-col rounded-2xl bg-surface p-3 shadow-sm">
          <div aria-hidden="true" className={`grid h-36 place-items-center rounded-r-xl border-l-8 border-[#4A0E2A] px-3 text-center font-serif font-bold text-[#2b0f1c] ${COVERS[b.id % COVERS.length]}`}>{b.title}</div>
          <h3 className="mt-2 text-sm font-bold">{b.title}</h3>
          <p className="mb-2 text-xs text-stone-600">{b.author} · {b.category}</p>
          <Link to={`/app/ebooks/${b.id}`} className="btn-p mt-auto min-h-[36px] w-full text-sm">Read</Link>
          <button type="button" aria-pressed={shelf.includes(b.id)} onClick={() => toggle(b.id)} className="mt-1 min-h-[34px] text-sm text-brand-ink">{shelf.includes(b.id) ? '✓ Saved to My Shelf' : 'Save to My Shelf'}</button>
        </li>)}</ul>}

    <Box title="Reading history" icon="history" className="mt-6">
        {!hist.data ? <Empty>Loading…</Empty> : !hist.data.length ? <Empty>You haven't opened any e-books yet.</Empty>
          : <ul>{hist.data.map(h => {
            const body = <><span className="min-w-0"><span className="block truncate font-semibold">{h.title}{!h.available && <small className="font-normal text-stone-500"> (no longer available)</small>}</span>
              <span className="block text-xs text-stone-600">{h.author} · Page {h.last_page}{h.total_pages ? ` of ${h.total_pages}` : ''} · Last read {fmtShort(h.last_opened_at)}</span></span>
              <span className="shrink-0"><Badge s={h.status} /></span></>;
            return <li key={h.ebook_id} className="border-t border-stone-100 first:border-0">{h.available
              ? <Link to={`${myBase()}/ebooks/${h.ebook_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50">{body}</Link>
              : <div className="flex items-center justify-between gap-3 px-4 py-3">{body}</div>}</li>; })}</ul>}
    </Box>
  </>;
}
