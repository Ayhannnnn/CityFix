import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SearchX, PlusCircle } from 'lucide-react';
import IssueCard from '../components/IssueCard';
import IssueFilters from '../components/IssueFilters';
import { SkeletonCards, Spinner } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { getIssues } from '../services/issueService';
import { useDebounce } from '../hooks/useDebounce';
import { getErrorMessage } from '../utils/errors';
import { PAGE_SIZE } from '../utils/constants';

const KEYS = ['search', 'category', 'status', 'priority', 'sort'];

export default function BrowseIssues() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(() =>
    Object.fromEntries(KEYS.map((k) => [k, params.get(k) || (k === 'sort' ? 'newest' : '')])));
  const debouncedSearch = useDebounce(filters.search, 400);

  const [issues, setIssues] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const query = { ...filters, search: debouncedSearch };
  const queryKey = JSON.stringify(query);

  // Keep filters in the URL so results can be shared / bookmarked.
  useEffect(() => {
    const next = {};
    KEYS.forEach((k) => { if (query[k] && !(k === 'sort' && query[k] === 'newest')) next[k] = query[k]; });
    setParams(next, { replace: true });
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (pageToLoad) => {
    const q = JSON.parse(queryKey);
    if (pageToLoad === 0) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const { data, count: total } = await getIssues({ ...q, page: pageToLoad });
      setIssues((prev) => (pageToLoad === 0 ? data : [...prev, ...data]));
      setCount(total);
      setPage(pageToLoad);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [queryKey]);

  useEffect(() => { load(0); }, [load]);

  const hasMore = issues.length < count;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Browse issues</h1>
          <p className="muted">All public reports submitted by citizens.</p>
        </div>
        <Link to="/report" className="btn btn-primary"><PlusCircle size={18} /> Report an issue</Link>
      </div>

      <IssueFilters filters={filters} onChange={setFilters} />

      {!loading && !error && (
        <p className="results-count muted small">
          Showing {issues.length} of {count} report{count === 1 ? '' : 's'}
        </p>
      )}

      {loading ? <SkeletonCards count={6} />
        : error ? <ErrorState message={error} onRetry={() => load(0)} />
          : issues.length === 0 ? (
            <EmptyState icon={SearchX} title="No reports match your search"
              message="Try a different keyword or clear some filters." />
          ) : (
            <>
              <div className="issue-grid">
                {issues.map((issue) => <IssueCard key={issue.id} issue={issue} />)}
              </div>
              {hasMore && (
                <div className="center load-more">
                  <button className="btn btn-secondary" onClick={() => load(page + 1)} disabled={loadingMore}>
                    {loadingMore && <Spinner size={16} />} Load {Math.min(PAGE_SIZE, count - issues.length)} more
                  </button>
                </div>
              )}
            </>
          )}
    </div>
  );
}
