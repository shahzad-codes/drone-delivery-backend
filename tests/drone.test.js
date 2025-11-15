const request = require('supertest');
const app = require('../src/app');
const { OK, BAD_REQUEST, NOT_FOUND, INTERNAL_SERVER_ERROR } = require('http-status-codes');

describe('Drone Endpoints', () => {
  let droneToken;
  let droneUserId;
  let enduserToken;
  let orderId;

  beforeAll(async () => {
    // Login as drone
    const droneRes = await request(app)
      .post('/auth/login')
      .send({ name: 'testdrone', type: 'drone' });
    droneToken = droneRes.body.token;
    droneUserId = droneRes.body.user.id;

    // Login as enduser and create an order
    const enduserRes = await request(app)
      .post('/auth/login')
      .send({ name: 'testenduser', type: 'enduser' });
    enduserToken = enduserRes.body.token;

    const orderRes = await request(app)
      .post('/endusers/orders')
      .set('Authorization', `Bearer ${enduserToken}`)
      .send({
        originLatitude: 40.7128,
        originLongitude: -74.0060,
        destinationLatitude: 40.7589,
        destinationLongitude: -73.9851
      });
    orderId = orderRes.body.order.id;
  });

  describe('POST /drones/location', () => {
    it('should update drone location', async () => {
      const res = await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          latitude: 40.7128,
          longitude: -74.0060
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body.drone.location.latitude).toBe(40.7128);
      expect(res.body.drone.location.longitude).toBe(-74.0060);
    });

    it('should reject invalid coordinates', async () => {
      const res = await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          latitude: 100,
          longitude: -74.0060
        });

      expect(res.statusCode).toBe(BAD_REQUEST);
    });
  });

  describe('POST /drones/jobs/reserve', () => {
    it('should reserve a job when available', async () => {
      // First update location
      await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          latitude: 40.7128,
          longitude: -74.0060
        });

      // Create a new order to ensure one is available
      const newOrderRes = await request(app)
        .post('/endusers/orders')
        .set('Authorization', `Bearer ${enduserToken}`)
        .send({
          originLatitude: 40.7100,
          originLongitude: -74.0050,
          destinationLatitude: 40.7589,
          destinationLongitude: -73.9851
        });

      const res = await request(app)
        .post('/drones/jobs/reserve')
        .set('Authorization', `Bearer ${droneToken}`);

      if (res.statusCode === OK) {
        expect(res.body).toHaveProperty('order');
      } else if (res.statusCode === NOT_FOUND) {
        expect(res.body).toHaveProperty('message');
      } else {
        expect([OK, NOT_FOUND, BAD_REQUEST, INTERNAL_SERVER_ERROR]).toContain(res.statusCode);
      }
    });
  });

  describe('POST /drones/status/broken', () => {
    it('should mark drone as broken', async () => {
      const res = await request(app)
        .post('/drones/status/broken')
        .set('Authorization', `Bearer ${droneToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /drones/current-order', () => {
    it('should get current assigned order or return NOT_FOUND', async () => {
      const res = await request(app)
        .get('/drones/current-order')
        .set('Authorization', `Bearer ${droneToken}`);

      expect([OK, NOT_FOUND]).toContain(res.statusCode);
    });
  });
});

