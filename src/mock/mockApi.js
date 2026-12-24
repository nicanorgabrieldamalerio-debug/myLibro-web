// Browser-side mock API. Replaces the Express backend so the app is frontend-only (Vercel + Docker friendly).
// Same endpoints and response shapes as before. Data is seeded on first visit and kept in localStorage.
// IMPORTANT: this runs in each user's own browser. It is a demo stand-in for a server, not a security boundary.
// The real server design (database tables, access rules, private file storage) is in docs/BACKEND_PLAN.md.
import { computeDue, schoolDate, schoolStamp, schoolTime, addDays, fmtDateTime, fmtDate, DUE_TIME, SCHOOL_YEAR_DUE_TIME, closedReason, nextOperatingDay,
  schoolYearLastDay, DEFAULT_SCHOOL_YEAR, FACULTY_LOANOUT_LIMIT } from '../lib/dueDate.js';
import { SAMPLES, buildSamplePdf, samplePages, sampleKeyByTitle } from './sampleEbooks.js';
const KEY = 'mylibro:data:v1', FKEY = 'mylibro:file:', VERSION = 4;
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const E = (status, msg) => { throw new HttpError(status, msg); };
const today = () => schoolDate();   // school time (Asia/Manila), see src/lib/dueDate.js
const stamp = () => schoolStamp();
const ym = s => (s || '').slice(0, 7);
const tally = keys => { const m = new Map(); keys.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
const fileCache = new Map();

/* ---------- seed data (matches the wireframes / Table 33 scenarios) ---------- */
function seed() {
  const s = { version: VERSION, school_year: { ...DEFAULT_SCHOOL_YEAR }, users: [], books: [], accessions: [], loans: [], logs: [], disposals: [], counts: [], ebooks: [], calendar: [], notifications: [], reads: [],
    seq: { user: 0, book: 0, accession: 7000, loan: 0, log: 0, disposal: 0, count: 0, ebook: 0, calendar: 0, notification: 0, read: 0 } };
  const id = k => ++s.seq[k];
  const addUser = (role, school_id, full_name, email, password, status) => { const u = { id: id('user'), role, school_id, full_name, email, password, status, created_at: stamp() }; s.users.push(u); return u; };
  const mk = (title, qty, place = 'Science shelf') => {
    const b = { id: id('book'), title, author: 'Author name', publisher: null, collection_type: 'Textbooks', lending_type: 'Loan-out', rightful_place: place };
    s.books.push(b);
    for (let i = 0; i < qty; i++) s.accessions.push({ accession_no: id('accession'), book_id: b.id, date_acquired: today(), status: 'Available' });
    return b;
  };
  // status: Released = on loan, Returned = back in the library
  const loan = (book, user, status, at, due, ret = null, type = 'Loan-out') => {
    const a = s.accessions.find(x => x.book_id === book.id && x.status === 'Available');
    if (status === 'Released') a.status = 'Borrowed';
    s.loans.push({ id: id('loan'), book_id: book.id, user_id: user.id, accession_no: a.accession_no, request_type: type, status, requested_at: at, approved_at: at, borrowed_at: at,
      due_date: due, due_at: schoolTime(due, DUE_TIME), returned_at: ret });
  };
  const admin = addUser('admin', 'admin01', 'System Admin', 'admin@msun.edu', 'admin123', 'Active');
  const student = addUser('student', '2026-0101', 'Student name', 'student@email.com', 'demo123', 'Active');
  const faculty = addUser('faculty', 'F-2026-015', 'Faculty name', 'faculty@institution.edu', 'demo123', 'Active');
  addUser('student', '2026-0102', 'Pending Student', 'pending@email.com', 'demo123', 'Pending');
  addUser('faculty', 'F-2026-016', 'Deactivated Faculty', 'old.faculty@institution.edu', 'demo123', 'Deactivated');
  const p1 = mk('Gen. Physics I', 3), p2 = mk('Gen. Physics II', 2), p3 = mk('Gen. Physics III', 1), p4 = mk('Gen. Physics IV', 6);
  const c1 = mk('Gen. Chemistry I', 3), al = mk('Algebra I', 2, 'Math shelf'), es = mk('Earth Science', 4);
  const t = today(), ago = addDays(t, -10);
  loan(p4, student, 'Released', '2026-11-07 09:00:00', '2026-11-09'); // Sat Nov 7 + 1 = Sun -> Mon Nov 9
  loan(es, student, 'Returned', '2026-10-20 09:00:00', '2026-10-21', '2026-10-21 09:00:00');
  loan(p1, student, 'Returned', '2026-10-12 09:00:00', '2026-10-13', '2026-10-13 09:00:00');
  loan(p2, student, 'Returned', '2026-09-03 09:00:00', '2026-09-04', '2026-09-04 09:00:00');
  // faculty history from the previous school year (returned); this school year's loans are added after the School Calendar below
  loan(al, faculty, 'Returned', '2026-01-19 09:00:00', '2026-02-18', '2026-02-09 09:00:00');
  loan(p2, faculty, 'Returned', '2026-02-16 09:00:00', '2026-03-18', '2026-03-02 09:00:00');
  loan(c1, faculty, 'Returned', '2026-03-09 09:00:00', '2026-04-08', '2026-03-25 09:00:00');
  { // an approved Room-use request waiting at the desk (copy reserved, not yet released)
    const a = s.accessions.find(x => x.book_id === es.id && x.status === 'Available'); a.status = 'Reserved';
    s.loans.push({ id: id('loan'), book_id: es.id, user_id: student.id, accession_no: a.accession_no, request_type: 'Room-use', status: 'Approved', requested_at: stamp(), approved_at: stamp(), borrowed_at: null, due_date: null, due_at: null, returned_at: null });
  }
  // sample School Calendar (Philippine holidays); the Admin can edit or delete these
  [['Bonifacio Day', '2026-11-30'], ['Feast of the Immaculate Conception', '2026-12-08'], ['Christmas Day', '2026-12-25'], ['Rizal Day', '2026-12-30'], ["New Year's Day", '2027-01-01']]
    .forEach(([name, d]) => s.calendar.push({ id: id('calendar'), name, type: 'Holiday', start_date: d, end_date: null, created_by: admin.id, created_at: stamp() }));
  { // faculty, this school year: 1 book on loan (due at the end of the school year) + 1 Loan-out request = 2 of 3, so 1 more can be requested
    const last = schoolYearLastDay(s.school_year, s.calendar);
    if (last) { loan(p3, faculty, 'Released', `${ago} 09:00:00`, last.date); s.loans.at(-1).due_at = schoolTime(last.date, SCHOOL_YEAR_DUE_TIME); }
    const on = nextOperatingDay(addDays(t, 1), s.calendar).date;
    const l = { id: id('loan'), book_id: c1.id, user_id: faculty.id, accession_no: null, request_type: 'Loan-out', status: 'Pending', borrow_on: last && on <= last.date ? on : null,
      requested_at: stamp(), approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null };
    s.loans.push(l); addAdminNotes(s, l, id, l.requested_at);
  }
  [['Added', 'Accession 7001 to 7003', '2026-11-08 10:42:00'], ['Updated', 'Account U-2', '2026-11-08 10:15:00'], ['Updated', 'Request R1', '2026-11-08 09:58:00'],
    ['Added', 'Disposal reason, book 7120', '2026-11-08 09:30:00'], ['Deleted', 'e-Book, Basic Algebra', '2026-11-07 16:20:00']]
    .forEach(([a, r, c]) => s.logs.push({ id: id('log'), admin_id: admin.id, action: a, record: r, created_at: c }));
  // sample e-books with real, readable content (src/mock/sampleEbooks.js)
  Object.entries(SAMPLES).filter(([, b]) => b.seeded)
    .forEach(([key, b]) => s.ebooks.push({ id: id('ebook'), title: b.title, author: b.author, uploaded_at: '2026-11-07 13:40:00', seed: true, sample: key }));
  addExamples(s, id);
  return s;
}
// Example reading history and pending requests for the demo Student and Faculty accounts.
// Used by seed() and by the version 3 upgrade; it only adds what is missing, so it never duplicates.
function addExamples(s, id) {
  const t = today(), at = (days, hm) => `${addDays(t, -days)} ${hm}:00`;
  const user = email => s.users.find(u => u.email === email && u.status === 'Active');
  const ebook = key => s.ebooks.find(e => e.sample === key);
  const reads = (u, list) => {
    if (!u || s.reads.some(r => r.user_id === u.id)) return; // keep any real reading history
    for (const [key, page, firstDays, lastDays, hm, opens] of list) {
      const e = ebook(key); if (!e) continue;
      const total = samplePages(key);
      s.reads.push({ id: id('read'), user_id: u.id, ebook_id: e.id, title: e.title, author: e.author, first_opened_at: at(firstDays, '08:40'), last_opened_at: at(lastDays, hm),
        last_page: page, total_pages: total, status: page === total ? 'Completed' : 'Reading', opens });
    }
  };
  const pending = (u, title, type, days, hm) => {
    const b = s.books.find(x => x.title === title);
    if (!u || !b || s.loans.some(l => l.user_id === u.id && l.book_id === b.id && ['Pending', 'Approved', 'Released'].includes(l.status))) return;
    const l = { id: id('loan'), book_id: b.id, user_id: u.id, accession_no: null, request_type: type, status: 'Pending', requested_at: days === 0 ? stamp() : at(days, hm), approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null };
    s.loans.push(l);
    s.notifications.push({ id: id('notification'), user_id: u.id, loan_id: l.id, type: 'submitted', title: 'Borrowing request submitted',
      message: `Your ${type} request for "${title}" was sent. It stays Pending until the librarian approves it.`, created_at: l.requested_at, read_at: l.requested_at });
    addAdminNotes(s, l, id, l.requested_at);
  };
  const student = user('student@email.com'), faculty = user('faculty@institution.edu');
  // [sample, last page, first opened (days ago), last opened (days ago), time, times opened]
  reads(student, [['physics', 3, 3, 1, '19:42', 3], ['algebra', 7, 9, 6, '16:05', 4]]);
  reads(faculty, [['earth', 4, 4, 2, '13:20', 2], ['guide', 6, 8, 8, '10:30', 1]]);
  if (student && !s.loans.some(l => l.user_id === student.id && l.status === 'Pending')) pending(student, 'Gen. Physics I', 'Room-use', 0, '');
  pending(faculty, 'Earth Science', 'Room-use', 0, '');
}
const ROLE_LABEL = { student: 'Student', faculty: 'Faculty', admin: 'Head Librarian', librarian: 'Librarian' };
/** What the due date will be when the book is released (on the borrow date, or now), or { error } if it can't be released. */
function dueFor(st, l) {
  const role = st.users.find(u => u.id === l.user_id)?.role;
  const at = l.borrow_on && l.borrow_on > schoolDate() ? new Date(schoolTime(l.borrow_on, DUE_TIME)) : new Date();
  try { return computeDue({ releasedAt: at, requestType: l.request_type, role, calendar: st.calendar, schoolYear: st.school_year }); } catch (e) { return { error: e.message }; }
}
/** The Admin's notification text for a new borrowing request (faculty Loan-out includes the borrow date and the due date). */
function requestNote(st, l) {
  const u = st.users.find(x => x.id === l.user_id), b = st.books.find(x => x.id === l.book_id);
  let message = `${u.full_name} (${ROLE_LABEL[u.role]}) sent a ${l.request_type} request for "${b.title}".`;
  if (l.borrow_on) {
    const d = dueFor(st, l);
    message = `${u.full_name} (${ROLE_LABEL[u.role]}) wants to borrow "${b.title}" on Loan-out. Borrow date: ${fmtDate(l.borrow_on)}. `
      + (d.due_at ? `Due date: ${fmtDateTime(d.due_at)} (end of ${st.school_year.name}).` : d.error);
  }
  return { title: 'New borrowing request', message };
}
function addAdminNotes(st, l, nextId, created_at) {
  st.users.filter(u => ['admin', 'librarian'].includes(u.role) && u.status === 'Active').forEach(a => {
    if (st.notifications.some(n => n.user_id === a.id && n.loan_id === l.id && n.type === 'new_request')) return;
    st.notifications.push({ id: nextId('notification'), user_id: a.id, loan_id: l.id, type: 'new_request', ...requestNote(st, l), created_at, read_at: null });
  });
}
function load() { try { const raw = localStorage.getItem(KEY); if (raw) return migrate(JSON.parse(raw)); } catch { /* ignore */ } return seed(); }
// Upgrade data saved by an older version of the app (version 1 had no Release step, calendar, notifications or reading history)
function migrate(s) {
  for (const k of ['calendar', 'notifications', 'reads']) s[k] ||= [];
  for (const k of ['calendar', 'notification', 'read']) s.seq[k] ||= 0;
  if ((s.version || 1) < 2) {
    s.loans.forEach(l => {
      if (l.status === 'Approved') l.status = 'Released'; // v1 "Approved" meant the book was already on loan
      l.approved_at ??= l.borrowed_at; l.due_at ??= l.due_date ? schoolTime(l.due_date, DUE_TIME) : null;
    });
    s.version = 2;
  }
  if (s.version < 3) { // version 3: sample e-books with real content, example reading history and pending requests
    const next = k => (s.seq[k] = (s.seq[k] || 0) + 1);
    s.ebooks.forEach(e => {
      const key = e.seed && !e.sample && sampleKeyByTitle(e.title);
      if (key) Object.assign(e, { sample: key, author: e.author === 'Author name' ? SAMPLES[key].author : e.author });
    });
    if (!s.ebooks.some(e => e.sample === 'guide' || e.title === SAMPLES.guide.title))
      s.ebooks.push({ id: next('ebook'), title: SAMPLES.guide.title, author: SAMPLES.guide.author, uploaded_at: '2026-11-07 13:40:00', seed: true, sample: 'guide' });
    addExamples(s, next);
    s.version = 3;
  }
  if (s.version < 4) { // version 4: school year; faculty Loan-out due at the end of the school year; borrow date; Admin notifications
    const next = k => (s.seq[k] = (s.seq[k] || 0) + 1), sy = (s.school_year ||= { ...DEFAULT_SCHOOL_YEAR });
    const last = schoolYearLastDay(sy, s.calendar), role = l => s.users.find(u => u.id === l.user_id)?.role;
    s.loans.filter(l => l.request_type === 'Loan-out' && role(l) === 'faculty').forEach(l => {
      // books on loan this school year now follow the new rule (due at the end of the school year)
      if (l.status === 'Released' && last && l.borrowed_at?.slice(0, 10) >= sy.start_date && l.borrowed_at.slice(0, 10) <= last.date)
        Object.assign(l, { due_date: last.date, due_at: schoolTime(last.date, SCHOOL_YEAR_DUE_TIME) });
      // open requests get a borrow date: the first open day from the request date (or today)
      if (['Pending', 'Approved'].includes(l.status) && !l.borrow_on && last) {
        const from = l.requested_at.slice(0, 10) > today() ? l.requested_at.slice(0, 10) : today(), on = nextOperatingDay(from, s.calendar).date;
        if (on <= last.date) l.borrow_on = on;
      }
    });
    s.loans.filter(l => l.status === 'Pending').forEach(l => addAdminNotes(s, l, next, l.requested_at));
    s.version = 4;
  }
  return s;
}
let S = load();
// Added for Head Librarian / Librarian accounts and the enrolment list. Safe to run on new and saved data.
function upgrade() {
  S.categories ||= ['Textbooks', 'Fiction', 'Reference', 'Research and Thesis', 'Filipiniana'];
  if (S.enrollment) return;
  const end = S.school_year.end_date;
  S.users = S.users.filter(u => u.status !== 'Pending'); // no more approvals: eligible people simply sign up again
  S.enrollment = S.users.filter(u => ['student', 'faculty'].includes(u.role) && u.status === 'Active').map(u => ({ school_id: u.school_id, full_name: u.full_name, role: u.role, sy_end: end }));
  S.enrollment.push({ school_id: '2026-0200', full_name: 'Juan Dela Cruz', role: 'student', sy_end: end }, { school_id: 'F-2026-020', full_name: 'Maria Santos', role: 'faculty', sy_end: end });
  const head = S.users.find(u => u.role === 'admin');
  if (head) Object.assign(head, { full_name: 'Head Librarian', email: 'headlibrarian@msunaawan.edu.ph', password: 'head123' });
  S.users.push({ id: ++S.seq.user, role: 'librarian', school_id: 'LIB-01', full_name: 'Librarian', email: 'librarian@msunaawan.edu.ph', password: 'lib123', status: 'Active', created_at: stamp() });
}
// a student whose last enrolled school year has ended moves to the Archive by itself
function archiveSweep() {
  S.users.forEach(u => {
    if (u.role !== 'student' || u.status !== 'Active') return;
    const last = S.enrollment.filter(x => x.school_id === u.school_id).map(x => x.sy_end).sort().pop();
    if (last && last < today()) u.status = 'Archived';
  });
}
// Sample returned loans in the past week, so the "Library Uses" chart has something to show in a demo. Added once.
function demoWeek() {
  if (S.demo_week) return; S.demo_week = true;
  const people = S.users.filter(u => ['student@email.com', 'faculty@institution.edu'].includes(u.email));
  const since = schoolDate(Date.now() - 6 * 864e5);
  // only on top of the built-in demo history, never on data without it
  const demo = S.loans.some(l => l.status === 'Returned' && people.some(p => p.id === l.user_id));
  if (!demo || !S.books.length || S.loans.some(l => l.borrowed_at && l.borrowed_at.slice(0, 10) >= since)) return;
  [[6, 2], [5, 1], [4, 3], [3, 1], [2, 2], [1, 3], [0, 1]].forEach(([ago, n]) => {
    if ([0, 6].includes(new Date(`${schoolDate(Date.now() - ago * 864e5)}T00:00:00Z`).getUTCDay())) return; // library closed on weekends
    for (let i = 0; i < n; i++) {
      const book = S.books[(ago + i) % S.books.length], copy = S.accessions.find(x => x.book_id === book.id);
      const at = schoolStamp(Date.now() - ago * 864e5), day = at.slice(0, 10);
      S.loans.push({ id: ++S.seq.loan, book_id: book.id, user_id: people[i % people.length].id, accession_no: copy?.accession_no || null, request_type: 'Room-use', status: 'Returned',
        requested_at: at, approved_at: at, borrowed_at: at, due_date: day, due_at: schoolTime(day, '17:00'), returned_at: at });
    }
  });
}
// The demo books came with the placeholder "Author name". These names are made up: edit them in Book Management.
function demoAuthors() {
  const names = ['R. Santos', 'M. Dela Cruz', 'J. Reyes', 'A. Bautista', 'L. Garcia'];
  S.books.filter(b => b.author === 'Author name').forEach(b => { b.author = `${names[b.id % names.length]} (sample)`; });
}
upgrade(); demoAuthors(); demoWeek(); archiveSweep();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage full or blocked */ } };
save(); // keep the seeded or upgraded data, so example dates stay the same between visits
export function resetDemoData() {
  Object.keys(localStorage).filter(k => k.startsWith('mylibro:')).forEach(k => localStorage.removeItem(k));
  localStorage.removeItem('token'); localStorage.removeItem('user'); fileCache.clear(); location.assign('/login');
}

