// Tests for the mock API: permissions, the Release step and due dates, School Calendar, notifications, e-book reading history.
// Run with: npm test   (the clock is set to fixed school times so the results never depend on today's date)
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map(); // minimal localStorage for Node
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
const at = s => Date.parse(s);
mock.timers.enable({ apis: ['Date'], now: at('2026-12-18T14:00:00+08:00') }); // Friday 2:00 PM, Manila
let signedIn; // jumping the clock would expire the session, so start a fresh one
const setNow = s => { mock.timers.setTime(at(s)); if (signedIn) localStorage.setItem('token', startSession(signedIn)); };
const { api, apiBlob, startSession } = await import('./mockApi.js');

const as = async who => { // sign in and keep the token, like the app does
  const r = who.role === 'admin' ? await api('/auth/admin-login', { method: 'POST', body: { username: who.login, password: who.pw } })
    : await api('/auth/login', { method: 'POST', body: { role: who.role, email: who.login, password: who.pw } });
  localStorage.setItem('token', r.token); signedIn = r.user.id; return r.user;
};
const ADMIN = { role: 'admin', login: 'headlibrarian@msunaawan.edu.ph', pw: 'head123' };
const rejects = (p, status) => assert.rejects(p, e => e.status === status);
const bookId = async title => (await api('/books')).find(b => b.title === title).id;
const myNotes = async () => (await api('/notifications/mine')).items;
let n = 0;
async function newUser(role, sy_end = '2030-01-01') { // Head Librarian enrols, then the person signs up
  n += 1; const email = `t${n}@test.edu`;
  await as(ADMIN); await api('/enrollment', { method: 'POST', body: { rows: [{ school_id: `T-${n}`, full_name: `Test ${role} ${n}`, role, sy_end }] } });
  await api('/auth/signup', { method: 'POST', body: { role, school_id: `T-${n}`, full_name: `Test ${role} ${n}`, email, password: 'test123' } });
  await as(ADMIN); const id = (await api('/accounts')).find(u => u.email === email).id;
  return { role, login: email, pw: 'test123', id };
}
const schoolToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
async function borrow(user, title, type = 'Loan-out') { // request -> approve -> release; returns the loan as the borrower sees it
  const borrow_on = user.role === 'faculty' && type === 'Loan-out' ? schoolToday() : undefined; // faculty Loan-out: borrow today
  await as(user); await api('/loans', { method: 'POST', body: { book_id: await bookId(title), request_type: type, borrow_on } });
  await as(ADMIN); const id = (await api('/loans')).find(l => l.status === 'Pending' && l.user_id === `U-${user.id}`).id;
  await api(`/loans/${id}/approve`, { method: 'PATCH' }); await api(`/loans/${id}/release`, { method: 'PATCH' });
  await as(user); return (await api('/loans/mine')).find(l => l.id === id);
}

test('roles: Students and Faculty cannot manage the calendar or circulation', async () => {
  const s = await newUser('student'), f = await newUser('faculty');
  for (const u of [s, f]) {
    await as(u);
    assert.ok(Array.isArray(await api('/calendar')), 'everyone signed in can read the calendar');
    await rejects(api('/calendar', { method: 'POST', body: { name: 'X', type: 'Holiday', start_date: '2026-12-22' } }), 403);
    await rejects(api('/calendar/1', { method: 'DELETE' }), 403);
    await rejects(api('/loans'), 403);
    await rejects(api('/loans/1/release', { method: 'PATCH' }), 403);
    await rejects(api('/ebooks', { method: 'POST', body: new FormData() }), 403);
  }
  localStorage.removeItem('token');
  await rejects(api('/ebooks/library'), 401);
  await rejects(apiBlob('/ebooks/1/file'), 401);
});

test('sign-up needs an enrolment record; the Librarian cannot manage accounts or e-books', async () => {
  await rejects(api('/auth/signup', { method: 'POST', body: { role: 'student', school_id: 'X-1', full_name: 'Not Enrolled', email: 'x@test.edu', password: 'test123' } }), 403);
  await as({ role: 'admin', login: 'librarian@msunaawan.edu.ph', pw: 'lib123' });
  await api('/loans'); await api('/ebooks'); await api('/clearance');
  for (const path of ['/accounts', '/librarians', '/logs', '/ebooks/activity']) await rejects(api(path), 403);
  await rejects(api('/ebooks/1', { method: 'DELETE' }), 403);
});

