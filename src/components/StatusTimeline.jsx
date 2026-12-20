import { Flag, ArrowRight, MessageSquare } from 'lucide-react';
import { StatusBadge } from './Badges';
import { formatDateTime } from '../utils/format';
import { getStatus } from '../utils/constants';

export default function StatusTimeline({ issue, updates }) {
  return (
    <ol className="timeline">
      <li className="timeline-item">
        <span className="timeline-dot" style={{ background: getStatus('pending').color }}><Flag size={12} /></span>
        <div className="timeline-content">
          <div className="timeline-head">
            <strong>Report submitted</strong>
            <span className="muted small">{formatDateTime(issue.created_at)}</span>
          </div>
          <div className="timeline-status"><StatusBadge status="pending" /></div>
        </div>
      </li>
      {updates.map((u) => (
        <li className="timeline-item" key={u.id}>
          <span className="timeline-dot" style={{ background: getStatus(u.new_status).color }}>
            {u.old_status === u.new_status ? <MessageSquare size={12} /> : <ArrowRight size={12} />}
          </span>
          <div className="timeline-content">
            <div className="timeline-head">
              <strong>
                {u.old_status === u.new_status ? 'Administrator note' : 'Status changed'}
              </strong>
              <span className="muted small">{formatDateTime(u.created_at)}</span>
            </div>
            {u.old_status !== u.new_status && (
              <div className="timeline-status">
                {u.old_status && <StatusBadge status={u.old_status} />}
                <ArrowRight size={14} className="muted" />
                <StatusBadge status={u.new_status} />
              </div>
            )}
            {u.note && <p className="timeline-note">{u.note}</p>}
            <span className="muted small">by {u.admin?.full_name || 'CityFix administration'}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
