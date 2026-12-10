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

      const secondRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, event_code: `${TEST_CODE_PREFIX}002` });

      expect(secondRes.status).toBe(201);
      expect(secondRes.body.event.id).toBeDefined();
      expect(secondRes.body.event.id).not.toBe(res.body.event.id);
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

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await pool.query(
        `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
         VALUES ($1, 'Past Rock Night', 'Old Arena', 'concert', $2, 40.00, 10)`,
        [`${TEST_CODE_PREFIX}S_PAST`, futureIso(-3)]
      );

      const seeds = [
        {
          event_code: `${TEST_CODE_PREFIX}S_ROCK`,
          name: 'Midnight Rock Concert',
          venue: 'Grand Arena',
          category: 'concert',
          event_date: futureIso(5),
          ticket_price: 50,
          seats_available: 80,
        },
        {
          event_code: `${TEST_CODE_PREFIX}S_JAZZ`,
          name: 'Evening Jazz Gala',
          venue: 'Blue Note Hall',
          category: 'concert',
          event_date: futureIso(12),
          ticket_price: 120,
          seats_available: 40,
        },
        {
          event_code: `${TEST_CODE_PREFIX}S_CONF`,
          name: 'Node & Postgres Summit',
          venue: 'Grand Convention Hub',
          category: 'conference',
          event_date: futureIso(20),
          ticket_price: 200,
          seats_available: 150,
        },
        {
          event_code: `${TEST_CODE_PREFIX}S_SPORT`,
          name: 'City Derby Finals',
          venue: 'Metro Stadium',
          category: 'sports',
          event_date: futureIso(30),
          ticket_price: 25,
          seats_available: 500,
        },
      ];

      for (const event of seeds) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(event);
      }
    });

    it('returns 401 without a valid JWT', async () => {
      const res = await request(app).get('/api/events/search?name=rock');
      expect(res.status).toBe(401);
    });

    it('filters by name case-insensitively and excludes past events', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ name: 'rock' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.event_code)).toEqual([`${TEST_CODE_PREFIX}S_ROCK`]);
    });

    it('filters by venue case-insensitively', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ venue: 'grand' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}S_ROCK`,
        `${TEST_CODE_PREFIX}S_CONF`,
      ]);
    });

    it('filters by category case-insensitively', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ category: 'CONCERT' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}S_ROCK`,
        `${TEST_CODE_PREFIX}S_JAZZ`,
      ]);
    });

    it('filters by date range (start_date and end_date)', async () => {
      const res = await request(app)
        .get('/api/events/search')
        .query({ start_date: futureIso(10), end_date: futureIso(25) })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}S_JAZZ`,
        `${TEST_CODE_PREFIX}S_CONF`,
      ]);
    });

    it('filters by price range and combines multiple criteria', async () => {
      const priceOnly = await request(app)
        .get('/api/events/search')
        .query({ min_price: 40, max_price: 130 })
        .set('Authorization', `Bearer ${userToken}`);

      expect(priceOnly.status).toBe(200);
      expect(priceOnly.body.events.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}S_ROCK`,
        `${TEST_CODE_PREFIX}S_JAZZ`,
      ]);

      const combined = await request(app)
        .get('/api/events/search')
        .query({ category: 'concert', max_price: 80 })
        .set('Authorization', `Bearer ${userToken}`);

      expect(combined.status).toBe(200);
      expect(combined.body.events.map((e) => e.event_code)).toEqual([
        `${TEST_CODE_PREFIX}S_ROCK`,
      ]);
    });

    it.each([
      ['invalid start_date', { start_date: 'not-a-date' }],
      ['invalid end_date', { end_date: 'not-a-date' }],
      ['start_date after end_date', { start_date: futureIso(20), end_date: futureIso(5) }],
      ['negative min_price', { min_price: '-10' }],
      ['invalid max_price', { max_price: 'abc' }],
      ['min_price greater than max_price', { min_price: '100', max_price: '50' }],
    ])('returns 400 for %s', async (_label, query) => {
      const res = await request(app)
        .get('/api/events/search')
        .query(query)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('PUT /api/events/:id', () => {
    let targetEvent;
    let otherEvent;

    beforeEach(async () => {
      const res1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: `${TEST_CODE_PREFIX}UPD1`,
          name: 'Original Name',
          venue: 'Original Venue',
          category: 'concert',
          event_date: futureIso(10),
          ticket_price: 50,
          seats_available: 100,
        });
      targetEvent = res1.body.event;

      const res2 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: `${TEST_CODE_PREFIX}UPD2`,
          name: 'Other Event',
          venue: 'Other Venue',
          category: 'sports',
          event_date: futureIso(12),
          ticket_price: 30,
          seats_available: 60,
        });
      otherEvent = res2.body.event;
    });

    it('returns 401 without JWT and 403 for non-admin user', async () => {
      const noAuth = await request(app)
        .put(`/api/events/${targetEvent.id}`)
        .send({ name: 'Updated' });
      const nonAdmin = await request(app)
        .put(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });

      expect(noAuth.status).toBe(401);
      expect(nonAdmin.status).toBe(403);
    });

    it('returns 400 for invalid UUID and 404 when event does not exist', async () => {
      const badId = await request(app)
        .put('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated' });
      const missing = await request(app)
        .put('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated' });

      expect(badId.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    it('updates event details as admin (including keeping its own event_code)', async () => {
      const newDate = futureIso(15);
      const res = await request(app)
        .put(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: targetEvent.event_code,
          name: 'Updated Name',
          ticket_price: 79.5,
          event_date: newDate,
        });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({
        id: targetEvent.id,
        event_code: targetEvent.event_code,
        name: 'Updated Name',
        venue: 'Original Venue',
        ticket_price: 79.5,
        seats_available: 100,
      });
      expect(new Date(res.body.event.event_date).toISOString()).toBe(newDate);
    });

    it('rejects updating event_code to one used by another event with 409', async () => {
      const res = await request(app)
        .put(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ event_code: otherEvent.event_code });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it.each([
      ['empty payload', {}],
      ['blank name', { name: '   ' }],
      ['negative ticket_price', { ticket_price: -1 }],
      ['fractional seats_available', { seats_available: 3.5 }],
      ['invalid event_date', { event_date: 'bad-date' }],
    ])('returns 400 for %s', async (_label, payload) => {
      const res = await request(app)
        .put(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('DELETE /api/events/:id', () => {
    let targetEvent;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          event_code: `${TEST_CODE_PREFIX}DEL1`,
          name: 'Deletable Event',
          venue: 'Main Hall',
          category: 'theatre',
          event_date: futureIso(8),
          ticket_price: 45,
          seats_available: 30,
        });
      targetEvent = res.body.event;
    });

    it('returns 401 without JWT and 403 for non-admin user', async () => {
      const noAuth = await request(app).delete(`/api/events/${targetEvent.id}`);
      const nonAdmin = await request(app)
        .delete(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(noAuth.status).toBe(401);
      expect(nonAdmin.status).toBe(403);
    });

    it('returns 400 for invalid UUID and 404 when event does not exist', async () => {
      const badId = await request(app)
        .delete('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${adminToken}`);
      const missing = await request(app)
        .delete('/api/events/00000000-0000-4000-8000-000000000000')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(badId.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    it('deletes the event as admin and removes it from upcoming events', async () => {
      const delRes = await request(app)
        .delete(`/api/events/${targetEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);
      expect(delRes.body.id).toBe(targetEvent.id);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(listRes.body.events.find((e) => e.id === targetEvent.id)).toBeUndefined();
    });
  });
});
