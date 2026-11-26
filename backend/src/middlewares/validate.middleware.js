import mongoose from 'mongoose';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';

const SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'title'];
const SORT_ORDERS = ['asc', 'desc'];

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Validates common task payload fields and returns collected field errors.
 */
function collectTaskFieldErrors(payload, { requireTitle }) {
  const errors = [];

  if (requireTitle || payload.title !== undefined) {
    if (typeof payload.title !== 'string' || payload.title.trim().length === 0) {
      errors.push({ field: 'title', message: 'Task title is required and cannot be empty' });
    } else if (payload.title.trim().length > 120) {
      errors.push({ field: 'title', message: 'Task title cannot exceed 120 characters' });
    }
  }

  if (payload.description !== undefined) {
    if (typeof payload.description !== 'string') {
      errors.push({ field: 'description', message: 'Description must be a string' });
    } else if (payload.description.trim().length > 1000) {
      errors.push({ field: 'description', message: 'Description cannot exceed 1000 characters' });
    }
  }

  if (payload.status !== undefined && !TASK_STATUSES.includes(payload.status)) {
    errors.push({
      field: 'status',
      message: `Status must be one of: ${TASK_STATUSES.join(', ')}`,
    });
  }

  if (payload.completed !== undefined && typeof payload.completed !== 'boolean') {
    errors.push({ field: 'completed', message: 'Completed must be a boolean' });
  }

  if (
    payload.status !== undefined &&
    payload.completed !== undefined &&
    TASK_STATUSES.includes(payload.status) &&
    typeof payload.completed === 'boolean'
  ) {
    const shouldBeCompleted = payload.status === 'completed';
    if (shouldBeCompleted !== payload.completed) {
      errors.push({
        field: 'completed',
        message: 'completed flag conflicts with the provided status',
      });
    }
  }

  if (payload.priority !== undefined && !TASK_PRIORITIES.includes(payload.priority)) {
    errors.push({
      field: 'priority',
      message: `Priority must be one of: ${TASK_PRIORITIES.join(', ')}`,
    });
  }

  if (payload.category !== undefined) {
    if (typeof payload.category !== 'string') {
      errors.push({ field: 'category', message: 'Category must be a string' });
    } else if (payload.category.trim().length > 40) {
      errors.push({ field: 'category', message: 'Category cannot exceed 40 characters' });
    }
  }

  if (payload.dueDate !== undefined && payload.dueDate !== null && payload.dueDate !== '') {
    const parsedDate = new Date(payload.dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push({ field: 'dueDate', message: 'Due date must be a valid date' });
    }
  }

  return errors;
}

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const id = req.params[paramName];
    if (!OBJECT_ID_REGEX.test(id) || !mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError('Invalid task ID format', 400, 'INVALID_ID'));
    }
    return next();
  };
}

export function validateCreateTask(req, _res, next) {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400, 'INVALID_BODY'));
  }

  const errors = collectTaskFieldErrors(req.body, { requireTitle: true });
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }

  return next();
}

export function validateUpdateTask(req, _res, next) {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400, 'INVALID_BODY'));
  }

  const allowedKeys = ['title', 'description', 'status', 'completed', 'priority', 'category', 'dueDate'];
  const hasUpdatableField = allowedKeys.some((key) => req.body[key] !== undefined);

  if (!hasUpdatableField) {
    return next(
      new AppError(
        'Provide at least one updatable field (title, description, status, completed, priority, category, dueDate)',
        400,
        'EMPTY_UPDATE'
      )
    );
  }

  const errors = collectTaskFieldErrors(req.body, { requireTitle: false });
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }

  return next();
}

export function validateUpdateStatus(req, _res, next) {
  if (!isPlainObject(req.body)) {
    return next(new AppError('Request body must be a JSON object', 400, 'INVALID_BODY'));
  }

  const { status, completed } = req.body;
  if (status === undefined && completed === undefined) {
    return next(
      new AppError('Provide status or completed in request body', 400, 'VALIDATION_ERROR', [
        { field: 'status', message: 'Either status or completed is required' },
      ])
    );
  }

  const errors = collectTaskFieldErrors({ status, completed }, { requireTitle: false });
  if (errors.length > 0) {
    return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors));
  }

  return next();
}

export function validateListQuery(req, _res, next) {
  const errors = [];
  const { status, priority, sortBy, order, page, limit } = req.query;

  if (status && status !== 'all' && !TASK_STATUSES.includes(status)) {
    errors.push({
      field: 'status',
      message: `Status filter must be all or one of: ${TASK_STATUSES.join(', ')}`,
    });
  }

  if (priority && priority !== 'all' && !TASK_PRIORITIES.includes(priority)) {
    errors.push({
      field: 'priority',
      message: `Priority filter must be all or one of: ${TASK_PRIORITIES.join(', ')}`,
    });
  }

  if (sortBy && !SORT_FIELDS.includes(sortBy)) {
    errors.push({
      field: 'sortBy',
      message: `sortBy must be one of: ${SORT_FIELDS.join(', ')}`,
    });
  }

  if (order && !SORT_ORDERS.includes(order)) {
    errors.push({ field: 'order', message: 'order must be asc or desc' });
  }

  if (page !== undefined) {
    const parsedPage = Number(page);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      errors.push({ field: 'page', message: 'page must be a positive integer' });
    }
  }

  if (limit !== undefined) {
    const parsedLimit = Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
      errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 100' });
    }
  }

  if (errors.length > 0) {
    return next(new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', errors));
  }

  return next();
}