const nid = k => ++S.seq[k];
const userOf = id => S.users.find(u => u.id === Number(id));
const bookOf = id => S.books.find(b => b.id === Number(id));
const accOf = no => S.accessions.find(a => a.accession_no === Number(no));
const copies = bid => S.accessions.filter(a => a.book_id === bid && a.status === 'Available').length;
const overdue = l => l.status === 'Released' && !!l.due_at && Date.parse(l.due_at) <= Date.now();
const titleOf = l => bookOf(l.book_id).title;

/* ---------- notifications: created only by real events (one per loan per kind, never duplicated) ---------- */
function notify(user_id, loan_id, type, title, message) {
  if (S.notifications.some(n => n.user_id === user_id && n.loan_id === loan_id && n.type === type)) return false;
  S.notifications.push({ id: nid('notification'), user_id, loan_id, type, title, message, created_at: stamp(), read_at: null });
  return true;
}
/* ---------- Loan-out limits: Students 1 book at a time; Faculty 3 books per school year (Rejected and Cancelled requests don't count) ---------- */
const loanDay = l => l.borrow_on || (l.borrowed_at || l.requested_at || '').slice(0, 10);
function loanOutUse(user) {
  const mine = S.loans.filter(l => l.user_id === user.id && l.request_type === 'Loan-out');
  if (user.role !== 'faculty') return { used: mine.filter(l => ['Pending', 'Approved', 'Released'].includes(l.status)).length, limit: 1, per: 'at a time' };
  const sy = S.school_year;
  const used = mine.filter(l => !['Rejected', 'Cancelled'].includes(l.status) && loanDay(l) >= sy.start_date && loanDay(l) <= sy.end_date).length;
  return { used, limit: FACULTY_LOANOUT_LIMIT, per: sy.name };
}
/** Faculty Loan-out: the day they want to borrow the book. Must be today or later, an open day, and within the school year. */
function checkBorrowDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || Number.isNaN(Date.parse(`${d}T00:00:00Z`))) E(400, 'Choose the date you want to borrow the book.');
  const sy = S.school_year, last = schoolYearLastDay(sy, S.calendar), t = today();
  if (!last || t > last.date) E(409, `${sy.name} has ended. Ask the Admin to set the next school year in School Calendar.`);
  if (d < t) E(400, 'The borrow date cannot be in the past. Choose today or a later date.');
  if (d < sy.start_date || d > last.date) E(400, `Choose a borrow date within ${sy.name}, up to ${fmtDate(last.date)}.`);
  const why = closedReason(d, S.calendar); if (why) E(400, `The library is closed on ${fmtDate(d)} (${why}). Choose another date.`);
  return d;
}
// Due reminders come from each loan's stored due date. A real server runs this on a schedule (see docs/BACKEND_PLAN.md);
// here it runs whenever loans or notifications are loaded.
function sweepReminders(userId) {
  const now = Date.now(); let added = false;
  S.loans.filter(l => l.status === 'Released' && l.due_at && (userId == null || l.user_id === userId)).forEach(l => {
    const due = Date.parse(l.due_at), when = fmtDateTime(l.due_at), t = titleOf(l);
    if (now >= due) added = notify(l.user_id, l.id, 'overdue', 'Book overdue', `"${t}" was due ${when}. Please return it to the library as soon as possible.`) || added;
    else if (schoolDate(new Date(now)) === schoolDate(l.due_at)) added = notify(l.user_id, l.id, 'due_today', 'Book due today', `"${t}" is due today, ${when}.`) || added;
    else if (due - now <= 24 * 3600e3) added = notify(l.user_id, l.id, 'due_reminder', 'Due date reminder', `"${t}" is due ${when}.`) || added;
  });
  if (added) save();
}
const pub = u => ({ id: u.id, role: u.role, school_id: u.school_id, full_name: u.full_name, email: u.email, status: u.status });
const log = (adminId, action, record) => S.logs.push({ id: nid('log'), admin_id: adminId, action, record, created_at: stamp() });

