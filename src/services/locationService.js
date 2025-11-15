const { db } = require('../config/database');
const { Op } = require('sequelize');
const { EARTH_RADIUS_KM, AVERAGE_DRONE_SPEED_KMH, MINUTES_PER_HOUR } = require('../constants');
const { DRONE_STATUS } = require('../constants');

const toRad = (degrees) => degrees * (Math.PI / 180);

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
};

const calculateETA = (distanceKm) => {
  const hours = distanceKm / AVERAGE_DRONE_SPEED_KMH;
  const minutes = Math.ceil(hours * MINUTES_PER_HOUR);
  const eta = new Date();
  eta.setMinutes(eta.getMinutes() + minutes);
  return eta;
};

const findNearestDrone = async (targetLat, targetLon) => {
  const { Drone } = db;
  const drones = await Drone.findAll({
    where: {
      status: DRONE_STATUS.AVAILABLE,
      currentLatitude: { [Op.ne]: null },
      currentLongitude: { [Op.ne]: null }
    }
  });

  if (drones.length === 0) {
    return null;
  }

  let nearestDrone = null;
  let minDistance = Infinity;

  for (const drone of drones) {
    const distance = calculateDistance(
      targetLat,
      targetLon,
      drone.currentLatitude,
      drone.currentLongitude
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearestDrone = drone;
    }
  }

  return nearestDrone ? nearestDrone.toJSON() : null;
};

module.exports = {
  calculateDistance,
  calculateETA,
  findNearestDrone
};
