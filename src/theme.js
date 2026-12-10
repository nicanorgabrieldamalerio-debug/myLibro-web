// Appearance (Light / Dark). Saved per account in this browser. If nothing is saved yet,
// it follows the computer's setting. Login and sign-up pages (no one signed in) are always Light.
import { useEffect, useState } from 'react';

const KEY = 'mylibro-theme';
const system = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function readTheme(user) {
  try { return (user && localStorage.getItem(`${KEY}:${user.id}`)) || localStorage.getItem(KEY) || system(); }
  catch { return 'light'; }
}

export function useTheme(user) {
  const [theme, setTheme] = useState(() => readTheme(user));
  useEffect(() => { setTheme(readTheme(user)); }, [user?.id]); // switch when another account signs in
  const dark = !!user && theme === 'dark'; // signed out → always Light
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  const choose = t => {
    setTheme(t);
    try { localStorage.setItem(KEY, t); if (user) localStorage.setItem(`${KEY}:${user.id}`, t); } catch { /* storage blocked */ }
  };
  return [theme, choose];
}
