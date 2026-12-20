import {
  Construction, Lightbulb, Trash2, Footprints, Droplets, TrafficCone, HelpCircle,
} from 'lucide-react';

// Labels live in the translation files: t(`category.${value}`), t(`status.${value}`) ...
export const CATEGORIES = [
  { value: 'pothole', icon: Construction, weight: 15 },
  { value: 'streetlight', icon: Lightbulb, weight: 10 },
  { value: 'garbage', icon: Trash2, weight: 10 },
  { value: 'sidewalk', icon: Footprints, weight: 8 },
  { value: 'water_leak', icon: Droplets, weight: 15 },
  { value: 'traffic_signal', icon: TrafficCone, weight: 20 },
  { value: 'other', icon: HelpCircle, weight: 5 },
];

export const STATUSES = [
  { value: 'pending', color: '#f59e0b' },
  { value: 'in_progress', color: '#397bff' },
  { value: 'resolved', color: '#22c55e' },
  { value: 'rejected', color: '#64748b' },
];

export const PRIORITIES = [
  { value: 'low', points: 15 },
  { value: 'medium', points: 35 },
  { value: 'high', points: 55 },
];

export const BAKU_CENTER = [40.4093, 49.8671];

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (matches the bucket limit)
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const PAGE_SIZE = 12;

const find = (list, value) => list.find((item) => item.value === value);

export const getCategory = (value) => find(CATEGORIES, value) || CATEGORIES[CATEGORIES.length - 1];
export const getStatus = (value) => find(STATUSES, value) || STATUSES[0];
export const getPriority = (value) => find(PRIORITIES, value) || PRIORITIES[1];
