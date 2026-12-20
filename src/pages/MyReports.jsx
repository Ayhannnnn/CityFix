import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Pencil, Trash2, Lock, FileText } from 'lucide-react';
import IssueCard from '../components/IssueCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { SkeletonCards } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getUserIssues, deleteIssue } from '../services/issueService';
import { deleteIssueImage } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';
import { STATUSES } from '../utils/constants';

export default function MyReports() {
  const { user } = useAuth();
  const toast = useToast();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('all');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setIssues(await getUserIssues(user.id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: issues.length };
    STATUSES.forEach((s) => { c[s.value] = issues.filter((i) => i.status === s.value).length; });
    return c;
  }, [issues]);

  const visible = tab === 'all' ? issues : issues.filter((i) => i.status === tab);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIssue(toDelete.id);
      if (toDelete.image_url) await deleteIssueImage(toDelete.image_url);
      setIssues((list) => list.filter((i) => i.id !== toDelete.id));
      toast.success(`Report ${toDelete.report_code} deleted.`);
      setToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>My reports</h1>
          <p className="muted">Reports you have submitted. Pending reports can still be edited or deleted.</p>
        </div>
        <Link to="/report" className="btn btn-primary"><PlusCircle size={18} /> New report</Link>
      </div>

      <div className="tabs">
        {[{ value: 'all', label: 'All' }, ...STATUSES].map((t) => (
          <button key={t.value} className={`tab ${tab === t.value ? 'active' : ''}`} onClick={() => setTab(t.value)}>
            {t.label} <span className="tab-count">{counts[t.value] || 0}</span>
          </button>
        ))}
      </div>

      {loading ? <SkeletonCards count={3} />
        : error ? <ErrorState message={error} onRetry={load} />
          : visible.length === 0 ? (
            <EmptyState icon={FileText}
              title={issues.length === 0 ? 'You have not reported any issues yet' : 'No reports with this status'}
              message={issues.length === 0 ? 'Spotted a problem? Report it and track its progress here.' : undefined}
              action={issues.length === 0 && <Link to="/report" className="btn btn-primary">Report an issue</Link>} />
          ) : (
            <div className="issue-grid">
              {visible.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  actions={issue.status === 'pending' ? (
                    <>
                      <Link to={`/issues/${issue.id}/edit`} className="btn btn-secondary btn-sm"><Pencil size={14} /> Edit</Link>
                      <button className="btn btn-danger-outline btn-sm" onClick={() => setToDelete(issue)}><Trash2 size={14} /> Delete</button>
                    </>
                  ) : (
                    <span className="muted small"><Lock size={13} /> Locked — under review by the city</span>
                  )}
                />
              ))}
            </div>
          )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this report?"
        message={toDelete ? `Report ${toDelete.report_code} will be permanently removed.` : ''}
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
