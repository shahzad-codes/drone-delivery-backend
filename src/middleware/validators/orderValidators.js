const { body, param } = require('express-validator');
const { COORDINATE_LIMITS } = require('../../constants');

const { MIN_LATITUDE, MAX_LATITUDE, MIN_LONGITUDE, MAX_LONGITUDE } = COORDINATE_LIMITS;

const createOrderValidator = [
  body('originLatitude')
    .notEmpty()
    .withMessage('Origin latitude is required')
    .isFloat({ min: MIN_LATITUDE, max: MAX_LATITUDE })
    .withMessage(`Origin latitude must be between ${MIN_LATITUDE} and ${MAX_LATITUDE}`),
  
  body('originLongitude')
    .notEmpty()
    .withMessage('Origin longitude is required')
    .isFloat({ min: MIN_LONGITUDE, max: MAX_LONGITUDE })
    .withMessage(`Origin longitude must be between ${MIN_LONGITUDE} and ${MAX_LONGITUDE}`),
  
  body('destinationLatitude')
    .notEmpty()
    .withMessage('Destination latitude is required')
    .isFloat({ min: MIN_LATITUDE, max: MAX_LATITUDE })
    .withMessage(`Destination latitude must be between ${MIN_LATITUDE} and ${MAX_LATITUDE}`),
  
  body('destinationLongitude')
    .notEmpty()
    .withMessage('Destination longitude is required')
    .isFloat({ min: MIN_LONGITUDE, max: MAX_LONGITUDE })
    .withMessage(`Destination longitude must be between ${MIN_LONGITUDE} and ${MAX_LONGITUDE}`)
];

const orderIdValidator = [
  param('orderId')
    .isInt({ min: 1 })
    .withMessage('Order ID must be a positive integer')
];

const updateOrderLocationValidator = [
  ...orderIdValidator,
  ...createOrderValidator
];

module.exports = {
  createOrderValidator,
  orderIdValidator,
  updateOrderLocationValidator
};