test('Release step: approval reserves a copy; the due date is set once, at release (Friday -> Monday 9:00 AM)', async () => {
  const s = await newUser('student'), id = await bookId('Algebra I');
  await as(s); const before = (await api('/books')).find(b => b.id === id).copies_left;
  await api('/loans', { method: 'POST', body: { book_id: id, request_type: 'Loan-out' } });
  await rejects(api('/loans', { method: 'POST', body: { book_id: id, request_type: 'Room-use' } }), 409); // no duplicate requests
  assert.deepEqual((await myNotes()).map(x => x.type), ['submitted']);
  await as(ADMIN); const loan = (await api('/loans')).find(l => l.user_id === `U-${s.id}`);
  await api(`/loans/${loan.id}/approve`, { method: 'PATCH' });
  const approved = (await api('/loans')).find(l => l.id === loan.id);
  assert.equal(approved.status, 'Approved'); assert.equal(approved.due_at, null);
  assert.equal(approved.due_if_released.due_at, '2026-12-21T09:00:00+08:00');
  assert.equal((await api('/books')).find(b => b.id === id).copies_left, before - 1, 'approved copy is reserved');
  await api(`/loans/${loan.id}/release`, { method: 'PATCH' });
  await rejects(api(`/loans/${loan.id}/release`, { method: 'PATCH' }), 409); // never calculated twice
  await as(s); const mine = (await api('/loans/mine'))[0];
  assert.equal(mine.status, 'Released'); assert.equal(mine.due_at, '2026-12-21T09:00:00+08:00'); assert.equal(mine.due_date, '2026-12-21');
  const notes = await myNotes();
  assert.deepEqual(notes.map(x => x.type).sort(), ['approved', 'released', 'submitted']);
  assert.match(notes.find(x => x.type === 'released').message, /Mon, Dec 21, 2026, 9:00 AM/);
});

test('School Calendar: holiday, consecutive closures, faculty end of school year, room-use', async () => {
  await as(ADMIN);
  await api('/calendar', { method: 'POST', body: { name: 'Foundation Day', type: 'Holiday', start_date: '2026-12-21' } });
  setNow('2026-12-18T15:00:00+08:00');
  const s = await newUser('student');
  assert.equal((await borrow(s, 'Gen. Physics I')).due_at, '2026-12-22T09:00:00+08:00', 'Fri -> Sat, Sun, holiday Mon -> Tue');
  setNow('2026-12-24T10:00:00+08:00'); // Thursday; Christmas Day (Fri) is in the sample calendar
  const s2 = await newUser('student');
  assert.equal((await borrow(s2, 'Gen. Physics II')).due_at, '2026-12-28T09:00:00+08:00', 'Thu -> Christmas Fri, Sat, Sun -> Mon');
  setNow('2026-12-03T10:00:00+08:00');
  const f = await newUser('faculty');
  assert.equal((await borrow(f, 'Earth Science')).due_at, '2027-04-08T17:00:00+08:00', 'faculty: end of SY 2026–2027, Thu Apr 8, 5:00 PM');
  const s3 = await newUser('student');
  assert.equal((await borrow(s3, 'Gen. Chemistry I', 'Room-use')).due_at, '2026-12-03T17:00:00+08:00', 'room-use: same day 5:00 PM');
});

