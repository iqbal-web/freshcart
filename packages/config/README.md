# @freshcart/config

Shared tooling config for every workspace in the monorepo.

| Export | What it is |
| --- | --- |
| `@freshcart/config/tsconfig.base.json` | Strict TypeScript base (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) |
| `@freshcart/config/eslint` | ESLint flat config: typescript-eslint strict, react-hooks, import order, `no-console` |
| `@freshcart/config/prettier` | Prettier: 100 columns, single quotes, trailing commas, semicolons |

The Tailwind preset joins this package in FC-06.

## Example

```jsonc
// packages/foo/tsconfig.json
{ "extends": "@freshcart/config/tsconfig.base.json", "include": ["src"] }
```

```js
// eslint.config.js
import base from '@freshcart/config/eslint';
export default base;
```
