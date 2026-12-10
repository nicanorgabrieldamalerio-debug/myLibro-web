// Browser-side mock API. Replaces the Express backend so the app is frontend-only (Vercel + Docker friendly).
// Same endpoints and response shapes as before. Data is seeded on first visit and kept in localStorage.
const KEY = 'mylibro:data:v1', FKEY = 'mylibro:file:';
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const E = (status, msg) => { throw new HttpError(status, msg); };
const today = () => new Date().toISOString().slice(0, 10);
const stamp = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
const addDays = (d, n) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const ym = s => (s || '').slice(0, 7);
const tally = keys => { const m = new Map(); keys.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
const fileCache = new Map();

/* ---------- seed data (matches the wireframes / Table 33 scenarios) ---------- */
function seed() {
  const s = { users: [], books: [], accessions: [], loans: [], logs: [], disposals: [], counts: [], ebooks: [],
    seq: { user: 0, book: 0, accession: 7000, loan: 0, log: 0, disposal: 0, count: 0, ebook: 0 } };
  const id = k => ++s.seq[k];
  const addUser = (role, school_id, full_name, email, password, status) => { const u = { id: id('user'), role, school_id, full_name, email, password, status, created_at: stamp() }; s.users.push(u); return u; };
  const mk = (title, qty, place = 'Science shelf') => {
    const b = { id: id('book'), title, author: 'Author name', publisher: null, collection_type: 'Textbooks', lending_type: 'Loan-out', rightful_place: place };
    s.books.push(b);
    for (let i = 0; i < qty; i++) s.accessions.push({ accession_no: id('accession'), book_id: b.id, date_acquired: today(), status: 'Available' });
    return b;
  };
  const loan = (book, user, status, at, due, ret = null, type = 'Loan-out') => {
    const a = s.accessions.find(x => x.book_id === book.id && x.status === 'Available');
    if (status === 'Approved') a.status = 'Borrowed';
    s.loans.push({ id: id('loan'), book_id: book.id, user_id: user.id, accession_no: a.accession_no, request_type: type, status, requested_at: at, borrowed_at: at, due_date: due, returned_at: ret });
  };
  const admin = addUser('admin', 'admin01', 'System Admin', 'admin@msun.edu', 'admin123', 'Active');
  const student = addUser('student', '2026-0101', 'Student name', 'student@email.com', 'demo123', 'Active');
  const faculty = addUser('faculty', 'F-2026-015', 'Faculty name', 'faculty@institution.edu', 'demo123', 'Active');
  addUser('student', '2026-0102', 'Pending Student', 'pending@email.com', 'demo123', 'Pending');
  addUser('faculty', 'F-2026-016', 'Deactivated Faculty', 'old.faculty@institution.edu', 'demo123', 'Deactivated');
  const p1 = mk('Gen. Physics I', 3), p2 = mk('Gen. Physics II', 2), p3 = mk('Gen. Physics III', 1), p4 = mk('Gen. Physics IV', 6);
  const c1 = mk('Gen. Chemistry I', 3), al = mk('Algebra I', 2, 'Math shelf'), es = mk('Earth Science', 4);
  const t = today(), ago = addDays(t, -10);
  loan(p4, student, 'Approved', '2026-11-07 09:00:00', '2026-11-08');
  loan(es, student, 'Returned', '2026-10-20 09:00:00', '2026-10-21', '2026-10-21 09:00:00');
  loan(p1, student, 'Returned', '2026-10-12 09:00:00', '2026-10-13', '2026-10-13 09:00:00');
  loan(p2, student, 'Returned', '2026-09-03 09:00:00', '2026-09-04', '2026-09-04 09:00:00');
  loan(al, faculty, 'Returned', '2026-08-20 09:00:00', '2026-09-19', '2026-09-10 09:00:00');
  loan(p2, faculty, 'Returned', '2026-09-15 09:00:00', '2026-10-15', '2026-10-01 09:00:00');
  loan(c1, faculty, 'Returned', '2026-10-05 09:00:00', '2026-11-04', '2026-10-30 09:00:00');
  loan(p3, faculty, 'Approved', `${ago} 09:00:00`, addDays(t, 20));
  loan(al, faculty, 'Approved', `${ago} 09:00:00`, addDays(t, 20));
  s.loans.push({ id: id('loan'), book_id: c1.id, user_id: faculty.id, accession_no: null, request_type: 'Loan-out', status: 'Pending', requested_at: stamp(), borrowed_at: null, due_date: null, returned_at: null });
  [['Added', 'Accession 7001 to 7003', '2026-11-08 10:42:00'], ['Updated', 'Account U-2', '2026-11-08 10:15:00'], ['Updated', 'Request R1', '2026-11-08 09:58:00'],
    ['Added', 'Disposal reason, book 7120', '2026-11-08 09:30:00'], ['Deleted', 'e-Book, Basic Algebra', '2026-11-07 16:20:00']]
    .forEach(([a, r, c]) => s.logs.push({ id: id('log'), admin_id: admin.id, action: a, record: r, created_at: c }));
  ['Intro to Physics', 'Basic Algebra', 'Earth Science Guide'].forEach(title => s.ebooks.push({ id: id('ebook'), title, author: 'Author name', uploaded_at: '2026-11-07 13:40:00', seed: true }));
  return s;
}
function load() { try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* ignore */ } return seed(); }
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or blocked */ } };
export function resetDemoData() {
  Object.keys(localStorage).filter(k => k.startsWith('mylibro:')).forEach(k => localStorage.removeItem(k));
  localStorage.removeItem('token'); localStorage.removeItem('user'); fileCache.clear(); location.assign('/login');
}

