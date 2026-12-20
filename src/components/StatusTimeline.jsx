import { Flag, ArrowRight, MessageSquare, Camera } from 'lucide-react';
import { StatusBadge } from './Badges';
import { formatDateTime } from '../utils/format';
import { getStatus } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';

export default function StatusTimeline({ issue, updates }) {
  const { t } = useI18n();
  return (
    <ol className="timeline">
      <li className="timeline-item">
        <span className="timeline-dot" style={{ background: getStatus('pending').color }}><Flag size={12} /></span>
        <div className="timeline-content">
          <div className="timeline-head">
            <strong>{t('timeline.submitted')}</strong>
            <span className="muted small">{formatDateTime(issue.created_at)}</span>
          </div>
          <div className="timeline-status"><StatusBadge status="pending" /></div>
        </div>
      </li>
      {updates.map((u) => {
        const changed = u.old_status !== u.new_status;
        const Icon = changed ? ArrowRight : u.image_url ? Camera : MessageSquare;
        const heading = changed ? 'timeline.statusChanged' : u.image_url ? 'timeline.photoAdded' : 'timeline.adminNote';
        return (
          <li className="timeline-item" key={u.id}>
            <span className="timeline-dot" style={{ background: getStatus(u.new_status).color }}>
              <Icon size={12} />
            </span>
            <div className="timeline-content">
              <div className="timeline-head">
                <strong>{t(heading)}</strong>
                <span className="muted small">{formatDateTime(u.created_at)}</span>
              </div>
              {changed && (
                <div className="timeline-status">
                  {u.old_status && <StatusBadge status={u.old_status} />}
                  <ArrowRight size={14} className="muted" />
                  <StatusBadge status={u.new_status} />
                </div>
              )}
              {u.note && <p className="timeline-note">{u.note}</p>}
              {u.image_url && (
                <a href={u.image_url} target="_blank" rel="noreferrer" className="timeline-photo">
                  <img src={u.image_url} alt={t('details.after')} loading="lazy" />
                </a>
              )}
              <span className="muted small">
                {t('timeline.by', { name: u.admin?.full_name || t('timeline.administration') })}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
