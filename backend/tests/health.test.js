const request = require('supertest');
const app = require('../src/app');

describe('GET /api/health', () => {
  const originalCorsOrigin = process.env.CORS_ORIGIN;

  afterEach(() => {
    if (originalCorsOrigin === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = originalCorsOrigin;
    }
  });

  it('returns 200 and { status: "ok" }', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('allows only configured origins in CORS_ORIGIN', async () => {
    process.env.CORS_ORIGIN = 'http://localhost:5173, https://app.example.com/';

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://app.example.com');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://app.example.com');

    const blocked = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not whitelist all origins when CORS_ORIGIN is unset', async () => {
    delete process.env.CORS_ORIGIN;

    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://any.example.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
