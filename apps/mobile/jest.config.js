/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    // jest-expo resolves the "react-native" export (ESM .mjs); Jest needs the CommonJS build.
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
};
