// Unit tests for the due-date policy. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDue, closedReason, nextOperatingDay, lastOperatingDay, schoolYearLastDay, schoolDate, schoolStamp, dueStatus, fmtDateTime, weekdayName, DEFAULT_SCHOOL_YEAR } from './dueDate.js';

const at = s => new Date(s); // "2026-12-14T10:00:00+08:00" = Monday 10:00 AM in Manila
const due = (released, opts = {}) => computeDue({ releasedAt: at(released), ...opts });

test('dates used in these tests fall on the expected weekdays', () => {
  assert.equal(weekdayName('2026-12-14'), 'Monday');
  assert.equal(weekdayName('2026-12-18'), 'Friday');
  assert.equal(weekdayName('2026-12-24'), 'Thursday');
});

test('standard rule: released Monday, due Tuesday 9:00 AM', () => {
  const d = due('2026-12-14T10:00:00+08:00');
  assert.equal(d.due_date, '2026-12-15');
  assert.equal(d.due_at, '2026-12-15T09:00:00+08:00');
  assert.equal(d.adjusted, false);
});

test('weekend rule: released Friday, due Monday 9:00 AM', () => {
  const d = due('2026-12-18T14:00:00+08:00');
  assert.equal(d.initial_date, '2026-12-19');
  assert.equal(d.due_date, '2026-12-21');
  assert.equal(d.due_at, '2026-12-21T09:00:00+08:00');
  assert.deepEqual(d.skipped.map(s => s.reason), ['Saturday', 'Sunday']);
});

test('holiday rule: released Friday, Monday is a holiday, due Tuesday', () => {
  const calendar = [{ name: 'Foundation Day', start_date: '2026-12-21', end_date: null }];
  const d = due('2026-12-18T14:00:00+08:00', { calendar });
  assert.equal(d.due_date, '2026-12-22');
  assert.deepEqual(d.skipped.map(s => s.reason), ['Saturday', 'Sunday', 'Foundation Day']);
});

test('consecutive holidays and weekend: released Thu Dec 24, Christmas Friday, due Mon Dec 28', () => {
  const calendar = [{ name: 'Christmas Day', start_date: '2026-12-25' }];
  assert.equal(due('2026-12-24T09:30:00+08:00', { calendar }).due_date, '2026-12-28');
});

test('multi-day closure range plus overlapping entries', () => {
  const calendar = [
    { name: 'Christmas Break', start_date: '2026-12-21', end_date: '2027-01-01' },
    { name: 'Rizal Day', start_date: '2026-12-30' },
  ];
  const d = due('2026-12-18T14:00:00+08:00', { calendar });
  assert.equal(d.due_date, '2027-01-04'); // Jan 2-3 is a weekend, Jan 4 is Monday
  assert.equal(d.due_at, '2027-01-04T09:00:00+08:00');
});

const SY = DEFAULT_SCHOOL_YEAR; // SY 2026–2027: Mon Jun 8, 2026 to Thu Apr 8, 2027

test('faculty Loan-out: due at the end of the school year, 5:00 PM, wherever in the year it is released', () => {
  assert.equal(weekdayName('2027-04-08'), 'Thursday');
  for (const released of ['2026-06-15T10:00:00+08:00', '2026-12-03T10:00:00+08:00', '2027-04-08T08:00:00+08:00']) {
    const d = due(released, { role: 'faculty', schoolYear: SY });
    assert.equal(d.due_date, '2027-04-08', released);
    assert.equal(d.due_at, '2027-04-08T17:00:00+08:00');
    assert.equal(d.end_of_school_year, true);
    assert.equal(d.adjusted, false);
  }
});

test('faculty: end of school year on a Saturday moves BACK to Friday, never past the school year', () => {
  const d = due('2026-12-03T10:00:00+08:00', { role: 'faculty', schoolYear: { name: 'SY X', start_date: '2026-06-08', end_date: '2027-04-10' } }); // Sat
  assert.equal(d.due_date, '2027-04-09');
  assert.equal(d.adjusted, true);
  assert.deepEqual(d.skipped.map(s => s.reason), ['Saturday']);
});

