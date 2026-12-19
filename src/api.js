import { useEffect, useState, useCallback } from 'react';
import { api as mockApi, apiBlob, resetDemoData } from './mock/mockApi.js';
export { apiBlob, resetDemoData };

// After any change (POST/PUT/PATCH/DELETE), announce it so live parts of the page (like the notification bell) refresh.
export async function api(path, opts = {}) {
  const out = await mockApi(path, opts);
  if (opts.method && opts.method !== 'GET') window.dispatchEvent(new Event('mylibro:changed'));
  return out;
}

export function useLoad(path) {
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const reload = useCallback(() => (path ? api(path).then(setData).catch(e => setErr(e.message)) : Promise.resolve()), [path]); // no path: nothing to load
  useEffect(() => { reload(); }, [reload]);
  return { data, err, reload };
}
