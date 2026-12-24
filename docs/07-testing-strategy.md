# 07 · Testing strategy

Most tests are fast unit tests on pure logic. A thin layer of component tests covers UI behaviour. Three end-to-end flows cover the money paths on each app.

## Pyramid

| Layer | Tool | Scope | Target |
| --- | --- | --- | --- |
| Unit | Jest | `features/*/logic`, `packages/api` mappers, zod schemas | 80% lines on logic; 100% on `computeTotals`, coupon, checkout machine |
| Hooks | Jest + `@testing-library/react-native` `renderHook` + MSW | Query/mutation hooks incl. optimistic rollback | Every mutation hook |
| Component | RNTL (mobile), Testing Library (admin) | Rendering, interaction, a11y labels | Every `ui` component and screen-level feature component |
| Visual | Storybook + interaction tests | Variants in light/dark | Every `ui` component has a story |
| Database | pgTAP (`supabase test db`) | RLS policies, `place_order` | Every policy and error branch |
| Edge Functions | Deno test | Input validation, Stripe webhook idempotency | Each function |
| E2E mobile | Maestro | Real app on Android emulator (CI), iOS simulator (local) | 3 flows |
| E2E admin | Playwright | Real Next.js against local Supabase | 2 flows |
| Accessibility | eslint a11y rules, axe (admin), manual VoiceOver/TalkBack | | Zero violations; manual pass each sprint |
| Performance | Flashlight (Android), Lighthouse CI (admin) | Scroll FPS, start time, bundle size | Budgets in `10-quality-checklists.md` |

## What to test per feature

### Cart

- `computeTotals`: subtotal, percent and fixed coupons, min order, free delivery threshold, rounding in cents.
- `applyQty`: add new, increment, decrement to zero removes, cap at 99.
- `useSetCartQty`: optimistic update applied; on `out_of_stock` cache rolls back and toast shown.
- Offline: with `onlineManager.setOnline(false)` the mutation pauses; resumes and succeeds after going online.
- `QuantityStepper`: labels ("Add one more Bananas"), announces value, disabled at max.

### Checkout

- Machine: cannot go to `slot` without address; `payment` without slot; `back` keeps data; serialises and restores from MMKV.
- Slot list: full slots disabled with `accessibilityState.disabled` and "Full" text.
- `usePlaceOrder`: maps each 409 code to the right message; never retried.

### Orders

- Realtime handler appends events and dedupes by id.
- Reorder returns unavailable items and the UI lists them.
- Order details show snapshot prices even when product price changed (fixture).

### Wishlist and Account

- Toggle favourite optimistic + rollback.
- "Add all to cart" sends one batch.
- Orders opened from Account show back button; from tab do not.
- Sign-out clears SecureStore and query cache.

### Database (pgTAP)

- Shopper cannot read another user's orders, addresses, cart.
- Shopper cannot update `orders.status`.
- `place_order` raises `cart_empty`, `address_invalid`, `out_of_stock`, `slot_unavailable`, `coupon_invalid` in the right cases, and leaves no partial rows.
- Concurrency: two sessions buying the last unit, one succeeds.

## E2E flows

### Mobile (Maestro, `apps/mobile/e2e/`)

1. `sign-in.yaml`: riya asks for a code, types the one from Mailpit → lands on Home; Account shows her name and Sign out (ADR-054).
2. `checkout.yaml`: sign in as the seeded `riya@freshcart.test` with the code from Mailpit → search "milk" → add 12 Organic Whole milk → cart → apply FRESH10 → checkout (default address, first free slot, cash) → tracking shows "Order confirmed" (ADR-042). Card 4242 comes in a later flow.
3. `reorder.yaml`: Account → Order history → Details of the newest order → Reorder → the toast's View cart → the cart has items.

All three sign in through `subflows/sign-in.yaml`. `e2e/config.yaml` runs them in the order checkout, reorder, sign-in against one seeded database, because reorder leaves items in riya's cart (ADR-054).

### Admin (Playwright, `apps/admin/e2e/`)

1. `orders-board.spec.ts`: makes its own paid order for riya, admin signs in with the code from Mailpit, axe finds nothing on the board, the card is dragged from Paid to Picking; `order_events` has the new row and the move survives a reload (ADR-049).
2. `inventory.spec.ts`: edits Bananas' stock inline, sees why -5 is refused, the new count is saved and persists after reload; axe finds nothing; the seeded count is put back (ADR-050).

## Test data

- `supabase/seed.sql` for local and CI; deterministic ids for fixtures.
- Factories in `packages/types/test/factories.ts` (`makeProduct({ priceCents: 199 })`).
- MSW handlers in `packages/api/test/handlers.ts` mirror the Supabase REST endpoints used.

## Conventions

- Test names describe behaviour: `it('rolls back quantity when stock is lower than requested')`.
- Query by role and label, never by test id unless no accessible handle exists.
- No snapshot tests except for tiny pure render outputs.
- Each bug fix adds a failing test first.

## CI gates

| Gate | Fails the build when |
| --- | --- |
| `pnpm test --coverage` | Any test fails. Coverage is reported to Codecov and shown in the README badge; the 80% goal for logic is not enforced yet (ADR-056) |
| `supabase test db` | Any pgTAP test fails |
| Playwright | Any admin flow fails |
| Maestro (Android emulator) | Any mobile flow fails (runs on `main` and labelled PRs) |
| Lighthouse CI | Admin performance or accessibility < 95 |
