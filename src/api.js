import { useEffect, useState, useCallback } from 'react';
import { api, apiBlob, resetDemoData } from './mock/mockApi.js';
export { api, apiBlob, resetDemoData };

export function useLoad(path) {
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const reload = useCallback(() => api(path).then(setData).catch(e => setErr(e.message)), [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, err, reload };
}
