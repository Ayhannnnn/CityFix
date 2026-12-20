import {
  Clock, Loader, CheckCircle2, XCircle, ArrowUp, ArrowRight, ArrowDown, FlaskConical, Images,
  AlarmClock, Hourglass, CalendarCheck, CalendarX, Building2,
} from 'lucide-react';
import { getCategory } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';
import { getDeadlineState } from '../utils/deadlines';
import { formatDateTime } from '../utils/format';

const STATUS_ICONS = { pending: Clock, in_progress: Loader, resolved: CheckCircle2, rejected: XCircle };
const PRIORITY_ICONS = { high: ArrowUp, medium: ArrowRight, low: ArrowDown };

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const Icon = STATUS_ICONS[status] || Clock;
  return (
    <span className={`badge status-${status}`}>
      <Icon size={13} /> {t(`status.${status}`)}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const { t } = useI18n();
  const Icon = PRIORITY_ICONS[priority] || ArrowRight;
  return (
    <span className={`badge priority-${priority}`}>
      <Icon size={13} /> {t(`priority.${priority}`)}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const { t } = useI18n();
  const cat = getCategory(category);
  const Icon = cat.icon;
  return (
    <span className="badge badge-category">
      <Icon size={13} /> {t(`category.${cat.value}`)}
    </span>
  );
}

export function DemoBadge() {
  const { t } = useI18n();
  return (
    <span className="badge badge-demo" title={t('common.demoTooltip')}>
      <FlaskConical size={13} /> {t('common.demo')}
    </span>
  );
}

export function BeforeAfterBadge() {
  const { t } = useI18n();
  return (
    <span className="badge badge-before-after">
      <Images size={13} /> {t('common.beforeAfterBadge')}
    </span>
  );
}

const DEADLINE_ICONS = {
  overdue: AlarmClock, due_soon: Hourglass, on_track: Clock, met: CalendarCheck, late: CalendarX,
};

// Deadline indicator. compact: only shows states that need attention (or a finished result).
export function DeadlineBadge({ issue, compact = false }) {
  const { t } = useI18n();
  const info = getDeadlineState(issue);
  if (info.state === 'none' || (compact && info.state === 'on_track')) return null;
  const Icon = DEADLINE_ICONS[info.state];
  const label = info.state === 'overdue' && info.kind === 'response' ? t('deadline.noResponse') : t(`deadline.${info.state}`);
  return (
    <span className={`badge deadline-${info.state}`} title={t('deadline.dueOn', { date: formatDateTime(info.due) })}>
      <Icon size={13} /> {label}
    </span>
  );
}

// Department name. Fictional demo departments are always labelled as such.
export function DepartmentTag({ department }) {
  const { t } = useI18n();
  if (!department) return null;
  return (
    <span className="department-tag">
      <Building2 size={14} /> {department.name}
      {department.is_demo && (
        <span className="badge badge-demo" title={t('departments.demoTooltip')}><FlaskConical size={12} /> {t('departments.fictional')}</span>
      )}
    </span>
  );
}
