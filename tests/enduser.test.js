const request = require('supertest');
const app = require('../src/app');
const { OK, CREATED, BAD_REQUEST } = require('http-status-codes');

describe('Enduser Endpoints', () => {
  let enduserToken;
  let orderId;

  beforeAll(async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ name: 'testenduser2', type: 'enduser' });
    enduserToken = res.body.token;
  });

  describe('POST /endusers/orders', () => {
    it('should submit an order', async () => {
      const res = await request(app)
        .post('/endusers/orders')
        .set('Authorization', `Bearer ${enduserToken}`)
        .send({
          originLatitude: 40.7128,
          originLongitude: -74.0060,
          destinationLatitude: 40.7589,
          destinationLongitude: -73.9851
        });

      expect(res.statusCode).toBe(CREATED);
      expect(res.body.order).toHaveProperty('id');
      expect(res.body.order.status).toBe('pending');
      orderId = res.body.order.id;
    });

    it('should reject order with missing coordinates', async () => {
      const res = await request(app)
        .post('/endusers/orders')
        .set('Authorization', `Bearer ${enduserToken}`)
        .send({
          originLatitude: 40.7128,
          originLongitude: -74.0060
        });

      expect(res.statusCode).toBe(BAD_REQUEST);
    });
  });

  describe('GET /endusers/orders/:orderId', () => {
    it('should get order details', async () => {
      const res = await request(app)
        .get(`/endusers/orders/${orderId}`)
        .set('Authorization', `Bearer ${enduserToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order).toHaveProperty('status');
      expect(res.body.order).toHaveProperty('origin');
      expect(res.body.order).toHaveProperty('destination');
    });
  });

  describe('DELETE /endusers/orders/:orderId', () => {
    it('should withdraw a pending order', async () => {
      const orderRes = await request(app)
        .post('/endusers/orders')
        .set('Authorization', `Bearer ${enduserToken}`)
        .send({
          originLatitude: 40.7128,
          originLongitude: -74.0060,
          destinationLatitude: 40.7589,
          destinationLongitude: -73.9851
        });

      const withdrawRes = await request(app)
        .delete(`/endusers/orders/${orderRes.body.order.id}`)
        .set('Authorization', `Bearer ${enduserToken}`);

      expect(withdrawRes.statusCode).toBe(OK);
      expect(withdrawRes.body.order.status).toBe('withdrawn');
    });
  });
});

