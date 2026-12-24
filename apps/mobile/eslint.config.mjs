// @ts-check
import native from '@freshcart/config/eslint-native';

export default [
  ...native,
  { ignores: ['.expo/**', 'expo-env.d.ts', 'android/**', 'ios/**'] },
  {
    // The package's own entry bundles every icon (2.3 MB, FC-42): icons come from lib/icons.ts.
    ignores: ['lib/icons.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'lucide-react-native',
              message:
                "Import icons from '@/lib/icons' (add new ones there) to keep the bundle small.",
            },
          ],
        },
      ],
    },
  },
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
