// @ts-check
import native from '@freshcart/config/eslint-native';

export default [
  ...native,
  { ignores: ['.expo/**', 'expo-env.d.ts', 'android/**', 'ios/**'] },
  {
    // Expo / Metro / Babel / Tailwind configs are CommonJS.
    files: ['*.config.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { module: 'writable', require: 'readonly', __dirname: 'readonly' },
    },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
];
