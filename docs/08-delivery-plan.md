# 08 · Delivery plan

Ten weeks at about 12–15 hours a week, with a working paid test order by the end of week 6. Tick tickets as they merge. If time runs short, cut admin charts and push notifications before anything in Shop or Checkout.

```mermaid
gantt
  title FreshCart roadmap
  dateFormat  X
  axisFormat Week %s
  section Foundations
  Monorepo, CI, tokens, schema    :a1, 1, 2w
  section Shop
  Auth, catalog, search, cart     :a2, after a1, 2w
  section Checkout
  Address, slots, Stripe, tracking:a3, after a2, 2w
  section Account and admin
  Account, wishlist, admin        :a4, after a3, 2w
  section Polish and ship
  A11y, perf, E2E, release        :a5, after a4, 2w
```

## Gates

| Gate | When | Criteria |
| --- | --- | --- |
| G1 Design system v1 | End of week 2 | Tokens + 10 components in Storybook, CI green, schema migrated with seed |
| G2 MVP order flow | End of week 6 | Test card order paid end to end on Android and iOS; tracking updates live |
| G3 Public demo | End of week 10 | APK + TestFlight/Expo link, admin on Vercel, README, video, case study |

## Phase 1 · Foundations (weeks 1–2)

- [x] **FC-01** Init pnpm + Turborepo monorepo with `apps/mobile`, `apps/admin`, `packages/{ui,api,types,config}` (apps scaffolded by FC-04 / FC-05)
- [x] **FC-02** Shared tsconfig (strict), ESLint, Prettier, Husky + lint-staged
- [ ] **FC-03** GitHub Actions: lint, typecheck, test with Turbo cache — `.github/workflows/ci.yml` written (ADR-021); tick once the first run on GitHub is green
- [x] **FC-04** Expo app with Expo Router, NativeWind, Figtree font, light/dark theme
- [x] **FC-05** Next.js admin with Tailwind using shared preset
- [x] **FC-06** Tokens in `packages/ui` + Tailwind preset
- [x] **FC-07** Components: Button, IconButton, Chip, Badge, PriceTag, QuantityStepper, ProductCard, ListRow, Toast, Skeleton, EmptyState (+ stories, tests)
- [x] **FC-08** Storybook (React Native web) deployed to Chromatic or Vercel — https://freshcart-storybook.vercel.app (`pnpm deploy:storybook`)
- [x] **FC-09** Supabase project + migrations 0001–0003 + seed (~300 products) — hosted project (ADR-019), plus 0004 for advisor fixes
- [x] **FC-10** `pnpm gen:types`, zod schemas, mappers, query keys
- [ ] **FC-11** Sentry in both apps — wired in both apps (ADR-020); tick once a test event from each app reaches Sentry
- [x] **FC-12** pgTAP tests for RLS — `supabase/tests/` (91 assertions, green on the hosted project) + `db.yml` (ADR-022)

## Phase 2 · Shop (weeks 3–4)

- [x] **FC-13** Auth: Welcome screen, sign up form (RHF + zod), email OTP sign-in, 6-box code input with paste and resend timer, guest mode, sign-in gates with return-to-intent, SecureStore session, auth gate in root layout (US-A1 to US-A8) — 3 PRs (ADR-023 to ADR-025). `useRequireAuth` and `useSignOut` are ready; the screens that call them arrive with FC-19 (cart), FC-31 (wishlist) and FC-32 (account)
- [x] **FC-14** Tab layout (Home, Search, Cart, Orders, Account) with iOS/Android styles — ADR-026; cart badge joins in FC-18
- [x] **FC-15** Home: address chip, search entry, category chips, deals rail, buy-again rail, popular grid, skeletons — ADR-027; address picker with saved addresses, offline cache in FC-20
- [x] **FC-16** Search: debounced full-text query, category filter, sort, infinite scroll, empty state — ADR-028
- [x] **FC-17** Product detail with stock state, stepper, add to cart — ADR-029; the cart mutation behind the buttons arrives in FC-18
- [x] **FC-18** Cart query + optimistic `useSetCartQty` with stock rollback — 2 PRs (ADR-030): `set_cart_qty` RPC, guest cart on the device merged on sign-in, cart badge
- [x] **FC-19** Cart screen: lines, remove with Undo, free-delivery progress, coupon, totals — ADR-031; checkout itself arrives with its ticket
- [x] **FC-20** Query persistence (MMKV) + offline mutation queue + offline/sync banner — ADR-032: AsyncStorage until a dev build; checkout blocked offline (US-34)
- [x] **FC-21** i18n setup with English and Bangla for all Phase 2 strings — 2 PRs (ADR-033); writing the choice to `profiles.locale` comes with FC-32

