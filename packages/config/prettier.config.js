/**
 * Shared Prettier config: 100 columns, single quotes, trailing commas, semicolons.
 * See docs/06-coding-standards.md §9.
 * @type {import('prettier').Config}
 */
const config = {
  printWidth: 100,
  singleQuote: true,
  trailingComma: 'all',
  semi: true,
  arrowParens: 'always',
  endOfLine: 'lf',
};

export default config;
