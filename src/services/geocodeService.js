// Reverse geocoding with OpenStreetMap Nominatim (free, rate limited:
// max 1 request per second - only called when the user clicks a button).
export async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en&zoom=18`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Address lookup failed. Please type the address manually.');
  const data = await response.json();
  if (!data?.display_name) throw new Error('No address found for this location.');
  const a = data.address || {};
  const parts = [
    [a.road, a.house_number].filter(Boolean).join(' '),
    a.suburb || a.city_district || a.neighbourhood,
    a.city || a.town || a.village,
  ].filter(Boolean);
  return (parts.length ? parts.join(', ') : data.display_name).slice(0, 255);
}
