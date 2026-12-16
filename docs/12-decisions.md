# 12 · Decisions (ADRs)

Short records of choices that shape the code. Add new ones at the bottom with the next number.

Template:

```
## ADR-00N: Title
Status: accepted | superseded by ADR-00M
Context: what forced a decision
Decision: what we chose
Consequences: what gets easier, what gets harder
```

## ADR-001: Expo (React Native) for both phones

Status: accepted
Context: One developer, strong React/TypeScript background, needs iOS and Android.
Decision: Expo managed workflow with dev clients and EAS.
Consequences: One codebase, OTA updates, Android builds without a Mac. Native modules limited to config plugins; acceptable for this scope.

## ADR-002: Supabase as backend

Status: accepted
Context: Focus is front-end engineering; still needs real auth, database, realtime.
Decision: Supabase (Postgres, RLS, Realtime, Storage, Edge Functions).
Consequences: Little backend code; security lives in RLS and must be tested with pgTAP.

## ADR-003: TanStack Query for server state, Zustand for client state

Status: accepted
Context: Need caching, optimistic updates and offline persistence without Redux boilerplate.
Decision: TanStack Query (persisted to MMKV) for all server data; Zustand only for UI and drafts.
Consequences: Clear split; developers must not mirror server data in Zustand.

## ADR-004: NativeWind with a shared Tailwind preset

Status: accepted
Context: Mobile and admin should share tokens; author already uses Tailwind.
Decision: Tokens in `packages/ui`, exposed through one Tailwind preset used by NativeWind and Next.js.
Consequences: Consistent styling; platform specifics kept inside `@freshcart/ui` components.

## ADR-005: Checkout as an atomic Postgres function

Status: accepted
Context: Stock, slot capacity, coupon usage and order rows must change together.
Decision: `place_order()` in a single transaction, called from an Edge Function that adds Stripe.
Consequences: No partial orders; business rules partly in SQL and covered by pgTAP.

## ADR-006: Money as integer cents

Status: accepted
Context: Floating point errors in totals and coupons.
Decision: Store and compute cents as integers everywhere; format only for display.
Consequences: Every money field is named `...Cents`.

## ADR-007: Optimistic updates only for cart and wishlist

Status: accepted
Context: Optimism feels fast but can mislead on money.
Decision: Cart and favourites are optimistic with rollback; checkout and payments never are.
Consequences: Checkout shows explicit loading states.

## ADR-008: Order history is a tab, also reachable from Account

Status: accepted
Context: Prototype testing showed users look for order history under Account and expect a back button there.
Decision: Keep Orders as a tab root (no back button); when opened from Account it is pushed onto the Account stack with a back button.
Consequences: Two entry points to one screen; route `/(tabs)/account/orders` re-exports the Orders screen.

## ADR-009: pnpm hoisted node linker

Status: accepted
Context: Metro (Expo's bundler) does not follow pnpm's isolated symlinked `node_modules` reliably, and React Native packages expect peer deps at the root.
Decision: `nodeLinker: hoisted` in `pnpm-workspace.yaml` (pnpm 10+ reads it there, not from `.npmrc`).
Consequences: Expo works without Metro resolver hacks. We lose pnpm's strict protection against phantom dependencies, so every package must still list what it imports.

## ADR-010: Toolchain pins: TypeScript 6.0, Node 22.12+

Status: accepted
Context: TypeScript 7 (native compiler) is the npm `latest`, but typescript-eslint 8.x supports only `<6.1`. `@commitlint/cli` 21 requires Node `>=22.12`, which is above the Node 20 in `09-ci-cd-and-environments.md`.
Decision: Pin `typescript@~6.0.3`, set `engines.node` to `>=22.12` with `.nvmrc` at 22, and run CI on Node 22. Use lint-staged 16 (17 needs Node 22.22+).
Consequences: Type-aware linting works today. Move to TypeScript 7 when typescript-eslint supports it. The `ci.yml` outline in doc 09 uses Node 22 instead of 20.

## ADR-011: Tailwind 3.4, preset lives in `@freshcart/ui`

Status: accepted
Context: NativeWind 4 (latest stable) requires Tailwind 3; NativeWind 5 with Tailwind 4 is still a release candidate. The docs placed the preset in `packages/config`, but the preset reads the tokens in `packages/ui`, and `ui` already depends on `config` for its tsconfig and lint setup, so that would be a dependency cycle.
Decision: Both apps use Tailwind 3.4 with one preset at `@freshcart/ui/tailwind-preset` (`packages/ui/src/tailwindPreset.ts`), built from the tokens. Colours are CSS variables (`--fc-<token>`) switched by `prefers-color-scheme`, so the same classes work in light and dark. The preset replaces (not extends) colours, type, spacing and radius so off-token classes such as `p-7` or `text-red-500` produce nothing.
Consequences: One source of truth, enforced by the build. Moving to Tailwind 4 means waiting for NativeWind 5 stable, then rewriting the preset as CSS `@theme`.

## ADR-012: Contrast fixes to the colour tokens

Status: accepted
Context: The `pnpm a11y:contrast` check (FC-06) found two light-mode failures against WCAG AA, which the PRD requires: `warning` `#B8741A` on white is 3.78:1 (low stock text needs 4.5:1), and the prototype's white text on `accent` (cart badge) is 3.10:1.
Decision: Darken light `warning` to `#9B6116` (same hue, 4.5:1 or more on `surface`, `bg` and `surface-soft`). Add an `on-accent` token, `#122017` in both schemes (5.44:1), for text on `accent` fills; `accent` itself is unchanged.
Consequences: The low stock label is slightly browner and the cart badge uses dark text on tomato red. Every new colour pair must be added to `CONTRAST_PAIRS` in `packages/ui/src/contrast.ts`; `pnpm test` fails if any pair is below AA. Note: `line` (about 1.3:1) is fine for dividers and card borders but not for input borders, which need 3:1; that is for FC-13 to resolve when the first input ships.
