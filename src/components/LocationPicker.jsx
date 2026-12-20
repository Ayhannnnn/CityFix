import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import { BAKU_CENTER } from '../utils/constants';
import { pickerIcon } from '../lib/mapIcons';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';

function ClickHandler({ onChange }) {
  useMapEvents({
    click(e) { onChange(e.latlng.lat, e.latlng.lng); },
  });
  return null;
}

function Recenter({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, Math.max(map.getZoom(), 15), { animate: true });
  }, [position?.[0], position?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function LocationPicker({ latitude, longitude, onChange }) {
  const toast = useToast();
  const { t } = useI18n();
  const hasPosition = latitude !== '' && longitude !== '' && latitude != null && longitude != null;
  const position = hasPosition ? [Number(latitude), Number(longitude)] : null;

  function useMyLocation() {
    if (!navigator.geolocation) {
      toast.error('errors.geoUnsupported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => onChange(pos.coords.latitude, pos.coords.longitude),
      () => toast.error('errors.geoFailed'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="location-picker">
      <MapContainer center={position || BAKU_CENTER} zoom={position ? 15 : 12} className="picker-map">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onChange={onChange} />
        <Recenter position={position} />
        {position && (
          <Marker
            position={position}
            icon={pickerIcon}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                onChange(lat, lng);
              },
            }}
          />
        )}
      </MapContainer>
      <button type="button" className="btn btn-secondary btn-sm locate-btn" onClick={useMyLocation}>
        <LocateFixed size={16} /> {t('form.useLocation')}
      </button>
    </div>
  );
}
