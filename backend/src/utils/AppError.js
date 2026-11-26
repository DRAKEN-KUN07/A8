export class AppError extends Error {
  /**
   * Operational application error with HTTP status code and optional field details.
   * @param {string} message
   * @param {number} statusCode
   * @param {string} code
   * @param {Array<{field: string, message: string}>} [details]
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