test('School Calendar: validation, edit, delete, and the Log History', async () => {
  await as(ADMIN);
  await rejects(api('/calendar', { method: 'POST', body: { name: 'Bad', type: 'Holiday', start_date: '2026-12-22', end_date: '2026-12-21' } }), 400);
  await rejects(api('/calendar', { method: 'POST', body: { name: 'Bad', type: 'Party', start_date: '2026-12-22' } }), 400);
  await rejects(api('/calendar', { method: 'POST', body: { name: '', type: 'Holiday', start_date: '2026-12-22' } }), 400);
  await rejects(api('/calendar', { method: 'POST', body: { name: 'Bad', type: 'Holiday', start_date: '2026-02-30' } }), 400);
  await rejects(api('/calendar', { method: 'POST', body: { name: 'christmas day', type: 'Holiday', start_date: '2026-12-25' } }), 409); // duplicate
  const { entry } = await api('/calendar', { method: 'POST', body: { name: 'Sem Break', type: 'Closed', start_date: '2027-01-11', end_date: '2027-01-15' } });
  await api(`/calendar/${entry.id}`, { method: 'PUT', body: { name: 'Semestral Break', type: 'Closed', start_date: '2027-01-11', end_date: '2027-01-16' } });
  assert.equal((await api('/calendar')).find(c => c.id === entry.id).end_date, '2027-01-16');
  await api(`/calendar/${entry.id}`, { method: 'DELETE' });
  assert.equal((await api('/calendar')).some(c => c.id === entry.id), false);
  const records = (await api('/logs')).map(l => `${l.action}: ${l.record}`);
  for (const r of ['Added: School calendar, Sem Break', 'Edited: School calendar, Semestral Break', 'Deleted: School calendar, Semestral Break']) assert.ok(records.includes(r), r);
});

test('due reminders come from the stored due date, once each: reminder, due today, overdue', async () => {
  setNow('2026-12-18T14:00:00+08:00');
  const s = await newUser('student'); await borrow(s, 'Gen. Physics IV'); // Friday release; Monday is Foundation Day (added above) -> due Tue Dec 22, 9:00 AM
  const kinds = async () => (await myNotes()).map(x => x.type).filter(t => ['due_reminder', 'due_today', 'overdue'].includes(t));
  await as(s); assert.deepEqual(await kinds(), []);
  setNow('2026-12-21T10:00:00+08:00'); assert.deepEqual(await kinds(), ['due_reminder']);
  setNow('2026-12-22T07:00:00+08:00'); assert.deepEqual(await kinds(), ['due_today', 'due_reminder']);
  setNow('2026-12-22T09:30:00+08:00'); assert.deepEqual(await kinds(), ['overdue', 'due_today', 'due_reminder']);
  await myNotes(); assert.deepEqual(await kinds(), ['overdue', 'due_today', 'due_reminder'], 'no duplicates');
  assert.equal((await api('/loans/mine'))[0].overdue, true);
});

test('notifications: users see and change only their own; reject, cancel and return notify the borrower', async () => {
  setNow('2026-12-23T10:00:00+08:00');
  const a = await newUser('student'), b = await newUser('student');
  await as(a); await api('/loans', { method: 'POST', body: { book_id: await bookId('Gen. Physics IV'), request_type: 'Room-use' } });
  const aNote = (await myNotes())[0];
  await as(b);
  assert.equal((await myNotes()).length, 0, 'b sees none of a\'s notifications');
  await rejects(api(`/notifications/${aNote.id}/read`, { method: 'PATCH' }), 404);
  await api('/notifications/read-all', { method: 'PATCH' });
  await as(a); assert.equal((await api('/notifications/mine')).unread, 1, 'b\'s read-all did not touch a');
  await as(ADMIN); const L = await api('/loans'), id = L.find(l => l.user_id === `U-${a.id}` && l.status === 'Pending').id;
  await api(`/loans/${id}/reject`, { method: 'PATCH' });
  await as(b); const id2 = await bookId('Gen. Chemistry I');
  await api('/loans', { method: 'POST', body: { book_id: id2, request_type: 'Room-use' } });
  await as(ADMIN); const l2 = (await api('/loans')).find(l => l.user_id === `U-${b.id}`);
  const copies = (await api('/books')).find(x => x.id === id2).copies_left;
  await api(`/loans/${l2.id}/approve`, { method: 'PATCH' }); await api(`/loans/${l2.id}/cancel`, { method: 'PATCH' });
  assert.equal((await api('/books')).find(x => x.id === id2).copies_left, copies, 'cancelled reservation frees the copy');
  await as(a); assert.ok((await myNotes()).some(x => x.type === 'rejected'));
  await as(b); assert.ok((await myNotes()).some(x => x.type === 'cancelled'));
  const r = await borrow(b, 'Gen. Chemistry I', 'Room-use');
  await as(ADMIN); await api(`/loans/${r.id}/return`, { method: 'PATCH' });
  await as(b); assert.ok((await myNotes()).some(x => x.type === 'returned'));
  assert.equal((await api('/loans/mine')).filter(l => l.status === 'Released').length, 0, 'cleared');
});

