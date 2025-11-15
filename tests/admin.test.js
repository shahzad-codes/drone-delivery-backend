const request = require('supertest');
const app = require('../src/app');
const { OK } = require('http-status-codes');

describe('Admin Endpoints', () => {
  let adminToken;
  let droneToken;
  let enduserToken;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/auth/login')
      .send({ name: 'testadmin', type: 'admin' });
    adminToken = adminRes.body.token;

    const droneRes = await request(app)
      .post('/auth/login')
      .send({ name: 'testdrone2', type: 'drone' });
    droneToken = droneRes.body.token;

    const enduserRes = await request(app)
      .post('/auth/login')
      .send({ name: 'testenduser3', type: 'enduser' });
    enduserToken = enduserRes.body.token;

    // Create some test data
    await request(app)
      .post('/endusers/orders')
      .set('Authorization', `Bearer ${enduserToken}`)
      .send({
        originLatitude: 40.7128,
        originLongitude: -74.0060,
        destinationLatitude: 40.7589,
        destinationLongitude: -73.9851
      });
  });

  describe('GET /admin/orders', () => {
    it('should get bulk orders', async () => {
      const res = await request(app)
        .get('/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body).toHaveProperty('orders');
      expect(res.body).toHaveProperty('count');
    });
  });

  describe('GET /admin/drones', () => {
    it('should get all drones', async () => {
      const res = await request(app)
        .get('/admin/drones')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body).toHaveProperty('drones');
      expect(res.body).toHaveProperty('count');
    });
  });

  describe('PUT /admin/drones/:droneId/status', () => {
    it('should update drone status', async () => {
      // First get a drone
      const dronesRes = await request(app)
        .get('/admin/drones')
        .set('Authorization', `Bearer ${adminToken}`);

      if (dronesRes.body.drones.length > 0) {
        const droneId = dronesRes.body.drones[0].id;
        const res = await request(app)
          .put(`/admin/drones/${droneId}/status`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ status: 'broken' });

        expect(res.statusCode).toBe(OK);
        expect(res.body.drone.status).toBe('broken');
      }
    });
  });

  describe('PUT /admin/orders/:orderId', () => {
    it('should update order location', async () => {
      const ordersRes = await request(app)
        .get('/admin/orders')
        .set('Authorization', `Bearer ${adminToken}`);

      if (ordersRes.body.orders.length > 0) {
        const orderId = ordersRes.body.orders[0].id;
        const res = await request(app)
          .put(`/admin/orders/${orderId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            originLatitude: 40.7000,
            originLongitude: -74.0000,
            destinationLatitude: 40.7500,
            destinationLongitude: -73.9800
          });

        expect(res.statusCode).toBe(OK);
        expect(res.body.order.originLatitude).toBe(40.7000);
      }
    });
  });
});

