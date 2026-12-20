import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Calendar } from 'lucide-react';
import IssueImage from './IssueImage';
import { StatusBadge, PriorityBadge, DemoBadge } from './Badges';
import { getCategory } from '../utils/constants';
import { timeAgo } from '../utils/format';

export default function IssueCard({ issue, actions }) {
  const category = getCategory(issue.category);
  return (
    <article className="card issue-card">
      <Link to={`/issues/${issue.id}`} className="issue-card-link">
        <div className="issue-card-media">
          <IssueImage issue={issue} />
          <div className="issue-card-badges">
            <StatusBadge status={issue.status} />
            {issue.is_demo && <DemoBadge />}
          </div>
        </div>
        <div className="issue-card-body">
          <div className="issue-card-meta">
            <span className="issue-code">{issue.report_code}</span>
            <span className="dot" />
            <span>{category.label}</span>
          </div>
          <h3 className="issue-card-title">{issue.title}</h3>
          <p className="issue-card-address"><MapPin size={14} /> {issue.address}</p>
          <div className="issue-card-footer">
            <PriorityBadge priority={issue.priority} />
            <span className="muted small"><ThumbsUp size={13} /> {issue.vote_count}</span>
            <span className="muted small"><Calendar size={13} /> {timeAgo(issue.created_at)}</span>
          </div>
        </div>
      </Link>
      {actions && <div className="issue-card-actions">{actions}</div>}
    </article>
  );
}
