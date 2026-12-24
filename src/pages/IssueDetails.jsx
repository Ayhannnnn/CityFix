import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import {
  ArrowLeft, MapPin, Calendar, User, Pencil, Trash2, Shield, Clock, Hash, FileQuestion, Navigation, Images, Building2,
} from 'lucide-react';
import IssueImage from '../components/IssueImage';
import BeforeAfter from '../components/BeforeAfter';
import StatusTimeline from '../components/StatusTimeline';
import VoteButton from '../components/VoteButton';
import PriorityScore from '../components/PriorityScore';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatusBadge, PriorityBadge, CategoryBadge, DemoBadge, DeadlineBadge, DepartmentTag } from '../components/Badges';
import AssignmentHistory from '../components/AssignmentHistory';
import { getAssignmentHistory } from '../services/departmentService';
import { PageLoader } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';
import { useLiveIssues, mergeLiveFields } from '../hooks/useLiveIssues';
import { getIssueById, getIssueUpdates, deleteIssue } from '../services/issueService';
import { deleteAllImages } from '../services/storageService';
import { getStatusIcon } from '../lib/mapIcons';
import { getErrorMessage } from '../utils/errors';
import { formatDateTime, formatCoords, reporterName, timeAgo } from '../utils/format';

export default function IssueDetails() {
  const { id } = useParams();
  const { user, isAdmin, myDepartments } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [assignments, setAssignments] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [issueData, history, assignmentHistory] = await Promise.all([
        getIssueById(id), getIssueUpdates(id), getAssignmentHistory(id).catch(() => []),
      ]);
      setIssue(issueData);
      setUpdates(history);
      setAssignments(assignmentHistory);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Live vote count / status from other users (Supabase Realtime).
  useLiveIssues((row) => {
    setIssue((prev) => (prev ? mergeLiveFields(prev, row) : prev));
  }, id);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIssue(issue.id);
      await deleteAllImages(issue, updates);
      toast.success('details.deleted');
      navigate(isAdmin && issue.user_id !== user?.id ? '/admin' : '/my-reports');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <PageLoader label={t('details.loading')} />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!issue) {
    return (
      <EmptyState icon={FileQuestion} title={t('details.notFound')}
        message={t('details.notFoundText')}
        action={<Link to="/issues" className="btn btn-primary">{t('nav.browse')}</Link>} />
    );
  }

  const isOwner = user && issue.user_id === user.id;
  const canEdit = isOwner && issue.status === 'pending';
  const canDelete = canEdit || isAdmin;
  const position = [issue.latitude, issue.longitude];
  const isDeptOperator = Boolean(issue.department_id) && myDepartments.some((d) => d.id === issue.department_id);
  const showBeforeAfter = issue.status === 'resolved' && Boolean(issue.resolved_image_url);

  return (
    <div className="page">
      <Link to="/issues" className="back-link"><ArrowLeft size={16} /> {t('details.allIssues')}</Link>

      <div className="details-header">
        <div>
          <div className="details-badges">
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
            <CategoryBadge category={issue.category} />
            <DeadlineBadge issue={issue} />
            {issue.is_demo && <DemoBadge />}
          </div>
          <h1>{issue.title}</h1>
          <p className="muted details-sub">
            <span className="issue-code"><Hash size={12} />{issue.report_code}</span>
            <span><MapPin size={14} /> {issue.address}</span>
          </p>
        </div>
        <div className="details-actions">
          {canEdit && <Link to={`/issues/${issue.id}/edit`} className="btn btn-secondary"><Pencil size={16} /> {t('common.edit')}</Link>}
          {canDelete && (
            <button className="btn btn-danger-outline" onClick={() => setConfirmOpen(true)}><Trash2 size={16} /> {t('common.delete')}</button>
          )}
{isAdmin && <Link to={`/admin?issue=${issue.id}`} className="btn btn-primary"><Shield size={16} /> {t('common.manage')}</Link>}
          {!isAdmin && isDeptOperator && (
            <Link to={`/department?dept=${issue.department_id}&issue=${issue.id}`} className="btn btn-primary"><Shield size={16} /> {t('common.manage')}</Link>
          )}
        </div>
      </div>

      <div className="details-grid">
        <div className="details-main">
          {showBeforeAfter ? (
            <section className="card panel ba-panel">
              <div className="panel-head">
                <h2 className="panel-title"><Images size={18} /> {t('details.beforeAfter')}</h2>
              </div>
              <BeforeAfter issue={issue} />
              {issue.image_url && <p className="muted small ba-hint">{t('details.compareHint')}</p>}
            </section>
          ) : (
            <div className="card details-image"><IssueImage issue={issue} /></div>
          )}

          <section className="card panel">
            <h2 className="panel-title">{t('details.description')}</h2>
            <p className="description">{issue.description}</p>
          </section>

          <section className="card panel">
            <h2 className="panel-title">{t('details.location')}</h2>
            <div className="details-map">
              <MapContainer center={position} zoom={16} scrollWheelZoom={false}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={position} icon={getStatusIcon(issue.status)} />
              </MapContainer>
            </div>
            <div className="location-foot">
              <span className="muted small">{t('details.coordinates', { coords: formatCoords(issue.latitude, issue.longitude) })}</span>
              <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=18/${issue.latitude}/${issue.longitude}`}>
                <Navigation size={14} /> {t('details.openOsm')}
              </a>
            </div>
          </section>

          <section className="card panel">
            <h2 className="panel-title">{t('details.history')}</h2>
            <StatusTimeline issue={issue} updates={updates} />
          </section>
        </div>

        <aside className="details-side">
          <section className="card panel">
            <VoteButton
              issueId={issue.id}
              initialCount={issue.vote_count}
              onCountChange={(n) => setIssue((prev) => ({ ...prev, vote_count: n }))}
            />
            <p className="muted small center">{t('details.supportHint')}</p>
          </section>

          <section className="card panel">
            <PriorityScore priority={issue.priority} category={issue.category} voteCount={issue.vote_count} />
          </section>

          <section className="card panel">
            <h2 className="panel-title">{t('details.info')}</h2>
            <dl className="info-list">
              <div><dt><User size={14} /> {t('details.reportedBy')}</dt><dd>{reporterName(issue, t)}</dd></div>
              <div><dt><Calendar size={14} /> {t('details.reportedOn')}</dt><dd>{formatDateTime(issue.created_at)}</dd></div>
              <div><dt><Clock size={14} /> {t('details.lastUpdated')}</dt><dd>{timeAgo(issue.updated_at)}</dd></div>
              <div><dt><Hash size={14} /> {t('details.reportId')}</dt><dd className="issue-code">{issue.report_code}</dd></div>
              <div>
                <dt><Building2 size={14} /> {t('departments.department')}</dt>
                <dd>{issue.department ? <DepartmentTag department={issue.department} /> : <span className="muted">{t('departments.notAssigned')}</span>}</dd>
              </div>
              {issue.resolution_due_at && issue.status !== 'rejected' && (
                <div><dt><Clock size={14} /> {t('deadline.target')}</dt><dd>{formatDateTime(issue.resolution_due_at)}</dd></div>
              )}
            </dl>
            {assignments.length > 0 && (
              <>
                <h3 className="panel-subtitle">{t('departments.history')}</h3>
                <AssignmentHistory items={assignments} />
              </>
            )}
            {isOwner && issue.status !== 'pending' && (
              <p className="muted small">{t('details.lockedNote')}</p>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('details.deleteTitle')}
        message={t('details.deleteText', { code: issue.report_code })}
        confirmLabel={t('details.deleteConfirm')}
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
