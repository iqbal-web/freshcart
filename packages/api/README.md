# @freshcart/api

The data layer shared by mobile and admin: Supabase client factory, query keys and typed query functions.

- Query keys come only from `qk` in this package.
- Functions throw `AppError`; the UI never sees raw Supabase errors.

```ts
import { qk, api } from '@freshcart/api';
useQuery({ queryKey: qk.products(filters), queryFn: () => api.products.list(filters) });
```

## What is here now (FC-10)

- `src/keys.ts`: `qk`, the only source of query keys.
- `src/mappers.ts`: for each query, a `*_SELECT` string and a `map*` function. The mapper renames the snake_case row to the camelCase schema in `@freshcart/types` and parses it with zod. Queries must use the matching select string, so the two cannot drift apart.

The client factory, `api.*` query functions and `AppError` arrive with the first features that use them (FC-13 onward).
