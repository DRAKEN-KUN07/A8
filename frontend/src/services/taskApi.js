import { axiosClient } from '../api/axiosClient';

function cleanQueryParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === 'all') {
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}

export async function fetchTasks(params = {}, signal) {
  const response = await axiosClient.get('/tasks', {
    params: cleanQueryParams(params),
    signal,
  });
  return {
    tasks: response.data.data || [],
    meta: response.data.meta || {
      pagination: { total: 0, page: 1, limit: 50, totalPages: 1 },
      stats: { total: 0, pending: 0, inProgress: 0, completed: 0 },
    },
  };
}

export async function createTask(payload) {
  const response = await axiosClient.post('/tasks', payload);
  return response.data.data;
}

export async function updateTask(id, payload) {
  const response = await axiosClient.put(`/tasks/${id}`, payload);
  return response.data.data;
}

export async function updateTaskStatus(id, payload) {
  const response = await axiosClient.patch(`/tasks/${id}/status`, payload);
  return response.data.data;
}

export async function deleteTask(id) {
  const response = await axiosClient.delete(`/tasks/${id}`);
  return response.data.data;
}

export async function clearCompletedTasks() {
  const response = await axiosClient.delete('/tasks/completed');
  return response.data.data;
}

export async function checkApiHealth() {
  const response = await axiosClient.get('/health');
  return response.data;
}
