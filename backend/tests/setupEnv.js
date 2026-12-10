const DEFAULT_TEST_DB_URL =
  'postgresql://postgres:postgres@localhost:5433/ticket_booking_test';

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || DEFAULT_TEST_DB_URL;
process.env.JWT_SECRET = process.env.TEST_JWT_SECRET || 'test-jwt-secret';

if (process.env.DATABASE_URL.includes('neon.tech')) {
  throw new Error('Refusing to run test suite against NeonDB production URL');
}
