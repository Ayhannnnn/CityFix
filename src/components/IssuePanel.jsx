import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X, ExternalLink, Trash2, Save, ThumbsUp, Camera, Building2, Send,
} from 'lucide-react';
import StatusTimeline from './StatusTimeline';
import ConfirmDialog from './ConfirmDialog';
import ImageUpload from './ImageUpload';
import BeforeAfter from './BeforeAfter';
import AssignmentHistory from './AssignmentHistory';
import { StatusBadge, PriorityBadge, DemoBadge, DeadlineBadge, DepartmentTag } from './Badges';
import IssueImage from './IssueImage';
import { PageLoader, Spinner } from './Loader';
import { EmptyState, ErrorState } from './EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';
import {
  getIssueById, getIssueUpdates, adminUpdateStatus, deleteIssue,
} from '../services/issueService';
import { getDepartments, getCategoryRouting, assignDepartment, getAssignmentHistory } from '../services/departmentService';
import { uploadIssueImage, deleteIssueImage, deleteAllImages } from '../services/storageService';
import { getErrorMessage } from '../utils/errors';
import { STATUSES } from '../utils/constants';
import { formatDate, formatDateTime, reporterName } from '../utils/format';

// Side panel to manage one report.
//   admin:    status, note, after photo, department assignment, delete
//   operator: status, note, after photo (only for reports of their department)
// The UI is a convenience: every action is verified again in PostgreSQL.

