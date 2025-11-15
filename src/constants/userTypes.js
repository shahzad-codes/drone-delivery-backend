const USER_TYPES = {
  ADMIN: 'admin',
  ENDUSER: 'enduser',
  DRONE: 'drone'
};

const VALID_USER_TYPES = Object.values(USER_TYPES);

module.exports = {
  USER_TYPES,
  VALID_USER_TYPES
};

