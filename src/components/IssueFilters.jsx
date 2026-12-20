import { Search, X } from 'lucide-react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';

export default function IssueFilters({ filters, onChange, showSort = true, showSearch = true, showPriority = true }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const hasFilters = filters.search || filters.category || filters.status || filters.priority;

  return (
    <div className="filters card">
      {showSearch && (
        <div className="search-input">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search by title, address or report ID..."
            value={filters.search || ''}
            onChange={set('search')}
            aria-label="Search reports"
          />
        </div>
      )}
      <select value={filters.category || ''} onChange={set('category')} aria-label="Filter by category">
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </select>
      <select value={filters.status || ''} onChange={set('status')} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      {showPriority && (
        <select value={filters.priority || ''} onChange={set('priority')} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      )}
      {showSort && (
        <select value={filters.sort || 'newest'} onChange={set('sort')} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="most_voted">Most supported</option>
        </select>
      )}
      {hasFilters && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onChange({ search: '', category: '', status: '', priority: '', sort: filters.sort || 'newest' })}
        >
          <X size={14} /> Clear
        </button>
      )}
    </div>
  );
}
