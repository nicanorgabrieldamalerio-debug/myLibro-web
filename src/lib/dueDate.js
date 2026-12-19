// Due-date policy and school time helpers. One place for the rule, used by the mock API
// (when a book is released) and by the pages (previews and labels). Tested in dueDate.test.js.
//
// Policy
//  - Students, Loan-out: due at 9:00 AM on the day after the actual release (loan-out) date.
//    If that day is a Saturday, Sunday, or a holiday / closed day on the School Calendar,
//    the due date moves to the next operating day, still at 9:00 AM (handles back-to-back closures).
//  - Faculty, Loan-out: due at the end of the school year, by 5:00 PM (library closing) on the last
//    operating day on or before the school year's end date. If the end date is closed, it moves
//    BACK to the last open day, so the book is never due after the school year ends.
//  - Room-use: read inside the library, due back the same day by ROOM_USE_RETURN_TIME.
//  - All dates use school time: Asia/Manila (UTC+8, no daylight saving).

export const SCHOOL_TZ = 'Asia/Manila';
const OFFSET = '+08:00', OFFSET_MS = 8 * 3600 * 1000;
export const DUE_TIME = '09:00';
export const ROOM_USE_RETURN_TIME = '17:00';
export const SCHOOL_YEAR_DUE_TIME = '17:00';
export const LOAN_DAYS = { student: 1 };
export const FACULTY_LOANOUT_LIMIT = 3; // Loan-out books per school year
/** Default school year (DepEd SY 2026–2027: June 8, 2026 to April 8, 2027). The Admin can change it in School Calendar. */
export const DEFAULT_SCHOOL_YEAR = { name: 'SY 2026–2027', start_date: '2026-06-08', end_date: '2027-04-08' };
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = n => String(n).padStart(2, '0');
/** School-time "YYYY-MM-DD" for a moment in time. */
export function schoolDate(at = new Date()) { return new Date(new Date(at).getTime() + OFFSET_MS).toISOString().slice(0, 10); }
/** School-time "YYYY-MM-DD HH:MM:SS" (the format used for every record timestamp). */
export function schoolStamp(at = new Date()) { return new Date(new Date(at).getTime() + OFFSET_MS).toISOString().replace('T', ' ').slice(0, 19); }
/** The moment "date at HH:MM" in school time, as an ISO string with the +08:00 offset. */
export function schoolTime(date, hm) { return `${date}T${hm}:00${OFFSET}`; }
export function addDays(date, n) { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const weekdayName = date => WEEKDAY[new Date(`${date}T00:00:00Z`).getUTCDay()];

/** Why the library is closed on a date: "Saturday", "Sunday", the calendar entry name, or null if open. */
export function closedReason(date, calendar = []) {
  const wd = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (wd === 6) return 'Saturday';
  if (wd === 0) return 'Sunday';
  const hit = calendar.find(c => c.start_date <= date && date <= (c.end_date || c.start_date));
  return hit ? hit.name : null;
}

/** First operating day on or after `date`, plus the closed days that were skipped. */
export function nextOperatingDay(date, calendar = []) {
  const skipped = []; let d = date;
  for (let i = 0; i < 400; i++) {
    const why = closedReason(d, calendar);
    if (!why) return { date: d, skipped };
    skipped.push({ date: d, reason: why }); d = addDays(d, 1);
  }
  throw new Error('No operating day found within a year. Check the School Calendar entries.');
}

/** Last operating day on or before `date`, plus the closed days that were skipped (going backward). */
export function lastOperatingDay(date, calendar = []) {
  const skipped = []; let d = date;
  for (let i = 0; i < 400; i++) {
    const why = closedReason(d, calendar);
    if (!why) return { date: d, skipped };
    skipped.push({ date: d, reason: why }); d = addDays(d, -1);
  }
  throw new Error('No operating day found within a year. Check the School Calendar entries.');
}

/** The last day of the school year the library is open (when faculty Loan-out books are due), or null if none. */
export function schoolYearLastDay(schoolYear, calendar = []) {
  if (!schoolYear?.end_date) return null;
  const { date, skipped } = lastOperatingDay(schoolYear.end_date, calendar);
  return date >= schoolYear.start_date ? { date, skipped } : null;
}

/**
 * Due date for a loan, calculated once when the book is actually released.
 * Faculty Loan-out needs `schoolYear` ({ name, start_date, end_date }); it throws if the release is after the school year's last open day.
 * @returns {{ due_date: string, due_at: string, initial_date: string, adjusted: boolean, skipped: {date:string, reason:string}[], end_of_school_year?: boolean }}
 */
export function computeDue({ releasedAt = new Date(), requestType = 'Loan-out', role = 'student', calendar = [], schoolYear = null } = {}) {
  const start = schoolDate(releasedAt);
  if (requestType === 'Room-use') {
    let due = schoolTime(start, ROOM_USE_RETURN_TIME);
    // released after closing time (rare): give one hour instead of an already-passed time
    if (Date.parse(due) <= new Date(releasedAt).getTime()) due = new Date(new Date(releasedAt).getTime() + 3600e3).toISOString();
    return { due_date: start, due_at: due, initial_date: start, adjusted: false, skipped: [] };
  }
  if (role === 'faculty') {
    if (!schoolYear?.end_date) throw new Error('The school year is not set. Ask the Admin to set it in School Calendar.');
    const last = schoolYearLastDay(schoolYear, calendar);
    if (!last || start > last.date) throw new Error(`${schoolYear.name || 'The school year'} has ended. Ask the Admin to set the next school year in School Calendar.`);
    return { due_date: last.date, due_at: schoolTime(last.date, SCHOOL_YEAR_DUE_TIME), initial_date: schoolYear.end_date, adjusted: last.date !== schoolYear.end_date,
      skipped: last.skipped, end_of_school_year: true };
  }
  const initial = addDays(start, LOAN_DAYS[role] ?? LOAN_DAYS.student);
  const { date, skipped } = nextOperatingDay(initial, calendar);
  return { due_date: date, due_at: schoolTime(date, DUE_TIME), initial_date: initial, adjusted: date !== initial, skipped };
}

/* ---------- labels ---------- */
const dtf = new Intl.DateTimeFormat('en-US', { timeZone: SCHOOL_TZ, weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const df = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
/** "Mon, Dec 21, 2026, 9:00 AM" (school time). Accepts an ISO moment or a "YYYY-MM-DD HH:MM:SS" school stamp. */
export function fmtDateTime(v) {
  if (!v) return '—';
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v) ? `${v.replace(' ', 'T')}${OFFSET}` : v;
  const t = Date.parse(iso); return Number.isNaN(t) ? String(v) : dtf.format(t);
}
const sf = new Intl.DateTimeFormat('en-US', { timeZone: SCHOOL_TZ, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
/** Shorter "Dec 21, 2026, 9:00 AM" for table cells (due dates keep the weekday). */
export function fmtShort(v) {
  if (!v) return '—';
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v) ? `${v.replace(' ', 'T')}${OFFSET}` : v;
  const t = Date.parse(iso); return Number.isNaN(t) ? String(v) : sf.format(t);
}
/** "Mon, Dec 21, 2026" for a "YYYY-MM-DD" date. */
export function fmtDate(date) { return date ? df.format(Date.parse(`${date.slice(0, 10)}T00:00:00Z`)) : '—'; }

/** Status of an open loan at `now`: overdue, due today, and a short human label. */
export function dueStatus(dueAt, now = new Date()) {
  const ms = Date.parse(dueAt) - new Date(now).getTime();
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const span = m => { const h = Math.floor(m / 3600e3); return h >= 48 ? plural(Math.floor(h / 24), 'day') : h >= 1 ? plural(h, 'hour') : plural(Math.max(1, Math.ceil(m / 60e3)), 'minute'); };
  if (ms <= 0) return { overdue: true, dueToday: false, label: `Overdue by ${span(-ms)}` };
  const dueToday = schoolDate(dueAt) === schoolDate(now);
  return { overdue: false, dueToday, label: dueToday ? `Due today, in ${span(ms)}` : `Due in ${span(ms)}` };
}