test('e-books: reading history is private, progress is validated, Completed at the last page', async () => {
  const a = await newUser('student'), f = await newUser('faculty');
  await as(a);
  const lib = await api('/ebooks/library'); assert.equal(lib.length, 4); assert.equal(lib[0].progress, null);
  await rejects(api(`/ebooks/${lib[0].id}/progress`, { method: 'PATCH', body: { page: 1, total: 6 } }), 404); // must open first
  await api(`/ebooks/${lib[0].id}/open`, { method: 'POST' });
  assert.ok((await apiBlob(`/ebooks/${lib[0].id}/file`)).size > 500, 'student can read the file');
  assert.equal((await api(`/ebooks/${lib[0].id}/progress`, { method: 'PATCH', body: { page: 3, total: 6 } })).progress.status, 'Reading');
  await rejects(api(`/ebooks/${lib[0].id}/progress`, { method: 'PATCH', body: { page: 7, total: 6 } }), 400);
  assert.equal((await api(`/ebooks/${lib[0].id}/progress`, { method: 'PATCH', body: { page: 6, total: 6 } })).progress.status, 'Completed');
  assert.equal((await api(`/ebooks/${lib[0].id}/progress`, { method: 'PATCH', body: { page: 2, total: 6 } })).progress.status, 'Completed', 'stays Completed');
  const h = await api('/ebooks/history/mine'); assert.equal(h.length, 1); assert.equal(h[0].last_page, 2);
  await as(f); assert.deepEqual(await api('/ebooks/history/mine'), [], 'faculty cannot see the student\'s history');
  await as(ADMIN); await rejects(api('/ebooks/library'), 403);
});

test('students are archived after their school year; reserved copies cannot be disposed', async () => {
  const before = Date.now(), inDays = d => new Date(before + d * 864e5).toISOString();
  const s = await newUser('student', inDays(2).slice(0, 10));
  await as(s); await api('/loans', { method: 'POST', body: { book_id: await bookId('Earth Science'), request_type: 'Room-use' } });
  await as(ADMIN); const l = (await api('/loans')).find(x => x.user_id === `U-${s.id}`);
  await api(`/loans/${l.id}/approve`, { method: 'PATCH' });
  const acc = (await api(`/accessions/search?q=Earth Science`)).find(x => x.status === 'Reserved');
  await rejects(api('/disposals', { method: 'POST', body: { accession_no: acc.accession_no, reason: 'Damaged' } }), 409);
  const oldToken = localStorage.getItem('token');
  setNow(inDays(5));
  localStorage.setItem('token', oldToken); // the archived student's old session
  await rejects(api('/loans/mine'), 401);
  await rejects(apiBlob('/ebooks/1/file'), 401);
  await as(ADMIN); assert.equal((await api('/accounts')).find(u => u.id === s.id).status, 'Archived');
  await api('/enrollment', { method: 'POST', body: { rows: [{ school_id: `T-${n}`, full_name: `Test student ${n}`, role: 'student', sy_end: '2030-01-01' }] } });
  await as(s); // enrolled again: the account works
  setNow(new Date(before).toISOString());
});

