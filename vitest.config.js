import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['./tests/setup.js'],
    pool: 'forks',
    testTimeout: 30000,
    hookTimeout: 30000,
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: [
        'services/**/*.js',
        'utils/**/*.js',
        'repositories/**/*.js',
        'constants/**/*.js',
      ],
      exclude: [
        'src/scripts/**',
        'src/migrations/**',
        'src/transforms/**',
        'node_modules/**',
        'tests/**',
        'db/**',
        'config/**',
        'routes/**',
        'services/github.service.js',
      ],
      thresholds: {
        global: {
          branches: 70,
          functions: 70,
          lines: 70,
          statements: 70,
        },
      },
    },
  },
});