const nid = k => ++S.seq[k];
const userOf = id => S.users.find(u => u.id === Number(id));
const bookOf = id => S.books.find(b => b.id === Number(id));
const accOf = no => S.accessions.find(a => a.accession_no === Number(no));
const copies = bid => S.accessions.filter(a => a.book_id === bid && a.status === 'Available').length;
const overdue = l => l.status === 'Approved' && !!l.due_date && l.due_date < today();
const pub = u => ({ id: u.id, role: u.role, school_id: u.school_id, full_name: u.full_name, email: u.email, status: u.status });
const log = (adminId, action, record) => S.logs.push({ id: nid('log'), admin_id: adminId, action, record, created_at: stamp() });

/* sample PDF generator (so the e-book viewer works without any file hosting) */
function makePdf(title, pages = 3) {
  const esc = t => String(t).replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1');
  const objs = []; const kids = []; let n = 4;
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>'; objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  for (let i = 1; i <= pages; i++) {
    const c = `BT /F1 24 Tf 72 720 Td (${esc(title)}) Tj ET BT /F1 14 Tf 72 680 Td (Page ${i} of ${pages}) Tj ET BT /F1 12 Tf 72 640 Td (Sample e-book content for the myLibro demo.) Tj ET`;
    objs[n] = `<< /Length ${c.length} >>\nstream\n${c}\nendstream`;
    objs[n + 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${n} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`;
    kids.push(`${n + 1} 0 R`); n += 2;
  }
  objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages} >>`;
  let pdf = '%PDF-1.4\n'; const off = [];
  for (let i = 1; i < objs.length; i++) { off[i] = pdf.length; pdf += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const x = pdf.length;
  pdf += `xref\n0 ${objs.length}\n0000000000 65535 f \n${off.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}
async function keepFile(id, file) {
  fileCache.set(id, file);
  if (file.size > 1.5 * 1024 * 1024) return; // large files stay in memory for this session only
  try {
    const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    localStorage.setItem(FKEY + id, url);
  } catch { /* keep in memory only */ }
}

/* ---------- routes ---------- */
const R = [];
const route = (method, pattern, roles, fn) => R.push({ method, roles, fn,
  keys: [...pattern.matchAll(/:(\w+)/g)].map(m => m[1]), re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$') });

route('POST', '/auth/admin-login', null, ({ body }) => {
  const u = S.users.find(x => x.role === 'admin' && (x.school_id === body.username || x.email === body.username));
  if (!u || u.password !== (body.password || '')) E(401, 'Incorrect ID or password. Try again.');
  return { token: String(u.id), user: pub(u) };
});
route('POST', '/auth/login', null, ({ body }) => {
  const u = ['student', 'faculty'].includes(body.role) && S.users.find(x => x.role === body.role && x.email === body.email);
  if (!u || u.password !== (body.password || '') || u.status !== 'Active') E(401, 'Wrong credentials, or the account is Pending or Deactivated.');
  return { token: String(u.id), user: pub(u) };
});
route('POST', '/auth/signup', null, ({ body }) => {
  const { role, school_id, full_name, email, password } = body, bad = 'A field is empty, the data is invalid, or the ID already has an account.';
  if (!['student', 'faculty'].includes(role) || ![school_id, full_name, email, password].every(v => v && String(v).trim()) || !/^\S+@\S+\.\S+$/.test(email)) E(400, bad);
  if (S.users.some(u => u.school_id === school_id || u.email === email)) E(409, bad);
  S.users.push({ id: nid('user'), role, school_id, full_name, email, password, status: 'Pending', created_at: stamp() });
  return { message: 'Application submitted. Your account stays Pending until the Admin approves it.' };
});

/* profile drop-down: Edit Profile and Change Password (any signed-in role) */
route('PATCH', '/me', [], ({ user, body }) => {
  const full_name = String(body.full_name || '').trim(), email = String(body.email || '').trim();
  if (!full_name || !/^\S+@\S+\.\S+$/.test(email)) E(400, 'A field is empty or the email is not valid.');
  if (S.users.some(u => u.id !== user.id && u.email.toLowerCase() === email.toLowerCase())) E(409, 'This email is already used by another account.');
  user.full_name = full_name; user.email = email;
  if (user.role === 'admin') log(user.id, 'Updated', `Own profile, U-${user.id}`);
  return { message: 'Profile updated.', user: pub(user) };
});
route('PATCH', '/me/password', [], ({ user, body }) => {
  const next = String(body.next || '');
  if (user.password !== (body.current || '')) E(400, 'Your current password is wrong.');
  if (next.length < 6) E(400, 'The new password must have at least 6 characters.');
  if (next === user.password) E(400, 'The new password must be different from the current one.');
  user.password = next;
  if (user.role === 'admin') log(user.id, 'Updated', `Own password, U-${user.id}`);
  return { message: 'Password changed. Use the new password the next time you sign in.' };
});

route('GET', '/accounts', ['admin'], () => S.users.filter(u => u.role !== 'admin').map(pub).sort((a, b) => (b.status === 'Pending') - (a.status === 'Pending') || a.id - b.id));
route('PATCH', '/accounts/:id/status', ['admin'], ({ user, params, body }) => {
  const u = userOf(params.id), bad = 'Invalid data. The changes were not saved.';
  if (!['Active', 'Deactivated'].includes(body.status)) E(400, bad);
  if (!u || u.role === 'admin') E(404, bad);
  u.status = body.status; log(user.id, 'Updated', `Account U-${u.id}`);
  return { message: 'Changes saved successfully.' };
});

route('GET', '/books', [], () => [...S.books].sort((a, b) => a.title.localeCompare(b.title)).map(b => {
  const n = copies(b.id); return { id: b.id, title: b.title, author: b.author, lending_type: b.lending_type, copies_left: n, status: n > 0 ? 'Available' : 'Borrowed' };
}));
route('POST', '/books/accession', ['admin'], ({ user, body }) => {
  const { title, author, publisher, quantity, rightful_place, collection_type, lending_type } = body, q = Number(quantity);
  if (!title || !author || !collection_type || !Number.isInteger(q) || q < 1) E(400, 'Required data is missing, or the number is a duplicate.');
  const b = { id: nid('book'), title, author, publisher: publisher || null, collection_type, lending_type: lending_type || 'Loan-out', rightful_place: rightful_place || null };
  S.books.push(b); let first, last;
  for (let i = 0; i < q; i++) { const a = { accession_no: nid('accession'), book_id: b.id, date_acquired: today(), status: 'Available' }; S.accessions.push(a); first ??= a.accession_no; last = a.accession_no; }
  log(user.id, 'Added', `Accession ${first} to ${last}`);
  return { message: `Accession saved: ${first} to ${last}.`, first, last, total_books: S.accessions.length };
});

route('POST', '/loans', ['student', 'faculty'], ({ user, body }) => {
  const err = 'The book is not available, or your limit is reached.', b = bookOf(body.book_id);
  if (!b || !['Room-use', 'Loan-out'].includes(body.request_type) || !copies(b.id)) E(409, err);
  const active = S.loans.filter(l => l.user_id === user.id && l.request_type === 'Loan-out' && ['Pending', 'Approved'].includes(l.status)).length;
  if (body.request_type === 'Loan-out' && active >= (user.role === 'student' ? 1 : 3)) E(409, err);
  S.loans.push({ id: nid('loan'), book_id: b.id, user_id: user.id, accession_no: null, request_type: body.request_type, status: 'Pending', requested_at: stamp(), borrowed_at: null, due_date: null, returned_at: null });
  return { message: 'Request sent. It stays Pending until the Admin approves it.' };
});
route('GET', '/loans/mine', ['student', 'faculty'], ({ user }) => S.loans.filter(l => l.user_id === user.id).sort((a, b) => b.id - a.id).map(l => ({
  id: l.id, title: bookOf(l.book_id).title, request_type: l.request_type, status: l.status, requested_at: l.requested_at, borrowed_at: l.borrowed_at, due_date: l.due_date, returned_at: l.returned_at, overdue: overdue(l) })));
route('GET', '/loans', ['admin'], () => [...S.loans].sort((a, b) => b.id - a.id).map(l => ({
  id: l.id, title: bookOf(l.book_id).title, user_id: `U-${l.user_id}`, full_name: userOf(l.user_id).full_name, request_type: l.request_type, status: l.status,
  requested_at: l.requested_at, borrowed_at: l.borrowed_at, due_date: l.due_date, overdue: overdue(l) })));
route('PATCH', '/loans/:id/:act', ['admin'], ({ user, params }) => {
  const { id, act } = params, l = S.loans.find(x => x.id === Number(id)), bad = 'The request is no longer valid, or the book is already returned.';
  if (!l) E(409, bad);
  if (act === 'approve') {
    if (l.status !== 'Pending') E(409, bad);
    const a = S.accessions.find(x => x.book_id === l.book_id && x.status === 'Available'); if (!a) E(409, bad);
    const days = l.request_type === 'Room-use' ? 0 : userOf(l.user_id).role === 'faculty' ? 30 : 1;
    a.status = 'Borrowed'; Object.assign(l, { status: 'Approved', accession_no: a.accession_no, borrowed_at: stamp(), due_date: addDays(today(), days) });
  } else if (act === 'reject') { if (l.status !== 'Pending') E(409, bad); l.status = 'Rejected';
  } else if (act === 'return') { if (l.status !== 'Approved') E(409, bad); accOf(l.accession_no).status = 'Available'; Object.assign(l, { status: 'Returned', returned_at: stamp() });
  } else E(404, 'Unknown action');
  log(user.id, 'Updated', `Request R${id}`);
  return { message: 'Updated successfully.' };
});

route('GET', '/stats', ['admin'], () => ({ borrowers: S.users.filter(u => u.role !== 'admin' && u.status === 'Active').length, borrowed: S.loans.filter(l => l.status === 'Approved').length }));
route('GET', '/logs', ['admin'], () => [...S.logs].reverse().slice(0, 200).map(l => ({ admin: userOf(l.admin_id).full_name, action: l.action, record: l.record, date: l.created_at.slice(0, 10), time: l.created_at.slice(11, 19) })));

route('GET', '/accessions/search', ['admin'], ({ q }) => {
  const s = String(q.q || '').trim().toLowerCase(); if (!s) return [];
  return S.accessions.filter(a => a.status !== 'Disposed' && (String(a.accession_no) === s || bookOf(a.book_id).title.toLowerCase().includes(s))).slice(0, 20)
    .map(a => ({ accession_no: a.accession_no, title: bookOf(a.book_id).title, status: a.status }));
});
route('POST', '/disposals', ['admin'], ({ user, body }) => {
  const { accession_no, reason, other_reason } = body, a = accOf(accession_no);
  if (!['Damaged', 'Lost', 'Outdated', 'Other'].includes(reason)) E(400, 'No reason selected.');
  if (reason === 'Other' && !String(other_reason || '').trim()) E(400, 'Please type the other reason.');
  if (!a || a.status === 'Disposed') E(400, 'Book not found, or already disposed.');
  if (a.status === 'Borrowed') E(409, 'This book is currently borrowed. Mark it returned first.');
  a.status = 'Disposed';
  S.disposals.push({ id: nid('disposal'), accession_no: a.accession_no, reason, other_reason: reason === 'Other' ? other_reason.trim() : null, admin_id: user.id });
  log(user.id, 'Added', `Disposal reason, book ${a.accession_no}`);
  return { message: 'Disposal saved.' };
});
route('GET', '/disposals', ['admin'], () => [...S.disposals].reverse().map(d => ({ accession_no: d.accession_no, title: bookOf(accOf(d.accession_no).book_id).title, reason: d.reason === 'Other' ? `Other: ${d.other_reason}` : d.reason, status: 'Disposed' })));

route('POST', '/inventory/check', ['admin'], ({ body }) => {
  const a = accOf(body.number);
  if (!a) E(400, 'Unknown accession/log number.');
  if (a.status === 'Disposed') E(400, 'This number belongs to a disposed book.');
  return { ok: true };
});
route('POST', '/inventory/count', ['admin'], ({ user, body }) => {
  const nums = [...new Set((body.numbers || []).map(Number))];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.count_date || '') || !nums.length || nums.some(n => !Number.isInteger(n))) E(400, 'Enter a date and at least one valid number.');
  if (nums.some(n => !accOf(n))) E(400, 'Unknown accession/log number.');
  const c = { id: nid('count'), count_date: body.count_date, admin_id: user.id, items: nums };
  S.counts.push(c); log(user.id, 'Added', `Inventory count: ${body.count_date}`);
  return { id: c.id, message: 'Count saved.' };
});
// Recorded = books expected on the shelf (Available or Missing). Borrowed and Disposed books are not expected.
route('GET', '/inventory/reconcile/:id', ['admin'], ({ params }) => {
  const c = S.counts.find(x => x.id === Number(params.id)); if (!c) E(404, 'Count not found.');
  const expected = S.accessions.filter(a => ['Available', 'Missing'].includes(a.status));
  const items = expected.filter(a => !c.items.includes(a.accession_no)).map(a => ({ accession_no: a.accession_no, title: bookOf(a.book_id).title, collection_type: bookOf(a.book_id).collection_type }));
  return { recorded: expected.length, found: expected.length - items.length, missing: items.length, items };
});

route('GET', '/reports', ['admin'], ({ q }) => {
  const month = /^\d{4}-\d{2}$/.test(q.month || '') ? q.month : new Date().toISOString().slice(0, 7);
  const done = S.loans.filter(l => ['Approved', 'Returned'].includes(l.status) && ym(l.borrowed_at) === month);
  const pick = (list, label) => { const t = tally(list.map(label))[0]; return t ? { name: t[0], n: t[1] } : null; };
  const usage = tally(done.map(l => bookOf(l.book_id).title)).slice(0, 10).map(([title, times]) => ({ title, times }));
  const perFaculty = S.users.filter(u => u.role === 'faculty').map(u => {
    const ls = done.filter(l => l.user_id === u.id);
    return { faculty: u.full_name, uid: `U-${u.id}`, books: [...new Set(ls.map(l => bookOf(l.book_id).title))].join(', '), total: ls.length };
  }).filter(f => f.total).sort((a, b) => b.total - a.total);
  const perMonth = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i); const k = d.toISOString().slice(0, 7);
    perMonth.push({ month: k, label: d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), n: S.loans.filter(l => ym(l.borrowed_at) === k).length });
  }
  return { month, borrowers: S.users.filter(u => u.role !== 'admin' && u.status === 'Active').length, borrowed: S.loans.filter(l => l.status === 'Approved').length,
    topBorrower: pick(done.filter(l => l.request_type === 'Loan-out'), l => userOf(l.user_id).full_name),
    topUser: pick(S.loans.filter(l => ym(l.requested_at) === month), l => userOf(l.user_id).full_name),
    mostBorrowed: usage[0]?.title || null,
    area: pick(done.filter(l => bookOf(l.book_id).rightful_place), l => bookOf(l.book_id).rightful_place), // shelf/section of books borrowed
    usage, perFaculty, perMonth };
});

const meta = e => ({ id: e.id, title: e.title, author: e.author, uploaded_at: e.uploaded_at });
const badFile = 'Wrong file, upload error, or invalid data.';
route('GET', '/ebooks', ['admin'], () => [...S.ebooks].sort((a, b) => a.title.localeCompare(b.title)).map(meta));
route('POST', '/ebooks', ['admin'], async ({ user, body }) => {
  const title = String(body.get('title') || '').trim(), author = String(body.get('author') || '').trim(), file = body.get('file');
  if (!file || file.type !== 'application/pdf' || file.size > 25 * 1024 * 1024 || !title || !author) E(400, badFile);
  const e = { id: nid('ebook'), title, author, uploaded_at: stamp(), seed: false };
  S.ebooks.push(e); await keepFile(e.id, file); log(user.id, 'Added', `e-Book, ${title}`);
  return { message: 'e-Book saved.' };
});
route('PUT', '/ebooks/:id', ['admin'], async ({ user, params, body }) => {
  const e = S.ebooks.find(x => x.id === Number(params.id)), title = String(body.get('title') || '').trim(), author = String(body.get('author') || '').trim(), file = body.get('file');
  if (!e || !title || !author || (file && (file.type !== 'application/pdf' || file.size > 25 * 1024 * 1024))) E(400, badFile);
  Object.assign(e, { title, author }); if (file) { e.seed = false; await keepFile(e.id, file); }
  log(user.id, 'Edited', `e-Book, ${title}`);
  return { message: 'e-Book updated.' };
});
route('DELETE', '/ebooks/:id', ['admin'], ({ user, params }) => {
  const i = S.ebooks.findIndex(x => x.id === Number(params.id)); if (i < 0) E(404, 'e-Book not found.');
  const [e] = S.ebooks.splice(i, 1); fileCache.delete(e.id); try { localStorage.removeItem(FKEY + e.id); } catch { /* ignore */ }
  log(user.id, 'Deleted', `e-Book, ${e.title}`);
  return { message: 'e-Book removed.' };
});

/* ---------- public API (same signatures the pages already use) ---------- */
const sessionUser = () => userOf(localStorage.getItem('token'));
export async function api(path, { method = 'GET', body } = {}) {
  await new Promise(r => setTimeout(r, 120)); // small delay so loading states are visible, like a real API
  const [p, qs] = path.split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
  for (const r of R) {
    if (r.method !== method) continue;
    const m = r.re.exec(p); if (!m) continue;
    let user = null;
    if (r.roles) { user = sessionUser(); if (!user) E(401, 'Not signed in'); if (r.roles.length && !r.roles.includes(user.role)) E(403, 'Forbidden'); }
    const out = await r.fn({ user, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])), q, body: body instanceof FormData ? body : (body || {}) });
    if (method !== 'GET') save();
    return out;
  }
  return E(404, 'Not found');
}
export async function apiBlob(path) {
  await new Promise(r => setTimeout(r, 120));
  const user = sessionUser(); if (!user || user.role !== 'admin') E(401, 'Not signed in');
  const m = /^\/ebooks\/(\d+)\/file$/.exec(path); const e = m && S.ebooks.find(x => x.id === Number(m[1]));
  if (!e) E(404, 'Could not open the e-book.');
  if (e.seed) return makePdf(e.title, 3);
  if (fileCache.has(e.id)) return fileCache.get(e.id);
  const url = localStorage.getItem(FKEY + e.id);
  if (url) return (await fetch(url)).blob();
  return E(404, 'This file is no longer available in the demo. Please upload it again.');
}
