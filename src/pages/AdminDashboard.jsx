import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ListChecks, Clock, Loader, CheckCircle2, XCircle, X, ExternalLink, Trash2, Save, SearchX, ThumbsUp,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import IssueFilters from '../components/IssueFilters';
import StatusTimeline from '../components/StatusTimeline';
import ConfirmDialog from '../components/ConfirmDialog';
import CategoryChart from '../components/CategoryChart';
import { StatusBadge, PriorityBadge, DemoBadge } from '../components/Badges';
import IssueImage from '../components/IssueImage';
import { PageLoader, Spinner } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { useIssueStats } from '../hooks/useIssueStats';
import {
  getIssues, getIssueById, getIssueUpdates, adminUpdateStatus, deleteIssue,
} from '../services/issueService';
import { deleteIssueImage } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';
import { STATUSES, getCategory } from '../utils/constants';
import { formatDate, reporterName } from '../utils/format';
import { calculatePriorityScore } from '../utils/priority';

const ADMIN_PAGE_SIZE = 20;

function IssuePanel({ issueId, onClose, onChanged, onDeleted }) {
  const toast = useToast();
  const [issue, setIssue] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, history] = await Promise.all([getIssueById(issueId), getIssueUpdates(issueId)]);
      setIssue(data);
      setUpdates(history);
      setStatus(data?.status || '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  useEffect(() => { load(); }, [load]);

  async function handleSave(e) {
    e.preventDefault();
    if (status === issue.status && !note.trim()) {
      toast.error('Choose a different status or write a note.');
      return;
    }
    if (note.length > 1000) {
      toast.error('Note must be at most 1000 characters.');
      return;
    }
    setSaving(true);
    try {
      await adminUpdateStatus(issue.id, status, note.trim());
      toast.success(status === issue.status ? 'Note added.' : 'Status updated.');
      setNote('');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIssue(issue.id);
      if (issue.image_url) await deleteIssueImage(issue.image_url);
      toast.success(`Report ${issue.report_code} deleted.`);
      onDeleted();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Manage report">
        <div className="drawer-head">
          <h2>Manage report</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={load} />
          : !issue ? <EmptyState title="Report not found" message="It may have been deleted." /> : (
            <div className="drawer-body">
              <div className="drawer-image"><IssueImage issue={issue} /></div>
              <div className="details-badges">
                <StatusBadge status={issue.status} />
                <PriorityBadge priority={issue.priority} />
                {issue.is_demo && <DemoBadge />}
              </div>
              <h3>{issue.title}</h3>
              <p className="muted small">
                <span className="issue-code">{issue.report_code}</span> · {getCategory(issue.category).label} · {issue.address}
              </p>
              <p className="description">{issue.description}</p>
              <p className="muted small">
                Reported by {reporterName(issue)} on {formatDate(issue.created_at)} · <ThumbsUp size={12} /> {issue.vote_count} votes
              </p>
              <Link to={`/issues/${issue.id}`} className="btn btn-ghost btn-sm"><ExternalLink size={14} /> Open public page</Link>

              <form className="admin-update card" onSubmit={handleSave}>
                <h4>Update status</h4>
                <div className="status-options">
                  {STATUSES.map((s) => (
                    <label key={s.value} className={`status-option ${status === s.value ? 'selected' : ''}`}>
                      <input type="radio" name="status" value={s.value} checked={status === s.value}
                        onChange={(e) => setStatus(e.target.value)} />
                      <span className="legend-dot" style={{ background: s.color }} /> {s.label}
                    </label>
                  ))}
                </div>
                <label htmlFor="note" className="small">Administrative note (visible publicly)</label>
                <textarea id="note" rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Repair crew scheduled for Monday." />
                <button className="btn btn-primary btn-block" disabled={saving}>
                  {saving ? <Spinner size={16} /> : <Save size={16} />}
                  {status === issue.status ? 'Add note' : 'Save status change'}
                </button>
              </form>

              <h4>Status history</h4>
              <StatusTimeline issue={issue} updates={updates} />

              <div className="danger-zone">
                <div>
                  <strong>Delete report</strong>
                  <p className="muted small">Remove inappropriate or spam reports permanently.</p>
                </div>
                <button className="btn btn-danger-outline btn-sm" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          )}
      </aside>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this report?"
        message={issue ? `Report ${issue.report_code} and its history will be permanently removed.` : ''}
        confirmLabel="Delete report"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('issue');
  const { stats, loading: statsLoading, reload: reloadStats } = useIssueStats();

  const [filters, setFilters] = useState({ search: '', category: '', status: '', priority: '', sort: 'newest' });
  const debouncedSearch = useDebounce(filters.search, 400);
  const queryKey = JSON.stringify({ ...filters, search: debouncedSearch });

  const [issues, setIssues] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (pageToLoad = 0) => {
    if (pageToLoad === 0) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const { data, count: total } = await getIssues({ ...JSON.parse(queryKey), page: pageToLoad, pageSize: ADMIN_PAGE_SIZE });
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

  const openIssue = (id) => setParams({ issue: id });
  const closePanel = () => setParams({});
  const refreshAll = () => { load(0); reloadStats(); };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Admin dashboard</h1>
          <p className="muted">Review reports, update their status and keep citizens informed.</p>
        </div>
      </div>

      {statsLoading && !stats ? <PageLoader label="Loading statistics..." /> : stats && (
        <>
          <div className="stat-grid">
            <StatCard icon={ListChecks} label="Total reports" value={stats.total} tone="blue" />
            <StatCard icon={Clock} label="Pending" value={stats.pending} tone="orange" />
            <StatCard icon={Loader} label="In progress" value={stats.in_progress} tone="indigo" />
            <StatCard icon={CheckCircle2} label="Resolved" value={stats.resolved} tone="green" />
            <StatCard icon={XCircle} label="Rejected" value={stats.rejected} tone="gray" />
          </div>
          <details className="card panel admin-chart">
            <summary className="panel-title">Category distribution</summary>
            <CategoryChart byCategory={stats.by_category} />
          </details>
        </>
      )}

      <IssueFilters filters={filters} onChange={setFilters} />

      {loading ? <PageLoader label="Loading reports..." />
        : error ? <ErrorState message={error} onRetry={() => load(0)} />
          : issues.length === 0 ? <EmptyState icon={SearchX} title="No reports found" message="Try different filters." /> : (
            <div className="card table-card">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Report</th>
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Score</th>
                      <th>Status</th>
                      <th>Votes</th>
                      <th>Date</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <tr key={issue.id} className={selectedId === issue.id ? 'selected' : ''} onClick={() => openIssue(issue.id)}>
                        <td>
                          <div className="table-title">
                            <span className="issue-code">{issue.report_code}</span>
                            <strong>{issue.title}</strong>
                            <span className="muted small">{issue.address}</span>
                          </div>
                        </td>
                        <td className="nowrap">{getCategory(issue.category).label}</td>
                        <td><PriorityBadge priority={issue.priority} /></td>
                        <td><strong>{calculatePriorityScore(issue).total}</strong></td>
                        <td><StatusBadge status={issue.status} /></td>
                        <td>{issue.vote_count}</td>
                        <td className="nowrap muted">{formatDate(issue.created_at)}</td>
                        <td><button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); openIssue(issue.id); }}>Manage</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-foot">
                <span className="muted small">Showing {issues.length} of {count}</span>
                {issues.length < count && (
                  <button className="btn btn-secondary btn-sm" onClick={() => load(page + 1)} disabled={loadingMore}>
                    {loadingMore && <Spinner size={14} />} Load more
                  </button>
                )}
              </div>
            </div>
          )}

      {selectedId && (
        <IssuePanel
          key={selectedId}
          issueId={selectedId}
          onClose={closePanel}
          onChanged={refreshAll}
          onDeleted={() => { closePanel(); refreshAll(); }}
        />
      )}
    </div>
  );
}
