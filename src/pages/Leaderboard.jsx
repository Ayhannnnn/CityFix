import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Medal, Info, Vote } from 'lucide-react';
import { LevelPill, VotesPerLevel } from '../components/Reputation';
import { PageLoader } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { getLeaderboard } from '../services/reputationService';
import { getErrorMessage } from '../utils/errors';
import { POINT_RULES } from '../utils/reputation';

const PERIODS = ['week', 'month', 'all'];

export default function Leaderboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [period, setPeriod] = useState('week');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await getLeaderboard(period, 50));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [period]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>{t('reputation.leaderboardTitle')}</h1>
          <p className="muted">{t('reputation.leaderboardSubtitle')}</p>
        </div>
      </div>

      <div className="leaderboard-layout">
        <div>
          <div className="tabs">
            {PERIODS.map((p) => (
              <button key={p} className={`tab ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
                {t(`reputation.period_${p}`)}
              </button>
            ))}
          </div>

          {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={load} />
            : rows.length === 0 ? (
              <EmptyState icon={Trophy} title={t('reputation.emptyTitle')} message={t('reputation.emptyText')}
                action={<Link to="/report" className="btn btn-primary">{t('nav.report')}</Link>} />
            ) : (
              <ol className="leaderboard card">
                {rows.map((row) => (
                  <li key={row.user_id} className={`leaderboard-row ${row.user_id === user?.id ? 'me' : ''} rank-${row.rank}`}>
                    <span className="lb-rank">{row.rank <= 3 ? <Medal size={20} /> : row.rank}</span>
                    <span className="lb-name">
                      <strong>{row.full_name || t('reporter.anonymous')}</strong>
                      {row.user_id === user?.id && <span className="muted small"> ({t('reputation.you')})</span>}
                      <LevelPill level={row.level} />
                    </span>
                    <span className="lb-points">
                      <strong>{row.points}</strong>
                      <span className="muted small">{t('reputation.pts')}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
        </div>

        <aside className="card panel">
          <h2 className="panel-title"><Info size={18} /> {t('reputation.howTitle')}</h2>
          <ul className="rules-list">
            {POINT_RULES.map((r) => (
              <li key={r.action}>
                <span className="rule-points">+{r.points}</span>
                <span>{t(`reputation.action_${r.action}`)}</span>
              </li>
            ))}
          </ul>
          <p className="muted small">{t('reputation.howNote')}</p>
          <h3 className="panel-subtitle"><Vote size={16} /> {t('reputation.votesPerLevelTitle')}</h3>
          <VotesPerLevel />
          <p className="muted small">{t('reputation.votesRuleNote')}</p>
          {user && <Link to="/profile" className="btn btn-secondary btn-block btn-sm">{t('reputation.myPoints')}</Link>}
        </aside>
      </div>
    </div>
  );
}