/* sample PDF generator (so the e-book viewer works without any file hosting) */
function makePdf(title, pages = 3) {
  const esc = t => String(t).replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1');
  const objs = []; const kids = []; let n = 4;
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>'; objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  for (let i = 1; i <= pages; i++) {
    const lines = ['Sample e-book content for the myLibro demo.', 'This page is generated by the app, so the reader works', 'without any file hosting. Upload a real PDF in', 'E-Book Management to replace it.'];
    const c = `BT /F1 24 Tf 72 720 Td (${esc(title)}) Tj ET BT /F1 16 Tf 72 680 Td (Chapter ${i}) Tj ET `
      + lines.map((t, k) => `BT /F1 12 Tf 72 ${640 - k * 20} Td (${esc(t)}) Tj ET`).join(' ') + ` BT /F1 10 Tf 280 60 Td (Page ${i} of ${pages}) Tj ET`;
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

/* Sessions and login rules. NOTE: this runs in the browser; a real server must enforce the same rules. */
const SESSION_HOURS = 8, MAX_TRIES = 5, LOCK_MINUTES = 5;
export function startSession(id) {
  const token = crypto.randomUUID(); S.sessions ||= {}; S.sessions[token] = { id, expires: Date.now() + SESSION_HOURS * 3600000 };
  return token;
}
function signIn(name, password, roles) {
  const key = String(name || '').trim().toLowerCase(); S.tries ||= {}; S.sessions ||= {};
  const t = S.tries[key] || { n: 0, until: 0 };
  if (t.until > Date.now()) E(429, `Too many failed attempts. Try again in ${LOCK_MINUTES} minutes.`);
  // staff may type their Admin ID or their email (used as the username); students and faculty use email
  const u = S.users.find(x => x.email.toLowerCase() === key || (roles.includes('admin') && ['admin', 'librarian'].includes(x.role) && x.school_id.toLowerCase() === key));
  if (!u || u.password !== (password || '') || u.status !== 'Active') {
    t.n += 1; if (t.n >= MAX_TRIES) Object.assign(t, { n: 0, until: Date.now() + LOCK_MINUTES * 60000 });
    S.tries[key] = t; save(); E(401, roles.includes('admin') ? 'Incorrect username, Admin ID or password. Try again.' : 'Incorrect email or password. Try again.');
  }
  delete S.tries[key];
  if (!roles.includes(u.role)) { save(); E(403, 'Access denied. This account cannot sign in on this page.'); } // role comes from the account record
  return { token: startSession(u.id), user: pub(u) };
}
route('POST', '/auth/admin-login', null, ({ body }) => signIn(body.username, body.password, ['admin', 'librarian']));
route('POST', '/auth/login', null, ({ body }) => signIn(body.email, body.password, ['student', 'faculty']));
route('POST', '/auth/logout', null, () => { delete S.sessions?.[localStorage.getItem('token')]; return {}; });

route('POST', '/auth/signup', null, ({ body }) => {
  const { role, school_id, full_name, email, password } = body, bad = 'A field is empty, the data is invalid, or the ID already has an account.';
  if (!['student', 'faculty'].includes(role) || ![school_id, full_name, email, password].every(v => v && String(v).trim()) || !/^\S+@\S+\.\S+$/.test(email)) E(400, bad);
  if (S.users.some(u => u.school_id === school_id || u.email.toLowerCase() === email.trim().toLowerCase())) E(409, bad);
  const en = S.enrollment.find(x => x.role === role && x.school_id === school_id.trim() && x.full_name.toLowerCase() === full_name.trim().toLowerCase() && x.sy_end >= today());
  if (!en) E(403, 'Your account type, ID and name do not match the list for this school year. Please ask the Head Librarian.');
  S.users.push({ id: nid('user'), role, school_id, full_name: en.full_name, email, password, status: 'Active', created_at: stamp() });
  return { message: 'Account created. You can sign in now.' };
});

/* profile drop-down: Edit Profile and Change Password (any signed-in role) */
route('PATCH', '/me', [], ({ user, body }) => {
  const full_name = String(body.full_name || '').trim(), email = String(body.email || '').trim();
  if (!full_name || !/^\S+@\S+\.\S+$/.test(email)) E(400, 'A field is empty or the email is not valid.');
  if (S.users.some(u => u.id !== user.id && u.email.toLowerCase() === email.toLowerCase())) E(409, 'This email is already used by another account.');
  user.full_name = full_name; user.email = email;
  if (['admin', 'librarian'].includes(user.role)) log(user.id, 'Updated', `Own profile, U-${user.id}`);
  return { message: 'Profile updated.', user: pub(user) };
});
route('PATCH', '/me/password', [], ({ user, body }) => {
  const next = String(body.next || '');
  if (user.password !== (body.current || '')) E(400, 'Your current password is wrong.');
  if (next.length < 6) E(400, 'The new password must have at least 6 characters.');
  if (next === user.password) E(400, 'The new password must be different from the current one.');
  user.password = next;
  if (['admin', 'librarian'].includes(user.role)) log(user.id, 'Updated', `Own password, U-${user.id}`);
  return { message: 'Password changed. Use the new password the next time you sign in.' };
});

/* ---------- User Management: enrolment list, archive, librarian accounts, clearance ---------- */
const HEAD = ['admin'], STAFF = ['admin', 'librarian'];
const openLoans = uid => S.loans.filter(l => l.user_id === uid && l.status === 'Released').length;
const enrolOf = u => S.enrollment.filter(x => x.school_id === u.school_id).sort((a, b) => b.sy_end.localeCompare(a.sy_end))[0];
const person = u => ({ ...pub(u), sy_end: enrolOf(u)?.sy_end || null, unreturned: openLoans(u.id) });
route('GET', '/accounts', HEAD, () => S.users.filter(u => ['student', 'faculty'].includes(u.role)).map(person));
route('GET', '/enrollment', HEAD, () => [...S.enrollment].reverse().map(x => ({ ...x, registered: S.users.some(u => u.school_id === x.school_id) })));
function enrol({ school_id, full_name, role, sy_end }) {
  school_id = String(school_id || '').trim(); full_name = String(full_name || '').trim();
  if (!school_id || !full_name || !['student', 'faculty'].includes(role) || !/^\d{4}-\d{2}-\d{2}$/.test(sy_end || '') || sy_end < today()) E(400, 'Give an ID, a full name, a role, and a school year end date that has not passed.');
  const same = S.enrollment.find(x => x.school_id === school_id && x.sy_end === sy_end);
  if (same) Object.assign(same, { full_name, role }); else S.enrollment.push({ school_id, full_name, role, sy_end });
  const u = S.users.find(x => x.school_id === school_id && x.role === role);
  if (u && u.status === 'Archived') u.status = 'Active'; // enrolled again: the account is enabled
}
route('POST', '/enrollment', HEAD, ({ user, body }) => {
  const rows = body.rows || []; if (!rows.length) E(400, 'No records to add.');
  rows.forEach(enrol); log(user.id, 'Added', `Enrolment list, ${rows.length} record(s)`);
  return { message: `${rows.length} record(s) saved.` };
});
route('POST', '/accounts/:id/enable', HEAD, ({ user, params }) => {
  const u = userOf(params.id); if (!u) E(404, 'Account not found.');
  enrol({ ...u, sy_end: S.school_year.end_date }); u.status = 'Active'; log(user.id, 'Updated', `Enabled account U-${u.id}`);
  return { message: 'Account enabled.' };
});
route('GET', '/librarians', HEAD, () => S.users.filter(u => u.role === 'librarian').map(pub));
route('POST', '/librarians', HEAD, ({ user, body }) => {
  const full_name = String(body.full_name || '').trim(), email = String(body.email || '').trim(), password = String(body.password || '');
  if (!full_name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6 || S.users.some(u => u.email === email)) E(400, 'Use a name, a new email, and a password of at least 6 characters.');
  const n = nid('user'); S.users.push({ id: n, role: 'librarian', school_id: `LIB-${n}`, full_name, email, password, status: 'Active', created_at: stamp() });
  log(user.id, 'Added', `Librarian ${full_name}`); return { message: 'Librarian added.' };
});
route('PATCH', '/librarians/:id', HEAD, ({ user, params, body }) => {
  const u = userOf(params.id); if (!u || u.role !== 'librarian') E(404, 'Librarian not found.');
  u.status = body.active ? 'Active' : 'Deactivated'; log(user.id, 'Updated', `Librarian ${u.full_name}: ${u.status}`); return { message: 'Changes saved.' };
});
route('GET', '/clearance', STAFF, () => S.users.filter(u => ['student', 'faculty'].includes(u.role)).map(person));
route('PUT', '/books/:id', STAFF, ({ user, params, body }) => {
  const b = bookOf(params.id), title = String(body.title || '').trim(), author = String(body.author || '').trim();
  if (!b || !title || !author) E(400, 'Title and author are required.');
  Object.assign(b, { title, author }); log(user.id, 'Edited', `Book, ${title}`); return { message: 'Book updated.' };
});

route('GET', '/books', [], () => [...S.books].sort((a, b) => a.title.localeCompare(b.title)).map(b => {
  const n = copies(b.id); return { id: b.id, title: b.title, author: b.author, lending_type: b.lending_type, copies_left: n, status: n > 0 ? 'Available' : 'Borrowed' };
}));
route('POST', '/books/accession', ['admin', 'librarian'], ({ user, body }) => {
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
  const facultyLoan = user.role === 'faculty' && body.request_type === 'Loan-out';
  if (body.request_type === 'Loan-out') {
    const q = loanOutUse(user);
    if (q.used >= q.limit) E(409, facultyLoan ? `You have reached the limit of ${q.limit} Loan-out books for ${q.per}.` : err);
  }
  if (S.loans.some(l => l.user_id === user.id && l.book_id === b.id && ['Pending', 'Approved', 'Released'].includes(l.status))) E(409, 'You already have a request or a loan for this book.');
  const borrow_on = facultyLoan ? checkBorrowDate(body.borrow_on) : null;
  const l = { id: nid('loan'), book_id: b.id, user_id: user.id, accession_no: null, request_type: body.request_type, status: 'Pending', borrow_on, requested_at: stamp(), approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null };
  S.loans.push(l);
  let dates = '';
  if (borrow_on) { const d = dueFor(S, l); dates = ` Borrow date: ${fmtDate(borrow_on)}. If approved, it is due ${fmtDateTime(d.due_at)} (end of ${S.school_year.name}).`; }
  notify(user.id, l.id, 'submitted', 'Borrowing request submitted', `Your ${l.request_type} request for "${b.title}" was sent.${dates} It stays Pending until the librarian approves it.`);
  addAdminNotes(S, l, nid, l.requested_at);
  return { message: `Request sent.${dates} It stays Pending until the Admin approves it.` };
});
// What the Request to Borrow form needs: the school year, the faculty due date, the borrow date range and the Loan-out count.
route('GET', '/loans/policy', ['student', 'faculty'], ({ user }) => {
  const sy = S.school_year, last = schoolYearLastDay(sy, S.calendar), t = today();
  const first = nextOperatingDay(t > sy.start_date ? t : sy.start_date, S.calendar).date;
  let due = null, error = null;
  if (user.role === 'faculty') { try { due = computeDue({ role: 'faculty', schoolYear: sy, calendar: S.calendar }); } catch (e) { error = e.message; } }
  return { today: t, school_year: sy, last_day: last?.date || null, first_borrow_day: last && first <= last.date ? first : null, due, error, loanout: loanOutUse(user),
    calendar: S.calendar.map(c => ({ name: c.name, start_date: c.start_date, end_date: c.end_date })) };
});
route('GET', '/loans/mine', ['student', 'faculty'], ({ user }) => { sweepReminders(user.id); return S.loans.filter(l => l.user_id === user.id).sort((a, b) => b.id - a.id).map(l => ({
  id: l.id, title: titleOf(l), request_type: l.request_type, status: l.status, borrow_on: l.borrow_on || null, requested_at: l.requested_at, approved_at: l.approved_at, borrowed_at: l.borrowed_at,
  due_date: l.due_date, due_at: l.due_at, returned_at: l.returned_at, overdue: overdue(l),
  due_expected: ['Pending', 'Approved'].includes(l.status) && l.borrow_on ? dueFor(S, l).due_at || null : null })); });
route('GET', '/loans', ['admin', 'librarian'], () => { sweepReminders(null); return [...S.loans].sort((a, b) => b.id - a.id).map(l => ({
  id: l.id, title: titleOf(l), user_id: `U-${l.user_id}`, full_name: userOf(l.user_id).full_name, role: userOf(l.user_id).role, request_type: l.request_type, status: l.status,
  borrow_on: l.borrow_on || null, requested_at: l.requested_at, approved_at: l.approved_at, borrowed_at: l.borrowed_at, due_date: l.due_date, due_at: l.due_at, returned_at: l.returned_at, overdue: overdue(l),
  // the due date the loan will get when released (on the borrow date, or now): same rule as the Release action
  due_if_released: ['Pending', 'Approved'].includes(l.status) ? dueFor(S, l) : null })); });
route('PATCH', '/loans/:id/:act', ['admin', 'librarian'], ({ user, params }) => {
  const { id, act } = params, l = S.loans.find(x => x.id === Number(id)), bad = 'The request is no longer valid, or the book is already returned.';
  if (!l) E(409, bad);
  const t = titleOf(l); let message = 'Updated successfully.';
  if (act === 'approve') { // reserve a copy; the loan (and its due date) starts only at Release
    if (l.status !== 'Pending') E(409, bad);
    const a = S.accessions.find(x => x.book_id === l.book_id && x.status === 'Available'); if (!a) E(409, 'No copy is available to reserve right now.');
    a.status = 'Reserved'; Object.assign(l, { status: 'Approved', accession_no: a.accession_no, approved_at: stamp() });
    notify(l.user_id, l.id, 'approved', 'Borrowing request approved', `Your request for "${t}" was approved. A copy is reserved for you: pick it up at the library. The due date starts when the book is released to you.`);
    message = `Request R${id} approved. Copy ${a.accession_no} is reserved; click Release when the borrower picks it up.`;
  } else if (act === 'reject') {
    if (l.status !== 'Pending') E(409, bad);
    Object.assign(l, { status: 'Rejected', approved_at: stamp() });
    notify(l.user_id, l.id, 'rejected', 'Borrowing request rejected', `Your request for "${t}" was not approved. Please ask the librarian for details.`);
  } else if (act === 'release') { // actual loan-out: the due date is calculated once, here
    if (l.status !== 'Approved' || l.borrowed_at) E(409, bad);
    let d; try { d = computeDue({ releasedAt: new Date(), requestType: l.request_type, role: userOf(l.user_id).role, calendar: S.calendar, schoolYear: S.school_year }); } catch (e) { E(409, e.message); }
    accOf(l.accession_no).status = 'Borrowed';
    Object.assign(l, { status: 'Released', borrowed_at: stamp(), due_date: d.due_date, due_at: d.due_at });
    const why = d.end_of_school_year ? ` (end of ${S.school_year.name})` : d.adjusted ? ` (moved past ${[...new Set(d.skipped.map(x => x.reason))].join(', ')})` : '';
    notify(l.user_id, l.id, 'released', 'Book released to you', `"${t}" is now loaned to you (${l.request_type}). Return it by ${fmtDateTime(d.due_at)}${why}.`);
    message = `Released. Due ${fmtDateTime(d.due_at)}${why}.`;
  } else if (act === 'cancel') { // approved but never picked up
    if (l.status !== 'Approved') E(409, bad);
    accOf(l.accession_no).status = 'Available'; l.status = 'Cancelled';
    notify(l.user_id, l.id, 'cancelled', 'Reservation cancelled', `The reserved copy of "${t}" was released back to the shelf because it was not picked up.`);
  } else if (act === 'return') {
    if (l.status !== 'Released') E(409, bad);
    accOf(l.accession_no).status = 'Available'; Object.assign(l, { status: 'Returned', returned_at: stamp() });
    notify(l.user_id, l.id, 'returned', 'Book returned', `"${t}" was returned on ${fmtDateTime(l.returned_at)}. Thank you!`);
  } else E(404, 'Unknown action');
  log(user.id, 'Updated', `Request R${id}`);
  return { message };
});

route('GET', '/stats', ['admin', 'librarian'], () => ({ borrowers: S.users.filter(u => ['student', 'faculty'].includes(u.role) && u.status === 'Active').length, borrowed: S.loans.filter(l => l.status === 'Released').length,
  books: S.accessions.filter(a => a.status !== 'Disposed').length, overdue: S.loans.filter(l => l.status === 'Released' && overdue(l)).length, pending: S.loans.filter(l => l.status === 'Pending').length }));
route('GET', '/logs', ['admin'], () => [...S.logs].reverse().slice(0, 200).map(l => ({ admin: userOf(l.admin_id).full_name, action: l.action, record: l.record, date: l.created_at.slice(0, 10), time: l.created_at.slice(11, 19) })));

route('GET', '/accessions/search', ['admin', 'librarian'], ({ q }) => {
  const s = String(q.q || '').trim().toLowerCase(); if (!s) return [];
  return S.accessions.filter(a => a.status !== 'Disposed' && (String(a.accession_no) === s || bookOf(a.book_id).title.toLowerCase().includes(s))).slice(0, 20)
    .map(a => ({ accession_no: a.accession_no, title: bookOf(a.book_id).title, status: a.status }));
});
route('POST', '/disposals', ['admin', 'librarian'], ({ user, body }) => {
  const { accession_no, reason, other_reason } = body, a = accOf(accession_no);
  if (!['Damaged', 'Lost', 'Outdated', 'Other'].includes(reason)) E(400, 'No reason selected.');
  if (reason === 'Other' && !String(other_reason || '').trim()) E(400, 'Please type the other reason.');
  if (!a || a.status === 'Disposed') E(400, 'Book not found, or already disposed.');
  if (a.status === 'Borrowed') E(409, 'This book is currently borrowed. Mark it returned first.');
  if (a.status === 'Reserved') E(409, 'This copy is reserved for a borrower. Cancel the reservation first.');
  a.status = 'Disposed';
  S.disposals.push({ id: nid('disposal'), accession_no: a.accession_no, reason, other_reason: reason === 'Other' ? other_reason.trim() : null, admin_id: user.id });
  log(user.id, 'Added', `Disposal reason, book ${a.accession_no}`);
  return { message: 'Disposal saved.' };
});
route('GET', '/disposals', ['admin', 'librarian'], () => [...S.disposals].reverse().map(d => ({ accession_no: d.accession_no, title: bookOf(accOf(d.accession_no).book_id).title, reason: d.reason === 'Other' ? `Other: ${d.other_reason}` : d.reason, status: 'Disposed' })));

route('POST', '/inventory/check', ['admin', 'librarian'], ({ body }) => {
  const a = accOf(body.number);
  if (!a) E(400, 'Unknown accession/log number.');
  if (a.status === 'Disposed') E(400, 'This number belongs to a disposed book.');
  return { ok: true };
});
route('POST', '/inventory/count', ['admin', 'librarian'], ({ user, body }) => {
  const nums = [...new Set((body.numbers || []).map(Number))];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.count_date || '') || !nums.length || nums.some(n => !Number.isInteger(n))) E(400, 'Enter a date and at least one valid number.');
  if (nums.some(n => !accOf(n))) E(400, 'Unknown accession/log number.');
  const c = { id: nid('count'), count_date: body.count_date, admin_id: user.id, items: nums };
  S.counts.push(c); log(user.id, 'Added', `Inventory count: ${body.count_date}`);
  return { id: c.id, message: 'Count saved.' };
});
// Recorded = books expected in the library (Available, Missing, or Reserved at the desk). Borrowed and Disposed books are not expected.
route('GET', '/inventory/reconcile/:id', ['admin', 'librarian'], ({ params }) => {
  const c = S.counts.find(x => x.id === Number(params.id)); if (!c) E(404, 'Count not found.');
  const expected = S.accessions.filter(a => ['Available', 'Missing', 'Reserved'].includes(a.status));
  const items = expected.filter(a => !c.items.includes(a.accession_no)).map(a => ({ accession_no: a.accession_no, title: bookOf(a.book_id).title, collection_type: bookOf(a.book_id).collection_type }));
  return { recorded: expected.length, found: expected.length - items.length, missing: items.length, items };
});

