// Color sets for badges and alerts, each with a Light and a Dark version.
const TONE = {
  green: 'bg-green-100 text-green-900 border-green-800 dark:bg-green-950 dark:text-green-200 dark:border-green-500',
  blue: 'bg-blue-100 text-blue-900 border-blue-800 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-500',
  red: 'bg-red-100 text-red-900 border-red-800 dark:bg-red-950 dark:text-red-200 dark:border-red-500',
  amber: 'bg-amber-100 text-amber-900 border-amber-800 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-500',
};
const MAP = { Available: ['✓', 'green'], Borrowed: ['●', 'blue'], Overdue: ['⚠', 'red'], Returned: ['✓', 'green'], Pending: ['…', 'amber'], Approved: ['✓', 'green'],
  Rejected: ['✕', 'red'], Active: ['✓', 'green'], 'Not returned': ['✕', 'red'], Missing: ['?', 'red'], Disposed: ['🗑', 'amber'], Deactivated: ['⊘', 'red'],
  Reserved: ['●', 'amber'], Released: ['●', 'blue'], Cancelled: ['⊘', 'amber'], 'Due today': ['!', 'amber'], 'Ready for pick-up': ['✓', 'green'],
  Reading: ['●', 'blue'], Completed: ['✓', 'green'], 'Not started': ['○', null], Holiday: ['★', 'red'], Unreturned: ['✕', 'red'], Closed: ['⊘', 'amber'], Unread: ['●', 'blue'] };
export const Badge = ({ s }) => { const [i, t] = MAP[s] || ['', null]; return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 px-2.5 py-0.5 text-xs font-bold ${t ? TONE[t] : 'border-stone-400'}`}><span aria-hidden>{i}</span>{s}</span>; };
export const Alert = ({ type = 'e', children }) => children ? <div role={type === 'e' ? 'alert' : 'status'} className={`my-3 rounded-lg border-2 px-3 py-2 text-sm ${type === 'e' ? 'border-red-800 bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950 dark:text-red-200' : 'border-green-800 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950 dark:text-green-200'}`}>{type === 'e' ? '⚠ ' : '✓ '}{children}</div> : null;
export const Table = ({ head, rows, empty = 'No records yet.', loading }) => (
  <div className="overflow-x-auto rounded-lg border border-stone-200 bg-surface"><table className="w-full min-w-[520px] text-sm">
    <thead><tr>{head.map(h => <th key={h} scope="col" className="bg-brand px-3 py-2 text-left text-white">{h}</th>)}</tr></thead>
    <tbody>{loading ? <tr><td colSpan={head.length} className="p-6 text-center text-stone-500">Loading…</td></tr> : rows.length ? rows.map((r, i) => <tr key={i} className="border-t even:bg-stone-50">{r.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>) : <tr><td colSpan={head.length} className="p-6 text-center text-stone-500">{empty}</td></tr>}</tbody></table></div>);
export const Field = ({ label, hint, ...p }) => <label className="mt-3 block text-sm font-semibold">{label}{p.required && <i className="text-red-700 dark:text-red-400"> *</i>}<input className="input mt-1 font-normal" {...p} />{hint && <small className="mt-1 block font-normal text-stone-600">{hint}</small>}</label>;

/* initials avatar used in the header and profile pages */
export const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
export const roleLabel = role => ({ admin: 'Admin', student: 'Student', faculty: 'Faculty' }[role] || role);
export const Avatar = ({ user, size = 'md', online }) => (
  <span aria-hidden="true" className={`relative grid shrink-0 place-items-center rounded-full bg-brand font-bold text-white ring-2 ring-accent/70 ${size === 'lg' ? 'h-16 w-16 text-xl' : size === 'sm' ? 'h-9 w-9 text-sm' : 'h-11 w-11'}`}>
    {initials(user.full_name)}{online && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-surface bg-green-500" />}</span>);
