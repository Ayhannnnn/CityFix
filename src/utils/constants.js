import {
  Construction, Lightbulb, Trash2, Footprints, Droplets, TrafficCone, HelpCircle,
} from 'lucide-react';

export const CATEGORIES = [
  { value: 'pothole', label: 'Pothole / Damaged road', icon: Construction, weight: 15 },
  { value: 'streetlight', label: 'Broken streetlight', icon: Lightbulb, weight: 10 },
  { value: 'garbage', label: 'Garbage / Illegal dumping', icon: Trash2, weight: 10 },
  { value: 'sidewalk', label: 'Damaged sidewalk', icon: Footprints, weight: 8 },
  { value: 'water_leak', label: 'Water leak', icon: Droplets, weight: 15 },
  { value: 'traffic_signal', label: 'Traffic signal problem', icon: TrafficCone, weight: 20 },
  { value: 'other', label: 'Other infrastructure issue', icon: HelpCircle, weight: 5 },
];

export const STATUSES = [
  { value: 'pending', label: 'Pending', color: '#ea580c' },
  { value: 'in_progress', label: 'In Progress', color: '#2563eb' },
  { value: 'resolved', label: 'Resolved', color: '#16a34a' },
  { value: 'rejected', label: 'Rejected', color: '#64748b' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low', points: 15 },
  { value: 'medium', label: 'Medium', points: 35 },
  { value: 'high', label: 'High', points: 55 },
];

export const BAKU_CENTER = [40.4093, 49.8671];

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (matches the bucket limit)
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const PAGE_SIZE = 12;

const find = (list, value) => list.find((item) => item.value === value);

export const getCategory = (value) => find(CATEGORIES, value) || CATEGORIES[CATEGORIES.length - 1];
export const getStatus = (value) => find(STATUSES, value) || STATUSES[0];
export const getPriority = (value) => find(PRIORITIES, value) || PRIORITIES[1];
