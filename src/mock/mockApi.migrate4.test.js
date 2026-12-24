// Data saved by version 3 (faculty Loan-out = 30 days, no borrow date, no Admin notifications) is upgraded on load to version 4.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-18T14:00:00+08:00') }); // Friday, Manila
const admin = { id: 1, role: 'admin', school_id: 'admin01', full_name: 'System Admin', email: 'admin@msun.edu', password: 'admin123', status: 'Active' };
const v3 = {
  version: 3,
  users: [admin,
    { id: 2, role: 'student', school_id: '2026-0101', full_name: 'Student name', email: 'student@email.com', password: 'demo123', status: 'Active' },
    { id: 3, role: 'faculty', school_id: 'F-2026-015', full_name: 'Faculty name', email: 'faculty@institution.edu', password: 'demo123', status: 'Active' }],
  books: [{ id: 1, title: 'Algebra I', author: 'A', collection_type: 'Textbooks', lending_type: 'Loan-out' },
    { id: 2, title: 'Gen. Chemistry I', author: 'A', collection_type: 'Textbooks', lending_type: 'Loan-out' },
    { id: 3, title: 'Gen. Physics I', author: 'A', collection_type: 'Textbooks', lending_type: 'Loan-out' },
    { id: 4, title: 'Earth Science', author: 'A', collection_type: 'Textbooks', lending_type: 'Loan-out' }],
  accessions: [{ accession_no: 7001, book_id: 1, status: 'Borrowed' }, { accession_no: 7002, book_id: 2, status: 'Available' }, { accession_no: 7003, book_id: 3, status: 'Available' },
    { accession_no: 7004, book_id: 4, status: 'Available' }],
  loans: [
    { id: 1, book_id: 1, user_id: 3, accession_no: 7001, request_type: 'Loan-out', status: 'Released', requested_at: '2026-12-01 09:00:00', approved_at: '2026-12-01 09:00:00',
      borrowed_at: '2026-12-01 09:00:00', due_date: '2026-12-31', due_at: '2026-12-31T09:00:00+08:00', returned_at: null }, // old 30-day rule
    { id: 2, book_id: 2, user_id: 3, accession_no: null, request_type: 'Loan-out', status: 'Pending', requested_at: '2026-12-10 08:00:00', approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null },
    { id: 3, book_id: 3, user_id: 2, accession_no: null, request_type: 'Room-use', status: 'Pending', requested_at: '2026-12-18 08:00:00', approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null },
    { id: 4, book_id: 4, user_id: 3, accession_no: null, request_type: 'Room-use', status: 'Pending', requested_at: '2026-12-18 08:30:00', approved_at: null, borrowed_at: null, due_date: null, due_at: null, returned_at: null }],
  logs: [], disposals: [], counts: [], ebooks: [], reads: [{ id: 1, user_id: 2, ebook_id: 9, title: 'x', author: 'y', first_opened_at: '2026-12-01 10:00:00', last_opened_at: '2026-12-01 10:00:00', last_page: 1, total_pages: 2, status: 'Reading', opens: 1 },
    { id: 2, user_id: 3, ebook_id: 9, title: 'x', author: 'y', first_opened_at: '2026-12-01 10:00:00', last_opened_at: '2026-12-01 10:00:00', last_page: 1, total_pages: 2, status: 'Reading', opens: 1 }],
  calendar: [{ id: 1, name: 'Christmas Day', type: 'Holiday', start_date: '2026-12-25', end_date: null }], notifications: [],
  seq: { user: 3, book: 4, accession: 7004, loan: 4, log: 0, disposal: 0, count: 0, ebook: 0, calendar: 1, notification: 0, read: 2 },
};
const store = new Map([['mylibro:data:v1', JSON.stringify(v3)]]);
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
const { api, startSession } = await import('./mockApi.js');
const as = id => localStorage.setItem('token', startSession(id));

test('faculty books on loan this school year move to the end-of-school-year due date', async () => {
  as(3);
  const mine = await api('/loans/mine');
  assert.equal(mine.find(l => l.id === 1).due_at, '2027-04-08T17:00:00+08:00');
  const p = mine.find(l => l.id === 2);
  assert.equal(p.borrow_on, '2026-12-18', 'the open request gets a borrow date: today (the request date has passed)');
  assert.equal(p.due_expected, '2027-04-08T17:00:00+08:00');
  assert.equal(mine.find(l => l.id === 4).borrow_on, null, 'Room-use has no borrow date');
  assert.deepEqual((await api('/loans/policy')).loanout, { used: 2, limit: 3, per: 'SY 2026–2027' });
});

test('the Admin gets one notification per pending request, and the upgrade is saved', async () => {
  as(1);
  const { items, unread } = await api('/notifications/mine');
  assert.equal(unread, 3);
  assert.deepEqual(items.map(n => n.type), ['new_request', 'new_request', 'new_request']);
  assert.ok(items.some(n => /Faculty name \(Faculty\) wants to borrow "Gen. Chemistry I" on Loan-out\. Borrow date: Fri, Dec 18, 2026\. Due date: Thu, Apr 8, 2027, 5:00 PM/.test(n.message)));
  assert.ok(items.some(n => n.message === 'Student name (Student) sent a Room-use request for "Gen. Physics I".'));
  const saved = JSON.parse(store.get('mylibro:data:v1'));
  assert.equal(saved.version, 4);
  assert.deepEqual(saved.school_year, { name: 'SY 2026–2027', start_date: '2026-06-08', end_date: '2027-04-08' });
});
