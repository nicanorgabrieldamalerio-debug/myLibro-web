// Notification bell (header) and Notifications page for Students, Faculty and the Admin.
// Every notification comes from a real event in the mock API (request, approval, release, return, due reminders;
// for the Admin: new borrowing requests, with the faculty borrow date and due date).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { Alert } from './ui.jsx';
import { fmtDateTime } from './lib/dueDate.js';
import Icon from './icons.jsx';

const LOOK = { // icon + color per kind of event
  submitted: ['clock', 'blue'], approved: ['check', 'green'], rejected: ['x', 'red'], released: ['bookOpen', 'blue'], returned: ['check', 'green'],
  cancelled: ['x', 'amber'], due_reminder: ['bell', 'amber'], due_today: ['alert', 'amber'], overdue: ['alert', 'red'], new_request: ['clipboard', 'amber'],
};
/** Where a notification leads: the Admin works in Circulation; borrowers see Clearance and History. */
const target = base => base === '/admin' || base === '/librarian' ? [`${base}/requests`, 'Open in Book Requests'] : [`${base}/mine`, 'View in Clearance and History'];
const TONE = { blue: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300', green: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300', amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
const Dot = ({ type }) => { const [icon, tone] = LOOK[type] || ['bell', 'blue']; return <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${TONE[tone]}`} aria-hidden><Icon name={icon} size={18} /></span>; };

/** Loads the signed-in user's notifications; refreshes on page change, every minute, on window focus, and after any change. */
export function useNotifications() {
  const [data, setData] = useState(null), [err, setErr] = useState(''), loc = useLocation();
  const reload = useCallback(() => api('/notifications/mine').then(d => { setData(d); setErr(''); }).catch(e => setErr(e.message)), []);
  useEffect(() => { reload(); }, [reload, loc.pathname]);
  useEffect(() => {
    const t = setInterval(reload, 60000);
    window.addEventListener('focus', reload); window.addEventListener('mylibro:changed', reload);
    return () => { clearInterval(t); window.removeEventListener('focus', reload); window.removeEventListener('mylibro:changed', reload); };
  }, [reload]);
  return { data, err, reload };
}

export function NotificationBell({ base }) {
  const { data } = useNotifications(), nav = useNavigate();
  const [open, setOpen] = useState(false), wrap = useRef(null), btn = useRef(null);
  const unread = data?.unread || 0, items = (data?.items || []).slice(0, 6);
  useEffect(() => {
    if (!open) return;
    const down = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const key = e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  const pick = n => { setOpen(false); if (!n.read) api(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {}); nav(target(base)[0]); };
  const label = unread ? `Notifications, ${unread} unread` : 'Notifications';

  return (
    <div ref={wrap} className="relative">
      <button ref={btn} type="button" className="btn-icon relative" aria-label={label} title={label} aria-expanded={open} aria-controls="notif-panel" onClick={() => setOpen(o => !o)}>
        <Icon name="bell" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-red-700 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-surface" aria-hidden>{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div id="notif-panel" role="dialog" aria-label="Notifications" className="menu-in fixed inset-x-3 top-14 z-50 overflow-hidden rounded-xl border bg-surface text-stone-900 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <b>Notifications</b>
            {unread > 0 && <button type="button" className="text-sm font-semibold text-brand-ink hover:underline" onClick={() => api('/notifications/read-all', { method: 'PATCH' })}>Mark all as read</button>}
          </div>
          <ul className="max-h-[60vh] overflow-y-auto">
            {!data ? <li className="p-6 text-center text-sm text-stone-500">Loading…</li>
              : !items.length ? <li className="p-6 text-center text-sm text-stone-500">{['/admin', '/librarian'].includes(base) ? 'No notifications yet. New borrowing requests will appear here.' : "No notifications yet. You'll see updates about your requests and due dates here."}</li>
              : items.map(n => (
                <li key={n.id} className="border-t first:border-0">
                  <button type="button" onClick={() => pick(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:outline-none ${n.read ? '' : 'bg-blue-50/60 dark:bg-blue-950/30'}`}>
                    <Dot type={n.type} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className={`truncate text-sm ${n.read ? 'font-semibold' : 'font-bold'}`}>{n.title}</span>{!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-label="Unread" />}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-stone-700">{n.message}</span>
                      <span className="mt-1 block text-[11px] text-stone-500">{fmtDateTime(n.created_at)}</span>
                    </span>
                  </button>
                </li>))}
          </ul>
          <Link to={`${base}/notifications`} onClick={() => setOpen(false)} className="block border-t px-4 py-3 text-center text-sm font-semibold text-brand-ink hover:bg-stone-100">View all notifications</Link>
        </div>)}
    </div>);
}

/* ---------- /app/notifications and /admin/notifications: full history ---------- */
export function NotificationsPage({ base }) {
  const [to, toLabel] = target(base);
  const { data, err } = useNotifications(), [show, setShow] = useState('all'), [msg, setMsg] = useState('');
  const items = (data?.items || []).filter(n => show === 'all' || !n.read);
  const markAll = async () => { const d = await api('/notifications/read-all', { method: 'PATCH' }); setMsg(d.message); };
  return <>
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Notifications</h1><p className="text-sm text-stone-600">{['/admin', '/librarian'].includes(base) ? 'New borrowing requests from students and faculty.' : 'Updates about your borrowing requests and due dates.'}</p></div>
      {data?.unread > 0 && <button type="button" className="btn-t btn-sm" onClick={markAll}>Mark all as read</button>}
    </div>
    <Alert>{err}</Alert><Alert type="o">{msg}</Alert>
    <div role="tablist" aria-label="Show" className="mb-3 inline-flex rounded-lg border border-stone-200 bg-surface p-1">
      {[['all', `All (${data?.items.length ?? 0})`], ['unread', `Unread (${data?.unread ?? 0})`]].map(([k, l]) =>
        <button key={k} role="tab" aria-selected={show === k} type="button" onClick={() => setShow(k)} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${show === k ? 'bg-brand text-brand-on' : 'text-stone-700 hover:bg-stone-100'}`}>{l}</button>)}
    </div>
    <ul className="space-y-2">
      {!data ? <li className="card text-center text-stone-500">Loading…</li>
        : !items.length ? <li className="card text-center text-stone-500">{show === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}</li>
        : items.map(n => (
          <li key={n.id} className={`flex gap-3 rounded-xl border p-4 ${n.read ? 'border-stone-200 bg-surface' : 'border-blue-300 bg-blue-50/60 dark:border-blue-800 dark:bg-blue-950/30'}`}>
            <Dot type={n.type} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3"><b>{n.title}</b><small className="text-stone-500">{fmtDateTime(n.created_at)}</small></div>
              <p className="text-sm text-stone-700">{n.message}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <Link to={to} className="font-semibold text-brand-ink underline">{toLabel}</Link>
                {!n.read && <button type="button" className="font-semibold text-stone-700 underline" onClick={() => api(`/notifications/${n.id}/read`, { method: 'PATCH' })}>Mark as read</button>}
              </div>
            </div>
          </li>))}
    </ul>
  </>;
}
