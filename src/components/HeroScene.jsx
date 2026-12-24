import { Truck, Check, ThumbsUp } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { getCategory } from '../utils/constants';

// Decorative, animated "city map" for the landing hero. Pins drop onto the
// map and cycle Pending -> In progress -> Resolved, while small report cards
// pop up to show what CityFix does. Only the live bar shows real data.
const PINS = [
  { cat: 'pothole', x: 24, y: 30, d: 0 },
  { cat: 'streetlight', x: 70, y: 20, d: 1.2 },
  { cat: 'garbage', x: 46, y: 56, d: 2.4 },
  { cat: 'water_leak', x: 82, y: 62, d: 3.6 },
  { cat: 'traffic_signal', x: 10, y: 49, d: 4.8 },
];

const TOASTS = [
  { cat: 'pothole', status: 'pending' },
  { cat: 'streetlight', status: 'in_progress' },
  { cat: 'garbage', status: 'resolved' },
];

export default function HeroScene({ total, resolutionRate }) {
  const { t } = useI18n();

  return (
    <div className="scene" aria-hidden="true">
      <svg className="scene-map" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="300" className="map-bg" />
        <path d="M300 300 C 320 240, 380 230, 400 200 L400 300 Z" className="map-water" />
        <rect x="150" y="96" width="70" height="52" rx="10" className="map-park" />
        <g className="map-blocks">
          <rect x="20" y="20" width="96" height="58" rx="6" />
          <rect x="150" y="20" width="70" height="58" rx="6" />
          <rect x="254" y="20" width="126" height="58" rx="6" />
          <rect x="20" y="96" width="96" height="52" rx="6" />
          <rect x="254" y="96" width="60" height="52" rx="6" />
          <rect x="330" y="96" width="50" height="52" rx="6" />
          <rect x="20" y="166" width="96" height="58" rx="6" />
          <rect x="150" y="166" width="104" height="58" rx="6" />
          <rect x="20" y="242" width="96" height="48" rx="6" />
          <rect x="150" y="242" width="104" height="48" rx="6" />
        </g>
        <g className="map-roads">
          <path d="M0 87 H400 M0 157 H400 M0 233 H300" />
          <path d="M133 0 V300 M237 0 V300 M322 0 V180" />
        </g>
        <path d="M0 157 H400" className="map-road-dash" />
      </svg>

      <div className="scene-truck"><Truck size={18} /></div>

      {PINS.map(({ cat, x, y, d }) => {
        const Icon = getCategory(cat).icon;
        return (
          <div key={cat} className="scene-pin" style={{ left: `${x}%`, top: `${y}%`, '--d': `${d}s` }}>
            <span className="scene-pin-ring" />
            <span className="scene-pin-head"><Icon size={16} /></span>
          </div>
        );
      })}

      <div className="scene-vote"><ThumbsUp size={14} /> +1</div>

      <div className="scene-toasts">
        {TOASTS.map(({ cat, status }, i) => {
          const Icon = getCategory(cat).icon;
          return (
            <div key={cat} className={`scene-toast st-${status}`} style={{ '--i': i }}>
              <span className="scene-toast-icon"><Icon size={16} /></span>
              <span className="scene-toast-text">
                <strong>{t(`category.${cat}`)}</strong>
                <span className="scene-toast-status">
                  {status === 'resolved' && <Check size={12} strokeWidth={3} />} {t(`status.${status}`)}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="scene-live">
        <span className="pulse" />
        <span>{t('landing.liveOverview')}</span>
        <strong>{total}</strong>
        <span className="muted">{t('landing.totalReports')}</span>
        <span className="scene-live-sep" />
        <strong className="text-green">{resolutionRate}</strong>
        <span className="muted">{t('landing.resolutionRate')}</span>
      </div>
    </div>
  );
}
