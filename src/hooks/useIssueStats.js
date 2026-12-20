import { useCallback, useEffect, useState } from 'react';
import { getIssueStats } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';

// Loads aggregate statistics from the database (get_issue_stats RPC).
export function useIssueStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await getIssueStats());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { stats, loading, error, reload: load };
}
