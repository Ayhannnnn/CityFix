import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import {
  ArrowLeft, MapPin, Calendar, User, Pencil, Trash2, Shield, Clock, Hash, FileQuestion, Navigation,
} from 'lucide-react';
import IssueImage from '../components/IssueImage';
import StatusTimeline from '../components/StatusTimeline';
import VoteButton from '../components/VoteButton';
import PriorityScore from '../components/PriorityScore';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatusBadge, PriorityBadge, CategoryBadge, DemoBadge } from '../components/Badges';
import { PageLoader } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getIssueById, getIssueUpdates, deleteIssue } from '../services/issueService';
import { deleteIssueImage } from '../services/storageService';
import { getStatusIcon } from '../lib/mapIcons';
import { getErrorMessage } from '../utils/errors';
import { formatDateTime, formatCoords, reporterName, timeAgo } from '../utils/format';

export default function IssueDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [issue, setIssue] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [issueData, history] = await Promise.all([getIssueById(id), getIssueUpdates(id)]);
      setIssue(issueData);
      setUpdates(history);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteIssue(issue.id);
      if (issue.image_url) await deleteIssueImage(issue.image_url);
      toast.success('Report deleted.');
      navigate(isAdmin && issue.user_id !== user?.id ? '/admin' : '/my-reports');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <PageLoader label="Loading report..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!issue) {
    return (
      <EmptyState icon={FileQuestion} title="Report not found"
        message="This report does not exist or has been removed."
        action={<Link to="/issues" className="btn btn-primary">Browse issues</Link>} />
    );
  }

  const isOwner = user && issue.user_id === user.id;
  const canEdit = isOwner && issue.status === 'pending';
  const canDelete = canEdit || isAdmin;
  const position = [issue.latitude, issue.longitude];

  return (
    <div className="page">
      <Link to="/issues" className="back-link"><ArrowLeft size={16} /> All issues</Link>

      <div className="details-header">
        <div>
          <div className="details-badges">
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
            <CategoryBadge category={issue.category} />
            {issue.is_demo && <DemoBadge />}
          </div>
          <h1>{issue.title}</h1>
          <p className="muted details-sub">
            <span className="issue-code"><Hash size={12} />{issue.report_code}</span>
            <span><MapPin size={14} /> {issue.address}</span>
          </p>
        </div>
        <div className="details-actions">
          {canEdit && <Link to={`/issues/${issue.id}/edit`} className="btn btn-secondary"><Pencil size={16} /> Edit</Link>}
          {canDelete && (
            <button className="btn btn-danger-outline" onClick={() => setConfirmOpen(true)}><Trash2 size={16} /> Delete</button>
          )}
          {isAdmin && <Link to={`/admin?issue=${issue.id}`} className="btn btn-primary"><Shield size={16} /> Manage</Link>}
        </div>
      </div>

      <div className="details-grid">
        <div className="details-main">
          <div className="card details-image"><IssueImage issue={issue} /></div>

          <section className="card panel">
            <h2 className="panel-title">Description</h2>
            <p className="description">{issue.description}</p>
          </section>

          <section className="card panel">
            <h2 className="panel-title">Location</h2>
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
              <span className="muted small">Coordinates: {formatCoords(issue.latitude, issue.longitude)}</span>
              <a className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${issue.latitude}&mlon=${issue.longitude}#map=18/${issue.latitude}/${issue.longitude}`}>
                <Navigation size={14} /> Open in OpenStreetMap
              </a>
            </div>
          </section>

          <section className="card panel">
            <h2 className="panel-title">Status history</h2>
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
            <p className="muted small center">Supporting a report raises its priority score.</p>
          </section>

          <section className="card panel">
            <PriorityScore priority={issue.priority} category={issue.category} voteCount={issue.vote_count} />
          </section>

          <section className="card panel">
            <h2 className="panel-title">Report information</h2>
            <dl className="info-list">
              <div><dt><User size={14} /> Reported by</dt><dd>{reporterName(issue)}</dd></div>
              <div><dt><Calendar size={14} /> Reported on</dt><dd>{formatDateTime(issue.created_at)}</dd></div>
              <div><dt><Clock size={14} /> Last updated</dt><dd>{timeAgo(issue.updated_at)}</dd></div>
              <div><dt><Hash size={14} /> Report ID</dt><dd className="issue-code">{issue.report_code}</dd></div>
            </dl>
            {isOwner && issue.status !== 'pending' && (
              <p className="muted small">This report is being handled by the city team and can no longer be edited.</p>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this report?"
        message={`Report ${issue.report_code} and its history will be permanently removed.`}
        confirmLabel="Delete report"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
