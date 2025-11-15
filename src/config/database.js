// Database configuration is now handled by Sequelize models
// This file is kept for backward compatibility but functionality moved to models/index.js
const { db, initializeDatabase } = require('../models');

module.exports = {
  db,
  initializeDatabase
};

