const express = require('express');
const router = express.Router();

// Import controllers
const authController = require('../controllers/authController');
const droneController = require('../controllers/droneController');
const enduserController = require('../controllers/enduserController');
const adminController = require('../controllers/adminController');

// Mount routes
router.use('/auth', authController);
router.use('/drones', droneController);
router.use('/endusers', enduserController);
router.use('/admin', adminController);

module.exports = router;

