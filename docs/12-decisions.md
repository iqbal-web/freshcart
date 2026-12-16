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

## ADR-013: Mobile app setup details (FC-04)

Status: accepted
Context: Setting up Expo SDK 58 with NativeWind 4 in the monorepo turned up several constraints the docs do not cover.
Decision:
- Light/dark colours are applied on the root view with NativeWind `vars(themeVars(scheme))`, driven by `useColorScheme()`, as well as through the preset's `:root` variables. The explicit `vars()` path is documented NativeWind behaviour and does not depend on media-query support in native CSS.
- Figtree is loaded with expo-font's multi-face family form (one `Figtree` family, weights 400/600/700/800), so `fontWeight` picks the face. Weights are imported from per-weight subpaths; the package root would bundle all 14 faces (about 560 KB).
- `app.config.ts` cannot import workspace TypeScript (Expo's config loader does not transpile it), so its four native colours are literals checked against the tokens by `app.config.test.ts`.
- `eslint-plugin-react-native-a11y` declares ESLint 8 as its peer; its rules were verified to work on ESLint 10, and a `:peer` override in `pnpm-workspace.yaml` records that.
Consequences: Theming, fonts and lint work without forks or patches. When the a11y plugin or Expo's config loader changes, revisit the override and the mirrored colours.

## ADR-014: Admin setup and strict release-age policy (FC-05)

Status: accepted
Context: Adding Next.js 16 turned up three issues. `create-next-app` now scaffolds Tailwind 4, but the shared preset is Tailwind 3.4 (ADR-011). `eslint-config-next` sets its own parser and enables only a few `jsx-a11y` rules. pnpm's built-in one-day `minimumReleaseAge` is lenient by default, so installing `next@16.5.2` (published the day before) silently added 19 entries to `minimumReleaseAgeExclude`.
Decision:
- The admin is hand-written instead of generated, on Tailwind 3.4 with the shared preset. `next/font` provides Figtree through `--font-figtree`, and the admin's Tailwind config points `font-sans` at that variable.
- ESLint order is Next config, then `jsx-a11y` strict rules, then the shared base, so our parser and TypeScript rules win. The eslint-10 `:peer` overrides were extended after the rules were verified to fire.
- `minimumReleaseAge: 1440` is set explicitly in `pnpm-workspace.yaml`, which makes the check strict: a version younger than a day fails to install instead of being exempted silently. The auto-added exemptions were removed, `next`/`eslint-config-next` were pinned to 16.5.1 and `turbo` to 2.11.14, and the lockfile was rebuilt from a fresh resolution that passes the policy.
Consequences: Fewer surprise upgrades and a basic guard against hijacked fresh releases. Adding a package published within the last day fails; wait a day, or add a reviewed, version-pinned entry to `minimumReleaseAgeExclude`.

## ADR-015: Component library rules (FC-07)

Status: accepted
Context: `@freshcart/ui` components are shared by every screen and must stay free of app concerns (i18n, data fetching) while enforcing accessibility.
Decision:
- No i18n inside `ui`. Every visible string and accessible name is a prop; TypeScript requires the ones that matter (`IconButton.accessibilityLabel`, `Badge` count label, `PriceTag.accessibilityLabel` when a compare-at price is shown). Apps pass `t('...')` values.
- Icons are passed as components (`icon={Heart}`) matching `{ size, color, strokeWidth }`, so `ui` does not depend on an icon library.
- Platform press feedback lives in one helper (`pressFeedback`): ripple on Android, opacity on iOS.
- Sizes from the guidelines that are off the spacing scale become named tokens (`icon-sm` 36, `badge` 18) instead of arbitrary `[36px]` classes.
- Lint: `react-native-a11y/has-accessibility-hint` is off (hints are optional per Apple and Material guidance; labels stay required), and `testing-library/no-await-sync-events` is off because RNTL 14 made `render` and `fireEvent` async.
- `ui` tests run as two Jest projects: `*.test.ts` in Node, `*.test.tsx` under jest-expo.
Consequences: Components are easy to test and translate. Callers write a little more (labels as props). Web code must import `@freshcart/ui/tokens` or `/tailwind-preset`, not the package root, which pulls in react-native.
