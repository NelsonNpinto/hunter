import { useState, useEffect, useCallback, useRef } from 'react';
import client from '../api/client';

/**
 * Generic data-fetching hook.
 * Usage: const { data, loading, error, refetch } = useApi('/dashboard/stats');
 */
export function useApi(url, params = {}, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  const fetch = useCallback(async (overrideParams) => {
    if (!url) { setLoading(false); return; }
    // Cancel previous request
    if (controllerRef.current) controllerRef.current.abort();
    controllerRef.current = new AbortController();

    setLoading(true);
    setError(null);
    try {
      const res = await client.get(url, {
        params: overrideParams ?? params,
        signal: controllerRef.current.signal,
      });
      setData(res.data);
    } catch (err) {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        setError(err.response?.data?.detail || err.message || 'An error occurred');
      }
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);

  useEffect(() => {
    fetch();
    return () => controllerRef.current?.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

export default useApi;
