// @ts-check
import base from '@freshcart/config/eslint';
import nextVitals from 'eslint-config-next/core-web-vitals';
import jsxA11y from 'eslint-plugin-jsx-a11y';

// Next's rules (react, jsx-a11y plugin, @next/next) first; then the full jsx-a11y strict set
// (Next enables only a few); our base last so its parser and stricter TypeScript rules win.
const config = [
  ...nextVitals,
  { files: ['**/*.tsx'], rules: jsxA11y.flatConfigs.strict.rules },
  ...base,
  { ignores: ['.next/**', 'next-env.d.ts'] },
];

export default config;
