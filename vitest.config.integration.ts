import { defineConfig } from 'vitest/config';

// `npm run test:integration` (leçon 7.3, types 3 et 4) : les adapters contre une vraie base, et les parcours
// de bout en bout. SQLite en mémoire par défaut ; TEST_DB=mariadb pour la MariaDB de docker compose.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/integration/**/*.spec.ts', '**/*.e2e-spec.ts'],
    setupFiles: ['./test/setup-env.ts'],
  },
});
