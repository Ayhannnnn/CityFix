import { Camera, Activity, ThumbsUp, Check } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { useIssueStats } from '../hooks/useIssueStats';
import { getCategory } from '../utils/constants';

// Animated "city at night" panel for the login / sign-up pages.
// Decorative layers (streets with data pulses, pins changing status, a skyline
// with lights coming on, a report moving through its lifecycle) are hidden from
// screen readers. The stats strip shows real numbers from get_issue_stats.
const PINS = [
  { cat: 'pothole', x: 86, y: 16, d: 0.2 },
  { cat: 'streetlight', x: 92, y: 38, d: 1.4 },
  { cat: 'garbage', x: 12, y: 66, d: 2.6 },
  { cat: 'water_leak', x: 36, y: 62, d: 3.8 },
  { cat: 'traffic_signal', x: 80, y: 54, d: 5 },
];

const LIFECYCLE = ['pending', 'in_progress', 'resolved'];

// Building outlines for the skyline: [x, width, height] in a 400-wide viewBox.
const BUILDINGS = [
  [0, 34, 70], [36, 28, 110], [66, 40, 86], [108, 22, 140], [132, 46, 96], [180, 30, 160],
  [212, 38, 104], [252, 26, 128], [280, 44, 84], [326, 30, 150], [358, 42, 100],
];

function Skyline() {
  const windows = [];
  BUILDINGS.forEach(([x, w, h], b) => {
    for (let wy = 200 - h + 12; wy < 192; wy += 14) {
      for (let wx = x + 6; wx < x + w - 6; wx += 10) {
        const i = windows.length;
        // Deterministic pseudo-random pattern so the skyline looks the same every render.
        if ((i * 37 + b * 11) % 5 < 2) windows.push({ x: wx, y: wy, d: ((i * 53) % 70) / 10 });
      }
    }
  });
  return (
    <svg className="auth-skyline" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice">
      {BUILDINGS.map(([x, w, h]) => <rect key={x} x={x} y={200 - h} width={w} height={h} rx="2" />)}
      {windows.map((win) => (
        <rect key={`${win.x}-${win.y}`} className="auth-window" x={win.x} y={win.y} width="4" height="6" style={{ '--d': `${win.d}s` }} />
      ))}
    </svg>
  );
}

export default function AuthScene() {
  const { t } = useI18n();
  const { stats } = useIssueStats();
  const total = Number(stats?.total || 0);
  const resolvedPct = total ? Math.round((Number(stats?.resolved || 0) / total) * 100) : 0;
  const LifecycleIcon = getCategory('pothole').icon;

  return (
    <div className="auth-aside">
      <div className="auth-scene" aria-hidden="true">
        <svg className="auth-streets" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
          <g className="auth-street-lines">
            <path d="M0 70 H400 M0 170 H400 M0 260 H400 M90 0 V400 M210 0 V400 M320 0 V400 M0 0 L400 330" />
          </g>
          <g className="auth-pulses">
            <path d="M0 70 H400" style={{ '--d': '0s' }} />
            <path d="M210 0 V400" style={{ '--d': '1.3s' }} />
            <path d="M0 170 H400" style={{ '--d': '2.4s' }} />
            <path d="M320 0 V400" style={{ '--d': '3.1s' }} />
            <path d="M0 0 L400 330" style={{ '--d': '4.2s' }} />
          </g>
        </svg>
        {PINS.map(({ cat, x, y, d }) => {
          const Icon = getCategory(cat).icon;
          return (
            <div key={cat} className="scene-pin" style={{ left: `${x}%`, top: `${y}%`, '--d': `${d}s` }}>
              <span className="scene-pin-ring" />
              <span className="scene-pin-head"><Icon size={16} /></span>
            </div>
          );
        })}
        <Skyline />

        <div className="auth-lifecycle">
          <span className="auth-lifecycle-icon"><LifecycleIcon size={18} /></span>
          <div className="auth-lifecycle-body">
            <strong>{t('category.pothole')}</strong>
            <div className="auth-lifecycle-states">
              {LIFECYCLE.map((s, i) => (
                <span key={s} className={`auth-state st-${s}`} style={{ '--i': i }}>
                  {s === 'resolved' && <Check size={12} strokeWidth={3} />} {t(`status.${s}`)}
                </span>
              ))}
            </div>
            <span className="auth-lifecycle-track"><span /></span>
          </div>
        </div>
      </div>

      <div className="auth-aside-content">
        <span className="auth-live"><span className="pulse" /> {t('landing.liveOverview')}</span>
        <h2>{t('auth.asideTitle')}</h2>
        <ul>
          <li><span><Camera size={16} /></span> {t('auth.aside1')}</li>
          <li><span><Activity size={16} /></span> {t('auth.aside2')}</li>
          <li><span><ThumbsUp size={16} /></span> {t('auth.aside3')}</li>
        </ul>
        {stats && (
          <dl className="auth-stats">
            <div><dt>{t('landing.totalReports')}</dt><dd>{total}</dd></div>
            <div><dt>{t('landing.resolutionRate')}</dt><dd className="text-green">{resolvedPct}%</dd></div>
            <div><dt>{t('landing.communityVotes')}</dt><dd>{Number(stats.total_votes || 0)}</dd></div>
          </dl>
        )}
      </div>
    </div>
  );
}
