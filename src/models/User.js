const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('admin', 'enduser', 'drone'),
      allowNull: false
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'createdAt'
    }
  }, {
    tableName: 'Users',
    timestamps: true,
    updatedAt: false,
    indexes: [
      {
        unique: true,
        fields: ['name']
      }
    ]
  });

  // Define associations
  User.associate = (models) => {
    User.hasOne(models.Drone, { foreignKey: 'userId', as: 'drone' });
    User.hasMany(models.Order, { foreignKey: 'enduserId', as: 'orders' });
  };

  return User;
};

