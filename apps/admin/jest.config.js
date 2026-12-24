import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'jsdom',
  // Every source file counts toward coverage (FC-50), tested or not.
  collectCoverageFrom: [
    '{app,features,lib}/**/*.{ts,tsx}',
    '!**/*.test.{ts,tsx}',
    '!**/testing/**',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '/e2e/'],
};

/**
 * TanStack Table v9 ships ES modules only (FC-36). next/jest skips everything in node_modules
 * and only lets a config add patterns, not remove one, so its list is replaced here with one
 * that lets these packages through to the SWC transform.
 */
const ESM_ONLY = ['@tanstack/react-table', '@tanstack/table-core'];

export default async function jestConfig() {
  const resolved = await createJestConfig(config)();
  return {
    ...resolved,
    transformIgnorePatterns: [
      `/node_modules/(?!\\.pnpm)(?!(${ESM_ONLY.join('|')})/)`,
      `/node_modules/\\.pnpm/(?!(${ESM_ONLY.map((name) => name.replace('/', '\\+')).join('|')})@)`,
      '^.+\\.module\\.(css|sass|scss)$',
    ],
  };
}
