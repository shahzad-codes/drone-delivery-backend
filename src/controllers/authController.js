const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { generateToken } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');
const { handleValidationErrors } = require('../utils/validationHandler');
const { loginValidator } = require('../middleware/validators/authValidators');
const { authLimiter } = require('../middleware/rateLimiter');
const { USER_TYPES } = require('../constants');
const { DRONE_STATUS } = require('../constants');

router.post('/login', authLimiter, loginValidator, handleValidationErrors, asyncHandler(async (req, res) => {
  const { name, type } = req.body;

  const { User, Drone } = db;
  
  const [user, created] = await User.findOrCreate({
    where: { name, type },
    defaults: { name, type }
  });

  if (type === USER_TYPES.DRONE) {
    const existingDrone = await Drone.findOne({ where: { userId: user.id } });
    if (!existingDrone) {
      await Drone.create({
        userId: user.id,
        status: DRONE_STATUS.AVAILABLE
      });
    }
  }

  const token = generateToken({
    userId: user.id,
    name: user.name,
    type: user.type
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      type: user.type
    }
  });
}));

module.exports = router;
