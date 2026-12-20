import { useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { Crosshair, List, Map as MapIcon, MapPinned, Search, SearchX, X } from 'lucide-react';
import IssueMarkers from '../components/IssueMarkers';
import IssueCard from '../components/IssueCard';
import { Spinner, SkeletonCards } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { getMapIssues } from '../services/issueService';
import { searchPlaces } from '../services/geocodeService';
import { userLocationIcon } from '../lib/mapIcons';
import { BAKU_CENTER, CATEGORIES, STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';

const LIST_STEP = 24;

// Place search (OpenStreetMap Nominatim). Picking a result moves the map there.
function PlaceSearch({ onPick }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(query, 600);
  const boxRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (debounced.trim().length < 3) { setResults([]); return undefined; }
    setBusy(true);
    searchPlaces(debounced)
      .then((r) => { if (!cancelled) { setResults(r); setOpen(true); } })
      .catch(() => { if (!cancelled) setResults([]); })
      .finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; };
  }, [debounced]);

  useEffect(() => {
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (place) => { onPick(place); setOpen(false); setQuery(place.label.split(',')[0]); };

  return (
    <div className="place-search" ref={boxRef}>
      <div className="search-input">
        <Search size={18} />
        <input
          type="search" value={query} placeholder={t('map.searchPh')} aria-label={t('map.searchPh')}
          onChange={(e) => setQuery(e.target.value)} onFocus={() => results.length && setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results[0]) { e.preventDefault(); pick(results[0]); }
            if (e.key === 'Escape') setOpen(false);
          }}
        />
        {busy && <span className="place-search-spin"><Spinner size={14} /></span>}
      </div>
      {open && debounced.trim().length >= 3 && !busy && (
        <ul className="place-results" role="listbox">
          {results.length === 0 ? <li className="muted small place-empty">{t('map.noPlaces')}</li> : results.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => pick(r)}><MapPinned size={14} /> <span>{r.label}</span></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CityMap() {
  const { t } = useI18n();
  const toast = useToast();
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState('map');
  const [listLimit, setListLimit] = useState(LIST_STEP);
  const [me, setMe] = useState(null);
  const [locating, setLocating] = useState(false);
  const mapRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setIssues(await getMapIssues(filters));
      setListLimit(LIST_STEP);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const toggle = (key, value) => setFilters((f) => ({ ...f, [key]: f[key] === value ? '' : value }));

  const goToPlace = (place) => {
    setView('map');
    // The map may be re-mounting after a view switch; wait a frame for the ref.
    requestAnimationFrame(() => {
      const map = mapRef.current;
      if (!map) return;
      if (place.bounds) map.flyToBounds(place.bounds, { maxZoom: 16, duration: 0.8 });
      else map.flyTo([place.lat, place.lng], 15, { duration: 0.8 });
    });
  };

  function locate() {
    if (!navigator.geolocation) { toast.error('errors.geoUnsupported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = [pos.coords.latitude, pos.coords.longitude];
        setMe(point);
        setLocating(false);
        setView('map');
        requestAnimationFrame(() => mapRef.current?.flyTo(point, 15, { duration: 0.8 }));
      },
      () => { setLocating(false); toast.error('errors.geoFailed'); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const hasFilters = filters.category || filters.status;

  return (
    <div className="page page-wide">
      <div className="page-header">
        <div>
          <h1>{t('map.title')}</h1>
          <p className="muted">{t('map.subtitle')}</p>
        </div>
        <div className="segmented" role="tablist" aria-label={t('map.viewMode')}>
          <button role="tab" aria-selected={view === 'map'} className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}>
            <MapIcon size={16} /> {t('map.mapView')}
          </button>
          <button role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>
            <List size={16} /> {t('map.listView')}
          </button>
        </div>
      </div>

      <div className="card map-controls">
        <div className="map-controls-row">
          <PlaceSearch onPick={goToPlace} />
          <button type="button" className="btn btn-secondary" onClick={locate} disabled={locating}>
            {locating ? <Spinner size={16} /> : <Crosshair size={16} />} {t('map.myLocation')}
          </button>
        </div>
        <div className="chip-row" aria-label={t('browse.allCategories')}>
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            return (
              <button key={c.value} type="button" aria-pressed={filters.category === c.value}
                className={`chip cat-${c.value} ${filters.category === c.value ? 'active' : ''}`} onClick={() => toggle('category', c.value)}>
                <Icon size={14} /> {t(`category.${c.value}`)}
              </button>
            );
          })}
        </div>
        <div className="chip-row">
          {STATUSES.map((s) => (
            <button key={s.value} type="button" aria-pressed={filters.status === s.value}
              className={`chip chip-status ${filters.status === s.value ? 'active' : ''}`} style={{ '--chip': s.color }}
              onClick={() => toggle('status', s.value)}>
              <span className="legend-dot" style={{ background: s.color }} /> {t(`status.${s.value}`)}
            </button>
          ))}
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFilters({ category: '', status: '' })}>
              <X size={14} /> {t('common.clear')}
            </button>
          )}
          <span className="map-count muted small">
            {loading ? <><Spinner size={14} /> {t('map.loading')}</> : t('map.count', { count: issues.length })}
          </span>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : view === 'map' ? (
        <div className="card city-map-card">
          <div className="city-map">
            <MapContainer center={BAKU_CENTER} zoom={12} ref={mapRef}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <IssueMarkers issues={issues} />
              {me && <Marker position={me} icon={userLocationIcon} title={t('map.youAreHere')} />}
            </MapContainer>
            {loading && <div className="map-loading"><Spinner size={16} /> {t('map.loading')}</div>}
          </div>
          <p className="map-hint muted small">{t('map.clusterHint')}</p>
        </div>
      ) : loading ? <SkeletonCards /> : issues.length === 0 ? (
        <EmptyState icon={SearchX} title={t('admin.noFound')} message={t('admin.tryFilters')} />
      ) : (
        <>
          <div className="issue-grid">
            {issues.slice(0, listLimit).map((issue) => <IssueCard key={issue.id} issue={issue} />)}
          </div>
          {issues.length > listLimit && (
            <div className="center load-more">
              <button className="btn btn-secondary" onClick={() => setListLimit((n) => n + LIST_STEP)}>
                {t('common.loadMoreCount', { count: Math.min(LIST_STEP, issues.length - listLimit) })}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
