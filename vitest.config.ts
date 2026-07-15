import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      thresholds: { statements: 85, branches: 80, functions: 85, lines: 85 },
      include: [
        'src/domain/**/*.ts',
        'src/application/comments.ts',
        'src/application/renderers/**/*.ts',
        'src/shared/security/**/*.ts',
        'src/shared/http/**/*.ts',
        'src/shared/utils/**/*.ts',
      ],
      exclude: ['src/main.ts', 'src/worker.ts', 'src/**/*.module.ts'],
    },
    projects: [
      { test: { name: 'unit', include: ['test/unit/**/*.spec.ts'] } },
      {
        test: {
          name: 'integration',
          include: ['test/integration/**/*.spec.ts'],
          testTimeout: 120_000,
          hookTimeout: 120_000,
        },
      },
      {
        test: {
          name: 'e2e',
          include: ['test/e2e/**/*.spec.ts'],
          testTimeout: 180_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
});