route('GET', '/reports', ['admin'], ({ q }) => {
  const month = /^\d{4}-\d{2}$/.test(q.month || '') ? q.month : today().slice(0, 7);
  const done = S.loans.filter(l => ['Released', 'Returned'].includes(l.status) && ym(l.borrowed_at) === month);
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
  return { month, borrowers: S.users.filter(u => ['student', 'faculty'].includes(u.role) && u.status === 'Active').length, borrowed: S.loans.filter(l => l.status === 'Released').length,
    topBorrower: pick(done.filter(l => l.request_type === 'Loan-out'), l => userOf(l.user_id).full_name),
    topUser: pick(S.loans.filter(l => ym(l.requested_at) === month), l => userOf(l.user_id).full_name),
    mostBorrowed: usage[0]?.title || null,
    area: pick(done.filter(l => bookOf(l.book_id).rightful_place), l => bookOf(l.book_id).rightful_place), // shelf/section of books borrowed
    usage, perFaculty, perMonth };
});

const meta = e => ({ id: e.id, title: e.title, author: e.author, uploaded_at: e.uploaded_at,
  category: e.category || (e.sample === 'guide' ? 'Reference' : 'Textbooks'), description: e.description || '', access: e.access || 'all' });
const canRead = (e, u) => !e.access || e.access === 'all' || e.access === u.role;
const extra = body => ({ description: String(body.get('description') || '').trim(), access: ['student', 'faculty'].includes(body.get('access')) ? body.get('access') : 'all' });
route('GET', '/ebooks/categories', [], () => S.categories);
route('POST', '/ebooks/categories', ['admin'], ({ body }) => { const n = String(body.name || '').trim(); if (!n || S.categories.includes(n)) E(400, 'Give a new category name.'); S.categories.push(n); return { message: 'Category added.' }; });
route('DELETE', '/ebooks/categories/:name', ['admin'], ({ params }) => { if (S.ebooks.some(e => meta(e).category === params.name)) E(400, 'Move its e-books to another category first.'); S.categories = S.categories.filter(c => c !== params.name); return { message: 'Category removed.' }; });
route('GET', '/ebooks/activity', ['admin'], () => S.reads.map(r => ({ name: userOf(r.user_id)?.full_name, title: r.title, opens: r.opens || 1, page: r.last_page, last: r.last_opened_at })).sort((a, b) => b.last.localeCompare(a.last)));
const badFile = 'Wrong file, upload error, or invalid data.';
route('GET', '/ebooks', ['admin', 'librarian'], () => [...S.ebooks].sort((a, b) => a.title.localeCompare(b.title)).map(meta));
route('POST', '/ebooks', ['admin'], async ({ user, body }) => {
  const title = String(body.get('title') || '').trim(), author = String(body.get('author') || '').trim(), file = body.get('file');
  if (!file || file.type !== 'application/pdf' || file.size > 25 * 1024 * 1024 || !title || !author) E(400, badFile);
  const e = { id: nid('ebook'), title, author, category: String(body.get('category') || 'Textbooks'), ...extra(body), uploaded_at: stamp(), seed: false };
  S.ebooks.push(e); await keepFile(e.id, file); log(user.id, 'Added', `e-Book, ${title}`);
  return { message: 'e-Book saved.' };
});
route('PUT', '/ebooks/:id', ['admin'], async ({ user, params, body }) => {
  const e = S.ebooks.find(x => x.id === Number(params.id)), title = String(body.get('title') || '').trim(), author = String(body.get('author') || '').trim(), file = body.get('file');
  if (!e || !title || !author || (file && (file.type !== 'application/pdf' || file.size > 25 * 1024 * 1024))) E(400, badFile);
  Object.assign(e, { title, author }, extra(body)); if (body.get('category')) e.category = String(body.get('category')); if (file) { e.seed = false; e.sample = null; await keepFile(e.id, file); }
  log(user.id, 'Edited', `e-Book, ${title}`);
  return { message: 'e-Book updated.' };
});
route('DELETE', '/ebooks/:id', ['admin'], ({ user, params }) => {
  const i = S.ebooks.findIndex(x => x.id === Number(params.id)); if (i < 0) E(404, 'e-Book not found.');
  const [e] = S.ebooks.splice(i, 1); fileCache.delete(e.id); try { localStorage.removeItem(FKEY + e.id); } catch { /* ignore */ }
  log(user.id, 'Deleted', `e-Book, ${e.title}`);
  return { message: 'e-Book removed.' };
});

