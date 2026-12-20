import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { ArrowRight, MapPin, ThumbsUp } from 'lucide-react';
import IssueFilters from '../components/IssueFilters';
import { StatusBadge, PriorityBadge, DemoBadge } from '../components/Badges';
import { Spinner } from '../components/Loader';
import { ErrorState } from '../components/EmptyState';
import { getMapIssues } from '../services/issueService';
import { getStatusIcon } from '../lib/mapIcons';
import { BAKU_CENTER, STATUSES, getCategory } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';

export default function CityMap() {
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setIssues(await getMapIssues(filters));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>City map</h1>
          <p className="muted">Every reported issue, pinned where it happened. Click a marker for details.</p>
        </div>
      </div>

      <IssueFilters filters={filters} onChange={setFilters} showSearch={false} showSort={false} showPriority={false} />

      {error ? <ErrorState message={error} onRetry={load} /> : (
        <div className="card city-map-card">
          <div className="map-toolbar">
            <span className="muted small">
              {loading ? <><Spinner size={14} /> Loading reports...</> : `${issues.length} report${issues.length === 1 ? '' : 's'} on the map`}
            </span>
            <ul className="map-legend">
              {STATUSES.map((s) => (
                <li key={s.value}><span className="legend-dot" style={{ background: s.color }} />{s.label}</li>
              ))}
            </ul>
          </div>
          <div className="city-map">
            <MapContainer center={BAKU_CENTER} zoom={12}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {issues.map((issue) => (
                <Marker key={issue.id} position={[issue.latitude, issue.longitude]} icon={getStatusIcon(issue.status)}>
                  <Popup>
                    <div className="map-popup">
                      {issue.image_url && <img src={issue.image_url} alt="" />}
                      <span className="issue-code">{issue.report_code} · {getCategory(issue.category).label}</span>
                      <strong>{issue.title}</strong>
                      <span className="popup-address"><MapPin size={12} /> {issue.address}</span>
                      <div className="popup-badges">
                        <StatusBadge status={issue.status} />
                        <PriorityBadge priority={issue.priority} />
                        {issue.is_demo && <DemoBadge />}
                      </div>
                      <div className="popup-foot">
                        <span><ThumbsUp size={12} /> {issue.vote_count}</span>
                        <Link to={`/issues/${issue.id}`}>View details <ArrowRight size={12} /></Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>
      )}
    </div>
  );
}
