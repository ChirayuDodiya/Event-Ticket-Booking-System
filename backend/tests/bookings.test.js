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

      // Snapshot invariant: later price edits must not alter existing booking total_price
      await request(app)
        .put(`/api/events/${upcomingEvent.id}`)
        .set('Authorization', `Bearer ${adminAuth.token}`)
        .send({ ticket_price: 99.99 });

      const myRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAuth.token}`);
      expect(myRes.body.bookings[0].total_price).toBe(59.97);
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

    it('allows booking exact remaining seats to 0 and rejects subsequent booking on sold-out event', async () => {
      const fullBook = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 10 });
      expect(fullBook.status).toBe(201);

      const soldOutBook = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${otherUserAuth.token}`)
        .send({ tickets: 1 });
      expect(soldOutBook.status).toBe(400);
      expect(soldOutBook.body.error).toMatch(/seat/i);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(0);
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

  describe('GET /api/bookings/me', () => {
    it('returns 401 when unauthenticated', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns only the logged-in user bookings with event details ordered newest first', async () => {
      const firstBook = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 2 });
      const secondBook = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 1 });
      await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${otherUserAuth.token}`)
        .send({ tickets: 4 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAuth.token}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      expect(res.body.bookings.map((b) => b.id)).toEqual([
        secondBook.body.booking.id,
        firstBook.body.booking.id,
      ]);
      expect(res.body.bookings[0]).toMatchObject({
        user_id: userAuth.user.id,
        event_id: upcomingEvent.id,
        tickets: 1,
        total_price: 19.99,
        status: 'confirmed',
        event_code: upcomingEvent.event_code,
        event_name: upcomingEvent.name,
        venue: upcomingEvent.venue,
        category: upcomingEvent.category,
      });
      expect(res.body.bookings[0].event_date).toBeDefined();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let userBooking;

    beforeEach(async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${userAuth.token}`)
        .send({ tickets: 3 });
      userBooking = res.body.booking;
    });

    it('returns 401 when unauthenticated', async () => {
      const res = await request(app).post(`/api/bookings/${userBooking.id}/cancel`);
      expect(res.status).toBe(401);
    });

    it('returns 400 for invalid booking UUID and 404 when booking does not exist', async () => {
      const badId = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${userAuth.token}`);
      const missing = await request(app)
        .post('/api/bookings/00000000-0000-4000-8000-000000000000/cancel')
        .set('Authorization', `Bearer ${userAuth.token}`);

      expect(badId.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    it('forbids another user (including admin) from cancelling someone else booking with 403', async () => {
      const otherRes = await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserAuth.token}`);
      const adminRes = await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${adminAuth.token}`);

      expect(otherRes.status).toBe(403);
      expect(adminRes.status).toBe(403);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(7);
    });

    it('cancels booking, marks status cancelled, and restores seats_available', async () => {
      const res = await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userAuth.token}`);

      expect(res.status).toBe(200);
      expect(res.body.booking).toMatchObject({
        id: userBooking.id,
        status: 'cancelled',
        tickets: 3,
        total_price: 59.97,
      });

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(10);
    });

    it('rejects cancelling an already cancelled booking without adding seats twice', async () => {
      await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userAuth.token}`);

      const secondCancel = await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userAuth.token}`);

      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(10);
    });

    it('rejects cancelling after the event has already started without restoring seats', async () => {
      await pool.query('UPDATE events SET event_date = $1 WHERE id = $2', [
        futureIso(-1),
        upcomingEvent.id,
      ]);

      const res = await request(app)
        .post(`/api/bookings/${userBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userAuth.token}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started/i);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(7);
    });

    it('prevents double-restoring seats under concurrent cancel requests', async () => {
      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/bookings/${userBooking.id}/cancel`)
          .set('Authorization', `Bearer ${userAuth.token}`),
        request(app)
          .post(`/api/bookings/${userBooking.id}/cancel`)
          .set('Authorization', `Bearer ${userAuth.token}`),
      ]);

      expect([resA.status, resB.status].sort()).toEqual([200, 400]);

      const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [
        upcomingEvent.id,
      ]);
      expect(rows[0].seats_available).toBe(10);
    });
  });
});
