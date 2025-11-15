const request = require('supertest');
const app = require('../src/app');
const { OK, CREATED, NOT_FOUND } = require('http-status-codes');

describe('Complete Flow Test - End-to-End Scenario', () => {
  let adminToken;
  let enduserToken;
  let droneToken;
  let orderId;
  let droneId;

  beforeAll(async () => {
    // Login as admin
    const adminRes = await request(app)
      .post('/auth/login')
      .send({ name: 'admin_user', type: 'admin' });
    adminToken = adminRes.body.token;

    // Login as enduser
    const enduserRes = await request(app)
      .post('/auth/login')
      .send({ name: 'test_enduser', type: 'enduser' });
    enduserToken = enduserRes.body.token;

    // Login as drone
    const droneRes = await request(app)
      .post('/auth/login')
      .send({ name: 'test_drone', type: 'drone' });
    droneToken = droneRes.body.token;
  });

  describe('Step 1: Enduser submits an order', () => {
    it('should create a new order', async () => {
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
  });

  describe('Step 2: Drone updates location (heartbeat)', () => {
    it('should update drone location', async () => {
      const res = await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          latitude: 40.7150,
          longitude: -74.0080
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body.drone.location).toHaveProperty('latitude', 40.7150);
      expect(res.body.drone.location).toHaveProperty('longitude', -74.0080);
    });
  });

  describe('Step 3: Drone reserves a job', () => {
    it('should reserve the nearest available job', async () => {
      const res = await request(app)
        .post('/drones/jobs/reserve')
        .set('Authorization', `Bearer ${droneToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order).toHaveProperty('id', orderId);
      expect(res.body.order.status).toBe('assigned');
    });
  });

  describe('Step 4: Drone grabs the order', () => {
    it('should grab the assigned order', async () => {
      const res = await request(app)
        .post(`/drones/orders/${orderId}/grab`)
        .set('Authorization', `Bearer ${droneToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order.status).toBe('in_transit');
    });
  });

  describe('Step 5: Enduser checks order progress', () => {
    it('should get order details with progress', async () => {
      const res = await request(app)
        .get(`/endusers/orders/${orderId}`)
        .set('Authorization', `Bearer ${enduserToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order).toHaveProperty('status', 'in_transit');
      expect(res.body.order).toHaveProperty('currentLocation');
      expect(res.body.order).toHaveProperty('progress');
      expect(res.body.order).toHaveProperty('eta');
    });
  });

  describe('Step 6: Drone updates location during transit', () => {
    it('should update location while in transit', async () => {
      const res = await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          latitude: 40.7500,
          longitude: -73.9800
        });

      expect(res.statusCode).toBe(OK);
    });
  });

  describe('Step 7: Drone marks order as delivered', () => {
    it('should mark order as delivered', async () => {
      const res = await request(app)
        .put(`/drones/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${droneToken}`)
        .send({
          status: 'delivered'
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body.order.status).toBe('delivered');
    });
  });

  describe('Step 8: Enduser checks final order status', () => {
    it('should show order as delivered with 100% progress', async () => {
      const res = await request(app)
        .get(`/endusers/orders/${orderId}`)
        .set('Authorization', `Bearer ${enduserToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order.status).toBe('delivered');
      expect(res.body.order.progress).toBe(100);
      expect(res.body.order.currentLocation.latitude).toBe(40.7589);
      expect(res.body.order.currentLocation.longitude).toBe(-73.9851);
    });
  });

  describe('Step 9: Admin views all orders', () => {
    it('should get bulk orders', async () => {
      const res = await request(app)
        .get('/admin/orders?limit=10&offset=0')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.orders).toBeInstanceOf(Array);
      expect(res.body.orders.length).toBeGreaterThan(0);
    });
  });

  describe('Step 10: Admin views all drones', () => {
    it('should get list of all drones', async () => {
      const res = await request(app)
        .get('/admin/drones')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.drones).toBeInstanceOf(Array);
      expect(res.body.drones.length).toBeGreaterThan(0);
      droneId = res.body.drones[0].id;
    });
  });
});

describe('Broken Drone Handoff Flow', () => {
  let enduserToken2;
  let droneToken2;
  let orderId2;
  let handoffOrderId;

  beforeAll(async () => {
    // Login as second enduser
    const enduserRes = await request(app)
      .post('/auth/login')
      .send({ name: 'enduser2_flow', type: 'enduser' });
    enduserToken2 = enduserRes.body.token;

    // Login as second drone
    const droneRes = await request(app)
      .post('/auth/login')
      .send({ name: 'drone2_flow', type: 'drone' });
    droneToken2 = droneRes.body.token;
  });

  describe('Step 1: Create order and assign to drone', () => {
    it('should create order and assign to drone', async () => {
      // Create order
      const orderRes = await request(app)
        .post('/endusers/orders')
        .set('Authorization', `Bearer ${enduserToken2}`)
        .send({
          originLatitude: 40.7000,
          originLongitude: -74.0000,
          destinationLatitude: 40.8000,
          destinationLongitude: -73.9500
        });

      orderId2 = orderRes.body.order.id;

      // Set drone location
      await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken2}`)
        .send({
          latitude: 40.7050,
          longitude: -74.0050
        });

      // Reserve and grab order
      await request(app)
        .post('/drones/jobs/reserve')
        .set('Authorization', `Bearer ${droneToken2}`);

      await request(app)
        .post(`/drones/orders/${orderId2}/grab`)
        .set('Authorization', `Bearer ${droneToken2}`);

      // Update location to simulate transit
      await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken2}`)
        .send({
          latitude: 40.7500,
          longitude: -73.9800
        });
    });
  });

  describe('Step 2: Drone marks itself as broken', () => {
    it('should create handoff job when drone breaks', async () => {
      const res = await request(app)
        .post('/drones/status/broken')
        .set('Authorization', `Bearer ${droneToken2}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.success).toBe(true);
    });
  });

  describe('Step 3: Verify original order is marked as failed', () => {
    it('should show original order as failed', async () => {
      const res = await request(app)
        .get(`/endusers/orders/${orderId2}`)
        .set('Authorization', `Bearer ${enduserToken2}`);

      expect(res.statusCode).toBe(OK);
      expect(res.body.order.status).toBe('failed');
    });
  });

  describe('Step 4: Another drone picks up handoff job', () => {
    let droneToken3;

    beforeAll(async () => {
      // Login as third drone
      const droneRes = await request(app)
        .post('/auth/login')
        .send({ name: 'drone3_flow', type: 'drone' });
      droneToken3 = droneRes.body.token;

      // Set location near broken drone
      await request(app)
        .post('/drones/location')
        .set('Authorization', `Bearer ${droneToken3}`)
        .send({
          latitude: 40.7520,
          longitude: -73.9820
        });
    });

    it('should reserve and grab handoff job', async () => {
      // Reserve job (should get handoff job)
      const reserveRes = await request(app)
        .post('/drones/jobs/reserve')
        .set('Authorization', `Bearer ${droneToken3}`);

      expect(reserveRes.statusCode).toBe(OK);
      expect(reserveRes.body.order).toHaveProperty('id');
      expect(reserveRes.body.order.isHandoffJob).toBe(true);
      handoffOrderId = reserveRes.body.order.id;

      // Grab the handoff job
      const grabRes = await request(app)
        .post(`/drones/orders/${handoffOrderId}/grab`)
        .set('Authorization', `Bearer ${droneToken3}`);

      expect(grabRes.statusCode).toBe(OK);
      expect(grabRes.body.order.status).toBe('in_transit');
    });
  });

  describe('Step 5: Complete handoff order delivery', () => {
    it('should deliver the handoff order', async () => {
      const res = await request(app)
        .put(`/drones/orders/${handoffOrderId}/status`)
        .set('Authorization', `Bearer ${droneToken3}`)
        .send({
          status: 'delivered'
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body.order.status).toBe('delivered');
    });
  });
});

