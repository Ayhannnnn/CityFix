import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle, Map, Camera, MapPin, Activity, CheckCircle2, ArrowRight, ListChecks, Clock, Users,
} from 'lucide-react';
import IssueCard from '../components/IssueCard';
import HeroScene from '../components/HeroScene';
import { SkeletonCards } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useIssueStats } from '../hooks/useIssueStats';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { useCountUp } from '../hooks/useCountUp';
import { useReveal } from '../hooks/useReveal';
import { getRecentIssues } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';
import { CATEGORIES } from '../utils/constants';

const STEPS = [
  { icon: Camera, key: 'step1', tone: 'orange' },
  { icon: MapPin, key: 'step2', tone: 'blue' },
  { icon: Activity, key: 'step3', tone: 'purple' },
  { icon: Users, key: 'step4', tone: 'green' },
];

// Problems that rotate in the hero headline ("A pothole?", "A broken streetlight?", ...)
const ROTATING = ['pothole', 'streetlight', 'garbage', 'water_leak', 'traffic_signal', 'sidewalk'];

function RotatingProblem() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % ROTATING.length), 2400);
    return () => clearInterval(id);
  }, []);

  const key = ROTATING[index];
  return (
    <span className="hero-rotator" aria-live="polite">
      <span key={key} className={`hero-rotator-word rot-${key}`}>{t(`landing.rotate.${key}`)}</span>
    </span>
  );
}

function BandStat({ icon: Icon, label, value, loading, error }) {
  const { t } = useI18n();
  const animated = useCountUp(loading || error ? null : (value ?? 0));
  return (
    <div className="band-stat">
      <Icon size={22} />
      <strong>{loading ? '…' : error ? '—' : animated.toLocaleString()}</strong>
      <span>{t(label)}</span>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { stats, loading: statsLoading, error: statsError } = useIssueStats();
  const [recent, setRecent] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentError, setRecentError] = useState(null);
  const stepsRef = useReveal();
  const categoriesRef = useReveal();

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
  const ticker = [...CATEGORIES.filter((c) => c.value !== 'other'), ...CATEGORIES.filter((c) => c.value !== 'other')];

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy fade-up">
            <span className="eyebrow">{t('landing.eyebrow')}</span>
            <h1>
              <RotatingProblem />
              <span className="text-gradient">{t('landing.heroFix')}</span>
            </h1>
            <p className="hero-lead">{t('landing.lead')}</p>
            <div className="hero-actions">
              <Link to="/report" className="btn btn-primary btn-lg btn-bounce"><PlusCircle size={20} /> {t('landing.reportButton')}</Link>
              <Link to="/map" className="btn btn-secondary btn-lg"><Map size={20} /> {t('landing.exploreMap')}</Link>
            </div>
            {!user && <p className="muted small">{t('landing.free')}</p>}
          </div>
          <div className="hero-visual fade-up delay-1">
            <HeroScene total={statValue(stats?.total ?? 0)} resolutionRate={statValue(`${resolutionRate}%`)} />
          </div>
        </div>
      </section>

      <section className="section stats-band">
        <div className="container stats-band-inner">
          {[
            { icon: ListChecks, label: 'landing.issuesReported', value: stats?.total },
            { icon: Clock, label: 'landing.awaitingAction', value: stats ? stats.pending + stats.in_progress : null },
            { icon: CheckCircle2, label: 'landing.problemsSolved', value: stats?.resolved },
            { icon: Users, label: 'landing.communityVotes', value: stats?.total_votes },
          ].map((s) => (
            <BandStat key={s.label} {...s} loading={statsLoading} error={statsError} />
          ))}
        </div>
        {statsError && <p className="container muted small center">{t('landing.statsUnavailable', { error: t(statsError) })}</p>}
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...ticker, ...ticker].map(({ value, icon: Icon }, i) => (
            <span key={`${value}-${i}`} className={`ticker-item tone-${value}`}><Icon size={18} /> {t(`category.${value}`)}</span>
          ))}
        </div>
      </div>

      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">{t('landing.howEyebrow')}</span>
            <h2>{t('landing.howTitle')}</h2>
          </div>
          <div className="steps journey reveal" ref={stepsRef}>
            {STEPS.map(({ icon: Icon, key, tone }, i) => (
              <div className={`card step tone-${tone}`} key={key} style={{ '--i': i }}>
                <span className="step-number">{i + 1}</span>
                <div className="step-icon"><Icon size={24} /></div>
                <h3>{t(`landing.${key}Title`)}</h3>
                <p className="muted">{t(`landing.${key}Text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">{t('landing.whatEyebrow')}</span>
            <h2>{t('landing.whatTitle')}</h2>
          </div>
          <div className="category-showcase reveal" ref={categoriesRef}>
            {CATEGORIES.map(({ value, icon: Icon }, i) => (
              <Link to={`/issues?category=${value}`} key={value} className={`category-tile tone-${value}`} style={{ '--i': i }}>
                <span className="category-tile-icon"><Icon size={26} /></span>
                <span className="category-tile-label">{t(`category.${value}`)}</span>
                <ArrowRight size={16} className="category-tile-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head split">
            <div>
              <span className="eyebrow">{t('landing.recentEyebrow')}</span>
              <h2>{t('landing.recentTitle')}</h2>
            </div>
            <Link to="/issues" className="btn btn-ghost">{t('common.viewAll')} <ArrowRight size={16} /></Link>
          </div>
          {recentLoading ? <SkeletonCards count={3} />
            : recentError ? <ErrorState message={recentError} onRetry={loadRecent} />
              : recent.length === 0 ? (
                <EmptyState title={t('landing.noReports')} message={t('landing.beFirst')}
                  action={<Link to="/report" className="btn btn-primary">{t('nav.report')}</Link>} />
              ) : (
                <div className="issue-grid">{recent.map((issue) => <IssueCard key={issue.id} issue={issue} />)}</div>
              )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <div className="cta-pins" aria-hidden="true">
              <MapPin size={28} /><MapPin size={20} /><MapPin size={34} />
            </div>
            <div>
              <h2>{t('landing.ctaTitle')}</h2>
              <p>{t('landing.ctaText')}</p>
            </div>
            <Link to={user ? '/report' : '/register'} className="btn btn-white btn-lg">
              {user ? t('nav.report') : t('landing.createFree')} <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
