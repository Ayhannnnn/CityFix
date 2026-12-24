import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Calendar, ArrowUpRight } from 'lucide-react';
import IssueImage from './IssueImage';
import { StatusBadge, PriorityBadge, DemoBadge, BeforeAfterBadge, DeadlineBadge } from './Badges';
import { getCategory } from '../utils/constants';
import { isOverdue } from '../utils/deadlines';
import { useI18n } from '../hooks/useI18n';
import { timeAgo, formatDate } from '../utils/format';

export default function IssueCard({ issue, actions }) {
  const { t } = useI18n();
  const hasAfter = issue.status === 'resolved' && issue.resolved_image_url;
  const category = getCategory(issue.category);
  const CategoryIcon = category.icon;
  return (
    <article className="card issue-card">
      <Link to={`/issues/${issue.id}`} className="issue-card-link">
        <div className="issue-card-media">
          {/* Resolved reports with a result photo show the "after" picture. */}
          <IssueImage issue={issue} src={hasAfter ? issue.resolved_image_url : undefined} />
          <div className="issue-card-badges">
            <StatusBadge status={issue.status} />
            {hasAfter && <BeforeAfterBadge />}
            {isOverdue(issue) && <DeadlineBadge issue={issue} />}
            {issue.is_demo && <DemoBadge />}
          </div>
          <span className={`issue-card-category cat-${category.value}`}>
            <CategoryIcon size={13} /> {t(`category.${category.value}`)}
          </span>
        </div>
        <div className="issue-card-body">
          <div className="issue-card-meta">
            <span className="issue-code">{issue.report_code}</span>
            <span className="dot" />
            <span title={formatDate(issue.created_at)}><Calendar size={12} /> {timeAgo(issue.created_at)}</span>
          </div>
          <h3 className="issue-card-title">{issue.title}</h3>
          <p className="issue-card-address"><MapPin size={14} /> {issue.address}</p>
          <div className="issue-card-footer">
            <PriorityBadge priority={issue.priority} />
            <span className="issue-card-votes" title={t('common.votes', { count: issue.vote_count })}>
              <ThumbsUp size={13} /> {issue.vote_count}
            </span>
            <span className="issue-card-cta">{t('map.viewDetails')} <ArrowUpRight size={14} /></span>
          </div>
        </div>
      </Link>
      {actions && <div className="issue-card-actions">{actions}</div>}
    </article>
  );
}
