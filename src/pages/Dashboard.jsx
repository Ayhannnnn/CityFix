import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ListChecks, Clock, Loader, CheckCircle2, User, PlusCircle, AlertTriangle, ArrowRight,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import CategoryChart from '../components/CategoryChart';
import StatusBreakdown from '../components/StatusBreakdown';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { PageLoader } from '../components/Loader';
import { ErrorState, EmptyState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { getIssueStats, countUserIssues, getRecentIssues } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';
import { timeAgo } from '../utils/format';

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stats, mine, recent] = await Promise.all([
        getIssueStats(), countUserIssues(user.id), getRecentIssues(6),
      ]);
      setData({ stats, mine, recent });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const firstName = (profile?.full_name || '').split(' ')[0];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Welcome back{firstName ? `, ${firstName}` : ''} 👋</h1>
          <p className="muted">Here is what is happening across the city today.</p>
        </div>
        <Link to="/report" className="btn btn-primary"><PlusCircle size={18} /> Report an issue</Link>
      </div>

      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <div className="stat-grid">
            <StatCard icon={ListChecks} label="Total issues" value={data.stats.total} tone="blue" />
            <StatCard icon={Clock} label="Pending" value={data.stats.pending} tone="orange" />
            <StatCard icon={Loader} label="In progress" value={data.stats.in_progress} tone="indigo" />
            <StatCard icon={CheckCircle2} label="Resolved" value={data.stats.resolved} tone="green" />
            <StatCard icon={User} label="Reported by you" value={data.mine} tone="gray"
              hint={<Link to="/my-reports">View my reports →</Link>} />
          </div>

          {data.stats.high_priority > 0 && (
            <div className="alert alert-danger">
              <AlertTriangle size={18} />
              <span><strong>{data.stats.high_priority}</strong> high-priority issue{data.stats.high_priority === 1 ? ' is' : 's are'} still open.</span>
              <Link to="/issues?priority=high">Review</Link>
            </div>
          )}

          <div className="dashboard-grid">
            <section className="card panel">
              <h2 className="panel-title">Issues by category</h2>
              <CategoryChart byCategory={data.stats.by_category} />
            </section>
            <section className="card panel">
              <h2 className="panel-title">Status overview</h2>
              <StatusBreakdown stats={data.stats} />
            </section>
          </div>

          <section className="card panel">
            <div className="panel-head">
              <h2 className="panel-title">Recent reports</h2>
              <Link to="/issues" className="btn btn-ghost btn-sm">View all <ArrowRight size={14} /></Link>
            </div>
            {data.recent.length === 0 ? (
              <EmptyState title="No reports yet" message="Reports submitted by citizens will appear here." />
            ) : (
              <ul className="recent-list">
                {data.recent.map((issue) => (
                  <li key={issue.id}>
                    <Link to={`/issues/${issue.id}`}>
                      <div className="recent-main">
                        <span className="issue-code">{issue.report_code}</span>
                        <strong>{issue.title}</strong>
                        <span className="muted small">{issue.address} · {timeAgo(issue.created_at)}</span>
                      </div>
                      <div className="recent-badges">
                        <PriorityBadge priority={issue.priority} />
                        <StatusBadge status={issue.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
