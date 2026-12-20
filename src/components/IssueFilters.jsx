import { Search, X } from 'lucide-react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';

export default function IssueFilters({
  filters, onChange, showSort = true, showSearch = true, showPriority = true, showDeadlineSort = false, children,
}) {
  const { t } = useI18n();
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const hasFilters = filters.search || filters.category || filters.status || filters.priority || filters.departmentId;

  return (
    <div className="filters card">
      {showSearch && (
        <div className="search-input">
          <Search size={18} />
          <input
            type="search"
            placeholder={t('browse.searchPh')}
            value={filters.search || ''}
            onChange={set('search')}
            aria-label={t('browse.searchPh')}
          />
        </div>
      )}
      <select value={filters.category || ''} onChange={set('category')} aria-label={t('browse.allCategories')}>
        <option value="">{t('browse.allCategories')}</option>
        {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{t(`category.${c.value}`)}</option>)}
      </select>
      <select value={filters.status || ''} onChange={set('status')} aria-label={t('browse.allStatuses')}>
        <option value="">{t('browse.allStatuses')}</option>
        {STATUSES.map((s) => <option key={s.value} value={s.value}>{t(`status.${s.value}`)}</option>)}
      </select>
      {showPriority && (
        <select value={filters.priority || ''} onChange={set('priority')} aria-label={t('browse.allPriorities')}>
          <option value="">{t('browse.allPriorities')}</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{t(`priority.${p.value}`)}</option>)}
        </select>
      )}
      {showSort && (
        <select value={filters.sort || 'newest'} onChange={set('sort')} aria-label={t('browse.newest')}>
          <option value="newest">{t('browse.newest')}</option>
          <option value="oldest">{t('browse.oldest')}</option>
          <option value="most_voted">{t('browse.mostVoted')}</option>
          {showDeadlineSort && <option value="deadline">{t('deadline.sortDeadline')}</option>}
        </select>
      )}
      {children}
      {hasFilters && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange({
            ...filters, search: '', category: '', status: '', priority: '', departmentId: '', sort: filters.sort || 'newest',
          })}
        >
          <X size={14} /> {t('common.clear')}
        </button>
      )}
    </div>
  );
}
