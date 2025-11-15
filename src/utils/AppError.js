const { INTERNAL_SERVER_ERROR } = require('http-status-codes');

class AppError extends Error {
  constructor(message, statusCode = INTERNAL_SERVER_ERROR, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

