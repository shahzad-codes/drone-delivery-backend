const express = require('express');
const router = express.Router();
const { NOT_FOUND } = require('http-status-codes');
const { authenticate, authorize } = require('../middleware/auth');
const droneService = require('../services/droneService');
const asyncHandler = require('../utils/asyncHandler');
const { handleValidationErrors } = require('../utils/validationHandler');
const { locationValidator, orderIdValidator, orderStatusValidator } = require('../middleware/validators/droneValidators');
const { strictLimiter } = require('../middleware/rateLimiter');
const { USER_TYPES, ORDER_STATUS_FOR_UPDATE } = require('../constants');
const AppError = require('../utils/AppError');

router.use(authenticate);
router.use(authorize(USER_TYPES.DRONE));

router.post('/jobs/reserve', strictLimiter, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const drone = await droneService.getDroneByUserId(userId);
  
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const job = await droneService.reserveJob(drone.id);
  
  if (!job) {
    return res.status(NOT_FOUND).json({ message: 'No jobs available' });
  }

  res.json({ message: 'Job reserved successfully', order: job });
}));

router.post('/orders/:orderId/grab', strictLimiter, orderIdValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { orderId } = req.params;
  const drone = await droneService.getDroneByUserId(userId);
  
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const order = await droneService.grabOrder(drone.id, parseInt(orderId));
  res.json({ message: 'Order grabbed successfully', order });
}));

router.put('/orders/:orderId/status', strictLimiter, orderStatusValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { orderId } = req.params;
  const { status } = req.body;

  const drone = await droneService.getDroneByUserId(userId);
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const order = status === ORDER_STATUS_FOR_UPDATE.DELIVERED
    ? await droneService.markOrderDelivered(drone.id, parseInt(orderId))
    : await droneService.markOrderFailed(drone.id, parseInt(orderId));

  res.json({ message: `Order marked as ${status}`, order });
}));

router.post('/status/broken', strictLimiter, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const drone = await droneService.getDroneByUserId(userId);
  
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const result = await droneService.markDroneBroken(drone.id);
  res.json(result);
}));

router.post('/location', strictLimiter, locationValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { latitude, longitude } = req.body;

  const drone = await droneService.getDroneByUserId(userId);
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const updatedDrone = await droneService.updateDroneLocation(drone.id, latitude, longitude);
  
  res.json({
    message: 'Location updated successfully',
    drone: {
      id: updatedDrone.id,
      status: updatedDrone.status,
      location: {
        latitude: updatedDrone.currentLatitude,
        longitude: updatedDrone.currentLongitude
      },
      lastHeartbeat: updatedDrone.lastHeartbeat
    }
  });
}));

router.get('/current-order', asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const drone = await droneService.getDroneByUserId(userId);
  
  if (!drone) {
    throw new AppError('Drone not found for this user', NOT_FOUND);
  }

  const order = await droneService.getCurrentOrder(drone.id);
  
  if (!order) {
    return res.status(NOT_FOUND).json({ message: 'No order currently assigned' });
  }

  res.json({ order });
}));

module.exports = router;

