const expoPreset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // FlashList measures its parent; the setup gives it a phone-sized viewport in tests.
  setupFiles: [require.resolve('@shopify/flash-list/jestSetup'), '<rootDir>/test/setup.ts'],
  // FlashList ships ES modules; add it to the packages jest-expo already compiles.
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.replace('|react-native|', '|react-native|@shopify/flash-list|'),
  ),
  moduleNameMapper: {
    // jest-expo resolves the "react-native" export (ESM .mjs); Jest needs the CommonJS build.
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
};
