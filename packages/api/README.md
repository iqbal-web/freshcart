# @freshcart/api

The data layer shared by mobile and admin: Supabase client factory, query keys and typed query functions.

- Query keys come only from `qk` in this package.
- Functions throw `AppError`; the UI never sees raw Supabase errors.

```ts
import { qk, api } from '@freshcart/api';
useQuery({ queryKey: qk.products(filters), queryFn: () => api.products.list(filters) });
```
