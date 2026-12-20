import { Clock, Loader, CheckCircle2, XCircle, ArrowUp, ArrowRight, ArrowDown, FlaskConical } from 'lucide-react';
import { getCategory, getPriority, getStatus } from '../utils/constants';

const STATUS_ICONS = { pending: Clock, in_progress: Loader, resolved: CheckCircle2, rejected: XCircle };
const PRIORITY_ICONS = { high: ArrowUp, medium: ArrowRight, low: ArrowDown };

export function StatusBadge({ status }) {
  const Icon = STATUS_ICONS[status] || Clock;
  return (
    <span className={`badge status-${status}`}>
      <Icon size={13} /> {getStatus(status).label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const Icon = PRIORITY_ICONS[priority] || ArrowRight;
  return (
    <span className={`badge priority-${priority}`}>
      <Icon size={13} /> {getPriority(priority).label}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const cat = getCategory(category);
  const Icon = cat.icon;
  return (
    <span className="badge badge-category">
      <Icon size={13} /> {cat.label}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="badge badge-demo" title="Fictional sample report created by the seed script">
      <FlaskConical size={13} /> Demo
    </span>
  );
}
