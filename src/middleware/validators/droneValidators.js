const { body, param } = require('express-validator');
const { COORDINATE_LIMITS, ORDER_STATUS_FOR_UPDATE, VALID_DRONE_STATUSES } = require('../../constants');

const { MIN_LATITUDE, MAX_LATITUDE, MIN_LONGITUDE, MAX_LONGITUDE } = COORDINATE_LIMITS;

const locationValidator = [
  body('latitude')
    .notEmpty()
    .withMessage('Latitude is required')
    .isFloat({ min: MIN_LATITUDE, max: MAX_LATITUDE })
    .withMessage(`Latitude must be between ${MIN_LATITUDE} and ${MAX_LATITUDE}`),
  
  body('longitude')
    .notEmpty()
    .withMessage('Longitude is required')
    .isFloat({ min: MIN_LONGITUDE, max: MAX_LONGITUDE })
    .withMessage(`Longitude must be between ${MIN_LONGITUDE} and ${MAX_LONGITUDE}`)
];

const orderIdValidator = [
  param('orderId')
    .isInt({ min: 1 })
    .withMessage('Order ID must be a positive integer')
];

const orderStatusValidator = [
  ...orderIdValidator,
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(ORDER_STATUS_FOR_UPDATE))
    .withMessage(`Status must be one of: ${Object.values(ORDER_STATUS_FOR_UPDATE).join(', ')}`)
];

const droneIdValidator = [
  param('droneId')
    .isInt({ min: 1 })
    .withMessage('Drone ID must be a positive integer')
];

const droneStatusValidator = [
  ...droneIdValidator,
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(VALID_DRONE_STATUSES)
    .withMessage(`Status must be one of: ${VALID_DRONE_STATUSES.join(', ')}`)
];

module.exports = {
  locationValidator,
  orderIdValidator,
  orderStatusValidator,
  droneIdValidator,
  droneStatusValidator
};

