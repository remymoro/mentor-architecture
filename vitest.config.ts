import { configDefaults, defineConfig } from 'vitest/config';

// `npm test` (leçon 7.3, types 1 et 2) : le métier, les cas d'usage et l'API avec des adapters en mémoire.
// Rapide, sans base ni Docker. Les types 3 et 4 sont dans `npm run test:integration`.
export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    exclude: [...configDefaults.exclude, 'test/integration/**'],
  },
});
