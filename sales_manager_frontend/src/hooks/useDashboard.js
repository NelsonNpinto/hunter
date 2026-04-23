import { useApi } from './useApi';

/**
 * Specialized hook for dashboard stats.
 * Wraps useApi('/dashboard/stats') and exposes named fields.
 */
export function useDashboard() {
  const { data: stats, loading, error, refetch } = useApi('/dashboard/stats');
  return { stats, loading, error, refetch };
}

export default useDashboard;
