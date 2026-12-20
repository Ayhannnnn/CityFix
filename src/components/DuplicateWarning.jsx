import { Link } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { StatusBadge } from './Badges';

export default function DuplicateWarning({ matches }) {
  if (!matches.length) return null;
  return (
    <div className="duplicate-warning" role="alert">
      <div className="duplicate-head">
        <Copy size={18} />
        <div>
          <strong>Possible duplicate reports found</strong>
          <p>Similar issues already exist. If one of them is yours, consider supporting it instead.
            You can still submit your report.</p>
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
              {reasons.map((r) => <span key={r} className="reason-tag">{r}</span>)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
