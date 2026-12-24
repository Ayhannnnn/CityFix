import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ListChecks, Clock, Loader, CheckCircle2, XCircle, SearchX, Building2, AlarmClock, Flame, Activity, ArrowRight, Radio,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import IssueFilters from '../components/IssueFilters';
import CategoryChart from '../components/CategoryChart';
import StatusBreakdown from '../components/StatusBreakdown';
import IssuePanel from '../components/IssuePanel';
import { StatusBadge, PriorityBadge, DeadlineBadge } from '../components/Badges';
import { PageLoader, Spinner, SkeletonStats } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useI18n } from '../hooks/useI18n';
import { useDebounce } from '../hooks/useDebounce';
import { useIssueStats } from '../hooks/useIssueStats';
import { useLiveIssues, mergeLiveFields } from '../hooks/useLiveIssues';
import { getIssues, getRecentActivity } from '../services/issueService';
import { getDepartments } from '../services/departmentService';
import { getErrorMessage } from '../utils/errors';
import { formatDate, timeAgo } from '../utils/format';
import { calculatePriorityScore } from '../utils/priority';

const ADMIN_PAGE_SIZE = 20;

// Open high-priority reports, highest priority score first.
function PriorityMonitor({ reloadKey, onOpen }) {
  const { t } = useI18n();
  const [items, setItems] = useState(null);
  useEffect(() => {
    getIssues({ priority: 'high', openOnly: true, sort: 'most_voted', pageSize: 20 })
      .then(({ data }) => setItems(data
        .map((issue) => ({ issue, score: calculatePriorityScore(issue).total }))
        .sort((a, b) => b.score - a.score).slice(0, 5)))
      .catch(() => setItems([]));
  }, [reloadKey]);

  return (
    <section className="card panel">
      <div className="panel-head">
        <h2 className="panel-title"><Flame size={17} className="text-danger" /> {t('admin.priorityMonitor')}</h2>
      </div>
      {items === null ? <div className="center"><Spinner /></div> : items.length === 0 ? (
        <p className="muted small">{t('admin.noHighPriority')}</p>
      ) : (
        <ul className="monitor-list">
          {items.map(({ issue, score }) => (
            <li key={issue.id}>
              <button type="button" onClick={() => onOpen(issue.id)}>
                <span className="monitor-score" title={t('admin.colScore')}>{score}</span>
                <span className="monitor-main">
                  <strong>{issue.title}</strong>
                  <span className="muted small">{issue.report_code} · {t(`category.${issue.category}`)} · {timeAgo(issue.created_at)}</span>
                </span>
                <DeadlineBadge issue={issue} compact />
                <StatusBadge status={issue.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ActivityFeed({ reloadKey, onOpen }) {
  const { t } = useI18n();
  const [items, setItems] = useState(null);
  useEffect(() => { getRecentActivity(6).then(setItems).catch(() => setItems([])); }, [reloadKey]);

  return (
    <section className="card panel">
      <div className="panel-head">
        <h2 className="panel-title"><Activity size={17} className="text-primary" /> {t('admin.recentActivity')}</h2>
      </div>
      {items === null ? <div className="center"><Spinner /></div> : items.length === 0 ? (
        <p className="muted small">{t('admin.noActivity')}</p>
      ) : (
        <ul className="activity-list">
          {items.map((u) => (
            <li key={u.id}>
              <span className={`activity-dot status-dot-${u.new_status}`} />
              <div className="activity-body">
                <button type="button" className="link-btn" onClick={() => u.issue && onOpen(u.issue.id)}>
                  {u.issue?.report_code} · {u.issue?.title}
                </button>
                <div className="activity-change">
                  {u.old_status && u.old_status !== u.new_status ? (
                    <><StatusBadge status={u.old_status} /> <ArrowRight size={12} /> <StatusBadge status={u.new_status} /></>
                  ) : <span className="muted small">{t('admin.noteAddedEvent')}</span>}
                </div>
                <span className="muted small">{u.admin?.full_name || t('reporter.anonymous')} · {timeAgo(u.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('issue');
  const { stats, loading: statsLoading, reload: reloadStats } = useIssueStats();
  const [reloadKey, setReloadKey] = useState(0);

  const [filters, setFilters] = useState({ search: '', category: '', status: '', priority: '', sort: 'newest', departmentId: '' });
  const [departments, setDepartments] = useState([]);

  useEffect(() => { getDepartments().then(setDepartments).catch(() => {}); }, []);
  const debouncedSearch = useDebounce(filters.search, 400);
  const queryKey = JSON.stringify({ ...filters, search: debouncedSearch });

  const [issues, setIssues] = useState([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (pageToLoad = 0) => {
    if (pageToLoad === 0) setLoading(true); else setLoadingMore(true);
    setError(null);
    try {
      const { data, count: total } = await getIssues({ ...JSON.parse(queryKey), page: pageToLoad, pageSize: ADMIN_PAGE_SIZE });
      setIssues((prev) => (pageToLoad === 0 ? data : [...prev, ...data]));
      setCount(total);
      setPage(pageToLoad);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [queryKey]);

  useEffect(() => { load(0); }, [load]);

  useLiveIssues((row) => {
    setIssues((list) => list.map((issue) => (issue.id === row.id ? mergeLiveFields(issue, row) : issue)));
  });

  const openIssue = (id) => setParams({ issue: id });
  const closePanel = () => setParams({});
  const refreshAll = () => { load(0); reloadStats(); setReloadKey((k) => k + 1); };

  // Stat cards double as quick filters for the table below.
  const quickFilter = (patch) => {
    const isActive = Object.entries(patch).every(([k, v]) => filters[k] === v);
    setFilters((f) => ({ ...f, status: '', priority: '', ...(isActive ? {} : patch) }));
    document.getElementById('admin-reports')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const isOn = (patch) => Object.entries(patch).every(([k, v]) => filters[k] === v);
  const cards = [
    { icon: ListChecks, label: t('landing.totalReports'), value: stats?.total, tone: 'blue', patch: { status: '', priority: '' } },
    { icon: Clock, label: t('status.pending'), value: stats?.pending, tone: 'orange', patch: { status: 'pending' } },
    { icon: Loader, label: t('status.in_progress'), value: stats?.in_progress, tone: 'indigo', patch: { status: 'in_progress' } },
    { icon: CheckCircle2, label: t('status.resolved'), value: stats?.resolved, tone: 'green', patch: { status: 'resolved' } },
    { icon: XCircle, label: t('status.rejected'), value: stats?.rejected, tone: 'gray', patch: { status: 'rejected' } },
    { icon: Flame, label: t('admin.highOpen'), value: stats?.high_priority, tone: 'red', patch: { priority: 'high' } },
  ];

  return (
    <div className="page page-wide">
      <div className="page-header">
        <div>
          <span className="eyebrow live-eyebrow"><Radio size={14} /> {t('admin.live')}</span>
          <h1>{t('admin.title')}</h1>
          <p className="muted">{t('admin.subtitle')}</p>
        </div>
        <div className="page-header-actions">
          <Link to="/department" className="btn btn-secondary"><AlarmClock size={16} /> {t('nav.departmentDashboard')}</Link>
          <Link to="/admin/departments" className="btn btn-primary"><Building2 size={16} /> {t('nav.departments')}</Link>
        </div>
      </div>

      {statsLoading && !stats ? <SkeletonStats count={6} /> : stats && (
        <>
          <div className="stat-grid stat-grid-6">
            {cards.map(({ patch, ...card }) => (
              <StatCard key={card.label} {...card}
                active={card.tone !== 'blue' && isOn(patch)} onClick={() => quickFilter(patch)} />
            ))}
          </div>
          <div className="admin-grid">
            <section className="card panel">
              <h2 className="panel-title">{t('admin.categoryDist')}</h2>
              <CategoryChart byCategory={stats.by_category} />
            </section>
            <section className="card panel">
              <h2 className="panel-title">{t('dashboard.statusOverview')}</h2>
              <StatusBreakdown stats={stats} />
            </section>
          </div>
        </>
      )}

      <div className="admin-grid">
        <PriorityMonitor reloadKey={reloadKey} onOpen={openIssue} />
        <ActivityFeed reloadKey={reloadKey} onOpen={openIssue} />
      </div>

      <div className="table-heading" id="admin-reports">
        <h2>{t('admin.reportsTable')}</h2>
        <span className="muted small">{t('common.showingOf', { shown: issues.length, total: count })}</span>
      </div>

      <IssueFilters filters={filters} onChange={setFilters} showDeadlineSort>
        <select value={filters.departmentId} onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
          aria-label={t('departments.allDepartments')}>
          <option value="">{t('departments.allDepartments')}</option>
          <option value="none">{t('departments.notAssigned')}</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </IssueFilters>

      {loading ? <PageLoader label={t('admin.loadingReports')} />
        : error ? <ErrorState message={error} onRetry={() => load(0)} />
          : issues.length === 0 ? <EmptyState icon={SearchX} title={t('admin.noFound')} message={t('admin.tryFilters')} /> : (
            <div className="card table-card">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('admin.colReport')}</th>
                      <th>{t('admin.colCategory')}</th>
                      <th>{t('admin.colPriority')}</th>
                      <th>{t('admin.colScore')}</th>
                      <th>{t('admin.colStatus')}</th>
                      <th>{t('admin.colDepartment')}</th>
                      <th>{t('admin.colVotes')}</th>
                      <th>{t('admin.colDate')}</th>
                      <th aria-label={t('admin.colActions')} />
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue) => (
                      <tr key={issue.id} className={selectedId === issue.id ? 'selected' : ''} onClick={() => openIssue(issue.id)}>
                        <td>
                          <div className="table-title">
                            <span className="issue-code">{issue.report_code}</span>
                            <strong>{issue.title}</strong>
                            <span className="muted small">{issue.address}</span>
                          </div>
                        </td>
                        <td className="nowrap">{t(`category.${issue.category}`)}</td>
                        <td><PriorityBadge priority={issue.priority} /></td>
                        <td><strong>{calculatePriorityScore(issue).total}</strong></td>
                        <td><StatusBadge status={issue.status} /></td>
                        <td>
                          <div className="table-dept">
                            <span className={issue.department ? '' : 'muted'}>{issue.department?.name || t('departments.notAssigned')}</span>
                            <DeadlineBadge issue={issue} compact />
                          </div>
                        </td>
                        <td>{issue.vote_count}</td>
                        <td className="nowrap muted">{formatDate(issue.created_at)}</td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); openIssue(issue.id); }}>
                            {t('common.manage')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-foot">
                <span className="muted small">{t('common.showingOf', { shown: issues.length, total: count })}</span>
                {issues.length < count && (
                  <button className="btn btn-secondary btn-sm" onClick={() => load(page + 1)} disabled={loadingMore}>
                    {loadingMore && <Spinner size={14} />} {t('common.loadMore')}
                  </button>
                )}
              </div>
            </div>
          )}

      {selectedId && (
        <IssuePanel
          key={selectedId}
          issueId={selectedId}
          onClose={closePanel}
          onChanged={refreshAll}
          onDeleted={() => { closePanel(); refreshAll(); }}
        />
      )}
    </div>
  );
}
