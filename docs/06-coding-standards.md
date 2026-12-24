# 06 · Coding standards

Code should read like it was written by one careful person. When in doubt, choose the simpler, more explicit option.

## 1. TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`.
- No `any`. Use `unknown` and narrow. `@ts-expect-error` only with a reason comment.
- Types come from zod schemas (`z.infer`) or generated DB types. Do not hand-write the same shape twice.
- Prefer `type` for unions and props, `interface` only for extendable public contracts.
- Use discriminated unions for state: `{ status: 'idle' } | { status: 'error'; error: AppError }`.
- Money: `number` of cents, named `...Cents`. Dates: ISO strings across the wire, `Date` only in UI formatting.
- Exhaustive `switch` with `assertNever(x)` in the default branch.

## 2. File and folder conventions

- Feature-first: `features/<feature>/{components,hooks,logic,store.ts,index.ts}`.
- `logic/` holds pure functions (no React, no I/O). This is where unit tests concentrate.
- Routes in `app/` are thin: they compose feature components and read params; no data fetching logic inline.
- Never put tests, stories or helpers in `apps/mobile/app/`: Expo Router turns every `.ts(x)` file there into a route. Test the feature component instead.
- One component per file. File name = export name.
- Barrel `index.ts` only at feature and package level, not in every folder.

| Thing | Convention | Example |
| --- | --- | --- |
| Component | PascalCase | `ProductCard.tsx` |
| Hook | camelCase `use` | `useCartTotals.ts` |
| Pure function file | camelCase | `computeTotals.ts` |
| Test | same name `.test.ts(x)` beside file | `computeTotals.test.ts` |
| Story | `.stories.tsx` beside component | `ProductCard.stories.tsx` |
| Constant | SCREAMING_SNAKE | `FREE_DELIVERY_THRESHOLD_CENTS` |
| Route file | kebab or `[param]` | `order-details.tsx`, `[id].tsx` |
| Boolean | `is/has/can/should` prefix | `isOffline` |

## 3. React and React Native

- Function components only. Props typed with `type Props = {...}`; destructure in the signature.
- Keep components under ~150 lines; extract subcomponents or hooks.
- No business logic in JSX. Derive values above `return`.
- `useMemo`/`useCallback` only where profiling or list item identity needs it (FlashList `renderItem`, context values).
- List items are `React.memo` and keyed by stable ids.
- Side effects in hooks with clear names; no `useEffect` for derived state.
- Styling with NativeWind classes from the shared preset. Inline `style` only for dynamic values (widths, animations).
- Images through `expo-image` with `contentFit`, `placeholder` and `recyclingKey`.
- Platform differences live in `@freshcart/ui`, not in features.

## 4. State management

| Kind | Tool | Example |
| --- | --- | --- |
| Server data | TanStack Query | products, cart lines, orders |
| Client UI / drafts | Zustand (+ MMKV persist) | selected coupon, checkout draft step, recent searches |
| Navigation state | Expo Router params | search filters, product id |
| Form state | React Hook Form | address form |
| Ephemeral | `useState` | open/closed sheet |

- Never mirror server data into Zustand.
- Mutations: optimistic for cart and favourites only; never for checkout.
- Query keys only from `qk` in `packages/api`.
- `staleTime` set per query (see `04-api-contracts.md`); no global infinite stale time.

## 5. Errors and logging

- Throw `AppError` from the API layer; UI never sees raw Supabase errors.
- Every screen has an error boundary (Expo Router `ErrorBoundary` export) with retry.
- User-facing messages come from i18n keys (`t('cart.total')`, typed against `locales/en.json`); add every key to `en.json` and `bn.json` together. Developer details go to Sentry with context (`orderId`, `screen`).
- No `console.log` in committed code (ESLint `no-console` except `warn`/`error`).

## 6. Accessibility in code

- `IconButton` requires `accessibilityLabel` at the type level.
- Use `accessibilityRole` and `accessibilityState` on custom controls.
- Hit slop or size ≥ 44×44.
- Respect `useReducedMotion()` in every animation.

## 7. Internationalisation

- All user-visible strings via `t('key')`. Keys are `feature.screen.element` (`cart.summary.freeDelivery`).
- Interpolate values, never concatenate translated fragments.
- Format money and dates with `Intl` helpers in `packages/ui/src/format.ts`.

## 8. Security

- Only the anon key in the apps; service role and Stripe secret only in Edge Functions.
- Auth tokens in SecureStore via the Supabase storage adapter.
- Validate all Edge Function input with zod before use.
- Never log tokens, emails or addresses.

## 9. Linting and formatting

- ESLint: `@typescript-eslint/strict`, `react-hooks`, `react-native-a11y`, `import/order`, `jsx-a11y` (admin), `testing-library`.
- Prettier: 100 columns, single quotes, trailing commas, semicolons.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` must pass; Husky + lint-staged run them on staged files.

## 10. Git and PRs

- Branches: `feat/cart-optimistic-add`, `fix/slot-full-state`, `chore/ci-cache`.
- Conventional Commits: `feat(cart): roll back quantity on stock conflict`.
- PR template: what, why, screenshots (iOS + Android, light + dark), test notes, checklist from `10-quality-checklists.md`.
- Squash merge to `main`; `main` is always releasable.
- Each PR links its ticket id from `08-delivery-plan.md` (e.g. `FC-23`).

## 11. Documentation

- Every package has a README with purpose and example.
- Non-obvious decisions get an ADR in `docs/12-decisions.md`.
- Public functions in `packages/*` have TSDoc comments.

## Example: a feature hook

```ts
// features/cart/hooks/useSetCartQty.ts
export function useSetCartQty() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['cart', 'setQty'],
    mutationFn: api.cart.setQty,                    // ({ productId, qty }) => Promise<void>
    onMutate: async ({ productId, qty }) => {
      await qc.cancelQueries({ queryKey: qk.cart() });
      const prev = qc.getQueryData<CartLine[]>(qk.cart());
      qc.setQueryData<CartLine[]>(qk.cart(), (lines = []) => applyQty(lines, productId, qty));
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      qc.setQueryData(qk.cart(), ctx?.prev);
      if (isAppError(err, 'out_of_stock')) toast.show(t('errors.out_of_stock', err.meta));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.cart() }),
  });
}
```
