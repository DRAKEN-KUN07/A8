import { ArrowUpDown, Search, Trash2, X } from 'lucide-react';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest First' },
  { value: 'createdAt:asc', label: 'Oldest First' },
  { value: 'priority:desc', label: 'Priority (High to Low)' },
  { value: 'dueDate:asc', label: 'Due Date (Earliest)' },
  { value: 'title:asc', label: 'Title (A to Z)' },
];

export function FilterBar({
  filters,
  stats,
  submitting,
  onFilterChange,
  onClearCompleted,
}) {
  const currentSortValue = `${filters.sortBy}:${filters.order}`;

  const getStatusCount = (key) => {
    if (key === 'all') return stats.total;
    if (key === 'pending') return stats.pending;
    if (key === 'in-progress') return stats.inProgress;
    if (key === 'completed') return stats.completed;
    return 0;
  };

  const handleSortChange = (event) => {
    const [sortBy, order] = event.target.value.split(':');
    onFilterChange({ sortBy, order });
  };

  return (
    <section className="filter-panel" aria-label="Search and filter tasks">
      <div className="filter-top-row">
        <div className="search-box">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks by title, description, or category..."
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
          />
          {filters.search && (
            <button
              type="button"
              className="clear-search-btn"
              aria-label="Clear search"
              onClick={() => onFilterChange({ search: '' })}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="select-controls">
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => onFilterChange({ priority: e.target.value })}
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <div className="sort-select-wrap">
            <ArrowUpDown size={15} className="sort-icon" aria-hidden="true" />
            <select
              aria-label="Sort tasks"
              value={currentSortValue}
              onChange={handleSortChange}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="filter-bottom-row">
        <div className="status-tabs" role="tablist" aria-label="Filter by status">
          {STATUS_TABS.map((tab) => {
            const active = filters.status === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`status-tab ${active ? 'active' : ''}`}
                onClick={() => onFilterChange({ status: tab.key })}
              >
                <span>{tab.label}</span>
                <span className="tab-count">{getStatusCount(tab.key)}</span>
              </button>
            );
          })}
        </div>

        {stats.completed > 0 && (
          <button
            type="button"
            className="btn btn-ghost-danger"
            onClick={onClearCompleted}
            disabled={submitting}
          >
            <Trash2 size={15} />
            <span>Clear Completed ({stats.completed})</span>
          </button>
        )}
      </div>
    </section>
  );
}
