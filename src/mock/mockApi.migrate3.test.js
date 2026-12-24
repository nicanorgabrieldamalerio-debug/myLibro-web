// Data saved by version 2 (placeholder e-books, no examples) is upgraded on load to version 3.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const v2 = {
  version: 2,
  users: [{ id: 1, role: 'admin', school_id: 'admin01', full_name: 'System Admin', email: 'admin@msun.edu', password: 'admin123', status: 'Active' },
    { id: 2, role: 'student', school_id: '2026-0101', full_name: 'Student name', email: 'student@email.com', password: 'demo123', status: 'Active' },
    { id: 3, role: 'faculty', school_id: 'F-2026-015', full_name: 'Faculty name', email: 'faculty@institution.edu', password: 'demo123', status: 'Active' }],
  books: [{ id: 1, title: 'Gen. Physics I', author: 'Author name', collection_type: 'Textbooks', lending_type: 'Loan-out' },
    { id: 2, title: 'Earth Science', author: 'Author name', collection_type: 'Textbooks', lending_type: 'Loan-out' }],
  accessions: [{ accession_no: 7001, book_id: 1, status: 'Available' }, { accession_no: 7002, book_id: 2, status: 'Available' }],
  loans: [], logs: [], disposals: [], counts: [], calendar: [], notifications: [],
  ebooks: [{ id: 1, title: 'Intro to Physics', author: 'Author name', uploaded_at: '2026-11-07 13:40:00', seed: true },
    { id: 2, title: 'Basic Algebra', author: 'Author name', uploaded_at: '2026-11-07 13:40:00', seed: true },
    { id: 3, title: 'Earth Science Guide', author: 'Author name', uploaded_at: '2026-11-07 13:40:00', seed: true },
    { id: 4, title: 'Our Own Upload', author: 'Teacher', uploaded_at: '2026-12-01 10:00:00', seed: false }],
  // the faculty member already read something: their real history must be kept, with no examples added
  reads: [{ id: 1, user_id: 3, ebook_id: 2, title: 'Basic Algebra', author: 'Author name', first_opened_at: '2026-12-10 10:00:00', last_opened_at: '2026-12-10 10:30:00', last_page: 2, total_pages: 6, status: 'Reading', opens: 1 }],
  seq: { user: 3, book: 2, accession: 7002, loan: 0, log: 0, disposal: 0, count: 0, ebook: 4, calendar: 0, notification: 0, read: 1 },
};
const store = new Map([['mylibro:data:v1', JSON.stringify(v2)]]);
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
const { api, apiBlob, startSession } = await import('./mockApi.js');
const as = id => localStorage.setItem('token', startSession(id));

test('placeholder e-books get real content; the Library Guide is added; uploads are untouched', async () => {
  as(2);
  const lib = await api('/ebooks/library');
  assert.deepEqual(lib.map(e => e.title), ['Basic Algebra', 'Earth Science Guide', 'Intro to Physics', 'myLibro Library Guide', 'Our Own Upload']);
  assert.equal(lib.find(e => e.title === 'Intro to Physics').author, 'myLibro Sample Collection');
  assert.equal(lib.find(e => e.title === 'Our Own Upload').author, 'Teacher');
  const pdf = await (await apiBlob('/ebooks/1/file')).text();
  assert.match(pdf, /Newton/, 'Intro to Physics now has the real chapters');
});

test('examples are added only where there is no real data, and the upgrade is saved once', async () => {
  as(2);
  assert.deepEqual((await api('/ebooks/history/mine')).map(r => r.title), ['Intro to Physics', 'Basic Algebra']);
  assert.deepEqual((await api('/loans/mine')).map(l => [l.title, l.status]), [['Gen. Physics I', 'Pending']]);
  as(3);
  assert.deepEqual((await api('/ebooks/history/mine')).map(r => [r.title, r.last_page]), [['Basic Algebra', 2]], 'real history kept, no examples mixed in');
  const saved = JSON.parse(store.get('mylibro:data:v1'));
  assert.equal(saved.version, 4);
  assert.equal(saved.ebooks.length, 5);
});
