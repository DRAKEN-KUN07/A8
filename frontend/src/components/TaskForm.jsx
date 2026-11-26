import { useEffect, useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';

const CATEGORY_SUGGESTIONS = ['General', 'Work', 'Personal', 'Study', 'Backend', 'Frontend'];

function formatDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function TaskForm({ initialTask, submitting, onSubmit, onCancel }) {
  const isEditing = Boolean(initialTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('pending');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setPriority(initialTask.priority || 'medium');
      setStatus(initialTask.status || 'pending');
      setCategory(initialTask.category || 'General');
      setDueDate(formatDateInput(initialTask.dueDate));
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setStatus('pending');
      setCategory('General');
      setDueDate('');
    }
    setFormError(null);
  }, [initialTask]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setFormError('Please enter a task title.');
      return;
    }
    if (trimmedTitle.length > 120) {
      setFormError('Title cannot exceed 120 characters.');
      return;
    }
    if (description.trim().length > 1000) {
      setFormError('Description cannot exceed 1000 characters.');
      return;
    }

    setFormError(null);
    const payload = {
      title: trimmedTitle,
      description: description.trim(),
      priority,
      status,
      category: category.trim() || 'General',
      dueDate: dueDate || null,
    };

    const result = await onSubmit(payload);
    if (!result.ok) {
      setFormError(result.error);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="task-form-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="task-form-title">{isEditing ? 'Edit Task' : 'Create New Task'}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close task form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="task-form" noValidate>
          {formError && (
            <div className="form-alert" role="alert">
              {formError}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="task-title">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Integrate Axios with Express API"
              maxLength={120}
              autoFocus
              disabled={submitting}
            />
            <span className="char-hint">{title.length}/120</span>
          </div>

          <div className="form-group">
            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes, subtasks, or acceptance criteria..."
              maxLength={1000}
              disabled={submitting}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                disabled={submitting}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-status">Status</label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={submitting}
              >
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-category">Category</label>
              <input
                id="task-category"
                type="text"
                list="category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
                maxLength={40}
                disabled={submitting}
              />
              <datalist id="category-suggestions">
                {CATEGORY_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="form-group">
              <label htmlFor="task-due-date">Due Date</label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>{isEditing ? 'Saving...' : 'Creating...'}</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>{isEditing ? 'Save Changes' : 'Create Task'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
