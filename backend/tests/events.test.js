const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const TEST_DOMAIN = '@events-test.example.com';
const TEST_CODE_PREFIX = 'EVT-TEST-';

async function cleanupTestData() {
  await pool.query('DELETE FROM events WHERE event_code LIKE $1', [`${TEST_CODE_PREFIX}%`]);
  await pool.query('DELETE FROM users WHERE LOWER(email) LIKE $1', [`%${TEST_DOMAIN}`]);
}

async function createUserAndLogin({ name, email, password, role = 'user' }) {
  const regRes = await request(app).post('/api/auth/register').send({ name, email, password });
  if (role === 'admin') {
    await pool.query('UPDATE users SET role = $1 WHERE id = $2', ['admin', regRes.body.user.id]);
    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    return loginRes.body.token;
  }
  return regRes.body.token;
}

function futureIso(daysAhead) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (Protected)', () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    await cleanupTestData();
    adminToken = await createUserAndLogin({
      name: 'Admin User',
      email: `admin${TEST_DOMAIN}`,
      password: 'password123',
      role: 'admin',
    });
    userToken = await createUserAndLogin({
      name: 'Regular User',
      email: `user${TEST_DOMAIN}`,
      password: 'password123',
      role: 'user',
    });
  });

  afterAll(async () => {
    await cleanupTestData();
    await pool.end();
  });

  describe('POST /api/events', () => {
    const validPayload = () => ({
      event_code: `${TEST_CODE_PREFIX}001`,
      name: 'Incubyte Live Concert',
      venue: 'City Arena',
      category: 'concert',
      event_date: futureIso(10),
      ticket_price: 49.5,
      seats_available: 100,
    });

    it('returns 401 when no token is provided', async () => {
      const res = await request(app).post('/api/events').send(validPayload());

      expect(res.status).toBe(401);
      expect(res.body.error).toEqual(expect.any(String));
    });

    it('returns 403 when authenticated as a non-admin user', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validPayload());

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/admin/i);
    });

    it('creates an event as admin and returns 201', async () => {
      const payload = validPayload();
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        event_code: payload.event_code,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        ticket_price: 49.5,
        seats_available: 100,
      });
      expect(res.body.event.id).toBeDefined();
      expect(new Date(res.body.event.event_date).toISOString()).toBe(payload.event_date);
    });

    it('rejects duplicate event_code with 409', async () => {
      const payload = validPayload();
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Duplicate Event' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it.each([
      ['missing event_code', { name: 'A', venue: 'V', category: 'concert', event_date: futureIso(5), ticket_price: 10, seats_available: 10 }],
      ['missing name', { event_code: `${TEST_CODE_PREFIX}BAD1`, venue: 'V', category: 'concert', event_date: futureIso(5), ticket_price: 10, seats_available: 10 }],
      ['missing venue', { event_code: `${TEST_CODE_PREFIX}BAD2`, name: 'A', category: 'concert', event_date: futureIso(5), ticket_price: 10, seats_available: 10 }],
      ['missing category', { event_code: `${TEST_CODE_PREFIX}BAD3`, name: 'A', venue: 'V', event_date: futureIso(5), ticket_price: 10, seats_available: 10 }],
      ['invalid event_date', { event_code: `${TEST_CODE_PREFIX}BAD4`, name: 'A', venue: 'V', category: 'concert', event_date: 'not-a-date', ticket_price: 10, seats_available: 10 }],
      ['negative ticket_price', { event_code: `${TEST_CODE_PREFIX}BAD5`, name: 'A', venue: 'V', category: 'concert', event_date: futureIso(5), ticket_price: -5, seats_available: 10 }],
      ['negative seats_available', { event_code: `${TEST_CODE_PREFIX}BAD6`, name: 'A', venue: 'V', category: 'concert', event_date: futureIso(5), ticket_price: 10, seats_available: -1 }],
      ['fractional seats_available', { event_code: `${TEST_CODE_PREFIX}BAD7`, name: 'A', venue: 'V', category: 'concert', event_date: futureIso(5), ticket_price: 10, seats_available: 2.5 }],
    ])('returns 400 for %s', async (_label, payload) => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('GET /api/events', () => {
    it('returns 401 without a valid JWT', async () => {
      const noHeader = await request(app).get('/api/events');
      const badToken = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(noHeader.status).toBe(401);
      expect(badToken.status).toBe(401);
    });

    it('lists only upcoming events ordered by event_date ascending', async () => {
      await pool.query(
        `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
         VALUES ($1, 'Past Show', 'Old Hall', 'theatre', $2, 20.00, 10)`,
        [`${TEST_CODE_PREFIX}PAST`, futureIso(-2)]
      );

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: `${TEST_CODE_PREFIX}LATER`,
          name: 'Later Conference',
          venue: 'Tech Hub',
          category: 'conference',
          event_date: futureIso(15),
          ticket_price: 120,
          seats_available: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: `${TEST_CODE_PREFIX}SOONER`,
          name: 'Sooner Match',
          venue: 'Main Stadium',
          category: 'sports',
          event_date: futureIso(3),
          ticket_price: 35,
          seats_available: 200,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const testEvents = res.body.events.filter((e) => e.event_code.startsWith(TEST_CODE_PREFIX));
      expect(testEvents.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}SOONER`,
        `${TEST_CODE_PREFIX}LATER`,
      ]);
      expect(testEvents[0].ticket_price).toBe(35);
    });
  });
});