test('demo accounts come with sample e-books, example reading history and a pending request', async () => {
  const student = { role: 'student', login: 'student@email.com', pw: 'demo123' }, faculty = { role: 'faculty', login: 'faculty@institution.edu', pw: 'demo123' };
  await as(student);
  const lib = await api('/ebooks/library');
  assert.deepEqual(lib.map(e => e.title), ['Basic Algebra', 'Earth Science Guide', 'Intro to Physics', 'myLibro Library Guide']);
  for (const e of lib) {
    const pdf = await (await apiBlob(`/ebooks/${e.id}/file`)).text();
    assert.ok(pdf.startsWith('%PDF-1.4') && pdf.trimEnd().endsWith('%%EOF'), `${e.title} is a PDF`);
    assert.ok(Number(/\/Count (\d+)/.exec(pdf)[1]) >= 6, `${e.title} has real content pages`);
  }
  const h = await api('/ebooks/history/mine');
  assert.deepEqual(h.map(r => [r.title, r.last_page, r.total_pages, r.status]), [['Intro to Physics', 3, 7, 'Reading'], ['Basic Algebra', 7, 7, 'Completed']]);
  assert.ok(lib.find(e => e.title === 'Intro to Physics').progress.last_page === 3, 'the library shows where the student stopped');
  const mine = await api('/loans/mine');
  assert.ok(mine.some(l => l.title === 'Gen. Physics I' && l.request_type === 'Room-use' && l.status === 'Pending'));
  await as(faculty);
  assert.deepEqual((await api('/ebooks/history/mine')).map(r => [r.title, r.status]), [['Earth Science Guide', 'Reading'], ['myLibro Library Guide', 'Completed']]);
  assert.deepEqual((await api('/loans/mine')).filter(l => l.status === 'Pending').map(l => l.title).sort(), ['Earth Science', 'Gen. Chemistry I']);
  await as(ADMIN); // the Admin approves the example request the normal way
  const id = (await api('/loans')).find(l => l.title === 'Gen. Physics I' && l.status === 'Pending' && l.full_name === 'Student name').id;
  await api(`/loans/${id}/approve`, { method: 'PATCH' });
  assert.equal((await api('/loans')).find(l => l.id === id).status, 'Approved');
});

test('sample e-books lay out cleanly: no text past the margins or into the footer', async () => {
  const { SAMPLES, samplePdf } = await import('./sampleEbooks.js');
  for (const key of Object.keys(SAMPLES)) {
    const r = samplePdf(key);
    assert.deepEqual(r.problems, [], key);
    assert.equal(r.pages, SAMPLES[key].pages.length + 1, `${key}: cover + content pages`);
    assert.ok(!/[^\x09\x0a\x0d\x20-\x7e]/.test(r.pdf), `${key}: PDF source is plain ASCII (special characters escaped)`);
  }
});

const addBooks = async (...titles) => { await as(ADMIN); for (const title of titles) await api('/books/accession', { method: 'POST', body: { title, author: 'Test', collection_type: 'Textbooks', quantity: 2 } }); };
const request = async (who, title, borrow_on, type = 'Loan-out') => { await as(who); return api('/loans', { method: 'POST', body: { book_id: await bookId(title), request_type: type, borrow_on } }); };
const adminRow = async (who, title) => { await as(ADMIN); return (await api('/loans')).find(l => l.user_id === `U-${who.id}` && l.title === title); };

test('faculty Loan-out: borrow date is checked, due at the end of the school year, and the Admin is notified', async () => {
  setNow('2026-12-18T15:00:00+08:00'); // Friday
  await addBooks('FL Book 1');
  const f = await newUser('faculty');
  await as(f);
  const policy = await api('/loans/policy');
  assert.deepEqual([policy.first_borrow_day, policy.last_day, policy.due.due_at, policy.loanout.used, policy.loanout.limit], ['2026-12-18', '2027-04-08', '2027-04-08T17:00:00+08:00', 0, 3]);
  const bad = async (date, words) => assert.rejects(request(f, 'FL Book 1', date), e => e.status === 400 && words.test(e.message), `${date} should be refused`);
  await bad(undefined, /Choose the date/);
  await bad('2026-12-17', /past/);
  await bad('2026-12-19', /closed on Sat, Dec 19, 2026 \(Saturday\)/);
  await bad('2026-12-25', /Christmas Day/);
  await bad('2027-04-09', /within SY 2026–2027, up to Thu, Apr 8, 2027/);
  const r = await request(f, 'FL Book 1', '2026-12-22');
  assert.match(r.message, /Borrow date: Tue, Dec 22, 2026\. If approved, it is due Thu, Apr 8, 2027, 5:00 PM \(end of SY 2026–2027\)/);
  assert.match((await myNotes()).find(x => x.type === 'submitted').message, /Borrow date: Tue, Dec 22, 2026/);
  const row = await adminRow(f, 'FL Book 1');
  assert.equal(row.borrow_on, '2026-12-22');
  assert.equal(row.due_if_released.due_at, '2027-04-08T17:00:00+08:00');
  const note = (await myNotes()).find(x => x.type === 'new_request' && x.message.includes('"FL Book 1"'));
  assert.equal(note.title, 'New borrowing request');
  assert.match(note.message, /\(Faculty\) wants to borrow "FL Book 1" on Loan-out\. Borrow date: Tue, Dec 22, 2026\. Due date: Thu, Apr 8, 2027, 5:00 PM \(end of SY 2026–2027\)\./);
  setNow('2026-12-22T09:30:00+08:00'); // the faculty member comes on the borrow date (Dec 21 is Foundation Day, added in an earlier test)
  await api(`/loans/${row.id}/approve`, { method: 'PATCH' });
  assert.match((await api(`/loans/${row.id}/release`, { method: 'PATCH' })).message, /Due Thu, Apr 8, 2027, 5:00 PM \(end of SY 2026–2027\)/);
  await as(f);
  const mine = (await api('/loans/mine')).find(l => l.id === row.id);
  assert.deepEqual([mine.status, mine.due_at, mine.borrow_on], ['Released', '2027-04-08T17:00:00+08:00', '2026-12-22']);
  assert.match((await myNotes()).find(x => x.type === 'released').message, /end of SY 2026–2027/);
});

