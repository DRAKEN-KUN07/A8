import { ClipboardList, Loader2, Plus, RotateCcw } from 'lucide-react';
import { TaskItem } from './TaskItem';

export function TaskList({
  tasks,
  loading,
  busyTaskIds,
  hasActiveFilters,
  onToggleComplete,
  onStatusChange,
  onEdit,
  onDelete,
  onOpenCreate,
  onResetFilters,
}) {
  if (loading && tasks.length === 0) {
    return (
      <div className="task-state-card" role="status" aria-live="polite">
        <Loader2 size={28} className="spin state-icon" />
        <p>Loading your tasks from MongoDB...</p>
      </div>
    );
  }

  if (!loading && tasks.length === 0) {
    return (
      <div className="task-state-card">
        <ClipboardList size={36} className="state-icon muted" />
        <h3>{hasActiveFilters ? 'No matching tasks found' : 'Your task list is empty'}</h3>
        <p>
          {hasActiveFilters
            ? 'Try adjusting your search keywords, priority, or status filter.'
            : 'Create your first task to start organizing your work.'}
        </p>
        {hasActiveFilters ? (
          <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
            <RotateCcw size={15} />
            <span>Reset Filters</span>
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
            <Plus size={16} />
            <span>Create First Task</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <section className="task-list-section" aria-label="To-do tasks">
      {loading && (
        <div className="sync-indicator" role="status">
          <Loader2 size={14} className="spin" />
          <span>Refreshing tasks...</span>
        </div>
      )}

      <div className="task-list">
        {tasks.map((task) => (
          <TaskItem
            key={task._id}
            task={task}
            isBusy={busyTaskIds.includes(task._id)}
            onToggleComplete={onToggleComplete}
            onStatusChange={onStatusChange}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}