export default function IssuePanel({ issueId, onClose, onChanged, onDeleted }) {
  const { user, isAdmin } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [issue, setIssue] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [afterFile, setAfterFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [routing, setRouting] = useState([]);
  const [departmentId, setDepartmentId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assigning, setAssigning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, history, assignmentHistory] = await Promise.all([
        getIssueById(issueId), getIssueUpdates(issueId), getAssignmentHistory(issueId).catch(() => []),
      ]);
      setIssue(data);
      setUpdates(history);
      setAssignments(assignmentHistory);
      setStatus(data?.status || '');
      setDepartmentId(data?.department_id || '');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  useEffect(() => { load(); }, [load]);

  // Department list for the assignment control (admins only).
  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([getDepartments({ activeOnly: true }), getCategoryRouting()])
      .then(([list, routes]) => { setDepartments(list); setRouting(routes); })
      .catch(() => {});
  }, [isAdmin]);

  const suggestedId = issue && routing.find((r) => r.category === issue.category)?.department_id;

  async function handleAssign(e) {
    e.preventDefault();
    if ((departmentId || null) === (issue.department_id || null)) {
      toast.error('departments.sameDepartment');
      return;
    }
    setAssigning(true);
    try {
      await assignDepartment(issue.id, departmentId || null, assignNote.trim());
      toast.success(departmentId ? 'departments.assigned' : 'departments.unassigned');
      setAssignNote('');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAssigning(false);
    }
  }

  // The after photo only applies to resolved reports.
  const photoAllowed = status === 'resolved';
  const statusChanged = issue && status !== issue.status;
  const hasPhoto = photoAllowed && Boolean(afterFile);

  async function handleSave(e) {
    e.preventDefault();
    if (!statusChanged && !note.trim() && !hasPhoto) {
      toast.error('errors.statusOrNote');
      return;
    }
    if (note.length > 1000) {
      toast.error('admin.noteTooLong');
      return;
    }
    setSaving(true);
    let uploadedUrl = null;
    try {
      if (hasPhoto) uploadedUrl = await uploadIssueImage(afterFile, user.id);
      await adminUpdateStatus(issue.id, status, note.trim(), uploadedUrl);
      toast.success(statusChanged ? 'admin.statusUpdated' : uploadedUrl ? 'admin.photoSaved' : 'admin.noteAdded');
      setNote('');
      setAfterFile(null);
      await load();
      onChanged();
    } catch (err) {
      if (uploadedUrl) await deleteIssueImage(uploadedUrl);
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIssue(issue.id);
      await deleteAllImages(issue, updates);
      toast.success(t('my.deleted', { code: issue.report_code }));
      onDeleted();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  let saveLabel = 'admin.addNote';
  if (statusChanged) saveLabel = 'admin.saveStatus';
  else if (hasPhoto) saveLabel = 'admin.savePhoto';

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={t('admin.manageReport')}>
        <div className="drawer-head">
          <h2>{t('admin.manageReport')}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('admin.close')}><X size={20} /></button>
        </div>
        {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={load} />
          : !issue ? <EmptyState title={t('edit.notFound')} message={t('edit.notFoundText')} /> : (
            <div className="drawer-body">
              {issue.status === 'resolved' && issue.resolved_image_url ? (
                <div className="drawer-ba"><BeforeAfter issue={issue} /></div>
              ) : (
                <div className="drawer-image"><IssueImage issue={issue} /></div>
              )}
              <div className="details-badges">
                <StatusBadge status={issue.status} />
                <PriorityBadge priority={issue.priority} />
                <DeadlineBadge issue={issue} />
                {issue.is_demo && <DemoBadge />}
              </div>
              <h3>{issue.title}</h3>
              <p className="muted small">
                <span className="issue-code">{issue.report_code}</span> · {t(`category.${issue.category}`)} · {issue.address}
              </p>
              <p className="description">{issue.description}</p>
              <p className="muted small">
                {t('admin.reportedBy', { name: reporterName(issue, t), date: formatDate(issue.created_at) })}
                {' · '}<ThumbsUp size={12} /> {t('common.votes', { count: issue.vote_count })}
              </p>
              {issue.department && (
                <div className="deadline-box">
                  <DepartmentTag department={issue.department} />
                  {issue.response_due_at && issue.status === 'pending' && (
                    <span className="muted small">{t('deadline.respondBy', { date: formatDateTime(issue.response_due_at) })}</span>
                  )}
                  {issue.resolution_due_at && (
                    <span className="muted small">{t('deadline.resolveBy', { date: formatDateTime(issue.resolution_due_at) })}</span>
                  )}
                </div>
              )}
              <Link to={`/issues/${issue.id}`} className="btn btn-ghost btn-sm"><ExternalLink size={14} /> {t('admin.openPublic')}</Link>

              {isAdmin && (
                <form className="admin-update card" onSubmit={handleAssign}>
                  <h4><Building2 size={16} /> {t('departments.assignTitle')}</h4>
                  <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} aria-label={t('departments.assignTitle')}>
                    <option value="">{t('departments.notAssigned')}</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}{d.id === suggestedId ? ` ★ ${t('departments.suggested')}` : ''}
                      </option>
                    ))}
                  </select>
                  <p className="muted small">{t('departments.assignHint')}</p>
                  <input type="text" value={assignNote} maxLength={1000} onChange={(e) => setAssignNote(e.target.value)}
                    placeholder={t('departments.assignNotePh')} aria-label={t('departments.assignNotePh')} />
                  <button className="btn btn-secondary btn-block" disabled={assigning}>
                    {assigning ? <Spinner size={16} /> : <Send size={16} />} {t('departments.assignButton')}
                  </button>
                </form>
              )}

              <form className="admin-update card" onSubmit={handleSave}>
                <h4>{t('admin.updateStatus')}</h4>
                <div className="status-options">
                  {STATUSES.map((s) => (
                    <label key={s.value} className={`status-option ${status === s.value ? 'selected' : ''}`}>
                      <input type="radio" name="status" value={s.value} checked={status === s.value}
                        onChange={(e) => setStatus(e.target.value)} />
                      <span className="legend-dot" style={{ background: s.color }} /> {t(`status.${s.value}`)}
                    </label>
                  ))}
                </div>

                {photoAllowed && (
                  <div className="after-photo-field">
                    <span className="small after-photo-title"><Camera size={14} /> {t('admin.afterPhoto')} <span className="muted">{t('form.optional')}</span></span>
                    <p className="muted small">{t('admin.afterPhotoHint')}</p>
                    <ImageUpload file={afterFile} onFileChange={setAfterFile} />
                  </div>
                )}

                <label htmlFor="note" className="small">{t('admin.noteLabel')}</label>
                <textarea id="note" rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)}
                  placeholder={t('admin.notePh')} />
                <button className="btn btn-primary btn-block" disabled={saving}>
                  {saving ? <Spinner size={16} /> : <Save size={16} />}
                  {t(saveLabel)}
                </button>
              </form>

              <h4>{t('details.history')}</h4>
              <StatusTimeline issue={issue} updates={updates} />

              {assignments.length > 0 && (
                <>
                  <h4>{t('departments.history')}</h4>
                  <AssignmentHistory items={assignments} />
                </>
              )}

              {isAdmin && (
              <div className="danger-zone">
                <div>
                  <strong>{t('admin.deleteReport')}</strong>
                  <p className="muted small">{t('admin.deleteHint')}</p>
                </div>
                <button className="btn btn-danger-outline btn-sm" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={14} /> {t('common.delete')}
                </button>
              </div>
              )}
            </div>
          )}
      </aside>
      <ConfirmDialog
        open={confirmDelete}
        title={t('details.deleteTitle')}
        message={issue ? t('details.deleteText', { code: issue.report_code }) : ''}
        confirmLabel={t('details.deleteConfirm')}
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
