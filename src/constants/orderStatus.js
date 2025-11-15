const ORDER_STATUS = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  FAILED: 'failed',
  WITHDRAWN: 'withdrawn'
};

const VALID_ORDER_STATUSES = Object.values(ORDER_STATUS);

const ORDER_STATUS_FOR_UPDATE = {
  DELIVERED: 'delivered',
  FAILED: 'failed'
};

const VALID_ORDER_UPDATE_STATUSES = Object.values(ORDER_STATUS_FOR_UPDATE);

module.exports = {
  ORDER_STATUS,
  VALID_ORDER_STATUSES,
  ORDER_STATUS_FOR_UPDATE,
  VALID_ORDER_UPDATE_STATUSES
};

