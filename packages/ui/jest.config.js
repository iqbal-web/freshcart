/**
 * Two projects: pure logic (tokens, contrast, format, preset) runs in Node; React Native
 * components (*.test.tsx) run under jest-expo.
 * @type {import('jest').Config}
 */
const config = {
  // The first test in a file also loads the component; with coverage and every package's tests
  // running at once, as in CI, that can pass 5 s (FC-50).
  testTimeout: 15000,
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.stories.tsx',
    '!src/index.ts',
  ],
  projects: [
    {
      displayName: 'logic',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/src/**/*.test.ts'],
    },
    {
      displayName: 'components',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/src/**/*.test.tsx'],
    },
  ],
};

export default config;
