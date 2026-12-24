import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { api, currentUser } from './api.js';
import { BASE, isStaff, loginPath } from './lib/routes.js';
import Shell from './Shell.jsx';
import { useTheme } from './theme.js';
import { Login, SignUp } from './pages/Auth.jsx';
import { Dashboard, Circulation, Logs } from './pages/Admin.jsx';
import { HeadDashboard, BookManagement, Users, Archive, Librarians, Clearance } from './pages/Staff.jsx';
import Reports from './pages/Reports.jsx';
import EBooks from './pages/EBooks.jsx';
import { Catalog, MyLoans, UserDashboard } from './pages/User.jsx';
import { Profile, Settings, Help } from './pages/Account.jsx';
import { EBookPage } from './pages/EBookReader.jsx';
import SchoolCalendar from './pages/Calendar.jsx';
import { NotificationsPage } from './Notifications.jsx';

// [sub-route, label, icon name from src/icons.jsx]
const HEAD = [['dashboard', 'Dashboard', 'dashboard'], ['books', 'Book Management', 'library'], ['users', 'User Management', 'userCheck'], ['requests', 'Book Requests', 'swap'],
  ['clearance', 'Clearance Management', 'clearance'], ['reports', 'Reports and Analytics', 'chart'], ['ebooks', 'E-Book Management', 'tablet'], ['librarians', 'Librarian Management', 'user'],
  ['settings-library', 'Library Settings', 'calendar'], ['logs', 'Activity Logs', 'history'], ['archive', 'Archive', 'trash'], ['profile', 'Profile', 'user']];
const LIBRARIAN = [['dashboard', 'Dashboard', 'dashboard'], ['books', 'Book Management', 'library'], ['requests', 'Book Requests', 'swap'], ['borrowing', 'Borrowing and Returning', 'bookOpen'],
  ['clearance', 'Clearance Management', 'clearance'], ['ebooks', 'E-Book Management', 'tablet'], ['profile', 'Profile', 'user']];
const USER = [['dashboard', 'Dashboard', 'dashboard'], ['catalog', 'Library Catalog', 'bookOpen'], ['mine', 'Clearance and History', 'clearance'], ['ebooks', 'E-Book', 'tablet']];

const Denied = ({ home }) => (
  <div role="alert" className="grid min-h-screen place-items-center p-6 text-center">
    <div><h1 className="text-2xl font-bold">Access denied</h1><p className="my-3">Your account is not allowed to open this page.</p><Link className="btn-p" to={home}>Go to my dashboard</Link></div>
  </div>);

export default function App() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [user, setUser] = useState(() => currentUser());
  const [theme, setTheme] = useTheme(user);
  const onLogin = ({ token, user }) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); setUser(user); nav(`${BASE[user.role]}/dashboard`, { replace: true }); };
  const onUser = u => { localStorage.setItem('user', JSON.stringify(u)); setUser(u); }; // after Edit Profile
  const clear = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); };
  const out = async () => { const to = loginPath(BASE[user?.role] || ''); await api('/auth/logout', { method: 'POST' }).catch(() => {}); clear(); setUser(null); nav(to, { replace: true }); };
  const live = user && currentUser(); // checked on every page change
  if (user && !live) { clear(); setUser(null); return null; }

  if (!live) return (
    <Routes>
      <Route path="/login" element={<Login onLogin={onLogin} />} />
      <Route path="/admin-login" element={<Login staff onLogin={onLogin} />} />
      <Route path="/register" element={<SignUp />} />
      <Route path="/signup" element={<Navigate to="/register" replace />} />
      <Route path="/faculty/signup" element={<Navigate to="/register" replace />} />
      <Route path="*" element={<Navigate to={loginPath(pathname)} replace />} />
    </Routes>);

  const head = live.role === 'admin', admin = isStaff(live.role), base = BASE[live.role], home = `${base}/dashboard`;
  const area = pathname.split('/')[1];
  if (Object.values(BASE).includes(`/${area}`) && `/${area}` !== base) return <Denied home={home} />;
  if (pathname === '/admin-login' && !admin) return <Denied home={home} />;
  const links = (head ? HEAD : admin ? LIBRARIAN : USER).map(([p, l, i]) => [`${base}/${p}`, l, i]);
  const account = <>
    <Route path={`${base}/profile`} element={<Profile user={user} onUser={onUser} />} />
    <Route path={`${base}/settings`} element={<Settings user={user} theme={theme} setTheme={setTheme} />} />
    <Route path={`${base}/help`} element={<Help user={user} />} />
  </>;
  return (
    <Shell user={user} links={links} base={base} onOut={out} theme={theme} setTheme={setTheme}>
      {admin ? <Routes>
        <Route path={home} element={head ? <HeadDashboard /> : <Dashboard />} /><Route path={`${base}/books`} element={<BookManagement />} />
        <Route path={`${base}/requests`} element={<Circulation mode={head ? undefined : 'requests'} />} /><Route path={`${base}/clearance`} element={<Clearance />} />
        <Route path={`${base}/ebooks`} element={<EBooks head={head} />} />
        {!head && <Route path={`${base}/borrowing`} element={<Circulation mode="borrowing" />} />}
        {head && <><Route path={`${base}/borrowing`} element={<Circulation />} /><Route path={`${base}/users`} element={<Users />} /><Route path={`${base}/archive`} element={<Archive />} /><Route path={`${base}/librarians`} element={<Librarians />} />
          <Route path={`${base}/reports`} element={<Reports />} /><Route path={`${base}/settings-library`} element={<SchoolCalendar />} /><Route path={`${base}/logs`} element={<Logs />} /></>}
        <Route path={`${base}/notifications`} element={<NotificationsPage base={base} />} />{account}<Route path="*" element={<Navigate to={home} replace />} /></Routes>
      : <Routes>
        <Route path={home} element={<UserDashboard user={user} />} /><Route path={`${base}/catalog`} element={<Catalog user={user} />} /><Route path={`${base}/mine`} element={<MyLoans />} />
        <Route path={`${base}/ebooks/:id?`} element={<EBookPage user={user} />} /><Route path={`${base}/notifications`} element={<NotificationsPage base={base} />} />
        {account}<Route path="*" element={<Navigate to={home} replace />} /></Routes>}
    </Shell>);
}
