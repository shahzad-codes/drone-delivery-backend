const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Order = sequelize.define('Order', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    enduserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    originLatitude: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    originLongitude: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    destinationLatitude: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    destinationLongitude: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'assigned', 'in_transit', 'delivered', 'failed', 'withdrawn'),
      allowNull: false,
      defaultValue: 'pending'
    },
    assignedDroneId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Drones',
        key: 'id'
      }
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'createdAt'
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'updatedAt'
    },
    eta: {
      type: DataTypes.DATE,
      allowNull: true
    },
    isHandoffJob: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    brokenDroneId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Drones',
        key: 'id'
      }
    }
  }, {
    tableName: 'Orders',
    timestamps: true
  });

  // Define associations
  Order.associate = (models) => {
    Order.belongsTo(models.User, { foreignKey: 'enduserId', as: 'enduser' });
    Order.belongsTo(models.Drone, { foreignKey: 'assignedDroneId', as: 'assignedDrone' });
    Order.belongsTo(models.Drone, { foreignKey: 'brokenDroneId', as: 'brokenDrone' });
  };

  return Order;
};

