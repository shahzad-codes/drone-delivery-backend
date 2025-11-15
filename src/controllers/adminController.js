const express = require('express');
const router = express.Router();
const { query } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const orderService = require('../services/orderService');
const droneService = require('../services/droneService');
const asyncHandler = require('../utils/asyncHandler');
const { handleValidationErrors } = require('../utils/validationHandler');
const { updateOrderLocationValidator } = require('../middleware/validators/orderValidators');
const { droneStatusValidator } = require('../middleware/validators/droneValidators');
const { USER_TYPES } = require('../constants');

const DEFAULT_LIMIT = 100;
const DEFAULT_OFFSET = 0;

const paginationValidator = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Limit must be between 1 and 1000'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer')
];

router.use(authenticate);
router.use(authorize(USER_TYPES.ADMIN));

router.get('/orders', paginationValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || DEFAULT_LIMIT;
  const offset = parseInt(req.query.offset) || DEFAULT_OFFSET;
  const orders = await orderService.getBulkOrders(limit, offset);
  res.json({ orders, count: orders.length });
}));

router.put('/orders/:orderId', updateOrderLocationValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { originLatitude, originLongitude, destinationLatitude, destinationLongitude } = req.body;

  const order = await orderService.updateOrderLocation(
    parseInt(orderId),
    parseFloat(originLatitude),
    parseFloat(originLongitude),
    parseFloat(destinationLatitude),
    parseFloat(destinationLongitude)
  );

  res.json({ message: 'Order location updated successfully', order });
}));

router.get('/drones', asyncHandler(async (req, res) => {
  const drones = await droneService.getAllDrones();
  res.json({ drones, count: drones.length });
}));

router.put('/drones/:droneId/status', droneStatusValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const { droneId } = req.params;
  const { status } = req.body;

  const drone = await droneService.updateDroneStatus(parseInt(droneId), status);
  res.json({ message: 'Drone status updated successfully', drone });
}));

module.exports = router;

