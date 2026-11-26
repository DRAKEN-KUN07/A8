import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as taskApi from '../services/taskApi';

vi.mock('../services/taskApi');

const INITIAL_TASKS = [
  {
    _id: '65f1a0000000000000000001',
    title: 'Build Express API',
    description: 'Set up routes, controllers, and services',
    status: 'pending',
    completed: false,
    priority: 'high',
    category: 'Backend',
    dueDate: '2026-12-10T00:00:00.000Z',
  },
  {
    _id: '65f1a0000000000000000002',
    title: 'Integrate React Frontend',
    description: 'Connect Axios requests to backend',
    status: 'completed',
    completed: true,
    priority: 'medium',
    category: 'Frontend',
    dueDate: null,
  },
];

describe('TaskFlow React Integration', () => {
  let dbTasks;

  beforeEach(() => {
    vi.clearAllMocks();
    dbTasks = INITIAL_TASKS.map((t) => ({ ...t }));

    const buildResponse = (filtered = dbTasks) => ({
      tasks: filtered,
      meta: {
        pagination: { total: filtered.length, page: 1, limit: 50, totalPages: 1 },
        stats: {
          total: dbTasks.length,
          pending: dbTasks.filter((t) => t.status === 'pending').length,
          inProgress: dbTasks.filter((t) => t.status === 'in-progress').length,
          completed: dbTasks.filter((t) => t.status === 'completed').length,
        },
      },
    });

    taskApi.fetchTasks.mockImplementation(async (params = {}) => {
      let result = [...dbTasks];
      if (params.status && params.status !== 'all') {
        result = result.filter((t) => t.status === params.status);
      }
      if (params.priority && params.priority !== 'all') {
        result = result.filter((t) => t.priority === params.priority);
      }
      if (params.search) {
        const needle = params.search.toLowerCase();
        result = result.filter(
          (t) =>
            t.title.toLowerCase().includes(needle) ||
            (t.description || '').toLowerCase().includes(needle)
        );
      }
      return buildResponse(result);
    });

    taskApi.createTask.mockImplementation(async (payload) => {
      const created = {
        _id: '65f1a0000000000000000099',
        completed: payload.status === 'completed',
        ...payload,
      };
      dbTasks = [created, ...dbTasks];
      return created;
    });

    taskApi.updateTaskStatus.mockImplementation(async (id, { status }) => {
      dbTasks = dbTasks.map((t) =>
        t._id === id ? { ...t, status, completed: status === 'completed' } : t
      );
      return dbTasks.find((t) => t._id === id);
    });

    taskApi.updateTask.mockImplementation(async (id, payload) => {
      dbTasks = dbTasks.map((t) =>
        t._id === id ? { ...t, ...payload, completed: payload.status === 'completed' } : t
      );
      return dbTasks.find((t) => t._id === id);
    });

    taskApi.deleteTask.mockImplementation(async (id) => {
      const removed = dbTasks.find((t) => t._id === id);
      dbTasks = dbTasks.filter((t) => t._id !== id);
      return removed;
    });

    taskApi.clearCompletedTasks.mockImplementation(async () => {
      const before = dbTasks.length;
      dbTasks = dbTasks.filter((t) => t.status !== 'completed');
      return { deletedCount: before - dbTasks.length };
    });
  });

  it('loads and displays tasks and stats dynamically', async () => {
    render(<App />);

    expect(await screen.findByText('Build Express API')).toBeInTheDocument();
    expect(screen.getByText('Integrate React Frontend')).toBeInTheDocument();
    expect(screen.getByText('API Connected')).toBeInTheDocument();
  });

  it('creates a new task via the modal form and refreshes the list', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Build Express API');
    await user.click(screen.getByRole('button', { name: /new task/i }));

    await user.type(screen.getByLabelText(/title/i), 'Deploy to Render and Netlify');
    await user.type(screen.getByLabelText(/description/i), 'Configure production env vars');
    await user.click(screen.getByRole('button', { name: /create task/i }));

    expect(await screen.findByText('Deploy to Render and Netlify')).toBeInTheDocument();
    expect(taskApi.createTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Deploy to Render and Netlify',
        description: 'Configure production env vars',
      })
    );
  });

  it('updates task status and edits task details', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Build Express API');
    await user.click(screen.getByRole('button', { name: 'Mark "Build Express API" as completed' }));

    await waitFor(() => {
      expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('65f1a0000000000000000001', {
        status: 'completed',
      });
    });

    await user.click(screen.getByRole('button', { name: 'Edit "Build Express API"' }));
    const titleInput = screen.getByLabelText(/title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Build Express & Mongoose API');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Build Express & Mongoose API')).toBeInTheDocument();
  });

  it('filters and searches tasks dynamically', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Build Express API');

    await user.type(screen.getByLabelText('Search tasks'), 'React');
    await waitFor(() => {
      expect(screen.queryByText('Build Express API')).not.toBeInTheDocument();
      expect(screen.getByText('Integrate React Frontend')).toBeInTheDocument();
    });
  });

  it('deletes a task after confirmation and displays errors gracefully on API failure', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Build Express API');

    await user.click(screen.getByRole('button', { name: 'Delete "Build Express API"' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(screen.queryByText('Build Express API')).not.toBeInTheDocument();
    });

    taskApi.fetchTasks.mockRejectedValueOnce({
      friendlyMessage: 'Unable to connect to the backend server.',
    });
    await user.click(screen.getByRole('tab', { name: /completed/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to connect to the backend server.'
    );
  });
});
