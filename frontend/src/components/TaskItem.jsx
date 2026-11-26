import { useState } from 'react';
import { Calendar, Check, Edit3, Loader2, Tag, Trash2 } from 'lucide-react';

function formatDueDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const formatted = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);
  const dueUtc = new Date(date);
  dueUtc.setUTCHours(0, 0, 0, 0);

  return {
    formatted,
    isOverdue: dueUtc < todayUtc,
  };
}

export function TaskItem({
  task,
  isBusy,
  onToggleComplete,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isCompleted = task.completed || task.status === 'completed';
  const dueInfo = formatDueDate(task.dueDate);

  const handleDeleteClick = async () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    await onDelete(task._id);
    setConfirmingDelete(false);
  };

  return (
    <article
      className={`task-card ${isCompleted ? 'task-completed' : ''} ${
        isBusy ? 'task-busy' : ''
      }`}
    >
      <div className="task-main">
        <button
          type="button"
          className={`check-toggle ${isCompleted ? 'checked' : ''}`}
          onClick={() => onToggleComplete(task)}
          disabled={isBusy}
          aria-label={
            isCompleted
              ? `Mark "${task.title}" as pending`
              : `Mark "${task.title}" as completed`
          }
        >
          {isBusy ? (
            <Loader2 size={14} className="spin" />
          ) : isCompleted ? (
            <Check size={14} strokeWidth={3} />
          ) : null}
        </button>

        <div className="task-content">
          <div className="task-title-row">
            <h3 className="task-title">{task.title}</h3>
            <span className={`badge badge-priority-${task.priority}`}>
              {task.priority}
            </span>
          </div>

          {task.description && <p className="task-description">{task.description}</p>}

          <div className="task-meta">
            <span className="meta-chip">
              <Tag size={12} /> {task.category || 'General'}
            </span>

            {dueInfo && (
              <span
                className={`meta-chip ${
                  dueInfo.isOverdue && !isCompleted ? 'meta-overdue' : ''
                }`}
              >
                <Calendar size={12} />
                {dueInfo.isOverdue && !isCompleted
                  ? `Overdue (${dueInfo.formatted})`
                  : dueInfo.formatted}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="task-actions">
        <select
          className={`status-select status-${task.status}`}
          aria-label={`Status for "${task.title}"`}
          value={task.status}
          disabled={isBusy}
          onChange={(e) => onStatusChange(task._id, e.target.value)}
        >
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(task)}
          disabled={isBusy}
          aria-label={`Edit "${task.title}"`}
          title="Edit task"
        >
          <Edit3 size={16} />
        </button>

        {confirmingDelete ? (
          <div className="confirm-delete-group">
            <button
              type="button"
              className="btn btn-danger-sm"
              onClick={handleDeleteClick}
              disabled={isBusy}
            >
              Confirm
            </button>
            <button
              type="button"
              className="btn btn-secondary-sm"
              onClick={() => setConfirmingDelete(false)}
              disabled={isBusy}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={handleDeleteClick}
            disabled={isBusy}
            aria-label={`Delete "${task.title}"`}
            title="Delete task"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </article>
  );
}
