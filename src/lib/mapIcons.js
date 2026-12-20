import L from 'leaflet';
import { getStatus } from '../utils/constants';

// Colored SVG pins built with divIcon (no external marker images needed).
const cache = {};

function pinSvg(color) {
  return `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 1C7.3 1 1 7.1 1 14.6 1 25 15 39 15 39s14-14 14-24.4C29 7.1 22.7 1 15 1z"
      fill="${color}" stroke="#fff" stroke-width="2"/>
    <circle cx="15" cy="14.5" r="5.5" fill="#fff"/></svg>`;
}

export function getStatusIcon(status) {
  if (!cache[status]) {
    cache[status] = L.divIcon({
      className: 'map-pin',
      html: pinSvg(getStatus(status).color),
      iconSize: [30, 40],
      iconAnchor: [15, 39],
      popupAnchor: [0, -34],
    });
  }
  return cache[status];
}

export const pickerIcon = L.divIcon({
  className: 'map-pin',
  html: pinSvg('#dc2626'),
  iconSize: [30, 40],
  iconAnchor: [15, 39],
});
