import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Shell from './Shell.jsx';
import { useTheme } from './theme.js';
import { Login, SignUp } from './pages/Auth.jsx';
import { Dashboard, Accounts, Accession, Circulation, Logs } from './pages/Admin.jsx';
import Inventory from './pages/Inventory.jsx';
import Reports from './pages/Reports.jsx';
import EBooks from './pages/EBooks.jsx';
import Disposal from './pages/Disposal.jsx';
import { Catalog, MyLoans, UserDashboard } from './pages/User.jsx';
import { Profile, Settings, Help } from './pages/Account.jsx';
import { EBookPage } from './pages/EBookReader.jsx';
import SchoolCalendar from './pages/Calendar.jsx';
import { NotificationsPage } from './Notifications.jsx';

// [route, label, icon name from src/icons.jsx]
const ADMIN = [['/admin', 'Dashboard', 'dashboard'], ['/admin/accounts', 'Account Management', 'userCheck'], ['/admin/accession', 'Accession Module', 'bookPlus'],
  ['/admin/catalog', 'Book Catalog', 'library'], ['/admin/circulation', 'Circulation & Loans', 'swap'], ['/admin/calendar', 'School Calendar', 'calendar'], ['/admin/inventory', 'Inventory Records', 'clipboard'],
  ['/admin/reports', 'Reports & Analytics', 'chart'], ['/admin/ebooks', 'E-Book Management', 'tablet'], ['/admin/disposal', 'Disposal Records', 'trash'], ['/admin/logs', 'Log History', 'history']];
const USER = [['/app', 'Dashboard', 'dashboard'], ['/app/catalog', 'Library Catalog', 'bookOpen'], ['/app/mine', 'Clearance and History', 'clearance'], ['/app/ebooks', 'E-Book', 'tablet']];

export default function App() {
  const nav = useNavigate();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [theme, setTheme] = useTheme(user);
  const onLogin = ({ token, user }) => { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); setUser(user); nav(user.role === 'admin' ? '/admin' : '/app'); };
  const onUser = u => { localStorage.setItem('user', JSON.stringify(u)); setUser(u); }; // after Edit Profile
  const out = () => { const r = user?.role; localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); nav(r === 'admin' ? '/admin/login' : r === 'faculty' ? '/faculty/login' : '/login'); };

  if (!user) return (
    <Routes>
      <Route path="/login" element={<Login role="student" onLogin={onLogin} />} />
      <Route path="/signup" element={<SignUp role="student" />} />
      <Route path="/faculty/login" element={<Login role="faculty" onLogin={onLogin} />} />
      <Route path="/faculty/signup" element={<SignUp role="faculty" />} />
      <Route path="/admin/login" element={<Login role="admin" onLogin={onLogin} />} />
      <Route path="/admin/*" element={<Navigate to="/admin/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>);

  const admin = user.role === 'admin', base = admin ? '/admin' : '/app';
  const account = <>
    <Route path={`${base}/profile`} element={<Profile user={user} onUser={onUser} />} />
    <Route path={`${base}/settings`} element={<Settings user={user} theme={theme} setTheme={setTheme} />} />
    <Route path={`${base}/help`} element={<Help user={user} />} />
  </>;
  return (
    <Shell user={user} links={admin ? ADMIN : USER} base={base} onOut={out} theme={theme} setTheme={setTheme}>
      {admin ? <Routes>
        <Route path="/admin" element={<Dashboard />} /><Route path="/admin/accounts" element={<Accounts />} /><Route path="/admin/accession" element={<Accession />} />
        <Route path="/admin/catalog" element={<Catalog readOnly />} /><Route path="/admin/circulation" element={<Circulation />} /><Route path="/admin/calendar" element={<SchoolCalendar />} />
        <Route path="/admin/inventory" element={<Inventory />} /><Route path="/admin/reports" element={<Reports />} /><Route path="/admin/ebooks" element={<EBooks />} /><Route path="/admin/disposal" element={<Disposal />} />
        <Route path="/admin/logs" element={<Logs />} /><Route path="/admin/notifications" element={<NotificationsPage base="/admin" />} />{account}<Route path="*" element={<Navigate to="/admin" />} /></Routes>
      : <Routes>
        <Route path="/app" element={<UserDashboard user={user} />} /><Route path="/app/catalog" element={<Catalog user={user} />} /><Route path="/app/mine" element={<MyLoans />} />
        <Route path="/app/ebooks/:id?" element={<EBookPage user={user} />} /><Route path="/app/notifications" element={<NotificationsPage />} />
        {account}<Route path="*" element={<Navigate to="/app" />} /></Routes>}
    </Shell>);
}
