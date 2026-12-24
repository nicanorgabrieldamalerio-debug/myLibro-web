// Data saved by the previous version (no Release step, calendar, notifications or reading history) is upgraded on load.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const v1 = {
  users: [{ id: 1, role: 'admin', school_id: 'admin01', full_name: 'System Admin', email: 'a@x.edu', password: 'admin123', status: 'Active' },
    { id: 2, role: 'student', school_id: 'S-1', full_name: 'Old Student', email: 's@x.edu', password: 'demo123', status: 'Active' }],
  books: [{ id: 1, title: 'Old Book', author: 'A', collection_type: 'Textbooks', lending_type: 'Loan-out' }],
  accessions: [{ accession_no: 7001, book_id: 1, status: 'Borrowed' }],
  loans: [{ id: 1, book_id: 1, user_id: 2, accession_no: 7001, request_type: 'Loan-out', status: 'Approved', requested_at: '2026-12-10 09:00:00', borrowed_at: '2026-12-10 09:00:00', due_date: '2026-12-11', returned_at: null }],
  logs: [], disposals: [], counts: [], ebooks: [], seq: { user: 2, book: 1, accession: 7001, loan: 1, log: 0, disposal: 0, count: 0, ebook: 0 },
};
const store = new Map([['mylibro:data:v1', JSON.stringify(v1)], ['token', '2']]);
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
const { api, startSession } = await import('./mockApi.js');
localStorage.setItem('token', startSession(2));

test('old "Approved" loans become "Released" with a 9:00 AM due time; new collections exist', async () => {
  const [l] = await api('/loans/mine');
  assert.equal(l.status, 'Released');
  assert.equal(l.due_at, '2026-12-11T09:00:00+08:00');
  assert.deepEqual(await api('/calendar'), []);
  assert.ok(Array.isArray((await api('/notifications/mine')).items));
  assert.deepEqual(await api('/ebooks/history/mine'), []);
});
