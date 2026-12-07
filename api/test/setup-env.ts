import { config } from 'dotenv';
import { join } from 'path';

config({ path: join(__dirname, '..', '.env') });

const testUrl = process.env.TEST_DATABASE_URL;

if (!testUrl) {
  throw new Error('Set TEST_DATABASE_URL in api/.env (a separate database for tests)');
}
if (testUrl === process.env.DATABASE_URL || !/test/i.test(testUrl)) {
  throw new Error(
    'TEST_DATABASE_URL must be a different database, and its name must contain "test". Refusing to run, because e2e tests delete data.',
  );
}

process.env.DATABASE_URL = testUrl;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';