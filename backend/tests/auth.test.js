const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const pool = require('../src/db/pool');

const TEST_DOMAIN = '@auth-test.example.com';

async function cleanupTestUsers() {
  await pool.query('DELETE FROM users WHERE LOWER(email) LIKE $1', [`%${TEST_DOMAIN}`]);
}

describe('Auth API', () => {
  beforeEach(async () => {
    await cleanupTestUsers();
  });

  afterAll(async () => {
    await cleanupTestUsers();
    await pool.end();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with user and JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Tester',
        email: `Alice${TEST_DOMAIN}`,
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Tester',
        email: `alice${TEST_DOMAIN}`,
        role: 'user',
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.password_hash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.role).toBe('user');
    });

    it('always assigns role "user" even if admin role is sent in body', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: `sneaky${TEST_DOMAIN}`,
        password: 'password123',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate email case-insensitively with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First',
        email: `dup${TEST_DOMAIN}`,
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second',
        email: `DUP${TEST_DOMAIN}`,
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });

    it.each([
      ['missing name', { email: `a${TEST_DOMAIN}`, password: 'password123' }],
      ['blank name', { name: '   ', email: `a${TEST_DOMAIN}`, password: 'password123' }],
      ['invalid email', { name: 'Bob', email: 'not-an-email', password: 'password123' }],
      ['short password', { name: 'Bob', email: `b${TEST_DOMAIN}`, password: '123' }],
      ['missing password', { name: 'Bob', email: `b${TEST_DOMAIN}` }],
    ])('returns 400 for %s', async (_label, payload) => {
      const res = await request(app).post('/api/auth/register').send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: `login${TEST_DOMAIN}`,
        password: 'secret123',
      });
    });

    it('logs in with valid credentials (case-insensitive email) and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: `LOGIN${TEST_DOMAIN}`,
        password: 'secret123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Login User',
        email: `login${TEST_DOMAIN}`,
        role: 'user',
      });
      expect(res.body.user.password_hash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.email).toBe(`login${TEST_DOMAIN}`);
      expect(decoded.role).toBe('user');
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: `login${TEST_DOMAIN}`,
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toEqual(expect.any(String));
    });

    it('returns 401 for unknown email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: `nobody${TEST_DOMAIN}`,
        password: 'secret123',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toEqual(expect.any(String));
    });

    it('returns 400 when email or password is missing', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: '' });

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('seedAdmin', () => {
    it('creates an admin account and promotes an existing user idempotently', async () => {
      const { seedAdmin } = require('../src/db/seedAdmin');

      const created = await seedAdmin({
        name: 'Seed Admin',
        email: `seedadmin${TEST_DOMAIN}`,
        password: 'adminpassword123',
      });
      expect(created).toMatchObject({
        name: 'Seed Admin',
        email: `seedadmin${TEST_DOMAIN}`,
        role: 'admin',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: `seedadmin${TEST_DOMAIN}`,
        password: 'adminpassword123',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe('admin');

      await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: `promote${TEST_DOMAIN}`,
        password: 'userpass123',
      });
      const promoted = await seedAdmin({
        name: 'Promoted Admin',
        email: `promote${TEST_DOMAIN}`,
        password: 'newadminpass123',
      });
      expect(promoted.role).toBe('admin');
    });

    it('rejects missing or invalid admin credentials', async () => {
      const { seedAdmin } = require('../src/db/seedAdmin');
      await expect(seedAdmin({ name: 'Admin', email: '', password: '123' })).rejects.toThrow();
    });
  });
});