/* ---------- e-Book reader (Students and Faculty): catalog, opening, progress, own reading history ---------- */
const readOf = (uid, eid) => S.reads.find(r => r.user_id === uid && r.ebook_id === eid);
const readOut = r => r && ({ last_page: r.last_page, total_pages: r.total_pages, status: r.status, first_opened_at: r.first_opened_at, last_opened_at: r.last_opened_at });
route('GET', '/ebooks/library', ['student', 'faculty'], ({ user }) => [...S.ebooks].filter(e => canRead(e, user)).sort((a, b) => a.title.localeCompare(b.title))
  .map(e => ({ ...meta(e), progress: readOut(readOf(user.id, e.id)) || null })));
route('POST', '/ebooks/:id/open', ['student', 'faculty'], ({ user, params }) => {
  const e = S.ebooks.find(x => x.id === Number(params.id)); if (!e || !canRead(e, user)) E(404, 'This e-book is not available.');
  let r = readOf(user.id, e.id);
  if (r) Object.assign(r, { last_opened_at: stamp(), opens: (r.opens || 1) + 1, title: e.title, author: e.author });
  else S.reads.push(r = { id: nid('read'), user_id: user.id, ebook_id: e.id, title: e.title, author: e.author, first_opened_at: stamp(), last_opened_at: stamp(), last_page: 1, total_pages: null, status: 'Reading', opens: 1 });
  return { ...meta(e), progress: readOut(r) };
});
route('PATCH', '/ebooks/:id/progress', ['student', 'faculty'], ({ user, params, body }) => {
  const r = readOf(user.id, Number(params.id)), page = Number(body.page), total = Number(body.total);
  if (!r) E(404, 'Open the e-book first.');
  if (!Number.isInteger(total) || total < 1 || total > 10000 || !Number.isInteger(page) || page < 1 || page > total) E(400, 'Invalid page.');
  // Completed = the reader reached the last page (stays Completed after that)
  Object.assign(r, { last_page: page, total_pages: total, last_opened_at: stamp(), status: r.status === 'Completed' || page === total ? 'Completed' : 'Reading' });
  return { progress: readOut(r) };
});
route('GET', '/ebooks/history/mine', ['student', 'faculty'], ({ user }) => S.reads.filter(r => r.user_id === user.id)
  .sort((a, b) => b.last_opened_at.localeCompare(a.last_opened_at))
  .map(r => ({ ebook_id: r.ebook_id, title: r.title, author: r.author, ...readOut(r), available: S.ebooks.some(e => e.id === r.ebook_id) })));

