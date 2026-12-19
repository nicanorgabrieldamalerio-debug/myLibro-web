// Appearance (Light / Dark). Light is the default. Dark is used only when it was chosen for that
// account on this device (it never follows the computer's own dark setting).
// Login and sign-up pages (no one signed in) are always Light.
import { useEffect, useState } from 'react';

const KEY = 'mylibro-theme';

export function readTheme(user) {
  try { return (user && localStorage.getItem(`${KEY}:${user.id}`)) === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

export function useTheme(user) {
  const [theme, setTheme] = useState(() => readTheme(user));
  useEffect(() => { setTheme(readTheme(user)); }, [user?.id]); // switch when another account signs in
  const dark = !!user && theme === 'dark'; // signed out → always Light
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  const choose = t => {
    setTheme(t);
    try { if (user) localStorage.setItem(`${KEY}:${user.id}`, t); } catch { /* storage blocked */ }
  };
  return [theme, choose];
}
