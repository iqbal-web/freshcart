const path = require('node:path');

const expoPreset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Every source file counts toward coverage (FC-50), tested or not.
  collectCoverageFrom: [
    '{app,features,lib}/**/*.{ts,tsx}',
    '!**/*.test.{ts,tsx}',
    '!**/__mocks__/**',
  ],
  // Whole screens (checkout, addresses) can take over 5 s when every package's tests run at once
  // with coverage, as in CI (FC-50).
  testTimeout: 15000,
  // FlashList measures its parent; the setup gives it a phone-sized viewport in tests.
  setupFiles: [require.resolve('@shopify/flash-list/jestSetup'), '<rootDir>/test/setup.ts'],
  // FlashList ships ES modules; add it to the packages jest-expo already compiles.
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.replace('|react-native|', '|react-native|@shopify/flash-list|'),
  ),
  moduleNameMapper: {
    // jest-expo resolves the "react-native" export (ESM .mjs); Jest needs the CommonJS build.
    '^lucide-react-native$': require.resolve('lucide-react-native'),
    // Icons are imported one file each (lib/icons.ts, FC-42): the same CommonJS build.
    '^lucide-react-native/icons/(.*)$': `${path.dirname(require.resolve('lucide-react-native'))}/icons/$1.js`,
  },
};
