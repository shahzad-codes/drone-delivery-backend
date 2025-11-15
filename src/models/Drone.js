const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Drone = sequelize.define('Drone', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('available', 'busy', 'broken'),
      allowNull: false,
      defaultValue: 'available'
    },
    currentLatitude: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    currentLongitude: {
      type: DataTypes.FLOAT,
      allowNull: true
    },
    assignedOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Orders',
        key: 'id'
      }
    },
    lastHeartbeat: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'Drones',
    timestamps: false
  });

  // Define associations
  Drone.associate = (models) => {
    Drone.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    Drone.hasMany(models.Order, { foreignKey: 'assignedDroneId', as: 'assignedOrders' });
    Drone.hasMany(models.Order, { foreignKey: 'brokenDroneId', as: 'handoffJobs' });
  };

  return Drone;
};

