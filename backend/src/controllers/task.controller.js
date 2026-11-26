import * as taskService from '../services/task.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.query);
  res.status(200).json({
    success: true,
    data: result.tasks,
    meta: {
      pagination: result.pagination,
      stats: result.stats,
    },
  });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id);
  res.status(200).json({
    success: true,
    data: task,
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body);
  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: task,
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: task,
  });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Task status updated successfully',
    data: task,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await taskService.deleteTask(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    data: task,
  });
});

export const clearCompletedTasks = asyncHandler(async (_req, res) => {
  const result = await taskService.deleteCompletedTasks();
  res.status(200).json({
    success: true,
    message: `${result.deletedCount} completed task(s) deleted`,
    data: result,
  });
});