test('faculty: end date is a holiday after a weekend: moves back to the last open day', () => {
  const calendar = [{ name: 'Closing Day Break', start_date: '2027-04-08' }, { name: 'Maundy Thursday', start_date: '2027-03-25', end_date: '2027-03-26' }];
  const d = due('2026-12-03T10:00:00+08:00', { role: 'faculty', schoolYear: SY, calendar });
  assert.equal(d.due_date, '2027-04-07');
  assert.equal(lastOperatingDay('2027-03-28', calendar).date, '2027-03-24'); // Sun, Sat, Good Friday, Maundy Thursday skipped
});

test('faculty: release after the last open day of the school year, or no school year set, is refused', () => {
  assert.throws(() => due('2027-04-09T10:00:00+08:00', { role: 'faculty', schoolYear: SY }), /SY 2026–2027 has ended/);
  assert.throws(() => due('2026-12-03T10:00:00+08:00', { role: 'faculty' }), /school year is not set/);
  assert.equal(schoolYearLastDay({ name: 'bad', start_date: '2027-04-11', end_date: '2027-04-11' }), null); // a Sunday-only year has no open day
});

test('students and Room-use are not affected by the school year', () => {
  assert.equal(due('2026-12-14T10:00:00+08:00', { role: 'student', schoolYear: SY }).due_date, '2026-12-15');
  assert.equal(due('2026-12-14T10:00:00+08:00', { role: 'faculty', requestType: 'Room-use', schoolYear: SY }).due_at, '2026-12-14T17:00:00+08:00');
});

test('uses school time, not UTC: 7:30 AM Friday in Manila is still Thursday in UTC', () => {
  const d = computeDue({ releasedAt: new Date('2026-12-17T23:30:00Z') });
  assert.equal(schoolDate(new Date('2026-12-17T23:30:00Z')), '2026-12-18');
  assert.equal(d.due_date, '2026-12-21'); // Friday release -> Monday, not Friday
});

test('late-night release counts the Manila date', () => {
  assert.equal(due('2026-12-14T23:30:00+08:00').due_date, '2026-12-15');
});

test('room-use: due the same day at 5:00 PM', () => {
  const d = due('2026-12-14T10:00:00+08:00', { requestType: 'Room-use' });
  assert.equal(d.due_at, '2026-12-14T17:00:00+08:00');
});

test('calculation is deterministic (same input, same stored result)', () => {
  const calendar = [{ name: 'Christmas Day', start_date: '2026-12-25' }];
  const a = due('2026-12-24T09:30:00+08:00', { calendar }), b = due('2026-12-24T09:30:00+08:00', { calendar });
  assert.deepEqual(a, b);
});

test('closedReason and nextOperatingDay', () => {
  assert.equal(closedReason('2026-12-19'), 'Saturday');
  assert.equal(closedReason('2026-12-21'), null);
  assert.equal(nextOperatingDay('2026-12-21').date, '2026-12-21');
});

test('a calendar that closes a whole year is rejected instead of looping forever', () => {
  const calendar = [{ name: 'Closed', start_date: '2026-01-01', end_date: '2029-12-31' }];
  assert.throws(() => due('2026-12-14T10:00:00+08:00', { calendar }), /No operating day/);
});

test('dueStatus labels', () => {
  const dueAt = '2026-12-15T09:00:00+08:00';
  assert.equal(dueStatus(dueAt, at('2026-12-15T10:00:00+08:00')).overdue, true);
  assert.equal(dueStatus(dueAt, at('2026-12-15T07:00:00+08:00')).dueToday, true);
  assert.match(dueStatus(dueAt, at('2026-12-14T10:00:00+08:00')).label, /Due in 23 hours/);
  assert.match(dueStatus(dueAt, at('2026-12-18T09:00:00+08:00')).label, /Overdue by 3 days/);
});

test('timestamps and labels are in school time', () => {
  assert.equal(schoolStamp(new Date('2026-12-17T23:30:00Z')), '2026-12-18 07:30:00');
  assert.equal(fmtDateTime('2026-12-21T09:00:00+08:00'), 'Mon, Dec 21, 2026, 9:00 AM');
  assert.equal(fmtDateTime('2026-12-18 07:30:00'), 'Fri, Dec 18, 2026, 7:30 AM');
});
