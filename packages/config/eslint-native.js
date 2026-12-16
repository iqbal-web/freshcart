// @ts-check
/**
 * ESLint flat config for React Native code (apps/mobile, packages/ui): the shared base plus
 * react-native-a11y on components and testing-library on tests.
 */
import reactNativeA11y from 'eslint-plugin-react-native-a11y';
import testingLibrary from 'eslint-plugin-testing-library';

import base from './eslint.config.js';

export default [
  ...base,
  {
    files: ['**/*.tsx'],
    plugins: { 'react-native-a11y': reactNativeA11y },
    rules: {
      ...reactNativeA11y.configs.all.rules,
      // Hints are optional extra verbosity (Apple HIG, Material); require labels, not hints.
      'react-native-a11y/has-accessibility-hint': 'off',
    },
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx'],
    ...testingLibrary.configs['flat/react'],
    rules: {
      ...testingLibrary.configs['flat/react'].rules,
      // RNTL 14 made render and fireEvent async; awaiting them is required, not redundant.
      'testing-library/no-await-sync-events': 'off',
    },
  },
];
