import { useEffect, useState, useCallback } from 'react';
import { api as mockApi, apiBlob, resetDemoData, currentUser } from './mock/mockApi.js';
import { loginPath } from './lib/routes.js';
export { apiBlob, resetDemoData, currentUser };

// After any change (POST/PUT/PATCH/DELETE), announce it so live parts of the page (like the notification bell) refresh.
export async function api(path, opts = {}) {
  let out;
  try { out = await mockApi(path, opts); } catch (e) {
    if (e.status === 401 && !path.startsWith('/auth/') && localStorage.getItem('token')) { // session ended
      localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.assign(loginPath(window.location.pathname));
    }
    throw e;
  }
  if (opts.method && opts.method !== 'GET') window.dispatchEvent(new Event('mylibro:changed'));
  return out;
}

export function useLoad(path) {
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const reload = useCallback(() => (path ? api(path).then(setData).catch(e => setErr(e.message)) : Promise.resolve()), [path]); // no path: nothing to load
  useEffect(() => { reload(); }, [reload]);
  return { data, err, reload };
}
