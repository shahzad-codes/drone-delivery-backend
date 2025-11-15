const { body } = require('express-validator');
const { VALID_USER_TYPES } = require('../../constants');

const loginValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 1, max: 255 })
    .withMessage('Name must be between 1 and 255 characters'),
  
  body('type')
    .trim()
    .notEmpty()
    .withMessage('Type is required')
    .isIn(VALID_USER_TYPES)
    .withMessage(`Type must be one of: ${VALID_USER_TYPES.join(', ')}`)
];

module.exports = {
  loginValidator
};

