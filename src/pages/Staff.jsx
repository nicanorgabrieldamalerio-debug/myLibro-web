// Head Librarian dashboard and the management screens for Head Librarian and Librarian.
import { useState } from 'react';
import { useLoad } from '../api.js';
import { Alert, Badge, Table, Banner, StatCard, roleLabel } from '../ui.jsx';
import { useAct, Msg, Accession } from './Admin.jsx';
import Inventory from './Inventory.jsx';
import Disposal from './Disposal.jsx';
import { fmtDate } from '../lib/dueDate.js';

const day = v => (v ? fmtDate(v.slice(0, 10)) : '—');
const Head = ({ children }) => <h1 className="mb-3 text-2xl font-bold">{children}</h1>;
const Card = ({ title, className = '', children }) => <section className={`min-w-0 rounded-2xl bg-surface p-4 shadow-sm ${className}`}><h2 className="mb-2 text-lg font-bold">{title}</h2>{children}</section>;
const Input = ({ label, ...p }) => <label className="block text-sm font-semibold">{label}<input className="input mt-1 font-normal" required {...p} /></label>;
const count = (list, key) => Object.entries(list.reduce((m, x) => ({ ...m, [key(x)]: (m[key(x)] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);

export function HeadDashboard() {
  const stats = useLoad('/stats'), loans = useLoad('/loans'), books = useLoad('/books');
  const S = stats.data || {}, L = (loans.data || []).filter(l => l.borrowed_at);
  const author = Object.fromEntries((books.data || []).map(b => [b.title, b.author]));
  const week = [6, 5, 4, 3, 2, 1, 0].map(back => {
    const d = new Date(Date.now() - back * 864e5), of = L.filter(l => new Date(l.borrowed_at).toDateString() === d.toDateString());
    return { name: d.toLocaleDateString('en-US', { weekday: 'short' }), issues: of.length, members: new Set(of.map(l => l.user_id)).size };
  });
  const max = Math.max(1, ...week.map(w => w.issues));
  return <>
    <Banner title="Dashboard" sub="Head Librarian overview" />
    <Alert>{stats.err || loans.err || books.err}</Alert>
    <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard label="Total Books" value={S.books ?? '…'} /><StatCard label="Total Members" value={S.borrowers ?? '…'} />
      <StatCard label="Issued Books" value={S.borrowed ?? '…'} /><StatCard label="Overdue Books" value={S.overdue ?? '…'} alert={S.overdue > 0} />
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-3">
      {/* two independent columns, so a tall card on one side leaves no gap on the other */}
      <div className="min-w-0 space-y-4 xl:col-span-2">
      <Card title="Library Uses (last 7 days)">
        <p className="text-xs text-stone-600">Light: members who borrowed. Dark: books issued.{week.every(w => !w.issues) && " No books were issued in the last 7 days."}</p>
        <div className="mt-2 flex h-36 items-end gap-2">{week.map(w => <div key={w.name} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
          <div className="flex flex-1 items-end justify-center gap-1" title={`${w.members} members, ${w.issues} issues`}>
            <div className="w-3 rounded-t bg-brand" style={{ height: `${(w.members / max) * 100}%` }} /><div className="w-3 rounded-t bg-brand-ink" style={{ height: `${(w.issues / max) * 100}%` }} /></div>
          <span>{w.name}</span><span className="sr-only">{w.members} members, {w.issues} issues</span></div>)}</div>
      </Card>
      <Card title="Library Activity">
        <Table loading={!loans.data} head={['Book', 'Member', 'Issued', 'Due', 'Returned', 'Status']} empty="No activity yet."
          rows={[...L].sort((a, b) => b.borrowed_at.localeCompare(a.borrowed_at)).slice(0, 6).map(l => [l.title, l.full_name, day(l.borrowed_at), day(l.due_at), day(l.returned_at), <Badge s={l.overdue && l.status === 'Released' ? 'Overdue' : l.status === 'Released' ? 'Borrowed' : l.status} />])} />
      </Card>
      </div>
      <div className="min-w-0 space-y-4">
      <Card title="Issued Books">{count(L, l => l.title).slice(0, 5).map(([t, n]) => <p key={t} className="border-t border-stone-200 py-2 text-sm"><b className="block">{t}</b>{author[t]} · Issues: {n}</p>)}</Card>
      <Card title="Top Author">{count(L, l => author[l.title] || 'Unknown').slice(0, 5).map(([a, n]) => <p key={a} className="border-t border-stone-200 py-2 text-sm"><b className="block">{a}</b>{n} issues</p>)}</Card>
      </div>
    </div>
  </>;
}

function Records() {
  const { data, reload } = useLoad('/books'); const [m, act] = useAct(reload); const [b, setB] = useState(null), [q, setQ] = useState('');
  return <><input className="input mb-3" type="search" aria-label="Search books" placeholder="Search by title or author" value={q} onChange={e => setQ(e.target.value)} />
    {b && <form className="card grid gap-3 sm:grid-cols-2" onSubmit={async e => { e.preventDefault(); if (await act(`/books/${b.id}`, 'PUT', b)) setB(null); }}>
      <Input label="Title" value={b.title} onChange={e => setB({ ...b, title: e.target.value })} /><Input label="Author" value={b.author} onChange={e => setB({ ...b, author: e.target.value })} />
      <button className="btn-p">Save changes</button><button type="button" className="btn-t" onClick={() => setB(null)}>Cancel</button></form>}
    <Msg m={m} /><Table loading={!data} head={['Title', 'Author', 'Copies left', 'Action']} empty="No books."
      rows={(data || []).filter(x => `${x.title} ${x.author}`.toLowerCase().includes(q.toLowerCase())).map(x => [x.title, x.author, x.copies_left, <button className="btn-t btn-sm" onClick={() => setB(x)}>Edit</button>])} /></>;
}
export function BookManagement() {
  const TABS = { 'Book records': <Records />, 'Add books': <Accession />, Inventory: <Inventory />, Disposal: <Disposal /> };
  const [tab, setTab] = useState('Book records');
  return <><Head>Book Management</Head><div className="mb-4 flex flex-wrap gap-2">{Object.keys(TABS).map(t => <button key={t} aria-pressed={t === tab} className={t === tab ? 'btn-p btn-sm' : 'btn-t btn-sm'} onClick={() => setTab(t)}>{t}</button>)}</div>{TABS[tab]}</>;
}

export function Users() {
  const accounts = useLoad('/accounts'), list = useLoad('/enrollment'), sy = useLoad('/school-year');
  const [m, act] = useAct(() => { accounts.reload(); list.reload(); });
  const [text, setText] = useState(''), [end, setEnd] = useState('');
  const sy_end = end || sy.data?.end_date || '';
  async function save(e) {
    e.preventDefault();
    const rows = text.split('\n').filter(l => l.trim()).map(l => { const [school_id, full_name, role = 'student'] = l.split(',').map(v => v.trim()); return { school_id, full_name, role: role.toLowerCase(), sy_end }; });
    if (await act('/enrollment', 'POST', { rows })) setText('');
  }
  return <><Head>User Management</Head>
    <form className="card" onSubmit={save}>
      <label className="block text-sm font-semibold">Enrolled students and faculty (one per line: ID, Full name, student or faculty)
        <textarea className="input mt-1 py-2 font-normal" rows={4} required value={text} onChange={e => setText(e.target.value)} placeholder="2026-0201, Ana Reyes, student" /></label>
      <Input label="School year ends on" type="date" value={sy_end} onChange={e => setEnd(e.target.value)} />
      <Msg m={m} /><button className="btn-p mt-3">Save enrolment</button></form>
    <h2 className="mb-2 text-lg font-bold">Accounts</h2>
    <Table loading={!accounts.data} head={['ID', 'Name', 'Role', 'Email', 'Status']} rows={(accounts.data || []).filter(u => u.status !== 'Archived').map(u => [u.school_id, u.full_name, roleLabel(u.role), u.email, <Badge s={u.status} />])} />
    <h2 className="mb-2 mt-5 text-lg font-bold">Enrolment list</h2>
    <Table loading={!list.data} head={['ID', 'Name', 'Role', 'School year ends', 'Has account']} rows={(list.data || []).map(x => [x.school_id, x.full_name, roleLabel(x.role), day(x.sy_end), x.registered ? 'Yes' : 'Not yet'])} />
  </>;
}
export function Archive() {
  const { data, reload } = useLoad('/accounts'); const [m, act] = useAct(reload);
  return <><Head>Archive</Head><p className="mb-3 text-sm text-stone-600">Students move here automatically after their school year ends. Enrolling them again, or Enable Account, makes the account usable.</p><Msg m={m} />
    <Table loading={!data} head={['ID', 'Name', 'School year ended', 'Unreturned', 'Action']} empty="No archived accounts."
      rows={(data || []).filter(u => u.status === 'Archived').map(u => [u.school_id, u.full_name, day(u.sy_end), u.unreturned, <button className="btn-s btn-sm" onClick={() => act(`/accounts/${u.id}/enable`, 'POST')}>Enable Account</button>])} /></>;
}
export function Librarians() {
  const { data, reload } = useLoad('/librarians'); const [m, act] = useAct(reload);
  const blank = { full_name: '', email: '', password: '' }; const [f, setF] = useState(blank);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  return <><Head>Librarian Management</Head>
    <form className="card grid gap-3 sm:grid-cols-3" onSubmit={async e => { e.preventDefault(); if (await act('/librarians', 'POST', f)) setF(blank); }}>
      <Input label="Full name" value={f.full_name} onChange={set('full_name')} /><Input label="Email" type="email" value={f.email} onChange={set('email')} /><Input label="Password" type="password" minLength={6} value={f.password} onChange={set('password')} />
      <button className="btn-p">Add librarian</button></form><Msg m={m} />
    <Table loading={!data} head={['Admin ID', 'Name', 'Email', 'Status', 'Action']} rows={(data || []).map(u => [u.school_id, u.full_name, u.email, <Badge s={u.status} />,
      <button className="btn-t btn-sm" onClick={() => act(`/librarians/${u.id}`, 'PATCH', { active: u.status !== 'Active' })}>{u.status === 'Active' ? 'Disable' : 'Enable'}</button>])} /></>;
}
export function Clearance() {
  const { data, err } = useLoad('/clearance');
  return <><Head>Clearance Management</Head><Alert>{err}</Alert><p className="mb-3 text-sm text-stone-600">An account is cleared once it has no unreturned books.</p>
    <Table loading={!data} head={['ID', 'Name', 'Role', 'Unreturned books', 'Clearance']} rows={(data || []).map(u => [u.school_id, u.full_name, roleLabel(u.role), u.unreturned, u.unreturned ? 'Not cleared' : 'Cleared'])} /></>;
}
