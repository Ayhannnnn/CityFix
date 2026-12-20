import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import {
  ListChecks, Clock, Loader, CheckCircle2, User, PlusCircle, AlertTriangle, ArrowRight, Map as MapIcon, CalendarDays,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import CategoryChart from '../components/CategoryChart';
import StatusBreakdown from '../components/StatusBreakdown';
import IssueMarkers from '../components/IssueMarkers';
import IssueImage from '../components/IssueImage';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { SkeletonStats, SkeletonPanel } from '../components/Loader';
import { ErrorState, EmptyState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { getIssueStats, countUserIssues, getRecentIssues, getWeeklyTrends } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';
import { timeAgo } from '../utils/format';
import { getLocale } from '../i18n';
import { BAKU_CENTER } from '../utils/constants';

function greetingKey() {
  const h = new Date().getHours();
  if (h < 5) return 'dashboard.goodEvening';
  if (h < 12) return 'dashboard.goodMorning';
  if (h < 18) return 'dashboard.goodAfternoon';
  return 'dashboard.goodEvening';
}

export default function Dashboard() {
  const { user, profile } = useAuth();
  const { t, lang } = useI18n();
  const [data, setData] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [stats, mine, recent] = await Promise.all([
        getIssueStats(), countUserIssues(user.id), getRecentIssues(8),
      ]);
      setData({ stats, mine, recent });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // Trends are optional: a failure only hides the indicators.
    getWeeklyTrends().then(setTrends).catch(() => setTrends(null));
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const firstName = (profile?.full_name || '').split(' ')[0];
  const today = new Date().toLocaleDateString(getLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="page dashboard">
      <section className="dash-hero">
        <div className="dash-hero-text">
          <span className="eyebrow"><CalendarDays size={14} /> <span key={lang}>{today}</span></span>
          <h1>{firstName ? t(greetingKey(), { name: firstName }) : t('dashboard.welcome')}</h1>
          <p>{t('dashboard.subtitle')}</p>
        </div>
        <div className="dash-hero-actions">
          <Link to="/map" className="btn btn-secondary"><MapIcon size={18} /> {t('nav.map')}</Link>
          <Link to="/report" className="btn btn-primary btn-lg"><PlusCircle size={18} /> {t('nav.report')}</Link>
        </div>
      </section>

      {loading ? (
        <>
          <SkeletonStats />
          <div className="dashboard-grid"><SkeletonPanel /><SkeletonPanel /></div>
        </>
      ) : error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <div className="stat-grid stat-grid-5">
            <StatCard icon={ListChecks} label={t('dashboard.total')} value={data.stats.total} tone="blue" to="/issues"
              trend={trends?.created} />
            <StatCard icon={Clock} label={t('status.pending')} value={data.stats.pending} tone="orange" to="/issues?status=pending" />
            <StatCard icon={Loader} label={t('status.in_progress')} value={data.stats.in_progress} tone="indigo" to="/issues?status=in_progress" />
            <StatCard icon={CheckCircle2} label={t('status.resolved')} value={data.stats.resolved} tone="green" to="/issues?status=resolved"
              trend={trends?.resolved} trendGoodWhen="up" />
            <StatCard icon={User} label={t('dashboard.byYou')} value={data.mine} tone="cyan" to="/my-reports" />
          </div>

          {data.stats.high_priority > 0 && (
            <div className="alert alert-danger alert-pulse">
              <span className="alert-icon"><AlertTriangle size={18} /></span>
              <span>{t('dashboard.highOpen', { count: data.stats.high_priority })}</span>
              <Link to="/issues?priority=high" className="btn btn-sm btn-danger">{t('dashboard.review')} <ArrowRight size={14} /></Link>
            </div>
          )}

          <div className="dashboard-grid">
            <section className="card panel">
              <div className="panel-head">
                <h2 className="panel-title">{t('dashboard.byCategory')}</h2>
                <span className="panel-meta">{t('common.reports', { count: data.stats.total })}</span>
              </div>
              <CategoryChart byCategory={data.stats.by_category} />
            </section>
            <section className="card panel">
              <h2 className="panel-title">{t('dashboard.statusOverview')}</h2>
              <StatusBreakdown stats={data.stats} />
            </section>
          </div>

          <div className="dashboard-grid">
            <section className="card panel">
              <div className="panel-head">
                <h2 className="panel-title">{t('dashboard.recent')}</h2>
                <Link to="/issues" className="btn btn-ghost btn-sm">{t('common.viewAll')} <ArrowRight size={14} /></Link>
              </div>
              {data.recent.length === 0 ? (
                <EmptyState title={t('landing.noReports')} message={t('dashboard.noRecentText')} />
              ) : (
                <ul className="recent-list">
                  {data.recent.slice(0, 5).map((issue) => (
                    <li key={issue.id}>
                      <Link to={`/issues/${issue.id}`}>
                        <span className="recent-thumb"><IssueImage issue={issue} /></span>
                        <div className="recent-main">
                          <span className="issue-code">{issue.report_code} · {t(`category.${issue.category}`)}</span>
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
            <section className="card panel map-preview-panel">
              <div className="panel-head">
                <h2 className="panel-title">{t('dashboard.mapPreview')}</h2>
                <Link to="/map" className="btn btn-ghost btn-sm">{t('dashboard.openMap')} <ArrowRight size={14} /></Link>
              </div>
              <div className="map-preview">
                <MapContainer center={BAKU_CENTER} zoom={12} scrollWheelZoom={false} attributionControl>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <IssueMarkers issues={data.recent} fitToIssues />
                </MapContainer>
              </div>
              <p className="muted small map-preview-note">{t('dashboard.mapPreviewNote', { count: data.recent.length })}</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
