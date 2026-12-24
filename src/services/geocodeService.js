import { getLang } from '../i18n';

// Reverse geocoding with OpenStreetMap Nominatim (free, rate limited:
// max 1 request per second - only called when the user clicks a button).
export async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=${getLang()}&zoom=18`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('errors.addressLookup');
  const data = await response.json();
  if (!data?.display_name) throw new Error('errors.addressNotFound');
  const a = data.address || {};
  const parts = [
    [a.road, a.house_number].filter(Boolean).join(' '),
    a.suburb || a.city_district || a.neighbourhood,
    a.city || a.town || a.village,
  ].filter(Boolean);
  return (parts.length ? parts.join(', ') : data.display_name).slice(0, 255);
}

// Forward geocoding for the city map search box (Nominatim, max 5 results).
export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=${getLang()}&q=${encodeURIComponent(q)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('errors.addressLookup');
  const data = await response.json();
  return (data || []).map((p) => ({
    id: p.place_id,
    label: p.display_name,
    lat: Number(p.lat),
    lng: Number(p.lon),
    bounds: p.boundingbox ? [[Number(p.boundingbox[0]), Number(p.boundingbox[2])], [Number(p.boundingbox[1]), Number(p.boundingbox[3])]] : null,
  }));
}
