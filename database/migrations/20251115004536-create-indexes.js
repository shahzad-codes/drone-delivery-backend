'use strict';

const TABLE_NAMES = {
  USERS: 'Users',
  DRONES: 'Drones',
  ORDERS: 'Orders'
};

const COLUMN_NAMES = {
  USERS: {
    TYPE: 'type'
  },
  DRONES: {
    STATUS: 'status'
  },
  ORDERS: {
    STATUS: 'status',
    CREATED_AT: 'createdAt'
  }
};

const INDEX_NAMES = {
  USERS_TYPE: 'idx_users_type',
  DRONES_STATUS: 'idx_drones_status',
  ORDERS_STATUS: 'idx_orders_status',
  ORDERS_CREATED_AT: 'idx_orders_createdAt'
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    return queryInterface.sequelize.transaction((transaction) => {
      return Promise.all([
        queryInterface.addIndex(
          TABLE_NAMES.USERS,
          [COLUMN_NAMES.USERS.TYPE],
          {
            name: INDEX_NAMES.USERS_TYPE,
            transaction
          }
        ),
        queryInterface.addIndex(
          TABLE_NAMES.DRONES,
          [COLUMN_NAMES.DRONES.STATUS],
          {
            name: INDEX_NAMES.DRONES_STATUS,
            transaction
          }
        ),
        queryInterface.addIndex(
          TABLE_NAMES.ORDERS,
          [COLUMN_NAMES.ORDERS.STATUS],
          {
            name: INDEX_NAMES.ORDERS_STATUS,
            transaction
          }
        ),
        queryInterface.addIndex(
          TABLE_NAMES.ORDERS,
          [COLUMN_NAMES.ORDERS.CREATED_AT],
          {
            name: INDEX_NAMES.ORDERS_CREATED_AT,
            transaction
          }
        )
      ]);
    });
  },

  async down(queryInterface, Sequelize) {
    return queryInterface.sequelize.transaction((transaction) => {
      return Promise.all([
        queryInterface.removeIndex(TABLE_NAMES.USERS, INDEX_NAMES.USERS_TYPE, { transaction }),
        queryInterface.removeIndex(TABLE_NAMES.DRONES, INDEX_NAMES.DRONES_STATUS, { transaction }),
        queryInterface.removeIndex(TABLE_NAMES.ORDERS, INDEX_NAMES.ORDERS_STATUS, { transaction }),
        queryInterface.removeIndex(TABLE_NAMES.ORDERS, INDEX_NAMES.ORDERS_CREATED_AT, { transaction })
      ]);
    });
  }
};