test('students and Room-use: no borrow date needed; the Admin is notified of every new request', async () => {
  setNow('2026-12-18T15:00:00+08:00');
  await addBooks('ST Book 1');
  const st = await newUser('student'), f = await newUser('faculty');
  await request(st, 'ST Book 1'); // student Loan-out
  await request(f, 'ST Book 1', undefined, 'Room-use');
  await as(ADMIN);
  const notes = (await myNotes()).filter(x => x.type === 'new_request').map(x => x.message);
  assert.ok(notes.some(m => /\(Student\) sent a Loan-out request for "ST Book 1"\.$/.test(m)));
  assert.ok(notes.some(m => /\(Faculty\) sent a Room-use request for "ST Book 1"\./.test(m)));
  assert.equal((await adminRow(st, 'ST Book 1')).borrow_on, null);
});

test('faculty limit: 3 Loan-out books per school year; returned books count, rejected and cancelled do not', async () => {
  setNow('2026-12-18T15:00:00+08:00');
  await addBooks('Q1', 'Q2', 'Q3', 'Q4', 'Q5');
  const f = await newUser('faculty');
  await request(f, 'Q1', '2026-12-18'); await request(f, 'Q2', '2026-12-18'); await request(f, 'Q3', '2026-12-22');
  await as(f); assert.equal((await api('/loans/policy')).loanout.used, 3);
  await assert.rejects(request(f, 'Q4', '2026-12-22'), e => e.status === 409 && /limit of 3 Loan-out books for SY 2026–2027/.test(e.message));
  // a rejected request frees its place
  await api(`/loans/${(await adminRow(f, 'Q3')).id}/reject`, { method: 'PATCH' });
  await request(f, 'Q4', '2026-12-22');
  // a returned book still counts for the school year
  const q1 = (await adminRow(f, 'Q1')).id;
  await api(`/loans/${q1}/approve`, { method: 'PATCH' }); await api(`/loans/${q1}/release`, { method: 'PATCH' }); await api(`/loans/${q1}/return`, { method: 'PATCH' });
  await assert.rejects(request(f, 'Q5', '2026-12-22'), e => e.status === 409);
  // a cancelled reservation frees its place
  const q2 = (await adminRow(f, 'Q2')).id;
  await api(`/loans/${q2}/approve`, { method: 'PATCH' }); await api(`/loans/${q2}/cancel`, { method: 'PATCH' });
  await request(f, 'Q5', '2026-12-22');
  // Room-use is not limited
  await request(f, 'Q1', undefined, 'Room-use');
});

