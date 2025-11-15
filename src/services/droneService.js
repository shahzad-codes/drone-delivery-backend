const { db } = require('../config/database');
const { calculateDistance } = require('./locationService');
const orderService = require('./orderService');
const { Op } = require('sequelize');
const { DRONE_STATUS, ORDER_STATUS } = require('../constants');
const AppError = require('../utils/AppError');
const { BAD_REQUEST, NOT_FOUND } = require('http-status-codes');

const getDroneByUserId = async (userId) => {
  const { Drone } = db;
  const drone = await Drone.findOne({
    where: { userId }
  });

  return drone ? drone.toJSON() : null;
};

const reserveJob = async (droneId) => {
  const { Drone, Order, sequelize } = db;
  
  const drone = await Drone.findByPk(droneId);
  
  if (!drone || drone.status !== DRONE_STATUS.AVAILABLE) {
    throw new AppError('Drone is not available for job reservation', BAD_REQUEST);
  }

  if (!drone.currentLatitude || !drone.currentLongitude) {
    throw new AppError('Drone location must be set before reserving a job', BAD_REQUEST);
  }

  const pendingOrders = await Order.findAll({
    where: {
      status: ORDER_STATUS.PENDING,
      originLatitude: { [Op.ne]: null },
      originLongitude: { [Op.ne]: null }
    }
  });

  if (pendingOrders.length === 0) {
    return null;
  }

  let nearestOrder = null;
  let minDistance = Infinity;

  for (const order of pendingOrders) {
    const distance = calculateDistance(
      drone.currentLatitude,
      drone.currentLongitude,
      order.originLatitude,
      order.originLongitude
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearestOrder = order;
    }
  }

  if (!nearestOrder) {
    return null;
  }

  const transaction = await sequelize.transaction();
  
  try {
    await Order.update(
      {
        status: ORDER_STATUS.ASSIGNED,
        assignedDroneId: droneId
      },
      { where: { id: nearestOrder.id }, transaction }
    );

    await Drone.update(
      {
        status: DRONE_STATUS.BUSY,
        assignedOrderId: nearestOrder.id
      },
      { where: { id: droneId }, transaction }
    );

    await transaction.commit();

    const updatedOrder = await Order.findByPk(nearestOrder.id);
    return updatedOrder.toJSON();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const grabOrder = async (droneId, orderId) => {
  const { Order } = db;
  const order = await Order.findByPk(orderId);
  
  if (!order) {
    throw new AppError('Order not found', NOT_FOUND);
  }

  if (order.assignedDroneId !== droneId) {
    throw new AppError('Order is not assigned to this drone', BAD_REQUEST);
  }

  if (order.status !== ORDER_STATUS.ASSIGNED) {
    throw new AppError(`Order cannot be grabbed. Current status: ${order.status}`, BAD_REQUEST);
  }

  await orderService.updateOrderStatus(orderId, ORDER_STATUS.IN_TRANSIT, droneId);

  const updatedOrder = await Order.findByPk(orderId);
  return updatedOrder.toJSON();
};

const markOrderDelivered = async (droneId, orderId) => {
  const { Drone, sequelize } = db;
  
  const order = await orderService.getOrderById(orderId);
  if (!order || order.assignedDroneId !== droneId) {
    throw new AppError('Order not found or not assigned to this drone', NOT_FOUND);
  }

  const transaction = await sequelize.transaction();
  
  try {
    await orderService.updateOrderStatus(orderId, ORDER_STATUS.DELIVERED, droneId, transaction);
    
    await Drone.update(
      {
        status: DRONE_STATUS.AVAILABLE,
        assignedOrderId: null
      },
      { where: { id: droneId }, transaction }
    );

    await transaction.commit();
    return order;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const markOrderFailed = async (droneId, orderId) => {
  const { Drone, sequelize } = db;
  
  const order = await orderService.getOrderById(orderId);
  if (!order || order.assignedDroneId !== droneId) {
    throw new AppError('Order not found or not assigned to this drone', NOT_FOUND);
  }

  const transaction = await sequelize.transaction();
  
  try {
    await orderService.updateOrderStatus(orderId, ORDER_STATUS.FAILED, droneId, transaction);
    
    await Drone.update(
      {
        status: DRONE_STATUS.AVAILABLE,
        assignedOrderId: null
      },
      { where: { id: droneId }, transaction }
    );

    await transaction.commit();
    return order;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const markDroneBroken = async (droneId) => {
  const { Drone, sequelize } = db;
  
  const drone = await Drone.findByPk(droneId);
  
  if (!drone) {
    throw new AppError('Drone not found', NOT_FOUND);
  }

  const transaction = await sequelize.transaction();
  
  try {
    await Drone.update(
      { status: DRONE_STATUS.BROKEN },
      { where: { id: droneId }, transaction }
    );

    const droneData = drone.toJSON();
    if (droneData.assignedOrderId && droneData.currentLatitude && droneData.currentLongitude) {
      await orderService.createHandoffJob(
        droneId,
        droneData.currentLatitude,
        droneData.currentLongitude,
        transaction
      );
    }

    await transaction.commit();
    return { success: true, message: 'Drone marked as broken' };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const updateDroneLocation = async (droneId, latitude, longitude) => {
  const { Drone } = db;
  
  await Drone.update(
    {
      currentLatitude: latitude,
      currentLongitude: longitude,
      lastHeartbeat: new Date()
    },
    { where: { id: droneId } }
  );

  const updatedDrone = await Drone.findByPk(droneId);
  return updatedDrone.toJSON();
};

const getCurrentOrder = async (droneId) => {
  const { Drone } = db;
  
  const drone = await Drone.findByPk(droneId);
  
  if (!drone || !drone.assignedOrderId) {
    return null;
  }

  return await orderService.getOrderById(drone.assignedOrderId);
};

const getAllDrones = async () => {
  const { Drone, User, Order } = db;
  
  const drones = await Drone.findAll({
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['name']
      }
    ]
  });

  const dronesWithOrders = await Promise.all(
    drones.map(async (drone) => {
      const droneData = drone.toJSON();
      let orderData = null;
      
      if (droneData.assignedOrderId) {
        const order = await Order.findByPk(droneData.assignedOrderId, {
          attributes: ['id', 'status']
        });
        orderData = order ? order.toJSON() : null;
      }

      return {
        ...droneData,
        userName: droneData.user?.name,
        orderId: orderData?.id || null,
        orderStatus: orderData?.status || null
      };
    })
  );

  return dronesWithOrders;
};

const updateDroneStatus = async (droneId, status) => {
  const { Drone, sequelize } = db;
  
  const transaction = await sequelize.transaction();
  
  try {
    if (status === DRONE_STATUS.AVAILABLE || status === DRONE_STATUS.FIXED) {
      await Drone.update(
        { status: DRONE_STATUS.AVAILABLE },
        { where: { id: droneId }, transaction }
      );
    } else {
      await Drone.update(
        { status },
        { where: { id: droneId }, transaction }
      );
    }

    if (status === DRONE_STATUS.BROKEN) {
      const drone = await Drone.findByPk(droneId, { transaction });
      const droneData = drone.toJSON();
      if (droneData.assignedOrderId && droneData.currentLatitude && droneData.currentLongitude) {
        await orderService.createHandoffJob(
          droneId,
          droneData.currentLatitude,
          droneData.currentLongitude,
          transaction
        );
      }
    }

    await transaction.commit();

    const updatedDrone = await Drone.findByPk(droneId);
    return updatedDrone.toJSON();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

module.exports = {
  getDroneByUserId,
  reserveJob,
  grabOrder,
  markOrderDelivered,
  markOrderFailed,
  markDroneBroken,
  updateDroneLocation,
  getCurrentOrder,
  getAllDrones,
  updateDroneStatus
};
