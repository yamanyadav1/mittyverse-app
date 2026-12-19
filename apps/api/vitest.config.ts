import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: { NODE_ENV: 'test' },
    testTimeout: process.env.MONGO_TEST_DB === '1' ? 30000 : 5000,
    hookTimeout: 30000,
  },
});
