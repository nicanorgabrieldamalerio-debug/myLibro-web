// Page layout for signed-in users: collapsible sidebar + top bar with the profile drop-down menu.
import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Avatar, roleLabel } from './ui.jsx';
import Icon from './icons.jsx';
import { NotificationBell } from './Notifications.jsx';

const SIDEBAR_KEY = 'mylibro-sidebar';

function useMedia(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query), on = () => setMatch(mq.matches);
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/* ---------- Sidebar ---------- */
function Sidebar({ links, mini, mobileOpen, onClose }) {
  const first = useRef(null);
  useEffect(() => { if (mobileOpen) first.current?.focus(); }, [mobileOpen]);
  return (
    <aside id="sidebar" aria-label="Main navigation"
      className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col bg-brand text-brand-on shadow-xl transition-[transform,width,visibility] duration-200 dark:bg-brand-dark dark:text-white
        md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0 md:shadow-none ${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full md:visible'} ${mini ? 'md:w-[76px]' : 'md:w-[280px]'}`}>
      <div className={`flex items-center gap-2.5 p-3 pb-4 font-semibold leading-tight ${mini ? 'md:justify-center' : ''}`}>
        <img src="/msun-ids-logo.jpg" alt="MSUN-IDS logo" className="h-11 w-11 shrink-0 rounded-full bg-white" />
        <span className={mini ? 'md:sr-only' : ''}>MSU-Naawan<br />IDS</span>
        <button className="btn-icon ml-auto text-brand-on hover:bg-white/40 dark:text-white md:hidden" aria-label="Close menu" onClick={onClose}><Icon name="x" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3">
        {links.map(([to, label, icon], i) => (
          <NavLink key={to} to={to} end={i === 0} ref={i === 0 ? first : undefined} title={mini ? label : undefined}
            className={({ isActive }) => `mb-1 flex items-center gap-3 rounded-lg border-l-4 py-2.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-brand-on dark:focus-visible:outline-accent
              ${mini ? 'md:justify-center md:px-0 px-3' : 'px-3'} ${isActive ? 'border-accent bg-white font-bold text-brand-ink dark:bg-white/15 dark:text-white' : 'border-transparent hover:bg-white/50 dark:hover:bg-white/10'}`}>
            <Icon name={icon} /><span className={`whitespace-nowrap text-[15px] ${mini ? 'md:sr-only' : ''}`}>{label}</span>
          </NavLink>))}
      </nav>
    </aside>);
}

/* ---------- Profile drop-down menu ---------- */
function MenuItem({ icon, label, hint, onClick, role = 'menuitem', checked, danger, end = 'chevron' }) {
  return (
    <button type="button" role={role} aria-checked={role === 'menuitemradio' ? checked : undefined} onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm outline-none hover:bg-stone-100 focus-visible:bg-stone-100 focus-visible:ring-2 focus-visible:ring-pink-600 ${danger ? 'text-red-800 dark:text-red-300' : ''}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-700 group-hover:bg-stone-200 group-focus-visible:bg-stone-200"><Icon name={icon} size={18} /></span>
      <span className="flex-1 font-medium">{label}</span>
      {hint && <span className="text-xs text-stone-500">{hint}</span>}
      {end === 'chevron' && <Icon name="chevronRight" size={18} className="text-stone-400" />}
      {end === 'check' && (checked ? <Icon name="check" size={18} className="text-brand-ink" /> : <span className="w-[18px]" />)}
    </button>);
}

export function ProfileMenu({ user, base, theme, setTheme, onOut }) {
  const [open, setOpen] = useState(false), [view, setView] = useState('main');
  const wrap = useRef(null), btn = useRef(null), panel = useRef(null), nav = useNavigate();
  const close = (focusButton) => { setOpen(false); setView('main'); if (focusButton) btn.current?.focus(); };

  useEffect(() => { // close on outside click or Escape
    if (!open) return;
    const down = e => { if (!wrap.current?.contains(e.target)) close(); };
    const key = e => { if (e.key === 'Escape') close(true); };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => { if (open) panel.current?.querySelector('[role^="menuitem"]')?.focus(); }, [open, view]);

  const arrows = e => { // ↑ ↓ Home End move between menu items
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const items = [...panel.current.querySelectorAll('[role^="menuitem"]')], i = items.indexOf(document.activeElement);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[n]?.focus();
  };
  const go = path => { close(); nav(path); };

  return (
    <div ref={wrap} className="relative">
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls="profile-menu" aria-label={`Profile menu for ${user.full_name}`}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex items-center gap-2 rounded-full p-1 hover:bg-stone-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-pink-600 sm:pr-2">
        <Avatar user={user} size="sm" online />
        <span className="hidden text-left leading-tight sm:block"><span className="block max-w-[180px] truncate text-sm font-semibold">{user.full_name}</span><span className="block text-xs text-stone-600">{roleLabel(user.role)}</span></span>
        <Icon name="chevronDown" size={18} className={`hidden text-stone-500 transition-transform sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div ref={panel} id="profile-menu" role="menu" aria-label="Profile" onKeyDown={arrows}
          className="menu-in absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border bg-surface p-2 text-stone-900 shadow-xl">
          {view === 'main' ? <>
            <div className="flex items-center gap-3 px-2 pb-3 pt-1">
              <Avatar user={user} />
              <div className="min-w-0"><div className="truncate font-bold">{user.full_name}</div><div className="truncate text-xs text-stone-600">{roleLabel(user.role)} · {user.email}</div></div>
            </div>
            <hr className="mx-2 mb-2" />
            <MenuItem icon="user" label="Edit Profile" onClick={() => go(`${base}/profile`)} />
            <MenuItem icon="settings" label="Settings & Privacy" onClick={() => go(`${base}/settings`)} />
            <MenuItem icon={theme === 'dark' ? 'moon' : 'sun'} label="Appearance" hint={theme === 'dark' ? 'Dark' : 'Light'} onClick={() => setView('appearance')} />
            <MenuItem icon="help" label="Help & Support" onClick={() => go(`${base}/help`)} />
            <hr className="mx-2 my-2" />
            <MenuItem icon="logout" label="Sign out" danger end="none" onClick={() => { close(); onOut(); }} />
          </> : <>
            <div className="flex items-center gap-1 px-1 pb-1">
              <button type="button" role="menuitem" aria-label="Back to profile menu" className="btn-icon h-9 w-9" onClick={() => setView('main')}><Icon name="chevronLeft" /></button>
              <b>Appearance</b>
            </div>
            <p className="px-2 pb-2 text-xs text-stone-600">Choose how myLibro looks. Saved for your account on this device.</p>
            <div role="group" aria-label="Theme">
              <MenuItem role="menuitemradio" icon="sun" label="Light" end="check" checked={theme === 'light'} onClick={() => setTheme('light')} />
              <MenuItem role="menuitemradio" icon="moon" label="Dark" end="check" checked={theme === 'dark'} onClick={() => setTheme('dark')} />
            </div>
          </>}
        </div>)}
    </div>);
}

/* ---------- Layout ---------- */
export default function Shell({ user, links, base, onOut, theme, setTheme, children }) {
  const desktop = useMedia('(min-width: 768px)'), loc = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { setMobileOpen(false); }, [loc.pathname, desktop]); // close the drawer after picking a page
    useEffect(() => { // browser tab shows the page name, e.g. "Book Catalog – myLibro"
    const extra = { profile: 'Edit Profile', settings: 'Settings & Privacy', help: 'Help & Support', notifications: 'Notifications' };
    const page = links.find(([to]) => to === loc.pathname)?.[1] || extra[loc.pathname.split('/').pop()]
      || links.slice(1).find(([to]) => loc.pathname.startsWith(`${to}/`))?.[1] || 'myLibro';
    document.title = `${page} – myLibro`;
    return () => { document.title = 'myLibro – MSUN-IDS'; };
  }, [loc.pathname, links]);
  useEffect(() => { // mobile drawer: Escape closes it, page behind does not scroll
    if (!mobileOpen) return;
    const key = e => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const toggle = () => {
    if (!desktop) return setMobileOpen(o => !o);
    setCollapsed(c => { localStorage.setItem(SIDEBAR_KEY, c ? 'expanded' : 'collapsed'); return !c; });
  };
  const expanded = desktop ? !collapsed : mobileOpen;
  const toggleLabel = desktop ? (collapsed ? 'Expand sidebar' : 'Collapse sidebar') : (mobileOpen ? 'Close menu' : 'Open menu');

  return (
    <div className="min-h-screen md:flex">
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" aria-hidden="true" onClick={() => setMobileOpen(false)} />}
      <Sidebar links={links} mini={desktop && collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b bg-surface/95 px-3 py-2 backdrop-blur md:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" className="btn-icon" onClick={toggle} aria-label={toggleLabel} title={toggleLabel} aria-expanded={expanded} aria-controls="sidebar"><Icon name="panel" /></button>
            <b className="text-brand-ink">myLibro</b><span className="hidden truncate text-stone-600 sm:inline">· {user.role === 'admin' ? 'Head Librarian portal' : `${roleLabel(user.role)} portal`}</span>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell base={base} />
            <ProfileMenu user={user} base={base} theme={theme} setTheme={setTheme} onOut={onOut} />
          </div>
        </header>
        <main className="w-full p-4 md:p-6">{children}</main>
        <footer className="border-t px-4 py-4 text-center text-xs text-stone-500 md:px-6">© 2026 myLibro · MSU-Naawan IDS</footer>
      </div>
    </div>);
}
