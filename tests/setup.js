// Jest setup file for tests
// This file runs before all tests

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.DB_DATABASE = 'DroneDeliveryDB_test';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';
process.env.DB_SERVER = 'localhost';
process.env.DB_PORT = '3306';

// Initialize test database
const { initializeDatabase, db } = require('../src/config/database');

// Initialize database before all tests
beforeAll(async () => {
  try {
    await initializeDatabase();
  } catch (error) {
    console.error('Failed to initialize test database:', error);
    throw error;
  }
});

// Close database connections after all tests
afterAll(async () => {
  try {
    if (db && db.sequelize) {
      await db.sequelize.close();
    }
  } catch (error) {
    console.error('Error closing database connection:', error);
  }
});

