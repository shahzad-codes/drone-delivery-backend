const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_DATABASE || 'DroneDeliveryDB',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_SERVER || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Import models
const User = require('./User')(sequelize);
const Drone = require('./Drone')(sequelize);
const Order = require('./Order')(sequelize);

// Create models object for associations
const models = {
  User,
  Drone,
  Order
};

// Initialize associations (each model defines its own associations)
Object.keys(models).forEach(modelName => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

const db = {
  sequelize,
  Sequelize,
  User,
  Drone,
  Order
};

// Initialize database
const initializeDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('Connected to MySQL via Sequelize');

    // Sync models (create tables if they don't exist)
    // Use force: false and alter: false to only create missing tables
    // Note: Azure SQL Edge may have compatibility issues with alter, so we catch errors
    try {
      await sequelize.sync({ force: false, alter: false });
      console.log('Database tables synchronized');
    } catch (syncError) {
      // If sync fails due to alter issues, tables might already be created
      // Check if tables exist and continue
      const [tables] = await sequelize.query(
        "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE()"
      );
      if (tables.length >= 3) {
        console.log('Database tables already exist, continuing...');
      } else {
        throw syncError;
      }
    }
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
};

module.exports = { db, initializeDatabase };

