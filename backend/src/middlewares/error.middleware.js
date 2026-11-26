import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error = new AppError('Malformed JSON payload', 400, 'INVALID_JSON');
  } else if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    error = new AppError('Validation failed', 400, 'VALIDATION_ERROR', details);
  } else if (err.name === 'CastError') {
    error = new AppError(`Invalid value for ${err.path}`, 400, 'CAST_ERROR');
  } else if (err.code === 11000) {
    error = new AppError('Duplicate value violates unique constraint', 409, 'DUPLICATE_KEY');
  } else if (!(err instanceof AppError)) {
    error = new AppError('Internal server error', 500, 'INTERNAL_ERROR');
  }

  if (!error.isOperational || error.statusCode >= 500) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[Error]', err);
    }
  }

  const response = {
    success: false,
    message: error.message,
    code: error.code,
  };

  if (error.details) {
    response.errors = error.details;
  }

  if (process.env.NODE_ENV === 'development' && error.statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(error.statusCode).json(response);
}
