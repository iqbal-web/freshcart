# @freshcart/ui

Design tokens and the shared component library used by the mobile app (NativeWind) and the admin.

- Tokens: `src/tokens.ts` (FC-06), the source of truth from `docs/05-design-guidelines.md`.
- Components: Button, IconButton, Chip, Badge, PriceTag, QuantityStepper, ProductCard, ListRow, Toast, Skeleton, EmptyState (FC-07), each with a story and a test.
- Platform differences (`Platform.select`) live only here, never in feature code.

```ts
import { Button } from '@freshcart/ui';
```