/* ---------- notifications (Students and Faculty see only their own) ---------- */
const noteOut = n => ({ id: n.id, type: n.type, title: n.title, message: n.message, created_at: n.created_at, read: !!n.read_at, loan_id: n.loan_id });
route('GET', '/notifications/mine', ['admin', 'librarian', 'student', 'faculty'], ({ user }) => {
  sweepReminders(user.id);
  const mine = S.notifications.filter(n => n.user_id === user.id).sort((a, b) => b.id - a.id);
  return { unread: mine.filter(n => !n.read_at).length, items: mine.map(noteOut) };
});
route('PATCH', '/notifications/read-all', ['admin', 'librarian', 'student', 'faculty'], ({ user }) => {
  S.notifications.filter(n => n.user_id === user.id && !n.read_at).forEach(n => { n.read_at = stamp(); });
  return { message: 'All notifications marked as read.' };
});
route('PATCH', '/notifications/:id/read', ['admin', 'librarian', 'student', 'faculty'], ({ user, params }) => {
  const n = S.notifications.find(x => x.id === Number(params.id) && x.user_id === user.id); if (!n) E(404, 'Notification not found.');
  n.read_at ||= stamp(); return { message: 'Marked as read.' };
});

/* ---------- School Calendar: holidays and closed days (everyone can read; only the Admin can change) ---------- */
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const calOut = c => ({ id: c.id, name: c.name, type: c.type, start_date: c.start_date, end_date: c.end_date, created_at: c.created_at });
function calendarInput(body, selfId) {
  const name = String(body.name || '').trim(), type = body.type, start = body.start_date, end = body.end_date || null;
  if (!name || name.length > 80) E(400, 'Type a name (up to 80 characters).');
  if (!['Holiday', 'Closed'].includes(type)) E(400, 'Choose Holiday or School closed day.');
  if (!isDate(start) || (end && !isDate(end))) E(400, 'Choose a valid start date (and end date, if any).');
  if (end && end < start) E(400, 'The end date must be on or after the start date.');
  if (end && (Date.parse(end) - Date.parse(start)) / 864e5 > 366) E(400, 'An entry can cover at most one year.');
  const endOrStart = end || start;
  if (S.calendar.some(c => c.id !== selfId && c.name.toLowerCase() === name.toLowerCase() && c.start_date === start && (c.end_date || c.start_date) === endOrStart))
    E(409, 'This entry already exists.');
  return { name, type, start_date: start, end_date: end && end !== start ? end : null };
}
route('GET', '/school-year', [], () => ({ ...S.school_year, last_day: schoolYearLastDay(S.school_year, S.calendar)?.date || null }));
route('PUT', '/school-year', ['admin'], ({ user, body }) => {
  const name = String(body.name || '').trim(), { start_date, end_date } = body;
  const okDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
  if (!name || !okDate(start_date) || !okDate(end_date)) E(400, 'Enter the school year name, its first day and its last day.');
  if (end_date <= start_date) E(400, 'The last day must be after the first day.');
  if (addDays(start_date, 400) < end_date) E(400, 'A school year cannot be longer than 13 months. Check the dates.');
  const sy = { name, start_date, end_date }, last = schoolYearLastDay(sy, S.calendar);
  if (!last) E(400, 'The library has no open day in that school year. Check the dates and the School Calendar.');
  S.school_year = sy;
  // faculty Loan-out books on loan in this school year are due at its end, so they follow the new end date
  const due_at = schoolTime(last.date, SCHOOL_YEAR_DUE_TIME), moved = S.loans.filter(l => l.status === 'Released' && l.request_type === 'Loan-out'
    && userOf(l.user_id)?.role === 'faculty' && l.borrowed_at.slice(0, 10) >= start_date && l.borrowed_at.slice(0, 10) <= end_date && l.due_at !== due_at);
  moved.forEach(l => Object.assign(l, { due_date: last.date, due_at }));
  log(user.id, 'Updated', `School year: ${name} (${fmtDate(start_date)} to ${fmtDate(end_date)})`);
  return { message: `School year saved. Faculty Loan-out books are due ${fmtDateTime(due_at)}.${moved.length ? ` ${moved.length} borrowed book${moved.length > 1 ? 's were' : ' was'} updated to this due date.` : ''}` };
});
route('GET', '/calendar', [], () => [...S.calendar].sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id - b.id).map(calOut));
route('POST', '/calendar', ['admin'], ({ user, body }) => {
  const c = { id: nid('calendar'), ...calendarInput(body, null), created_by: user.id, created_at: stamp() };
  S.calendar.push(c); log(user.id, 'Added', `School calendar, ${c.name}`);
  return { message: 'Calendar entry saved. Due dates for books released from now on will skip it.', entry: calOut(c) };
});
route('PUT', '/calendar/:id', ['admin'], ({ user, params, body }) => {
  const c = S.calendar.find(x => x.id === Number(params.id)); if (!c) E(404, 'Calendar entry not found.');
  Object.assign(c, calendarInput(body, c.id)); log(user.id, 'Edited', `School calendar, ${c.name}`);
  return { message: 'Calendar entry updated.', entry: calOut(c) };
});
route('DELETE', '/calendar/:id', ['admin'], ({ user, params }) => {
  const i = S.calendar.findIndex(x => x.id === Number(params.id)); if (i < 0) E(404, 'Calendar entry not found.');
  const [c] = S.calendar.splice(i, 1); log(user.id, 'Deleted', `School calendar, ${c.name}`);
  return { message: 'Calendar entry deleted.' };
});