## Phase 3 · Checkout (weeks 5–6)

- [x] **FC-22** Addresses: list, add with map pin, set default — 2 PRs (ADR-034): `add_address` / `set_default_address` RPCs, `OptionCard`, Addresses screen from Account, add screen with a fixed-pin map (`react-native-maps`) and reverse-geocoded street and city; edit and delete come with FC-32
- [x] **FC-23** Checkout state machine + persisted draft + step indicator — 2 PRs (ADR-035): machine, per-account draft on the device, `StepIndicator`; one `/checkout` route with Address, Delivery (placeholder until FC-24) and Payment steps
- [x] **FC-24** Slot picker (days, slots, full state) with live availability — 2 PRs (ADR-036): slots on the Dhaka clock topped up daily by `pg_cron`, `slots_for_day` RPC; day chips and a two-column slot grid with Full slots disabled, refreshed every 30 s, the slot's day kept in the draft
- [x] **FC-25** Edge fn `place-order` + `place_order` RPC + error mapping — 2 PRs (ADR-037): repeat-safe `place_order` with coded errors, `place-order` Edge Function with Deno tests in CI, `placeOrder()` and `AppError`; `usePlaceOrder` with the request id in the draft, each refusal back to the step that fixes it, Order placed screen; cash only until FC-26
- [x] **FC-26** Stripe PaymentSheet (test) + `stripe-webhook` (idempotent) — 2 PRs (ADR-038): PaymentIntent from `place-order`, `stripe-webhook` with signature check and repeat-safe `record_payment`, unpaid card orders cancelled after 30 minutes, late payments refunded; PaymentSheet in the app, Finish paying (also after a restart), `order_expired` for an order cancelled unpaid
- [x] **FC-27** Tracking screen: timeline, ETA, Realtime subscription — 2 PRs (ADR-039): `TrackedOrder`, `fetchOrder`, `fetchOrderEvents`, `subscribeOrderEvents` with merge by id, `Timeline` component; `/orders/[id]/track` with the arrival time from the slot, live timeline announced to screen readers, Finish paying, cancelled and not-found states; Track order from Order placed
- [x] **FC-28** Push notifications: token registration, `notify` function, settings toggle — 3 PRs (ADR-040, ADR-041): 0013 trigger calling `notify` through `pg_net` with its URL and secret in Vault, `notify` Edge Function (Expo push in the shopper's language, quiet for the placing event and `pending_payment`, gone devices forgotten); `Switch` in `@freshcart/ui` and the Order updates switch on Account; permission asked on Order placed and from the switch, token saved while signed in and forgotten at sign-out, a tapped push opens tracking. Real pushes need a development build with an EAS project (FC-45)
- [ ] **FC-29** Maestro `checkout.yaml` green on Android emulator in CI — `mobile-e2e.yml` and the flow written (ADR-042: local Supabase, Gradle APK, cash); tick once the first run on GitHub is green

## Phase 4 · Account, wishlist and admin (weeks 7–8)

- [x] **FC-30** Order history (infinite), order details with snapshot prices, reorder with unavailable list — 3 PRs (ADR-043): `/orders/[id]` details (lines at the price paid, totals, delivery, payment, Track order, Get help placeholder) with `OrderGate` shared with tracking; history on the Orders tab (`fetchOrders` paged on `created_at`, Live orders open tracking, pull to refresh); `reorder` RPC (0014) adding what is in stock and naming what is not, Reorder on past orders and in details
- [x] **FC-31** Wishlist: heart on cards, wishlist screen, price-dropped badge, add all to cart — 2 PRs (ADR-044): hearts with offline queue, then the screen under Account and `wishlist_to_cart` RPC
- [x] **FC-32** Account: profile, counts, menus, notifications toggle, language switch, help, sign out — 3 PRs (ADR-045, ADR-046): hub with counts and menus, edit profile with `profiles.locale`, address edit and delete (`update_address` / `delete_address`, archiving addresses orders used)
- [x] **FC-33** Back button rules for stacks opened from Account — ADR-047: Orders pushed inside Account, back label in the app language
- [x] **FC-34** Admin auth (role check) and layout with sidebar — 2 PRs (ADR-048): sign in by emailed code with `requireAdmin`, then the `(dashboard)` layout with a sidebar (Overview, Orders, Inventory, Products; current page marked, skip link, signed-in email and Sign out) and placeholder pages for FC-35 to FC-38
- [x] **FC-35** Admin orders kanban with Realtime and status moves — 3 PRs (ADR-049): `order_board` / `move_order` RPCs (0018) and api, board with move buttons and Realtime, drag and drop with the `orders-board.spec.ts` Playwright flow and `admin-e2e.yml`
- [x] **FC-36** Admin inventory table (TanStack Table) with inline stock edit (ADR-050): `fetchInventory` / `setStock` (never below reserved), TanStack Table v9 with sorting, search and pages, inline stock cell, `inventory.spec.ts`
- [x] **FC-37** Admin product CRUD with image upload to Storage (ADR-051): migration 0019 (`product-images` bucket and policies, `create_product` with its stock row), list, add and edit pages, photo upload; hidden instead of deleted. Needs `supabase db push` on the hosted project
- [x] **FC-38** Admin sales chart (orders and revenue by hour, today) (ADR-052): migration 0020 `sales_by_hour()`, Overview with three stat tiles against yesterday by this hour, revenue and orders charts (Recharts), table view. Needs `supabase db push` on the hosted project
- [ ] **FC-39** Playwright flows green in CI — `admin-e2e.yml` and `orders-board.spec.ts` written (FC-35); `inventory.spec.ts` (FC-36) written; tick once both are green on GitHub

## Phase 5 · Polish and ship (weeks 9–10)

- [ ] **FC-40** VoiceOver + TalkBack pass on every screen; fix findings
- [ ] **FC-41** Dynamic Type 200% pass; Bangla length pass — code pass done: all 362 strings translated, 51 Bangla ones 30%+ longer; buttons and checkout steps now wrap, tab labels capped at 130% (ADR-058); the 200% pass on a device is still to do
- [ ] **FC-42** Performance: Flashlight scroll test, start-time trace, bundle budget in CI — bundle check in CI done and the bundle cut from 12 to 9.4 MB (ADR-057); Flashlight and the start-time trace need a device
- [x] **FC-43** Motion polish (badge bump, stepper, timeline) with reduce-motion support
- [ ] **FC-44** Maestro `sign-in.yaml`, `reorder.yaml` — flows written and run by `mobile-e2e.yml` with checkout (ADR-054); tick once a run on GitHub is green
- [ ] **FC-45** EAS Build profiles, Android APK release, iOS TestFlight or Expo Go link
- [ ] **FC-46** EAS Update channels (preview, production)
- [ ] **FC-47** README with GIFs, architecture diagram, 3-command run — README, diagram and `pnpm local:up` done (ADR-055); tick once the GIFs are recorded on a device
- [ ] **FC-48** 2-minute walkthrough video
- [ ] **FC-49** Case study post on portfolio: problem, decisions, trade-offs, metrics — draft in `docs/case-study.md`; tick once it is on the portfolio site
- [ ] **FC-50** CI badges (build, tests, coverage) — badges, `codecov.yml` and whole-package coverage done (ADR-056); tick once the repo is public, `CODECOV_TOKEN` is set and the badges show on GitHub

## Portfolio deliverables

- [ ] Public GitHub monorepo
- [ ] Android APK on GitHub Releases + iOS TestFlight / Expo Go link
- [ ] Live admin on Vercel with read-only demo login
- [ ] Storybook deployed
- [ ] Walkthrough video
- [ ] Case study on the portfolio site
