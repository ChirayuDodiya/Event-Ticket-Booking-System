const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const TEST_DOMAIN = '@bookings-test.example.com';
const TEST_CODE_PREFIX = 'BK-TEST-';

async function cleanupTestData() {
  await pool.query('DELETE FROM events WHERE event_code LIKE $1', [`${TEST_CODE_PREFIX}%`]);
  await pool.query('DELETE FROM users WHERE LOWER(email) LIKE $1', [`%${TEST_DOMAIN}`]);
}

async function createUserAndLogin({ name, email, password, role = 'user' }) {
  const regRes = await request(app).post('/api/auth/register').send({ name, email, password });
  if (role === 'admin') {
    await pool.query('UPDATE users SET role = $1 WHERE id = $2', ['admin', regRes.body.user.id]);
    const loginRes = await request(app).post('/api/auth/login').send({ email, password });
    return { token: loginRes.body.token, user: loginRes.body.user };
  }
  return { token: regRes.body.token, user: regRes.body.user };
}

function futureIso(daysAhead) {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings & Seat Inventory API (Protected)', () => {
  let adminAuth;
  let userAuth;
  let otherUserAuth;
  let upcomingEvent;
  let pastEvent;

  beforeEach(async () => {
    await cleanupTestData();
    adminAuth = await createUserAndLogin({
      name: 'Admin',
      email: `admin${TEST_DOMAIN}`,
      password: 'password123',
      role: 'admin',
    });
    userAuth = await createUserAndLogin({
      name: 'Alice',
      email: `alice${TEST_DOMAIN}`,
      password: 'password123',
      role: 'user',
    });
    otherUserAuth = await createUserAndLogin({
      name: 'Bob',
      email: `bob${TEST_DOMAIN}`,
      password: 'password123',
      role: 'user',
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminAuth.token}`)
      .send({
        event_code: `${TEST_CODE_PREFIX}001`,
        name: 'TDD Symphony',
        venue: 'Grand Hall',
        category: 'concert',
        event_date: futureIso(7),
        ticket_price: 19.99,
        seats_available: 10,
      });
    upcomingEvent = res.body.event;

    const pastInsert = await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
       VALUES ($1, 'Past Gala', 'Old Theatre', 'theatre', $2, 30.00, 15)
       RETURNING *`,
      [`${TEST_CODE_PREFIX}PAST`, futureIso(-2)]
    );
    pastEvent = pastInsert.rows[0];
  });

  afterAll(async () => {
    await cleanupTestData();
    await pool.end();
  });

  describe('POST /api/events/:id/book', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .send({ tickets: 2 });

      expect(res.status).toBe(401);
    });

    it('returns 400 for invalid event UUID and 404 when event does not exist', async () => {
      const badId = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 1 });
      const missing = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/book')
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 1 });

      expect(badId.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    it('books tickets, records total_price at booking time, and decrements seats_available', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        user_id: userAuth.user.id,
        event_id: upcomingEvent.id,
        tickets: 3,
        total_price: 59.97,
        status: 'confirmed',
      });
      expect(res.body.booking.id).toBeDefined();
      expect(res.body.booking.booked_at).toBeDefined();

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(7);
    });

    it.each([
      ['missing tickets', {}],
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -2 }],
      ['fractional tickets', { tickets: 1.5 }],
      ['string tickets', { tickets: '2' }],
    ])('rejects %s with 400 without changing seats_available', async (_label, payload) => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(10);
    });

    it('rejects booking more tickets than seats_available without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seat/i);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(10);
    });

    it('rejects booking a past event without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past/i);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        pastEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(15);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      await pool.query('UPDATE events SET seats_available = 4 WHERE id = $1', [upcomingEvent.id]);

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${userAuth.token}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${otherUserAuth.token}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 400]);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('returns 401 without JWT and 403 for non-admin user', async () => {
      const noAuth = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .send({ seats: 50 });
      const nonAdmin = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ seats: 50 });

      expect(noAuth.status).toBe(401);
      expect(nonAdmin.status).toBe(403);
    });

    it('returns 400 for invalid UUID and 404 when event does not exist', async () => {
      const badId = await request(app)
        .post('/api/events/not-a-uuid/add-seats')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ seats: 25 });
      const missing = await request(app)
        .post('/api/events/00000000-0000-4000-8000-000000000000/add-seats')
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ seats: 25 });

      expect(badId.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    it('adds seats as admin and returns the updated event', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: upcomingEvent.id,
        seats_available: 60,
      });
    });

    it.each([
      ['missing seats', {}],
      ['zero seats', { seats: 0 }],
      ['negative seats', { seats: -10 }],
      ['fractional seats', { seats: 5.5 }],
      ['string seats', { seats: '10' }],
    ])('returns 400 for %s', async (_label, payload) => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/add-seats`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });
});
