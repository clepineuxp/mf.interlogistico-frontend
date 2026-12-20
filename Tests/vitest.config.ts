import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      thresholds: { statements: 91, branches: 91, functions: 91, lines: 91 },
    },
  },
});
