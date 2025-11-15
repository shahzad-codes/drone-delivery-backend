const { validationResult } = require('express-validator');
const { BAD_REQUEST } = require('http-status-codes');
const AppError = require('./AppError');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value
    }));
    
    const error = new AppError(
      `Validation failed: ${errorMessages.map(e => e.message).join(', ')}`,
      BAD_REQUEST
    );
    error.details = errorMessages;
    throw error;
  }
  next();
};

module.exports = {
  handleValidationErrors
};

