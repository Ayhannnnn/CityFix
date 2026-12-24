import L from 'leaflet';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getCategory, getStatus } from '../utils/constants';

// Colored SVG pins built with divIcon (no external marker images needed).
const cache = {};

function pinSvg(color, inner = '<circle cx="15" cy="14.5" r="5.5" fill="#fff"/>') {
  return `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 1C7.3 1 1 7.1 1 14.6 1 25 15 39 15 39s14-14 14-24.4C29 7.1 22.7 1 15 1z"
      fill="${color}" stroke="#fff" stroke-width="2"/>${inner}</svg>`;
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

// Category marker: the pin colour shows the status, the glyph shows the category.
export function getCategoryIcon(category, status) {
  const key = `${category}:${status}`;
  if (!cache[key]) {
    const cat = getCategory(category);
    const glyph = renderToStaticMarkup(createElement(cat.icon, { size: 15, color: '#fff', strokeWidth: 2.4 }));
    const color = getStatus(status).color;
    cache[key] = L.divIcon({
      className: 'map-pin cat-pin',
      html: `<span class="cat-pin-body" style="--pin:${color}">${glyph}</span><span class="cat-pin-tip" style="--pin:${color}"></span>`,
      iconSize: [34, 42],
      iconAnchor: [17, 41],
      popupAnchor: [0, -36],
    });
  }
  return cache[key];
}

// Cluster bubble; size grows with the number of reports it groups.
export function getClusterIcon(count) {
  const size = count < 10 ? 38 : count < 50 ? 46 : 54;
  return L.divIcon({
    className: 'map-cluster',
    html: `<span>${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export const userLocationIcon = L.divIcon({
  className: 'map-me',
  html: '<span></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

export const pickerIcon = L.divIcon({
  className: 'map-pin',
  html: pinSvg('#ef4444'),
  iconSize: [30, 40],
  iconAnchor: [15, 39],
});
