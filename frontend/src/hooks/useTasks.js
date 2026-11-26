import { useCallback, useEffect, useRef, useState } from 'react';
import { extractErrorMessage } from '../api/axiosClient';
import * as taskApi from '../services/taskApi';

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  priority: 'all',
  sortBy: 'createdAt',
  order: 'desc',
};

const DEFAULT_STATS = {
  total: 0,
  pending: 0,
  inProgress: 0,
  completed: 0,
};

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyTaskIds, setBusyTaskIds] = useState([]);
  const [error, setError] = useState(null);
  const [apiHealth, setApiHealth] = useState('checking');
  const [toast, setToast] = useState(null);

  const toastTimerRef = useRef(null);
  const abortRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 280);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const loadTasks = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const result = await taskApi.fetchTasks(
        {
          ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
          ...(filters.status !== 'all' ? { status: filters.status } : {}),
          ...(filters.priority !== 'all' ? { priority: filters.priority } : {}),
          sortBy: filters.sortBy,
          order: filters.order,
        },
        controller.signal
      );
      setTasks(result.tasks);
      setStats(result.meta?.stats || DEFAULT_STATS);
      setError(null);
      setApiHealth('connected');
    } catch (err) {
      const msg = err?.friendlyMessage || extractErrorMessage(err);
      if (msg) {
        setError(msg);
        if (!err?.response) {
          setApiHealth('offline');
        }
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, filters.order, filters.priority, filters.sortBy, filters.status]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const setTaskBusy = (id, isBusy) => {
    setBusyTaskIds((prev) =>
      isBusy ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
    );
  };

  const addTask = async (payload) => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await taskApi.createTask(payload);
      showToast(`Created "${created.title}"`);
      await loadTasks();
      return { ok: true, data: created };
    } catch (err) {
      const msg = err?.friendlyMessage || extractErrorMessage(err) || 'Failed to create task.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setSubmitting(false);
    }
  };

  const editTask = async (id, payload) => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await taskApi.updateTask(id, payload);
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
      showToast(`Updated "${updated.title}"`);
      await loadTasks();
      return { ok: true, data: updated };
    } catch (err) {
      const msg = err?.friendlyMessage || extractErrorMessage(err) || 'Failed to update task.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setSubmitting(false);
    }
  };

  const changeTaskStatus = async (id, nextStatus) => {
    setTaskBusy(id, true);
    setError(null);
    try {
      const updated = await taskApi.updateTaskStatus(id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
      showToast(`Marked as ${nextStatus.replace('-', ' ')}`);
      await loadTasks();
      return { ok: true, data: updated };
    } catch (err) {
      const msg = err?.friendlyMessage || extractErrorMessage(err) || 'Failed to update status.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setTaskBusy(id, false);
    }
  };

  const toggleTaskCompletion = (task) => {
    const nextStatus = task.completed || task.status === 'completed' ? 'pending' : 'completed';
    return changeTaskStatus(task._id, nextStatus);
  };

  const removeTask = async (id) => {
    setTaskBusy(id, true);
    setError(null);
    try {
      const deleted = await taskApi.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      showToast(`Deleted "${deleted.title}"`, 'info');
      await loadTasks();
      return { ok: true };
    } catch (err) {
      const msg = err?.friendlyMessage || extractErrorMessage(err) || 'Failed to delete task.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setTaskBusy(id, false);
    }
  };

  const clearCompleted = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await taskApi.clearCompletedTasks();
      showToast(`Cleared ${result.deletedCount} completed task(s)`, 'info');
      await loadTasks();
      return { ok: true };
    } catch (err) {
      const msg =
        err?.friendlyMessage || extractErrorMessage(err) || 'Failed to clear completed tasks.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setSubmitting(false);
    }
  };

  const updateFilter = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
  }, []);

  const hasActiveFilters =
    filters.search.trim() !== '' || filters.status !== 'all' || filters.priority !== 'all';

  return {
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
    refreshTasks: loadTasks,
    addTask,
    editTask,
    changeTaskStatus,
    toggleTaskCompletion,
    removeTask,
    clearCompleted,
    dismissError,
    dismissToast,
  };
}
