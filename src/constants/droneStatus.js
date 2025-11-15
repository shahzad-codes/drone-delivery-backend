const DRONE_STATUS = {
  AVAILABLE: 'available',
  BUSY: 'busy',
  BROKEN: 'broken',
  FIXED: 'fixed'
};

const VALID_DRONE_STATUSES = Object.values(DRONE_STATUS);

module.exports = {
  DRONE_STATUS,
  VALID_DRONE_STATUSES
};