test('School year: Admin sets it; borrowed faculty books follow the new end; after it ends, faculty Loan-out stops', async () => {
  setNow('2026-12-18T15:00:00+08:00');
  await addBooks('SY Book');
  const f = await newUser('faculty');
  await as(f); await rejects(api('/school-year', { method: 'PUT', body: { name: 'X', start_date: '2026-06-08', end_date: '2027-04-08' } }), 403);
  const loan = await borrow(f, 'SY Book');
  assert.equal(loan.due_at, '2027-04-08T17:00:00+08:00');
  await as(ADMIN);
  await rejects(api('/school-year', { method: 'PUT', body: { name: '', start_date: '2026-06-08', end_date: '2027-04-08' } }), 400);
  await rejects(api('/school-year', { method: 'PUT', body: { name: 'SY', start_date: '2027-04-08', end_date: '2026-06-08' } }), 400);
  await rejects(api('/school-year', { method: 'PUT', body: { name: 'SY', start_date: '2026-06-08', end_date: '2028-06-08' } }), 400);
  const r = await api('/school-year', { method: 'PUT', body: { name: 'SY 2026–2027', start_date: '2026-06-08', end_date: '2027-04-10' } }); // Saturday
  assert.match(r.message, /due Fri, Apr 9, 2027, 5:00 PM\. \d+ borrowed books? (was|were) updated/);
  await as(f); assert.equal((await api('/loans/mine')).find(l => l.id === loan.id).due_at, '2027-04-09T17:00:00+08:00');
  await as(ADMIN); assert.match((await api('/logs'))[0].record, /^School year: SY 2026–2027 \(Mon, Jun 8, 2026 to Sat, Apr 10, 2027\)$/);
  await api('/school-year', { method: 'PUT', body: { name: 'SY 2026–2027', start_date: '2026-06-08', end_date: '2027-04-08' } });
  assert.deepEqual(await api('/school-year'), { name: 'SY 2026–2027', start_date: '2026-06-08', end_date: '2027-04-08', last_day: '2027-04-08' });
  setNow('2027-04-12T10:00:00+08:00'); // after the school year
  await as(f);
  assert.match((await api('/loans/policy')).error, /SY 2026–2027 has ended/);
  await assert.rejects(request(f, 'Gen. Physics IV', '2027-04-12'), e => e.status === 409 && /has ended/.test(e.message));
  setNow('2026-12-18T15:00:00+08:00');
});

test('each login page accepts only its own roles; forged or logged-out sessions are refused', async () => {
  const user = (email, password) => api('/auth/login', { method: 'POST', body: { email, password } });
  const staff = (username, password) => api('/auth/admin-login', { method: 'POST', body: { username, password } });
  await rejects(user('headlibrarian@msunaawan.edu.ph', 'head123'), 403);
  await rejects(user('librarian@msunaawan.edu.ph', 'lib123'), 403);
  const student = await newUser('student'); await rejects(staff(student.login, student.pw), 403);
  const faculty = await newUser('faculty'); await rejects(staff(faculty.login, faculty.pw), 403);
  localStorage.setItem('token', '1'); await rejects(api('/logs'), 401);
  const d = await staff('librarian@msunaawan.edu.ph', 'lib123'); localStorage.setItem('token', d.token);
  await api('/loans'); await api('/auth/logout', { method: 'POST' }); await rejects(api('/loans'), 401);
  for (let i = 0; i < 5; i++) await rejects(user('lock@test.edu', 'no'), 401);
  await rejects(user('lock@test.edu', 'no'), 429);
});

test('one registration serves both account types and keeps the chosen, enrolled role', async () => {
  for (const role of ['student', 'faculty']) {
    const who = await newUser(role);
    assert.equal((await as(who)).role, role);
    await api('/me', { method: 'PATCH', body: { full_name: 'Renamed', email: who.login, role: 'admin' } });
    assert.equal((await as(who)).role, role);
  }
  await as(ADMIN);
  await api('/enrollment', { method: 'POST', body: { rows: [{ school_id: 'W-1', full_name: 'Wrong Type', role: 'student', sy_end: '2030-01-01' }] } });
  await rejects(api('/auth/signup', { method: 'POST', body: { role: 'faculty', school_id: 'W-1', full_name: 'Wrong Type', email: 'w@test.edu', password: 'test123' } }), 403);
});

test('staff sign in with an Admin ID; students and faculty cannot use an ID', async () => {
  assert.equal((await api('/auth/admin-login', { method: 'POST', body: { username: 'admin01', password: 'head123' } })).user.role, 'admin');
  assert.equal((await api('/auth/admin-login', { method: 'POST', body: { username: 'LIB-01', password: 'lib123' } })).user.role, 'librarian');
  await rejects(api('/auth/login', { method: 'POST', body: { email: 'LIB-01', password: 'lib123' } }), 401);
});
