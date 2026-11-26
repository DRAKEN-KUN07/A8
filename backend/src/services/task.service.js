import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

const PRIORITY_RANK_EXPRESSION = {
  $switch: {
    branches: [
      { case: { $eq: ['$priority', 'high'] }, then: 3 },
      { case: { $eq: ['$priority', 'medium'] }, then: 2 },
      { case: { $eq: ['$priority', 'low'] }, then: 1 },
    ],
    default: 0,
  },
};

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilter(query) {
  const filter = {};

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.priority && query.priority !== 'all') {
    filter.priority = query.priority;
  }

  if (query.category && query.category !== 'all') {
    filter.category = { $regex: new RegExp(`^${escapeRegExp(query.category.trim())}$`, 'i') };
  }

  if (query.search && query.search.trim().length > 0) {
    const regex = new RegExp(escapeRegExp(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  return filter;
}

function normalizeTaskInput(payload) {
  const normalized = {};

  if (payload.title !== undefined) {
    normalized.title = payload.title.trim();
  }
  if (payload.description !== undefined) {
    normalized.description = payload.description.trim();
  }
  if (payload.priority !== undefined) {
    normalized.priority = payload.priority;
  }
  if (payload.category !== undefined) {
    normalized.category = payload.category.trim() || 'General';
  }
  if (payload.dueDate !== undefined) {
    normalized.dueDate = payload.dueDate === null || payload.dueDate === '' ? null : new Date(payload.dueDate);
  }
  if (payload.status !== undefined) {
    normalized.status = payload.status;
    normalized.completed = payload.status === 'completed';
  } else if (payload.completed !== undefined) {
    normalized.completed = payload.completed;
    normalized.status = payload.completed ? 'completed' : 'pending';
  }

  return normalized;
}

async function computeTaskStats() {
  const grouped = await Task.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const stats = {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  };

  for (const bucket of grouped) {
    stats.total += bucket.count;
    if (bucket._id === 'pending') stats.pending = bucket.count;
    if (bucket._id === 'in-progress') stats.inProgress = bucket.count;
    if (bucket._id === 'completed') stats.completed = bucket.count;
  }

  return stats;
}

/**
 * Lists tasks matching filters, search query, sort order, and pagination, plus aggregate stats.
 */
export async function listTasks(query = {}) {
  const filter = buildFilter(query);
  const sortBy = query.sortBy || 'createdAt';
  const sortDirection = query.order === 'asc' ? 1 : -1;
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
  const skip = (page - 1) * limit;

  const pipeline = [{ $match: filter }];

  if (sortBy === 'priority') {
    pipeline.push({ $addFields: { _priorityRank: PRIORITY_RANK_EXPRESSION } });
    pipeline.push({ $sort: { _priorityRank: sortDirection, createdAt: -1 } });
  } else if (sortBy === 'dueDate') {
    // Keep tasks without a due date after tasks with an explicit due date.
    pipeline.push({
      $addFields: {
        _hasDueDate: { $cond: [{ $ne: ['$dueDate', null] }, 0, 1] },
      },
    });
    pipeline.push({ $sort: { _hasDueDate: 1, dueDate: sortDirection, createdAt: -1 } });
  } else if (sortBy === 'title') {
    pipeline.push({ $addFields: { _lowerTitle: { $toLower: '$title' } } });
    pipeline.push({ $sort: { _lowerTitle: sortDirection, createdAt: -1 } });
  } else {
    pipeline.push({ $sort: { [sortBy]: sortDirection, _id: sortDirection } });
  }

  pipeline.push({
    $project: {
      __v: 0,
      _priorityRank: 0,
      _hasDueDate: 0,
      _lowerTitle: 0,
    },
  });

  pipeline.push({
    $facet: {
      items: [{ $skip: skip }, { $limit: limit }],
      totalCount: [{ $count: 'count' }],
    },
  });

  const [aggregated, stats] = await Promise.all([Task.aggregate(pipeline), computeTaskStats()]);
  const facetResult = aggregated[0] || { items: [], totalCount: [] };
  const total = facetResult.totalCount[0]?.count || 0;
  const tasks = facetResult.items.map((item) => ({
    ...item,
    id: item._id.toString(),
  }));

  return {
    tasks,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    stats,
  };
}

export async function getTaskById(id) {
  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }
  return task.toJSON();
}

export async function createTask(payload) {
  const data = normalizeTaskInput(payload);
  const task = await Task.create(data);
  return task.toJSON();
}

export async function updateTask(id, payload) {
  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  const updates = normalizeTaskInput(payload);
  Object.assign(task, updates);
  await task.save();

  return task.toJSON();
}

export async function updateTaskStatus(id, { status, completed }) {
  const task = await Task.findById(id);
  if (!task) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }

  if (status !== undefined) {
    task.status = status;
    task.completed = status === 'completed';
  } else if (completed !== undefined) {
    task.completed = completed;
    task.status = completed ? 'completed' : 'pending';
  }

  await task.save();
  return task.toJSON();
}

export async function deleteTask(id) {
  const deleted = await Task.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  }
  return deleted.toJSON();
}

export async function deleteCompletedTasks() {
  const result = await Task.deleteMany({ status: 'completed' });
  return { deletedCount: result.deletedCount || 0 };
}
