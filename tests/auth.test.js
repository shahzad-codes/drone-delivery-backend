const request = require('supertest');
const app = require('../src/app');
const { OK, BAD_REQUEST } = require('http-status-codes');

describe('Authentication', () => {
  describe('POST /auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          name: 'testuser',
          type: 'enduser'
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.type).toBe('enduser');
    });

    it('should reject login without name', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          type: 'enduser'
        });

      expect(res.statusCode).toBe(BAD_REQUEST);
    });

    it('should reject login with invalid type', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          name: 'testuser',
          type: 'invalid'
        });

      expect(res.statusCode).toBe(BAD_REQUEST);
    });

    it('should create drone user and drone record', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          name: 'drone1',
          type: 'drone'
        });

      expect(res.statusCode).toBe(OK);
      expect(res.body.user.type).toBe('drone');
    });
  });
});