/* ---------- public API (same signatures the pages already use) ---------- */
const sessionUser = () => {
  const x = S.sessions?.[localStorage.getItem('token')];
  return x && x.expires > Date.now() ? userOf(x.id) : null;
};
// the signed-in account, read from the trusted record (not from anything the page stored about the role)
export const currentUser = () => { archiveSweep(); const u = sessionUser(); return u && u.status === 'Active' ? pub(u) : null; };
export async function api(path, { method = 'GET', body } = {}) {
  await new Promise(r => setTimeout(r, 120)); // small delay so loading states are visible, like a real API
  const [p, qs] = path.split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
  archiveSweep();
  for (const r of R) {
    if (r.method !== method) continue;
    const m = r.re.exec(p); if (!m) continue;
    let user = null;
    if (r.roles) {
      user = sessionUser(); if (!user) E(401, 'Not signed in');
      if (user.status !== 'Active') E(401, 'Your account is not active. Please contact the library.');
      if (r.roles.length && !r.roles.includes(user.role)) E(403, 'Forbidden');
    }
    const out = await r.fn({ user, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])), q, body: body instanceof FormData ? body : (body || {}) });
    if (method !== 'GET') save();
    return out;
  }
  return E(404, 'Not found');
}
export async function apiBlob(path) {
  await new Promise(r => setTimeout(r, 120));
  const user = sessionUser();
  if (!user || user.status !== 'Active' || !['admin', 'librarian', 'student', 'faculty'].includes(user.role)) E(401, 'Sign in with an active MSU at Naawan-IDS account to read e-books.');
  const m = /^\/ebooks\/(\d+)\/file$/.exec(path); const e = m && S.ebooks.find(x => x.id === Number(m[1]));
  if (!e || (['student', 'faculty'].includes(user.role) && !canRead(e, user))) E(404, 'Could not open the e-book.');
  if (e.sample && SAMPLES[e.sample]) return buildSamplePdf(e.sample); // built-in sample e-book
  if (e.seed) return makePdf(e.title, 6);
  if (fileCache.has(e.id)) return fileCache.get(e.id);
  const url = localStorage.getItem(FKEY + e.id);
  if (url) return (await fetch(url)).blob();
  return E(404, 'This file is no longer available in the demo. Please upload it again.');
}
