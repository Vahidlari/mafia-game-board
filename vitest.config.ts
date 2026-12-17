import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/helpers/lint-fixtures/**', 'tests/e2e/**', 'tests/shots/**', 'node_modules/**'],
    pool: 'forks',
    maxWorkers: 2,
    reporters: ['default', 'junit'],
    outputFile: { junit: 'reports/vitest.xml' },
    testTimeout: 20_000,
  },
});
