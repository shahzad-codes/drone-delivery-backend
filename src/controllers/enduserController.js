const express = require('express');
const router = express.Router();
const { CREATED, NOT_FOUND, FORBIDDEN } = require('http-status-codes');
const { authenticate, authorize } = require('../middleware/auth');
const orderService = require('../services/orderService');
const asyncHandler = require('../utils/asyncHandler');
const { handleValidationErrors } = require('../utils/validationHandler');
const { createOrderValidator, orderIdValidator } = require('../middleware/validators/orderValidators');
const { strictLimiter } = require('../middleware/rateLimiter');
const { USER_TYPES } = require('../constants');
const AppError = require('../utils/AppError');

router.use(authenticate);
router.use(authorize(USER_TYPES.ENDUSER));

router.post('/orders', strictLimiter, createOrderValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { originLatitude, originLongitude, destinationLatitude, destinationLongitude } = req.body;

  const order = await orderService.createOrder(
    userId,
    parseFloat(originLatitude),
    parseFloat(originLongitude),
    parseFloat(destinationLatitude),
    parseFloat(destinationLongitude)
  );

  res.status(CREATED).json({ message: 'Order submitted successfully', order });
}));

router.delete('/orders/:orderId', strictLimiter, orderIdValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { orderId } = req.params;

  const order = await orderService.withdrawOrder(parseInt(orderId), userId);
  res.json({ message: 'Order withdrawn successfully', order });
}));

router.get('/orders/:orderId', orderIdValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { orderId } = req.params;

  const order = await orderService.getOrderById(parseInt(orderId));
  
  if (!order) {
    throw new AppError('Order not found', NOT_FOUND);
  }

  if (order.enduserId !== userId) {
    throw new AppError('You do not have permission to access this order', FORBIDDEN);
  }

  const { currentLocation, progress } = orderService.calculateOrderProgress(order);

  res.json({
    order: {
      id: order.id,
      status: order.status,
      origin: {
        latitude: order.originLatitude,
        longitude: order.originLongitude
      },
      destination: {
        latitude: order.destinationLatitude,
        longitude: order.destinationLongitude
      },
      currentLocation,
      progress,
      eta: order.eta,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    }
  });
}));

module.exports = router;

