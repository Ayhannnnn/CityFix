import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Inbox, AlarmClock, Hourglass, CheckCircle2, Timer, SearchX, Building2, Info,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import IssuePanel from '../components/IssuePanel';
import { StatusBadge, PriorityBadge, DeadlineBadge, DepartmentTag } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { useLiveIssues, mergeLiveFields } from '../hooks/useLiveIssues';
import { getIssues } from '../services/issueService';
import { getDepartments, getDepartmentStats } from '../services/departmentService';
import { getErrorMessage } from '../utils/errors';
import { formatDateTime } from '../utils/format';

const PAGE_SIZE = 25;
const VIEWS = ['open', 'overdue', 'all'];

export default function DepartmentDashboard() {
  const { t } = useI18n();
  const { isAdmin, myDepartments } = useAuth();
  const [params, setParams] = useSearchParams();
  const selectedIssue = params.get('issue');

  const [departments, setDepartments] = useState(isAdmin ? [] : myDepartments);
  const [departmentId, setDepartmentId] = useState(params.get('dept') || myDepartments[0]?.id || '');
  const [stats, setStats] = useState([]);
  const [view, setView] = useState('open');
  const [issues, setIssues] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  // Admins can open any department dashboard; operators only their own.
  useEffect(() => {
    if (!isAdmin) return;
    getDepartments().then((list) => {
      setDepartments(list);
      setDepartmentId((current) => current || list[0]?.id || '');
    }).catch((err) => setError(getErrorMessage(err)));
  }, [isAdmin]);

  const loadStats = useCallback(() => {
    getDepartmentStats().then(setStats).catch(() => {});
  }, []);
  useEffect(() => { loadStats(); }, [loadStats]);

  const load = useCallback(async (pageToLoad = 0) => {
    if (!departmentId) { setLoading(false); return; }
    if (pageToLoad === 0) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const { data, count: total } = await getIssues({
        departmentId,
        openOnly: view === 'open',
        overdueOnly: view === 'overdue',
        sort: 'deadline',
        page: pageToLoad,
        pageSize: PAGE_SIZE,
      });
      setIssues((prev) => (pageToLoad === 0 ? data : [...prev, ...data]));
      setCount(total);
      setPage(pageToLoad);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [departmentId, view]);

  useEffect(() => { load(0); }, [load]);

  useLiveIssues((row) => {
    setIssues((list) => list.map((issue) => (issue.id === row.id ? mergeLiveFields(issue, row) : issue)));
  });

  const department = departments.find((d) => d.id === departmentId);
  const deptStats = stats.find((s) => s.department_id === departmentId);
  const visible = issues;

  function chooseDepartment(id) {
    setDepartmentId(id);
    setParams(id ? { dept: id } : {});
  }
  const openIssue = (id) => setParams({ ...(departmentId ? { dept: departmentId } : {}), issue: id });
  const closePanel = () => setParams(departmentId ? { dept: departmentId } : {});
  const refresh = () => { load(0); loadStats(); };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{t('departments.dashboardTitle')}</h1>
          <p className="muted">{t('departments.dashboardSubtitle')}</p>
        </div>
        {departments.length > 1 && (
          <select className="dept-select" value={departmentId} onChange={(e) => chooseDepartment(e.target.value)}
            aria-label={t('departments.chooseDepartment')}>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      {!departmentId ? (
        <EmptyState icon={Building2} title={t('departments.noneYet')} message={t('departments.noneYetText')} />
      ) : (
        <>
          {department && (
            <div className="dept-banner card">
              <DepartmentTag department={department} />
              <span className="muted small">
                {t('departments.targets', { response: department.response_hours, resolution: department.resolution_hours })}
              </span>
              {department.is_demo && (
                <p className="small dept-demo-note"><Info size={14} /> {t('departments.demoNotice')}</p>
              )}
            </div>
          )}

          <div className="stat-grid">
            <StatCard icon={Inbox} label={t('departments.statOpen')} value={deptStats?.open_count ?? 0} tone="blue" />
            <StatCard icon={AlarmClock} label={t('departments.statOverdue')} value={deptStats?.overdue_count ?? 0} tone="red" />
            <StatCard icon={Hourglass} label={t('departments.statDueSoon')} value={deptStats?.due_soon_count ?? 0} tone="orange" />
            <StatCard icon={CheckCircle2} label={t('departments.statResolved')} value={deptStats?.resolved_count ?? 0} tone="green" />
            <StatCard icon={Timer} label={t('departments.statAvg')}
              value={deptStats?.avg_resolution_hours != null ? t('departments.hours', { count: Number(deptStats.avg_resolution_hours) }) : '—'}
              tone="indigo" />
          </div>

          <div className="tabs">
            {VIEWS.map((v) => (
              <button key={v} className={`tab ${view === v ? 'active' : ''}`} onClick={() => setView(v)}>
                {t(`departments.view_${v}`)}
              </button>
            ))}
          </div>

          {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={() => load(0)} />
            : visible.length === 0 ? (
              <EmptyState icon={SearchX} title={t('departments.queueEmpty')} message={t('departments.queueEmptyText')} />
            ) : (
              <div className="card table-card">
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{t('admin.colReport')}</th>
                        <th>{t('admin.colPriority')}</th>
                        <th>{t('admin.colStatus')}</th>
                        <th>{t('deadline.colDeadline')}</th>
                        <th>{t('admin.colVotes')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((issue) => (
                        <tr key={issue.id} className={selectedIssue === issue.id ? 'selected' : ''} onClick={() => openIssue(issue.id)}>
                          <td>
                            <div className="table-title">
                              <span className="issue-code">{issue.report_code}</span>
                              <strong>{issue.title}</strong>
                              <span className="muted small">{t(`category.${issue.category}`)} · {issue.address}</span>
                            </div>
                          </td>
                          <td><PriorityBadge priority={issue.priority} /></td>
                          <td><StatusBadge status={issue.status} /></td>
                          <td>
                            <div className="table-dept">
                              <span className="nowrap small">{issue.resolution_due_at ? formatDateTime(issue.resolution_due_at) : '—'}</span>
                              <DeadlineBadge issue={issue} />
                            </div>
                          </td>
                          <td>{issue.vote_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="table-foot">
                  <span className="muted small">{t('common.showingOf', { shown: visible.length, total: count })}</span>
                  {issues.length < count && (
                    <button className="btn btn-secondary btn-sm" onClick={() => load(page + 1)} disabled={loadingMore}>
                      {loadingMore && <Spinner size={14} />} {t('common.loadMore')}
                    </button>
                  )}
                </div>
              </div>
            )}
        </>
      )}

      {selectedIssue && (
        <IssuePanel
          key={selectedIssue}
          issueId={selectedIssue}
          onClose={closePanel}
          onChanged={refresh}
          onDeleted={() => { closePanel(); refresh(); }}
        />
      )}
    </div>
  );
}
