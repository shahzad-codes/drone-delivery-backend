const { db } = require('../config/database');
const { calculateDistance, calculateETA } = require('./locationService');
const { Op } = require('sequelize');
const { ORDER_STATUS } = require('../constants');
const AppError = require('../utils/AppError');
const { BAD_REQUEST, NOT_FOUND, FORBIDDEN } = require('http-status-codes');

const createOrder = async (enduserId, originLat, originLon, destLat, destLon) => {
  const { Order } = db;
  const distance = calculateDistance(originLat, originLon, destLat, destLon);
  const eta = calculateETA(distance);

  const order = await Order.create({
    enduserId,
    originLatitude: originLat,
    originLongitude: originLon,
    destinationLatitude: destLat,
    destinationLongitude: destLon,
    eta
  });

  return order.toJSON();
};

const getOrderById = async (orderId) => {
  const { Order, User, Drone } = db;
  
  const order = await Order.findByPk(orderId, {
    include: [
      {
        model: User,
        as: 'enduser',
        attributes: ['name']
      },
      {
        model: Drone,
        as: 'assignedDrone',
        attributes: ['id', 'currentLatitude', 'currentLongitude']
      }
    ]
  });

  if (!order) {
    return null;
  }

  const orderData = order.toJSON();
  
  return {
    ...orderData,
    enduserName: orderData.enduser?.name,
    droneId: orderData.assignedDrone?.id,
    droneLat: orderData.assignedDrone?.currentLatitude,
    droneLon: orderData.assignedDrone?.currentLongitude
  };
};

const withdrawOrder = async (orderId, enduserId) => {
  const order = await getOrderById(orderId);
  
  if (!order) {
    throw new AppError('Order not found', NOT_FOUND);
  }

  if (order.enduserId !== enduserId) {
    throw new AppError('You do not have permission to withdraw this order', FORBIDDEN);
  }

  if (order.status !== ORDER_STATUS.PENDING) {
    throw new AppError(`Cannot withdraw order. Current status: ${order.status}`, BAD_REQUEST);
  }

  const { Order } = db;
  await Order.update(
    { status: ORDER_STATUS.WITHDRAWN },
    { where: { id: orderId } }
  );

  const updatedOrder = await Order.findByPk(orderId);
  return updatedOrder.toJSON();
};

const updateOrderStatus = async (orderId, status, droneId = null, transaction = null) => {
  const { Order } = db;
  
  const updateData = { status };
  if (droneId !== null) {
    updateData.assignedDroneId = droneId;
  }

  const options = { where: { id: orderId } };
  if (transaction) {
    options.transaction = transaction;
  }

  await Order.update(updateData, options);

  const findOptions = {};
  if (transaction) {
    findOptions.transaction = transaction;
  }

  const order = await Order.findByPk(orderId, findOptions);
  return order.toJSON();
};

const getBulkOrders = async (limit = 100, offset = 0) => {
  const { Order, User, Drone } = db;
  
  const orders = await Order.findAll({
    include: [
      {
        model: User,
        as: 'enduser',
        attributes: ['name']
      },
      {
        model: Drone,
        as: 'assignedDrone',
        attributes: ['id']
      }
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset
  });

  return orders.map(order => {
    const orderData = order.toJSON();
    return {
      ...orderData,
      enduserName: orderData.enduser?.name,
      droneId: orderData.assignedDrone?.id
    };
  });
};

const updateOrderLocation = async (orderId, originLat, originLon, destLat, destLon) => {
  const { Order } = db;
  const distance = calculateDistance(originLat, originLon, destLat, destLon);
  const eta = calculateETA(distance);

  await Order.update(
    {
      originLatitude: originLat,
      originLongitude: originLon,
      destinationLatitude: destLat,
      destinationLongitude: destLon,
      eta
    },
    { where: { id: orderId } }
  );

  const order = await Order.findByPk(orderId);
  return order.toJSON();
};

const createHandoffJob = async (brokenDroneId, currentLat, currentLon, transaction = null) => {
  const { Order, Drone } = db;
  
  const findOptions = {
    where: {
      assignedDroneId: brokenDroneId,
      status: { [Op.in]: [ORDER_STATUS.ASSIGNED, ORDER_STATUS.IN_TRANSIT] }
    }
  };
  
  if (transaction) {
    findOptions.transaction = transaction;
  }

  const originalOrder = await Order.findOne(findOptions);

  if (!originalOrder) {
    return null;
  }

  const orderData = originalOrder.toJSON();
  const distance = calculateDistance(
    currentLat,
    currentLon,
    orderData.destinationLatitude,
    orderData.destinationLongitude
  );
  const eta = calculateETA(distance);

  const createOptions = {
    enduserId: orderData.enduserId,
    originLatitude: currentLat,
    originLongitude: currentLon,
    destinationLatitude: orderData.destinationLatitude,
    destinationLongitude: orderData.destinationLongitude,
    eta,
    isHandoffJob: true,
    brokenDroneId
  };

  if (transaction) {
    createOptions.transaction = transaction;
  }

  const handoffOrder = await Order.create(createOptions);

  await updateOrderStatus(originalOrder.id, ORDER_STATUS.FAILED, null, transaction);

  return handoffOrder.toJSON();
};

const calculateOrderProgress = (order) => {
  const { ORDER_STATUS, MAX_PROGRESS_PERCENTAGE } = require('../constants');
  
  let currentLocation = null;
  let progress = 0;

  if (order.status === ORDER_STATUS.PENDING) {
    currentLocation = {
      latitude: order.originLatitude,
      longitude: order.originLongitude
    };
    progress = 0;
  } else if (order.status === ORDER_STATUS.ASSIGNED || order.status === ORDER_STATUS.IN_TRANSIT) {
    if (order.droneLat && order.droneLon) {
      currentLocation = {
        latitude: order.droneLat,
        longitude: order.droneLon
      };
      const totalDistance = calculateDistance(
        order.originLatitude,
        order.originLongitude,
        order.destinationLatitude,
        order.destinationLongitude
      );
      const traveledDistance = calculateDistance(
        order.originLatitude,
        order.originLongitude,
        order.droneLat,
        order.droneLon
      );
      progress = totalDistance > 0 
        ? Math.min(MAX_PROGRESS_PERCENTAGE, Math.round((traveledDistance / totalDistance) * MAX_PROGRESS_PERCENTAGE))
        : 0;
    }
  } else if (order.status === ORDER_STATUS.DELIVERED) {
    currentLocation = {
      latitude: order.destinationLatitude,
      longitude: order.destinationLongitude
    };
    progress = MAX_PROGRESS_PERCENTAGE;
  }

  return { currentLocation, progress };
};

module.exports = {
  createOrder,
  getOrderById,
  withdrawOrder,
  updateOrderStatus,
  getBulkOrders,
  updateOrderLocation,
  createHandoffJob,
  calculateOrderProgress
};
