import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { ArrowRight, MapPin, ThumbsUp } from 'lucide-react';
import { StatusBadge, PriorityBadge, DemoBadge } from './Badges';
import { getCategoryIcon, getClusterIcon } from '../lib/mapIcons';
import { useI18n } from '../hooks/useI18n';
import { timeAgo } from '../utils/format';

const CLUSTER_RADIUS = 56; // px
const CLUSTER_UNTIL_ZOOM = 17; // from this zoom on every report gets its own pin

export function IssuePopup({ issue }) {
  const { t } = useI18n();
  const photo = issue.status === 'resolved' && issue.resolved_image_url ? issue.resolved_image_url : issue.image_url;
  return (
    <div className="map-popup">
      {photo && <img src={photo} alt="" loading="lazy" />}
      <span className="issue-code">{issue.report_code} · {t(`category.${issue.category}`)}</span>
      <strong>{issue.title}</strong>
      <span className="popup-address"><MapPin size={12} /> {issue.address}</span>
      <div className="popup-badges">
        <StatusBadge status={issue.status} />
        <PriorityBadge priority={issue.priority} />
        {issue.is_demo && <DemoBadge />}
      </div>
      <div className="popup-foot">
        <span><ThumbsUp size={12} /> {issue.vote_count} · {timeAgo(issue.created_at)}</span>
        <Link to={`/issues/${issue.id}`}>{t('map.viewDetails')} <ArrowRight size={12} /></Link>
      </div>
    </div>
  );
}

// Groups nearby reports into one bubble per ~56px grid cell at the current zoom.
function cluster(map, issues, zoom) {
  if (zoom >= CLUSTER_UNTIL_ZOOM) return issues.map((issue) => ({ issue }));
  const cells = new Map();
  for (const issue of issues) {
    const p = map.project([issue.latitude, issue.longitude], zoom);
    const key = `${Math.floor(p.x / CLUSTER_RADIUS)}:${Math.floor(p.y / CLUSTER_RADIUS)}`;
    const cell = cells.get(key);
    if (cell) cell.push(issue); else cells.set(key, [issue]);
  }
  return [...cells.values()].map((group) => {
    if (group.length === 1) return { issue: group[0] };
    const lat = group.reduce((s, i) => s + i.latitude, 0) / group.length;
    const lng = group.reduce((s, i) => s + i.longitude, 0) / group.length;
    return { group, position: [lat, lng] };
  });
}

export default function IssueMarkers({ issues, clustered = true, fitToIssues = false }) {
  const map = useMap();
  const { t } = useI18n();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const located = useMemo(
    () => issues
      .map((i) => ({ ...i, latitude: Number(i.latitude), longitude: Number(i.longitude) }))
      .filter((i) => Number.isFinite(i.latitude) && Number.isFinite(i.longitude)),
    [issues],
  );

  useEffect(() => {
    if (!fitToIssues || located.length === 0) return;
    const bounds = L.latLngBounds(located.map((i) => [i.latitude, i.longitude]));
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 });
  }, [fitToIssues, located, map]);

  const items = useMemo(
    () => (clustered ? cluster(map, located, zoom) : located.map((issue) => ({ issue }))),
    [clustered, map, located, zoom],
  );

  return items.map((item) => {
    if (item.issue) {
      const { issue } = item;
      return (
        <Marker key={issue.id} position={[issue.latitude, issue.longitude]} icon={getCategoryIcon(issue.category, issue.status)}
          title={issue.title} alt={issue.title}>
          <Popup><IssuePopup issue={issue} /></Popup>
        </Marker>
      );
    }
    const { group, position } = item;
    const zoomIn = () => {
      const bounds = L.latLngBounds(group.map((i) => [i.latitude, i.longitude]));
      if (bounds.getNorthEast().equals(bounds.getSouthWest())) map.setView(position, Math.min(map.getMaxZoom(), zoom + 3));
      else map.fitBounds(bounds, { padding: [40, 40], maxZoom: CLUSTER_UNTIL_ZOOM });
    };
    return (
      <Marker key={`c-${group[0].id}`} position={position} icon={getClusterIcon(group.length)}
        title={t('map.clusterTitle', { count: group.length })}
        eventHandlers={{ click: zoomIn, keypress: (e) => e.originalEvent.key === 'Enter' && zoomIn() }} />
    );
  });
}
