// School Calendar (Admin–Librarian): the school year, holidays and closed days. The due-date rule skips closed days and weekends;
// faculty Loan-out books are due on the last open day of the school year.
import { useEffect, useState } from 'react';
import { useLoad } from '../api.js';
import { Badge, Table } from '../ui.jsx';
import { useAct, Msg } from './Admin.jsx';
import { addDays, closedReason, computeDue, fmtDate, fmtDateTime, schoolDate, schoolTime, schoolYearLastDay, SCHOOL_YEAR_DUE_TIME } from '../lib/dueDate.js';
import Icon from '../icons.jsx';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthLabel = ym => new Date(`${ym}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shiftMonth = (ym, n) => { const d = new Date(`${ym}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const days = c => c.end_date ? Math.round((Date.parse(c.end_date) - Date.parse(c.start_date)) / 864e5) + 1 : 1;
const CHIP = { Holiday: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200', Closed: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' };

function MonthView({ ym, setYm, entries, onPick }) {
  const first = `${ym}-01`, lead = new Date(`${first}T00:00:00Z`).getUTCDay(), today = schoolDate();
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
  const rows = cells.slice(35).every(d => d.slice(0, 7) !== ym) ? cells.slice(0, 35) : cells;
  const on = d => entries.filter(c => c.start_date <= d && d <= (c.end_date || c.start_date));
  const inMonth = entries.filter(c => c.start_date.slice(0, 7) <= ym && (c.end_date || c.start_date).slice(0, 7) >= ym);
  return <section className="rounded-xl border border-stone-200 bg-surface p-3 sm:p-4" aria-label="Month view">
    <div className="mb-3 flex items-center justify-between gap-2">
      <button type="button" className="btn-icon" aria-label="Previous month" onClick={() => setYm(shiftMonth(ym, -1))}><Icon name="chevronLeft" /></button>
      <div className="text-center"><h2 className="text-lg font-bold">{monthLabel(ym)}</h2>
        {ym !== today.slice(0, 7) && <button type="button" className="text-xs font-semibold text-brand-ink underline" onClick={() => setYm(today.slice(0, 7))}>Back to this month</button>}</div>
      <button type="button" className="btn-icon" aria-label="Next month" onClick={() => setYm(shiftMonth(ym, 1))}><Icon name="chevronRight" /></button>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-600" aria-hidden>{DOW.map(d => <div key={d} className="py-1">{d}</div>)}</div>
    <div className="grid grid-cols-7 gap-1">
      {rows.map(d => {
        const list = on(d), out = d.slice(0, 7) !== ym, wd = new Date(`${d}T00:00:00Z`).getUTCDay(), weekend = wd === 0 || wd === 6;
        const why = closedReason(d, entries);
        return <button key={d} type="button" onClick={() => onPick(d)} title={why ? `${fmtDate(d)}: closed (${why})` : `${fmtDate(d)}: open`}
          aria-label={`${fmtDate(d)}${why ? `, closed: ${why}` : ', library open'}. Select to add an entry.`}
          className={`flex min-h-[52px] flex-col items-stretch rounded-lg border p-1 text-left align-top sm:min-h-[84px] ${out ? 'opacity-40' : ''}
            ${list.length ? 'border-red-300 dark:border-red-800' : 'border-stone-200'} ${weekend && !list.length ? 'bg-stone-100' : 'bg-surface'} hover:border-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-600`}>
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${d === today ? 'bg-brand text-brand-on' : ''}`}>{Number(d.slice(8))}</span>
          <span className="mt-0.5 hidden space-y-0.5 sm:block">{list.slice(0, 2).map(c => <span key={c.id} className={`block truncate rounded px-1 text-[11px] font-semibold ${CHIP[c.type]}`}>{c.name}</span>)}
            {list.length > 2 && <span className="block text-[11px] text-stone-600">+{list.length - 2} more</span>}</span>
          {list.length > 0 && <span className={`mx-auto mt-auto h-1.5 w-1.5 rounded-full sm:hidden ${list.some(c => c.type === 'Holiday') ? 'bg-red-600' : 'bg-amber-500'}`} aria-hidden />}
        </button>;
      })}
    </div>
    <div className="mt-3 flex flex-wrap gap-3 text-xs text-stone-600">
      <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-red-200 dark:bg-red-900" />Holiday</span>
      <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-200 dark:bg-amber-900" />School closed day</span>
      <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-stone-200" />Weekend</span>
    </div>
    <ul className="mt-3 space-y-1 text-sm sm:hidden" aria-label="This month's entries">
      {inMonth.map(c => <li key={c.id} className="flex justify-between gap-2"><span>{c.name}</span><span className="text-stone-600">{fmtDate(c.start_date).slice(5)}{c.end_date ? ` – ${fmtDate(c.end_date).slice(5)}` : ''}</span></li>)}
      {!inMonth.length && <li className="text-stone-500">No holidays or closed days this month.</li>}
    </ul>
  </section>;
}

function SchoolYear({ sy, entries, reload }) {
  const [f, setF] = useState(null), [m, act] = useAct(reload);
  useEffect(() => { if (sy) setF({ name: sy.name, start_date: sy.start_date, end_date: sy.end_date }); }, [sy]);
  if (!f) return <section className="card mb-0 text-sm text-stone-500">Loading the school year…</section>;
  const last = f.start_date && f.end_date && f.end_date > f.start_date ? schoolYearLastDay(f, entries) : null;
  const changed = sy && (f.name !== sy.name || f.start_date !== sy.start_date || f.end_date !== sy.end_date);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  return <form className="card mb-0" onSubmit={e => { e.preventDefault(); act('/school-year', 'PUT', f); }}>
    <h2 className="flex items-center gap-2 font-bold"><Icon name="calendar" size={18} className="text-brand-ink" />School year</h2>
    <p className="mb-2 text-sm text-stone-600">Faculty Loan-out books are due at the end of the school year. Each faculty member can borrow up to 3 Loan-out books per school year.</p>
    <Msg m={m} />
    <label className="block text-sm font-semibold">Name <i className="text-red-700 dark:text-red-400">*</i>
      <input className="input mt-1 font-normal" required maxLength={40} placeholder="e.g. SY 2026–2027" value={f.name} onChange={set('name')} /></label>
    <div className="grid gap-x-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <label className="mt-3 block text-sm font-semibold">First day <i className="text-red-700 dark:text-red-400">*</i><input type="date" className="input mt-1 font-normal" required value={f.start_date} onChange={set('start_date')} /></label>
      <label className="mt-3 block text-sm font-semibold">Last day <i className="text-red-700 dark:text-red-400">*</i><input type="date" className="input mt-1 font-normal" required min={f.start_date || undefined} value={f.end_date} onChange={set('end_date')} /></label>
    </div>
    <p className="mt-2 rounded-lg bg-stone-100 p-2 text-sm">{last
      ? <>Faculty Loan-out due: <b>{fmtDateTime(schoolTime(last.date, SCHOOL_YEAR_DUE_TIME))}</b>{last.skipped.length > 0 && <small className="block text-stone-600">The last day is closed ({[...new Set(last.skipped.map(x => x.reason))].join(', ')}), so books are due on the open day before it.</small>}</>
      : 'Enter a first and last day with at least one open day.'}</p>
    {changed && <small className="mt-1 block text-stone-600">Saving also moves the due date of faculty Loan-out books already on loan in this school year.</small>}
    <button className="btn-p mt-3" disabled={!changed || !last}>Save school year</button>
  </form>;
}

function Preview({ entries, sy }) {
  const [date, setDate] = useState(schoolDate());
  const at = new Date(schoolTime(date, '10:00')), why = closedReason(date, entries);
  const row = (label, role) => { let d; try { d = computeDue({ releasedAt: at, role, calendar: entries, schoolYear: sy }); } catch (e) { d = { error: e.message }; }
    return <div className="border-t border-stone-100 py-2 first:border-0"><div className="flex justify-between gap-2 text-sm"><span className="text-stone-600">{label}</span><b className="text-right">{d.error ? '—' : fmtDateTime(d.due_at)}</b></div>
      {d.error && <p className="text-xs text-red-800 dark:text-red-300">{d.error}</p>}
      {d.adjusted && !d.end_of_school_year && <p className="text-xs text-stone-600">Moved past: {[...new Set(d.skipped.map(s => s.reason))].join(', ')}</p>}</div>; };
  return <section className="card mb-0">
    <h2 className="flex items-center gap-2 font-bold"><Icon name="clock" size={18} className="text-brand-ink" />Due date check</h2>
    <p className="mb-2 text-sm text-stone-600">See the due date for a book released on any day, using the rule and this calendar.</p>
    <label className="block text-sm font-semibold">Release date<input type="date" className="input mt-1 font-normal" value={date} onChange={e => e.target.value && setDate(e.target.value)} /></label>
    {why && <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">Note: the library is closed on this day ({why}).</p>}
    <div className="mt-2">{row('Student, Loan-out', 'student')}{row('Faculty, Loan-out (end of school year)', 'faculty')}</div>
  </section>;
}

export default function SchoolCalendar() {
  const { data, err, reload } = useLoad('/calendar'); const [m, act] = useAct(reload);
  const year = useLoad('/school-year'); // reloads after a save, and when the calendar changes (the last open day can move)
  const reloadAll = () => { reload(); year.reload(); };
  const blank = { name: '', type: 'Holiday', start_date: '', end_date: '' };
  const [f, setF] = useState(blank), [edit, setEdit] = useState(null), [ym, setYm] = useState(schoolDate().slice(0, 7));
  const entries = data || [];
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const reset = () => { setF(blank); setEdit(null); };
  async function save(e) {
    e.preventDefault();
    if (await act(edit ? `/calendar/${edit.id}` : '/calendar', edit ? 'PUT' : 'POST', { ...f, end_date: f.end_date || null })) { setYm(f.start_date.slice(0, 7)); reset(); }
  }
  const startEdit = c => { setEdit(c); setF({ name: c.name, type: c.type, start_date: c.start_date, end_date: c.end_date || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return <>
    <h1 className="text-2xl font-bold">School Calendar</h1>
    <p className="mb-3 text-sm text-stone-600">The school year, holidays and school closed days. Student due dates skip closed days and weekends and move to the next school day at 9:00 AM. Faculty Loan-out books are due on the last open day of the school year, by 5:00 PM.</p>
    <Msg m={{ err: err || m.err, ok: m.ok }} />
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2"><MonthView ym={ym} setYm={setYm} entries={entries} onPick={d => { if (!edit) setF(x => ({ ...x, start_date: d, end_date: '' })); }} /></div>
      <div className="space-y-4">
        <form onSubmit={save} className="card mb-0">
          <h2 className="font-bold">{edit ? `Edit: ${edit.name}` : 'Add a holiday or closed day'}</h2>
          <label className="mt-3 block text-sm font-semibold">Name <i className="text-red-700 dark:text-red-400">*</i>
            <input className="input mt-1 font-normal" required maxLength={80} placeholder="e.g. Foundation Day" value={f.name} onChange={set('name')} /></label>
          <fieldset className="mt-3"><legend className="text-sm font-semibold">Type <i className="text-red-700 dark:text-red-400">*</i></legend>
            <div className="mt-1 flex flex-wrap gap-4 text-sm">{[['Holiday', 'Holiday'], ['Closed', 'School closed day']].map(([v, l]) =>
              <label key={v} className="flex items-center gap-2"><input type="radio" name="caltype" value={v} checked={f.type === v} onChange={set('type')} />{l}</label>)}</div></fieldset>
          <div className="grid gap-x-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className="mt-3 block text-sm font-semibold">Start date <i className="text-red-700 dark:text-red-400">*</i><input type="date" className="input mt-1 font-normal" required value={f.start_date} onChange={set('start_date')} /></label>
            <label className="mt-3 block text-sm font-semibold">End date<input type="date" className="input mt-1 font-normal" min={f.start_date || undefined} value={f.end_date} onChange={set('end_date')} /></label>
          </div>
          <small className="mt-1 block text-stone-600">Leave the end date empty for a one-day entry. Tip: click a day on the calendar to fill in the start date.</small>
          <div className="mt-4 flex flex-wrap gap-2"><button className="btn-p">{edit ? 'Update entry' : 'Save entry'}</button>{(edit || f.name || f.start_date) && <button type="button" className="btn-t" onClick={reset}>Cancel</button>}</div>
        </form>
        <SchoolYear sy={year.data} entries={entries} reload={reloadAll} />
        <Preview entries={entries} sy={year.data} />
      </div>
    </div>
    <h2 className="mb-2 mt-6 text-lg font-bold">All Holidays and Closed Days</h2>
    <p className="mb-2 text-sm text-stone-600">Changes apply to books released after you save. Due dates already given to borrowers stay the same.</p>
    <Table loading={!data} head={['Name', 'Type', 'Start', 'End', 'Days', 'Actions']} empty="No holidays or closed days yet. Add one above."
      rows={entries.map(c => [c.name, <Badge s={c.type} />, fmtDate(c.start_date), c.end_date ? fmtDate(c.end_date) : '—', days(c),
        <span className="flex flex-wrap gap-2"><button type="button" className="btn-t btn-sm" onClick={() => startEdit(c)}>Edit</button>
          <button type="button" className="btn-d btn-sm" onClick={() => confirm(`Delete "${c.name}" (${fmtDate(c.start_date)})?`) && act(`/calendar/${c.id}`, 'DELETE').then(() => edit?.id === c.id && reset())}>Delete</button></span>])} />
  </>;
}
