/**
 * Two projects: pure logic (tokens, contrast, format, preset) runs in Node; React Native
 * components (*.test.tsx) run under jest-expo.
 * @type {import('jest').Config}
 */
const config = {
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}', '!src/index.ts'],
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
