import { Link } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { StatusBadge } from './Badges';
import { useI18n } from '../hooks/useI18n';

export default function DuplicateWarning({ matches }) {
  const { t } = useI18n();
  if (!matches.length) return null;
  return (
    <div className="duplicate-warning" role="alert">
      <div className="duplicate-head">
        <Copy size={18} />
        <div>
          <strong>{t('form.dupTitle')}</strong>
          <p>{t('form.dupText')}</p>
        </div>
      </div>
      <ul>
        {matches.map(({ issue, reasons }) => (
          <li key={issue.id}>
            <Link to={`/issues/${issue.id}`} target="_blank" rel="noreferrer">
              <span className="issue-code">{issue.report_code}</span> {issue.title}
            </Link>
            <div className="duplicate-meta">
              <StatusBadge status={issue.status} />
              <span className="muted small">{issue.address}</span>
            </div>
            <div className="reason-tags">
              {reasons.map((r) => <span key={r.key} className="reason-tag">{t(r.key, r.vars)}</span>)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
