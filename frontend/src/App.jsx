import { useState } from 'react';
import { FilterBar } from './components/FilterBar';
import { HeaderStats } from './components/HeaderStats';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import { ErrorBanner, Toast } from './components/ToastBanner';
import { useTasks } from './hooks/useTasks';

export default function App() {
  const {
    tasks,
    stats,
    filters,
    loading,
    submitting,
    busyTaskIds,
    error,
    apiHealth,
    toast,
    hasActiveFilters,
    updateFilter,
    resetFilters,
    refreshTasks,
    addTask,
    editTask,
    changeTaskStatus,
    toggleTaskCompletion,
    removeTask,
    clearCompleted,
    dismissError,
    dismissToast,
  } = useTasks();

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const openCreateForm = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const openEditForm = (task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditingTask(null);
  };

  const handleFormSubmit = async (payload) => {
    const result = editingTask
      ? await editTask(editingTask._id, payload)
      : await addTask(payload);

    if (result.ok) {
      setFormOpen(false);
      setEditingTask(null);
    }
    return result;
  };

  return (
    <div className="app-shell">
      <main className="app-container">
        <HeaderStats
          stats={stats}
          apiHealth={apiHealth}
          onOpenCreate={openCreateForm}
        />

        <ErrorBanner
          message={error}
          onRetry={refreshTasks}
          onDismiss={dismissError}
        />

        <FilterBar
          filters={filters}
          stats={stats}
          submitting={submitting}
          onFilterChange={updateFilter}
          onClearCompleted={clearCompleted}
        />

        <TaskList
          tasks={tasks}
          loading={loading}
          busyTaskIds={busyTaskIds}
          hasActiveFilters={hasActiveFilters}
          onToggleComplete={toggleTaskCompletion}
          onStatusChange={changeTaskStatus}
          onEdit={openEditForm}
          onDelete={removeTask}
          onOpenCreate={openCreateForm}
          onResetFilters={resetFilters}
        />
      </main>

      {formOpen && (
        <TaskForm
          initialTask={editingTask}
          submitting={submitting}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
