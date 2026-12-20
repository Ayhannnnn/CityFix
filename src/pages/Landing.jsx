import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle, Map, Camera, MapPin, Activity, CheckCircle2, ArrowRight, ListChecks, Clock, Users,
} from 'lucide-react';
import IssueCard from '../components/IssueCard';
import { SkeletonCards } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useIssueStats } from '../hooks/useIssueStats';
import { getRecentIssues } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';
import { CATEGORIES } from '../utils/constants';
import { useAuth } from '../hooks/useAuth';

const STEPS = [
  { icon: Camera, title: 'Snap & describe', text: 'Take a photo of the problem and describe what is wrong.' },
  { icon: MapPin, title: 'Pin the location', text: 'Drop a pin on the map so crews know exactly where to go.' },
  { icon: Activity, title: 'Track progress', text: 'Follow every status change from Pending to Resolved.' },
  { icon: Users, title: 'Rally support', text: 'Neighbours vote on reports to raise their priority.' },
];

export default function Landing() {
  const { user } = useAuth();
  const { stats, loading: statsLoading, error: statsError } = useIssueStats();
  const [recent, setRecent] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentError, setRecentError] = useState(null);

  async function loadRecent() {
    setRecentLoading(true);
    setRecentError(null);
    try {
      setRecent(await getRecentIssues(6));
    } catch (error) {
      setRecentError(getErrorMessage(error));
    } finally {
      setRecentLoading(false);
    }
  }

  useEffect(() => { loadRecent(); }, []);

  const resolutionRate = stats?.total ? Math.round((stats.resolved / stats.total) * 100) : 0;
  const statValue = (v) => (statsLoading ? '…' : statsError ? '—' : v);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy fade-up">
            <span className="eyebrow">Civic reporting for Baku and beyond</span>
            <h1>Make Your City a <span className="text-gradient">Better Place</span></h1>
            <p className="hero-lead">
              CityFix connects citizens with city services. Report potholes, broken streetlights,
              garbage and other infrastructure problems in seconds, and follow them until they are fixed.
            </p>
            <div className="hero-actions">
              <Link to="/report" className="btn btn-primary btn-lg"><PlusCircle size={20} /> Report an Issue</Link>
              <Link to="/map" className="btn btn-secondary btn-lg"><Map size={20} /> Explore the map</Link>
            </div>
            {!user && <p className="muted small">Free for every citizen · No app download required</p>}
          </div>
          <div className="hero-visual fade-up delay-1">
            <div className="hero-card card">
              <div className="hero-card-head"><span className="pulse" /> Live city overview</div>
              <div className="hero-stats">
                <div><strong>{statValue(stats?.total ?? 0)}</strong><span>Total reports</span></div>
                <div><strong className="text-orange">{statValue(stats?.pending ?? 0)}</strong><span>Pending</span></div>
                <div><strong className="text-blue">{statValue(stats?.in_progress ?? 0)}</strong><span>In progress</span></div>
                <div><strong className="text-green">{statValue(stats?.resolved ?? 0)}</strong><span>Resolved</span></div>
              </div>
              <div className="hero-progress">
                <div className="label-row"><span>Resolution rate</span><strong>{statValue(`${resolutionRate}%`)}</strong></div>
                <div className="score-track green"><span style={{ width: `${resolutionRate}%` }} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section stats-band">
        <div className="container stats-band-inner">
          {[
            { icon: ListChecks, label: 'Issues reported', value: stats?.total },
            { icon: Clock, label: 'Awaiting action', value: stats ? stats.pending + stats.in_progress : null },
            { icon: CheckCircle2, label: 'Problems solved', value: stats?.resolved },
            { icon: Users, label: 'Community votes', value: stats?.total_votes },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="band-stat">
              <Icon size={22} />
              <strong>{statValue(value ?? 0)}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {statsError && <p className="container muted small center">Statistics unavailable: {statsError}</p>}
      </section>

      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">How it works</span>
            <h2>From report to repair in four steps</h2>
          </div>
          <div className="steps">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div className="card step" key={title}>
                <span className="step-number">{i + 1}</span>
                <div className="step-icon"><Icon size={24} /></div>
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">What you can report</span>
            <h2>Every kind of public infrastructure issue</h2>
          </div>
          <div className="category-showcase">
            {CATEGORIES.map(({ value, label, icon: Icon }) => (
              <Link to={`/issues?category=${value}`} key={value} className={`category-chip cat-${value}`}>
                <Icon size={20} /> {label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head split">
            <div>
              <span className="eyebrow">Recent reports</span>
              <h2>What citizens are reporting</h2>
            </div>
            <Link to="/issues" className="btn btn-ghost">View all <ArrowRight size={16} /></Link>
          </div>
          {recentLoading ? <SkeletonCards count={3} />
            : recentError ? <ErrorState message={recentError} onRetry={loadRecent} />
              : recent.length === 0 ? (
                <EmptyState title="No reports yet" message="Be the first to report an issue in your city."
                  action={<Link to="/report" className="btn btn-primary">Report an issue</Link>} />
              ) : (
                <div className="issue-grid">{recent.map((issue) => <IssueCard key={issue.id} issue={issue} />)}</div>
              )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <div>
              <h2>Spotted a problem on your street?</h2>
              <p>It takes less than a minute to report it. Your report goes straight to the city team.</p>
            </div>
            <Link to={user ? '/report' : '/register'} className="btn btn-white btn-lg">
              {user ? 'Report an issue' : 'Create a free account'} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
