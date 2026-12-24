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

## ADR-016: React Native `Animated` for component motion until FC-43

Status: accepted
Context: Skeleton and Toast need light motion with reduce-motion support. Under jest-expo, Reanimated 4.7 runs its native initialisers even through its official mock (with the Worklets mock and resolver in place), so components using it cannot be tested without patching module resolution.
Decision: `@freshcart/ui` uses React Native's built-in `Animated` (native driver) plus a `useReducedMotion` hook built on `AccessibilityInfo`. Reanimated stays installed (NativeWind needs it) and is revisited for the signature animations in FC-43.
Consequences: Components are testable today and still respect reduce motion. Moving to Reanimated later needs a working Jest setup first.

## ADR-017: NativeWind gotchas found in the first visual check

Status: accepted
Context: Running the mobile app on web (react-native-web) and screenshotting it showed problems that unit tests could not: NativeWind's web runtime throws when `darkMode` is `media`, and NativeWind does not apply `className` to `Animated.View`, so the Skeleton had no size or colour.
Decision: `apps/mobile/tailwind.config.js` overrides `darkMode: 'class'`; native still follows the system scheme and colours come from `vars()` on the root view. The admin keeps `media`. In `@freshcart/ui`, animated components put classes on a plain `View` and animate only `opacity` on an inner or outer `Animated.View`, with token colours passed as styles where needed. `dark:` variants are avoided in `ui`; components read `useColorScheme()` instead.
Consequences: The mobile app runs on iOS, Android and web. A screenshot check (headless Chrome against `expo start --web`) is worth repeating whenever shared components change.

## ADR-018: Storybook setup for `@freshcart/ui`

Status: accepted
Context: FC-08 needs every `ui` component in a browsable library, in light and dark, with accessibility checks. The components are React Native and are styled with NativeWind.
Decision:
- Storybook 11 with `@storybook/react-native-web-vite`, with NativeWind's JSX runtime (`jsxImportSource: 'nativewind'`) and its packages transpiled. `packages/ui/tailwind.config.ts` uses the shared preset with `darkMode: 'class'`.
- Each story renders twice, side by side, inside `ColorSchemeProvider` (light and dark), so one screenshot covers both schemes.
- `addon-a11y` runs with `test: 'error'`: an accessibility violation fails the story.
- `lucide-react-native` is aliased to `lucide-react` in Vite. They render the same icons with the same props, but the native package needs `react-native-svg`'s asset registry, which cannot run in Vite.
- Stories pass all accessible labels as props, as apps do. Interactive stories (Chip filter, QuantityStepper, Toast, ProductCard shelves) hold their own state in a small named component.
- Hosting: Vercel (static deploy of the built Storybook, project `freshcart-storybook`), chosen over Chromatic for FC-08. Chromatic visual diffs can be added later.
Consequences: All 51 stories render in both schemes and are public at https://freshcart-storybook.vercel.app. Icons in Storybook come from a sibling package, so a lucide version bump must update both packages together.

## ADR-019: Hosted Supabase and fixes to the documented schema (FC-09)

Status: accepted
Context: Local Supabase (`supabase start`) runs in Docker, and Docker cannot run on the development machine yet: hardware virtualisation is off in the BIOS. Reviewing the SQL in `docs/03-data-schema.md` for FC-09 also found a privilege escalation and a missing trigger.
Decision:
- **Hosted project.** Development uses a hosted Supabase project. The CLI is a root dev dependency (`pnpm exec supabase`). Migrations go in with `db push`, and `gen:types` uses `--remote`. Local Docker remains the target once virtualisation is available. The migrations do not depend on which one is used.
- **Role guard.** The "own profile" policy lets a user update their own row, which included `role`: any shopper could make themselves admin. The `profiles_guard_role` trigger now rejects role changes unless the caller is an admin, or is a backend connection with no user (SQL editor, service role).
- **Explicit table privileges.** 0002 revokes all table and sequence privileges from `anon` and `authenticated`, then grants only what the policies are written for. Profiles get no insert or delete (the signup trigger creates them), and coupons get nothing at all. RLS still decides which rows.
- **Function privileges.** Postgres lets `PUBLIC` execute every new function. Trigger functions are revoked from all API roles. `place_order` is executable by `authenticated` only.
- **Status trigger.** `orders_apply_status` implements the "Status transitions" section, which had no SQL. It rejects transitions not in the diagram. On `cancelled` it releases reservations and the slot; on `delivered` it deducts stock. It does not insert `order_events`, because callers already do (avoids duplicate events and duplicate pushes).
- **`place_order` fixes.**
  - It locks rows with `for update of i`, so only stock rows are locked, not the shopper's cart rows.
  - A product with no inventory row, or an inactive product, now counts as out of stock. Before, both were skipped silently.
  - Cash orders get a first event of `paid`, matching their real starting status.
- **Seed.**
  - `seed.sql` is generated by `scripts/gen-seed.ts` (deterministic): 299 products, 7 categories, 7 sample orders.
  - Seed users have no password. The repo is public, so a seeded admin with a known password would be an open door. Real admins are promoted with one SQL line (`supabase/README.md`).
- **Docs.** The doc's table count was corrected from 13 to 14.
- **Advisor fixes (0004).** After the first push, `supabase db advisors` reported 46 warnings and no errors. 0004 fixes the three kinds that came from our SQL: `auth.uid()` and `is_admin()` now run once per query (wrapped in `select`); admin catalog policies are split per write action so reads run one policy; `is_admin` moved to a `private` schema the API does not expose. Four warnings remain, all expected: `place_order` is callable by signed-in users (it is the checkout), Supabase's own `rls_auto_enable` function (two warnings), and the leaked-password check, a dashboard setting that matters little with email-code sign-in.
Consequences: The data layer is safer than specified, and the docs point to this ADR. Seeding and resetting run against the hosted project, so `db reset --remote` deletes real data there; it's fine for a portfolio dev project, never for production. pgTAP tests (FC-12) must cover the role guard and the transition trigger.

## ADR-020: Sentry setup (FC-11)

Status: accepted
Context: Both apps need crash and performance reporting (docs/01 "Observability", the docs/10 performance budgets). Local development must not send events, and error reports must never carry shopper data.
Decision:
- **Off without a DSN.** Each app reads its DSN from a public env var (`EXPO_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`) and starts nothing when it is empty. The options live in a pure, unit-tested `sentryOptions()` in each app's `lib/sentry.ts`.
- **Privacy.** `sendDefaultPii: false` everywhere: no IP addresses, cookies or request bodies. User context will be only an opaque id (FC-13).
- **Sampling.** Every trace in development, 20% in builds.
- **Mobile.**
  - `Sentry.wrap` on the root layout.
  - Render errors are reported through `wrapExpoRouterErrorBoundary` around Expo Router's `ErrorBoundary`.
  - Metro uses `getSentryExpoConfig` (debug IDs for source maps), and the `@sentry/react-native/expo` config plugin handles native crashes and source-map upload in EAS builds.
  - Navigation tracing uses `reactNavigationIntegration`, registered with `useNavigationContainerRef()`. Sentry's `expoRouterIntegration` is **not** used: in SDK 8.28 it reads `expo-router/build/global-state/router-store`, which expo-router 58 no longer has. Without that file it silently does nothing (Metro prints a harmless resolution warning for this lookup). Revisit when Sentry supports expo-router 58.
- **Admin.**
  - `instrumentation-client.ts` (browser) and `instrumentation.ts` (Node/Edge via `register()`, plus `onRequestError`).
  - `app/global-error.tsx` for root-layout crashes.
  - `withSentryConfig` comes from `@sentry/nextjs/config` (its v11 location), with telemetry off.
- **Source maps.** They upload only when `SENTRY_AUTH_TOKEN` is set in CI, EAS or Vercel. Without it, builds still succeed.
- **pnpm.** `@sentry/cli`'s install script is not allowed. Its binary comes from the per-platform optional package (`@sentry/cli-win32-x64` and others), which was verified to run.
Consequences: Local work never reports. Readable stack traces need the auth token in each build environment. Navigation spans carry screen names from React Navigation rather than Expo Router's templated paths until the integration catches up.

## ADR-021: CI workflow (FC-03)

Status: accepted
Context: docs/09 sketched `ci.yml` before the repo existed. Some details no longer match the repo.
Decision:
- **Default branch.** Pushes to `Upstream` trigger CI, not `main`, because `Upstream` is the repo's default branch.
- **Node 22 from `.nvmrc`**, not Node 20, to match `engines.node` (`>=22.12`).
- **Two turbo runs.** `turbo run lint typecheck` and then `turbo run test -- --coverage`. Turbo passes the arguments after `--` to every task in a run, so one combined run would hand `--coverage` to ESLint and `tsc`.
- **Format check in CI.** `pnpm format:check` runs too, so formatting is enforced even when the Husky hook is skipped.
- **`--affected` only on pull requests.** Pushes to `Upstream` check everything. Turbo's cache keeps the unchanged work fast.
- **Turbo cache through `actions/cache`** on `.turbo/cache`, with no Vercel remote cache. It needs no token and stays within the free tier.
- **Codecov does not block.** The upload uses the `CODECOV_TOKEN` secret with `fail_ci_if_error: false`, so a Codecov outage or a missing token never turns CI red. Coverage thresholds and badges are FC-50.
Consequences: To require `ci / check` on `Upstream`, add it to branch protection by hand on GitHub. The first green run on GitHub ticks FC-03.

## ADR-022: pgTAP tests (FC-12)

Status: accepted
Context: docs/07 asks for pgTAP tests of the RLS policies and `place_order`, and ADR-019 adds the role guard and the status trigger. The development machine has no Docker, and `supabase test db` needs Docker even for `--remote`, because pg_prove runs in a container.
Decision:
- **Five files in `supabase/tests/`, 91 assertions:**
  - `01`: every table has RLS and the API roles get only the ADR-019 grants.
  - `02`: shoppers see and change only their own rows; anon sees only the catalog; admins see everything and move orders.
  - `03`: the profile role guard.
  - `04`: every `place_order` error, no partial rows after a failure, and the full effects of a card order and a cash order.
  - `05`: every allowed and rejected status transition, and the stock and slot effects of cancel and deliver.
- **Self-contained fixtures.** Each file creates its own users, products, slots and coupons with fixed UUIDs, and names its coupons and orders with a `PGTAP` prefix. The tests do not depend on `seed.sql`.
- **Every file rolls back.** Each runs in one transaction that ends in `rollback`, so a run against the hosted project leaves no rows. The only trace is `order_number_seq`, which a run advances by 2.
- **CI.** `db.yml` runs `supabase start` and `supabase test db` on GitHub's runners, which have Docker.
- **Locally, until Docker works.** The files were verified against the hosted project with `supabase db query --remote`. The runner ends the transaction with an error that carries the TAP output, so the run always rolls back. It is not committed.
- **Not covered: the race for the last unit.** docs/07 asks for a test where two sessions buy the last unit. pgTAP runs on one connection, so it cannot test this. The `for update of i` lock in `place_order` is what prevents overselling. Revisit with `dblink` or a two-client script if it ever regresses.
Consequences: Policy, grant and checkout changes are caught in CI. A finding is documented in `03`: the "own profile" policy's `with check (id = auth.uid())` stops an admin from editing another user's profile through the API, even though the role guard would allow it. That matches the current README (admins are promoted in SQL). The admin app (FC-34) needs an RPC or a policy change if admins should edit profiles.

## ADR-023: Auth foundation (FC-13)

Status: accepted
Context: FC-13 covers US-A1 to US-A8. It is split into three PRs to stay near the 400-line limit: foundation, UI kit inputs, screens. This entry covers the foundation.
Decision:
- **Session in SecureStore, in chunks.** docs/06 requires SecureStore. The Expo Supabase guide now suggests `expo-sqlite`'s `localStorage`, but that file is not encrypted. Expo sets no size limit on SecureStore, but some iOS releases rejected values above about 2 KB, and a Supabase session is larger. `lib/secureStorage.ts` therefore splits the session into 600-character chunks (under 2 KB even at 3 bytes per character), with the chunk count written last. The web build falls back to `localStorage`. The `expo-secure-store` config plugin keeps these values out of Android Auto Backup, because a restored copy cannot be decrypted on a new device.
- **Sign-up name and phone go in user metadata.** `signInWithOtp` sends `full_name` and `phone` in `options.data`. Migration 0005 changes the signup trigger to copy them into `profiles`, so the profile is complete as soon as the account exists. Users can write their own metadata, so the trigger trims it and keeps only plausible values (name 2–80 characters; phone matching the same pattern as the zod schema). pgTAP file `06` covers this.
- **Sign in never creates accounts.** It uses `shouldCreateUser: false`, and an unknown email maps to `no_account`, so the screen can offer Create account instead of silently creating one. Sign-up with an email that already exists just sends a sign-in code; the trigger does not run again, so the stored profile is kept.
- **Error codes.** `@freshcart/api` maps Supabase Auth errors to `no_account`, `invalid_code`, `rate_limited`, `invalid_email`, `network` and `unknown`, so screens never read Supabase error strings.
- **State ownership.** Supabase owns the session; `SessionProvider` mirrors it as React state from `onAuthStateChange`. Zustand holds only what the server does not know: the guest flag (persisted in SecureStore) and the return-to target (in memory). TanStack Query is created now, so sign-out can clear its cache.
- **Gate.** `resolveGate` is a pure, tested function. The root layout keeps the splash screen up until the session and the stored guest flag are known. It mounts the navigator for a redirect, and hides the splash only once the user is on the right screen, so Home never flashes before Welcome. Expo Router's `Stack.Protected` was considered, but it cannot express "guests may open sign-in" plus return-to-intent without extra state.
- **Sign-out** uses `scope: 'local'`. supabase-js removes the stored session before the network call, so sign-out works offline. It also clears the query cache and the guest flag. The persisted cache (FC-20) must also be cleared once it exists.
- **Sentry user.** On sign-in Sentry gets only the user id, never email or name (ADR-020).
Consequences: Welcome is a stub with only "Continue as guest" until the screens PR. The app needs `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `apps/mobile/.env`; without them it stops at startup with a message pointing to `.env.example`. Codes only arrive by email if the Supabase Magic Link template contains `{{ .Token }}`.

## ADR-024: Form inputs and the `danger` colour (FC-13)

Status: accepted
Context: The auth screens need a text field, a checkbox for terms consent, and the 6-box code input (US-A2, US-A4). Inline errors need a text colour, and `accent` (#FF5A36) reaches only about 3:1 on white, below the 4.5:1 that WCAG AA requires for text.
Decision:
- **New `danger` token.** Light #B42318 (6.57:1 on `surface`) and dark #FF8A73 (7.58:1), used for error text and invalid-field borders. `pnpm a11y:contrast` checks both pairs. `accent` stays for badges, the heart and destructive fills.
- **`TextField`** takes a `ref` (React 19 ref-as-prop), so a form can move focus to the first invalid field. Its error is the input's accessibility hint, so it is read on focus, and a polite live region announces it on Android when it appears.
- **`Checkbox`** makes the whole row the touch target and receives its check icon as a prop, like `QuantityStepper`, so `@freshcart/ui` has no icon-library dependency at runtime.
- **`OtpInput` uses one hidden field under six visual boxes**, not six inputs. One field gives auto-advance, backspace and paste for free. It also gets the platform's one-time-code suggestion (`textContentType="oneTimeCode"`, `autoComplete="one-time-code"`), and screen readers hear a single labelled field instead of six unlabelled ones. Pasted text is stripped to digits, so "Your code: 482 913" fills all boxes. `onComplete` fires once, when the sixth digit arrives. The field sits at 5% opacity rather than 0, because some iOS versions skip code autofill for a fully invisible field.
Consequences: Screens get labelled, accessible inputs with tested behaviour. Whether one-time-code autofill appears depends on the OS and the email client, so it is a convenience; typing and paste always work.

## ADR-025: Auth screens (FC-13)

Status: accepted
Context: The last FC-13 PR adds Welcome, Sign up, Sign in and Verify (US-A1 to US-A7) on top of ADR-023 and ADR-024.
Decision:
- **Forms** use React Hook Form with the zod schemas from `@freshcart/types` through `zodResolver`. Sign up validates on submit, then on change, and focuses the first invalid field. Sign in validates on change, so Send code is enabled only for a valid email. `acceptTerms` became a boolean with a check instead of `literal(true)`, so the form can start unchecked; the message is unchanged.
- **Consent record.** Sign up sends `terms_accepted_at` with the user metadata, so the auth user keeps the time the terms were accepted. The profile trigger ignores it.
- **The email being verified** lives in the auth store (`pending`), in memory only. Emails are not put in route params. If the app restarts on Verify, the screen sends the user back to Sign in.
- **Unknown email on sign in** shows a message and a "Create an account with this email" action, which opens Sign up with the email filled in.
- **Resend** always sends a sign-in code. Sign up has already created the account by then, so a second sign-up call is not needed.
- **Leaving Verify is the gate's job.** After a successful `verifyOtp`, Supabase emits `SIGNED_IN`, and the gate (ADR-023) moves the user to the return target or Home. Verify only shows the welcome toast for new accounts.
- **Toasts** have a small app-level queue (`features/feedback`) and a `ToastHost` in the root layout above the bottom safe area. Later features reuse it for mutation feedback.
- **Copy** lives in `features/auth/messages.ts`, so FC-21 can swap it for translation keys in one place.
Consequences: Apple and Google buttons are visible but disabled, with a "Coming soon" hint (US-A7). Sign-in gates (US-A6) and sign-out (US-A8) are ready as hooks; the cart, wishlist and account screens call them when they are built. Migration 0005 is applied to the hosted project.

## ADR-026: Tab layout (FC-14)

Status: accepted
Context: docs/05 §4 asks for different tab bars per platform: iOS icons and labels; on Android a Material 3 bar with a pill behind the active icon. Tab roots need an iOS large title or an Android 22 pt app bar, and platform checks may only live in `@freshcart/ui`.
Decision:
- **JS tabs with our own `TabBar`.** The tabs use `expo-router/js-tabs` (plain `Tabs` from `expo-router` is deprecated in SDK 58), with `TabBar` from `@freshcart/ui` as the tab bar. Native tabs (`expo-router/native-tabs`) were considered, but they need SF Symbols or Android drawables instead of our Lucide icons, and are still partly unstable. `TabBar` reads the cart count as words ("Cart, 3 items") and marks the selected tab.
- **Vendored React Navigation API.** In SDK 58 the tab bar receives `emitter` and `navigateToTab(routeKey)`, not `navigation`. `AppTabBar` emits `tabPress` the same way the built-in bar does, so pressing the current tab still pops its stack to the root.
- **A stack per tab.** Each tab is a folder with its own native stack (`(tabs)/(home)`, `search`, `cart`, `orders`, `account`). The root screen gets the tab-root header, and later screens (order details, Orders from Account) push inside their tab with a back button. Home sits in the `(home)` group, so it stays at `/`.
- **Header style from the UI kit.** `tabRootHeader` in `@freshcart/ui` holds the per-platform title settings; `lib/navigation.ts` maps them to stack options without any platform checks.
- **Guests on Orders and Account** see `SignInPrompt` (US-A6), which sets the return target to that tab. Account, when signed in, shows the email and Sign out (US-A8), until FC-32 adds the full screen.
- **Auth opened from a tab** starts a new auth stack whose first screen has nothing to go back to inside that stack, so its header shows a Close button that returns to the tab.
- **New size token `tabBar` (64).** Toasts sit this far above the bottom safe area on tab screens ("above the tab bar", docs/05).
Consequences: The cart badge is ready in `TabBar` and gets its count from the cart query in FC-18. Search and Home stay placeholders until FC-16 and FC-15.

## ADR-027: Home screen (FC-15)

Status: accepted
Context: US-01 asks for category chips, a deals rail and a "Buy again" rail, with skeletons while loading and cached data on return. Cart (FC-18), product detail (FC-17), wishlist (FC-31) and saved addresses are not built yet.
Decision:
- **Catalog reads live in `@freshcart/api`** (`fetchCategories`, `fetchDeals`, `fetchPopular`, `fetchBuyAgain`) and parse rows through the existing mappers. The TanStack hooks live in `apps/mobile/features/catalog/hooks` because they need the app's Supabase client; screens never touch the client.
- **Deals are products with a compare-at price; Popular excludes them**, so the same product does not appear twice on Home. Both are ordered by `popularity`.
- **Buy again** reads the shopper's last five non-cancelled orders (RLS limits them to their own) and lists each product once, newest first. The query is disabled for guests, so it never runs without a session.
- **Rails and the 12-card grid are plain ScrollView and View**, not FlashList. Both are short and fixed-length; FlashList comes with Search's paged list (FC-16), where it pays off.
- **The address chip is a delivery-time banner** ("Delivery in about 45 min") with no Change action. A control that opens nothing would break the accessibility rules; the address picker joins with saved addresses at checkout.
- **Card actions say "coming soon"** (toast) until FC-17, FC-18 and FC-31 wire them in `CatalogCard`. Search will reuse the same card.
- **The design-system preview screens are removed.** Storybook covers the components.
Consequences: Cached data shows instantly on return within the session. Showing it offline after a restart needs the persisted query cache from FC-20.

## ADR-028: Search (FC-16)

Status: accepted
Context: US-02 asks for a query 200 ms after typing stops, a result count, category and sort filters that survive back navigation, and an empty state that suggests categories. docs/04 planned `websearch_to_tsquery`.
Decision:
- **Prefix matching instead of `websearch_to_tsquery`.** Websearch syntax matches whole words only, so "ban" finds nothing until "bananas" is typed in full. `toPrefixQuery` turns the input into `ban:* & mil:*` for `to_tsquery('simple', …)`. It keeps only letters, combining marks (for Bangla vowel signs) and digits, so input cannot inject tsquery syntax, and it uses at most six terms. No migration is needed: the existing `search` column and GIN index serve prefix queries.
- **Offset paging, 24 per page,** ordered by the sort column and then `id`, so pages never repeat or skip a product. The exact count is requested on the first page only.
- **Filters live in route params** (`q`, `category`, `sort`), parsed field by field with the `ProductFilter` schema, so one bad param falls back on its own. Home's category chips link straight to them. The typed text stays local and is written to `q` once it settles; the write runs only when the text changes, never when `q` is changed from elsewhere.
- **Category filter by slug** through an inner join on `categories` (all categories are top level today).
- **FlashList v2** for the 2-column results. The search box, chips and count sit in its header, so the list is the screen's scroll view and the iOS large title still collapses.
- **New `SearchField` in `@freshcart/ui`**: search role, leading icon, clear button. The placeholder is not used as the label.
- **Previous results stay on screen** while the next query loads (`keepPreviousData`); the skeleton shows on first load only.
Consequences: Search ranks by the chosen sort, not by text relevance. Relevance ranking would need an RPC with `ts_rank`; revisit if the catalog grows.

## ADR-029: Product detail (FC-17)

Status: accepted
Context: US-03 lists image, name, unit, price and compare-at price, stock state ("Only N left" at 6 or fewer), description, stepper and wishlist heart. The cart mutation is FC-18 and the wishlist is FC-31.
Decision:
- **New `ProductDetail` schema** (`Product` plus `description` and `categoryName`) and `fetchProduct`, which returns `null` for a missing or hidden product, so the screen can say "no longer available" instead of showing an error.
- **`placeholderData`, not `initialData`, from list caches.** docs/04 planned `initialData`, but a list product has no description, and `initialData` would be cached as if it were complete. With placeholder data, the name, price and stock show at once, the description shows a skeleton, and the full record always loads.
- **Route `app/product/[id].tsx`** sits in the root stack over the tabs, with the shared `pushedScreenOptions` (back button, title style from the UI kit).
- **`ProductCartControls`** draws all three footer states now: Add to cart with price, a stepper capped at the stock left plus View cart, and Out of stock (disabled). The screen passes quantity 0 and "coming soon" handlers until FC-18 plugs in the cart. The wishlist heart asks guests to sign in first (US-A6) and returns them to the product.
Consequences: FC-18 wires `quantity`, `onAdd` and `onChangeQuantity` in `ProductDetailScreen` and `CatalogCard`; no layout work remains.

## ADR-030: Cart writes go through `set_cart_qty`; guests keep their cart on the device (FC-18)

Status: accepted
Context: US-10 asks for an optimistic add; US-11 asks that a quantity above the stock rolls back to the stock level with a message. docs/04 planned plain upserts on `cart_items`, which have no stock check, so nothing would ever report a shortage. US-A6 lets guests fill a cart, but `carts` belong to a signed-in user.
Decision:
- **One RPC, `set_cart_qty(p_product, p_qty)` (migration 0006).** It caps the quantity at `stock - reserved` for an active product, writes or deletes the line, and returns the stored quantity. The app sets its optimistic value first and, when the server stores less, rolls back to that number and says why. It runs as security invoker, so the existing RLS still decides whose cart is written; anon cannot execute it. Stock is not reserved: `place_order` locks and checks it again.
- **Guest cart on the device.** A guest's cart is product ids and quantities in a persisted Zustand store: client state, since no server holds it (CLAUDE.md rule 2). Prices and stock are always read live with `fetchProductsByIds`, never stored. The lines move to the server cart on sign-in (next PR).
- **Lines for retired products are dropped** from `fetchCart` (RLS hides them), and checkout cannot buy them anyway.
- **Tested before applying.** The pgTAP file ran against the hosted project with the migration inside the same rolled-back transaction, so nothing was created until the migration was applied.
- **Optimistic writes run one at a time** (one TanStack mutation scope), so fast taps reach the server in order; the cart refetches only after the last queued write settles.
- **Merge on sign-in adds** each guest line to the account line (capped at 99, then at stock by the RPC). A guest line leaves the device only after its write succeeds, so a retry never adds it twice.
- **The tab badge counts units** and bounces when the count goes up (US-10), still under reduce motion.
Consequences: Every cart write is one round trip that also validates stock. A guest's stock cap uses the last stock the app saw; the merge and checkout check again on the server.

## ADR-031: Cart screen, totals and coupon check (FC-19)

Status: accepted
Context: US-12 to US-14 ask for Undo on remove, free-delivery progress (5, else .99) and the FRESH10 coupon with an inline message for invalid codes. Shoppers cannot read `coupons` (no grants, 0002); the schema notes already planned a `validate_coupon` function.
Decision:
- **Migration 0007, `validate_coupon(p_code)`**: security definer, callable by anon and authenticated, returns the code's terms or no row when it is unknown, expired or used up. The minimum order is returned, not checked, because the subtotal changes after the code is applied: the cart says "Spend $X more to use FRESH10" instead. `place_order` checks everything again under a lock.
- **`computeTotals` mirrors `place_order`**: percent discounts round down to the cent, fixed discounts never exceed the subtotal, and free delivery is decided on the subtotal before the discount. The constants (3500, 299) are duplicated from SQL on purpose and covered by tests at 100%.
- **Only the code is client state** (`useCouponStore`); the coupon's terms are server state in TanStack Query, so a code that expires while applied shows "no longer valid" (CLAUDE.md rule 2).
- **Remove with Undo** removes at once and puts the old quantity back from the toast action, so a removal is never left half-done.
- **Checkout** asks guests to sign in and returns them to the cart; the button opens checkout when its ticket lands.
Consequences: Totals in the cart match what `place_order` charges. An offline cart (US-15) and the disabled Checkout offline come with FC-20.

## ADR-032: Offline cache and cart queue on AsyncStorage (FC-20)

Status: accepted
Context: US-15 asks that cart changes made offline are queued and replayed on reconnect with a banner that counts them; US-01 asks for cached data offline; US-34 blocks checkout offline. docs/02 planned MMKV for the persisted cache, but `react-native-mmkv` needs a development build and does not run in Expo Go, which is how the app is tested today.
Decision:
- **AsyncStorage for the persisted query cache**, through `@tanstack/query-async-storage-persister` in one file (`lib/queryPersistence.ts`). Moving to MMKV once there is a dev build changes only its `storage`. The cache lives for a day, has a version buster, and is wiped on sign-out with the in-memory cache, so the next person on the device never sees the previous cart. The session stays in SecureStore.
- **NetInfo drives `onlineManager`; AppState drives `focusManager`.** Offline, queries and account cart writes pause instead of failing.
- **Queued cart writes survive a restart.** Account writes have their own mutation key with defaults (the RPC call, then a cart refetch) registered before the cache is restored, and the provider resumes paused mutations once it is. Writes keep their single scope, so they replay in order. Guest writes run offline (`networkMode: 'always'`), since they only touch the device.
- **`Banner` in `@freshcart/ui`** and a `NetworkBanner` at the top of each screen's content: "You're offline. Showing saved data." with the queued count, then "Syncing N cart changes…" after reconnecting. Syncing only shows after an offline spell, so ordinary taps never flash it.
- **Checkout reads "Checkout needs a connection" and is disabled offline** (US-34).
- **Tests use `createTestQueryClient`** (no retries, no gc timers), which also ends Jest's long wait for open timers after the run.
Consequences: Catalog, cart and order data open offline after a restart. Switching to MMKV is a one-file change when the project moves to a development build (EAS Build, FC-45).

## ADR-033: i18n with bundled catalogues and a device-only language choice (FC-21)

Status: accepted
Context: docs/01 asks for English and Bangla with every string in i18n files and money formatted per locale; docs/02 names i18next and expo-localization. ADR-016 keeps i18n out of `@freshcart/ui` (apps pass translated props). The auth zod schemas in `packages/types` carry English error messages, and the admin shows them as is. `profiles.locale` exists (docs/03), but nothing reads it yet, and guests have no profile.
Decision:
- **i18next + react-i18next, one `translation` namespace, catalogues bundled** in `apps/mobile/locales/{en,bn}.json` and initialised synchronously in `lib/i18n.ts`, so the first frame is already translated. Keys are typed from the English catalogue (`types/i18next.d.ts`), so `t('a.typo')` fails typecheck.
- **Language order:** a choice made on the Account tab wins, else the first device language we ship, else English. The choice is client state in a persisted Zustand store (`features/settings/languageStore.ts`, AsyncStorage), and guests can use it too. **It stays on the device for now**: writing `profiles.locale` (for emails and push in their language) comes with the profile screen (FC-32).
- **Shared zod messages stay English** and are named once in `VALIDATION_MESSAGES`. The app maps each one to its `validation.*` key at the display edge (`validationMessage`), so `packages/types` and the admin stay free of i18n.
- **Counts use i18next plurals with `{{count, number}}`**, so Bangla shows Bangla digits (৩টি পণ্য) via `Intl`. Money goes through `formatMoney` with `FORMAT_LOCALES[language]` (`bn-BD`); the currency stays USD. The app calls `money(cents)` from `lib/money.ts`, and passes `formatLocale()` to `PriceTag` and `ProductCard`, which format their own prices.
- **Plain logic reads `i18n.t` at call time** (card labels, stock line, banner, cart toasts), and the components that call it use `useTranslation()`, so a language switch redraws them. A toast already on screen keeps its words until it fades.
- **Tests read English**: the Jest setup loads i18n and switches to `en`, and a catalogue test fails if a key or a placeholder is missing in either language.
- Shipped in two PRs: setup with auth, tabs, account and orders, then home, catalog, cart, network and money.
Consequences: Adding a string means adding it to both catalogues (the test enforces it). The Bangla copy is a first pass that still needs a native speaker's review for tone and length (docs/05: buttons must fit 30% longer text).

## ADR-034: Saved addresses with RPC writes and one default (FC-22)

Status: accepted
Context: Checkout (FC-23) needs a saved address to preselect, and US-50 lists Addresses under Account. `addresses` allows one default per user through the partial unique index `one_default_address`, and Postgres checks a unique index row by row, so moving the default with one `UPDATE` can fail half way. The PRD has no acceptance criteria beyond "list, add with map pin, set default".
Decision:
- **Writes go through two security-invoker RPCs** (migration 0008). `set_default_address(p_id)` clears the old default, then sets the new one; `add_address(...)` trims and checks the fields (`invalid_address`), and makes the first address, or one added with `p_make_default`, the default. Both lock the caller's profile row, so two devices at once wait rather than fail. RLS still decides whose rows they touch; another user's id fails as `address_invalid`, like an unknown one.
- **Optional RPC arguments have SQL defaults and come last**, so the generated client types let callers leave them out instead of sending `null`.
- **The default is chosen with `OptionCard`s in a radiogroup** on the Addresses screen (pushed in the Account tab). The change shows at once and rolls back with a toast on failure. The mutation runs with `networkMode: 'always'`: offline it fails and rolls back straight away, rather than queue a write with no stored mutation function, which a restart could not replay (compare ADR-032).
- **`OptionCard` joins `@freshcart/ui`** (docs/05) as the one choice card for addresses, slots and payment: radio or checkbox role, and a disabled state that shows and announces its reason (US-31).
- **Adding uses a fixed centre pin over a moving map** (`react-native-maps`: Apple Maps on iOS, Google Maps on Android), which is easier to aim than dragging a small marker. "Use my location" (`expo-location`, while in use only) animates the map there. Where the map settles, the street and city are filled in by reverse geocoding, but never over a field the shopper typed in (react-hook-form's dirty state). The map ignores its first settle, so an untouched map leaves no pin. It opens on central Dhaka, the demo's delivery area.
- **The pin is optional.** The form alone (name with Home/Work chips, street, optional second line, city, make default) is a complete address, so screen reader users never need the map. Field limits live once in `AddressForm` (`packages/types`) and match `add_address`. The pin is rounded to 5 decimals (about 1 m).
- **Android release builds need `GOOGLE_MAPS_ANDROID_API_KEY`** (EAS env, restricted to the package and signing key, docs/09); Expo Go and iOS need no key.
- **Edit and delete wait for FC-32** (Account). Shipped in two PRs: list and default, then add with a map pin.
Consequences: Checkout can trust that a user with addresses has exactly one default. The hosted project needs migration 0008 (`supabase db push`) before the app can set a default there; `db.ts` was updated by hand to match, and `pnpm gen:types` should leave it unchanged.

## ADR-035: Checkout as a hand-written machine with a per-account draft (FC-23)

Status: accepted
Context: US-30 asks for three checkout steps where Continue waits for a valid step and Back keeps choices; US-35 asks that a killed app resumes at the same step. docs/07 asks for 100% coverage of the machine, and docs/06 puts the draft in Zustand with MMKV.
Decision:
- **A typed reducer, not a library** (`features/checkout/logic/machine.ts`). Three steps and six events do not need XState. The state is the step plus `addressId`, `slotId` and `payMethod`; a step opens only when every earlier step is complete, Back keeps everything, and a refused or empty event returns the same object, so callers can skip work. `firstIncompleteStep()` sends a deep link to the right step. Placing the order is not an event: it is a server call (FC-25) that needs `isComplete`.
- **The draft is Zustand persisted to AsyncStorage** (`features/checkout/draftStore.ts`), like the query cache in ADR-032, because MMKV does not run in Expo Go; this departs from docs/06 until the move to a dev build. The steps and the stored shape are zod schemas in `packages/types` (`CheckoutStep`, `CheckoutDraft`), so a damaged or older draft is dropped on load, not trusted.
- **A draft belongs to one account and lasts a day.** Another account on the device, or a draft older than 24 hours, starts from the address step, since slots and stock will have moved on. Sign-out clears it, and a placed order will (FC-25). Refused events do not refresh its age.
- **`StepIndicator` joins `@freshcart/ui`**: a bar and name per step, announced once as a progress bar with a value such as "Step 2 of 3, Delivery". The app passes the translated names and value (ADR-016).
- **One `app/checkout.tsx` route, not `checkout/[step]`** as docs/02 first drew it. The step lives in the draft, so a checkout reopened at Payment would otherwise have no Address and Delivery screens beneath it, and Back would leave checkout. Instead Back (header and Android) steps back through `usePreventRemove` and leaves only from the Address step; the iOS swipe is off after it. A guest who taps Checkout signs in and returns to `/checkout`, as the docs/02 navigation map shows.
- **The add-address route moves out of the Account tab** to `app/addresses/new.tsx`, so checkout can push it and Back returns to checkout, not to the Account tab.
- **Placeholders, since filled:** the Delivery step until FC-24, and Place order until FC-25.
- Shipped in two PRs: the machine, the draft and the indicator, then the checkout screens and routes.
Consequences: Checkout reopens where it was left for the same account on the same device within a day. The screens read and change checkout only through the draft store, so no step can be skipped from the UI. A deep link names checkout, not a step; the draft decides which step it opens on.

## ADR-036: Delivery slots on the store's clock, generated daily (FC-24)

Status: accepted
Context: The seed wrote one week of slots on the day it ran, at 08:00 to 20:00 UTC, so a hosted project had no slots a week later, and those it had fell at 14:00 to 02:00 in Dhaka, where the demo delivers. docs/04 lists `useSlots(day)` reading `delivery_slots` directly, which leaves the app to work out where a Dhaka day starts in UTC.
Decision:
- **The store keeps Dhaka time** (`store_time_zone()`, migration 0009). Slots are six two-hour windows from 08:00 to 20:00 local time, and a "day" is a local day, whatever the device's time zone.
- **`ensure_delivery_slots()` tops up the next seven days**, and a daily `pg_cron` job runs it at 00:05 in Dhaka. A unique `(zone, starts_at)` index makes it safe to run any number of times. It is security definer and closed to shoppers. The seed calls it too. The migration drops unbooked future slots left on the old UTC hours.
- **The app reads one day through `slots_for_day(p_day)`**, not the table: the server turns the local day into a UTC range and leaves out slots that have started, the rule `place_order` books by. Full slots come back with nothing remaining, so the picker can show them as Full (US-31). It returns table rows, so the existing `Slot` schema and `mapSlot` apply.
- **Live availability is polling, not Realtime** (PR 2): staleTime 30 s, a refetch on focus, and a refetch every 30 s while the Delivery step is open. Capacity changes a few times an hour, and `place_order` checks the slot again under a lock, so a stale "1 spot left" costs at most a retry. Realtime would mean adding `delivery_slots` to the publication for little gain.
- **The picker** (`features/checkout/steps/SlotStep.tsx`): day chips for today and the next six days ("Today", "Tomorrow", then the date in the shopper's language), then that day's slots as `OptionCard`s two to a row, with hours on the Dhaka clock. A slot with three spots or fewer says how many are left; a full one stays in place, disabled and announced as Full.
- **The draft keeps the chosen slot's day** (`slotDay` in `CheckoutState` and `CheckoutDraft`), so a resumed checkout opens the picker on that day, and Continue can check the slot without fetching the whole week. Drafts saved before this load with no day and open on today. Continue on Delivery also needs the chosen slot to still have room and not have started; if it fills up, the picker says so and asks for another.
- Shipped in two PRs: the slots and the RPC, then the picker.
Consequences: The hosted project needs `supabase db push`, which enables `pg_cron` and fills the coming week. A second store or zone would mean a zone argument and a time zone per zone; until then both are fixed.

## ADR-037: Placing orders: a repeat-safe RPC, coded errors, cash first (FC-25)

Status: accepted
Context: `place_order` (0003) was atomic but raised plain text such as `out_of_stock: Milk, Eggs`, which breaks on a product name with a comma, and it placed a new order on every call. docs/04 lets network errors retry up to 3 times, so a request that timed out after the order was written could place it twice. Card payment needs a Stripe PaymentIntent, which is FC-26's work along with PaymentSheet and the webhook.
Decision:
- **A request id makes placing an order repeat-safe** (migration 0010). The app makes one per checkout attempt and sends it again on retry; `orders.request_id` is unique per shopper, and the same id returns the order already placed. `place_order` locks the shopper's `carts` row first, so a double tap or a second device waits and then gets that order instead of racing.
- **Errors are codes.** The message is the code alone, with its own SQLSTATE where one fits, and `out_of_stock` lists product names as JSON in DETAIL. The Edge Function maps them to docs/04's statuses; every error body is a `PlaceOrderError` from `packages/types`.
- **The Edge Function shares the app's schemas.** `supabase/functions/place-order` imports `@freshcart/types` through its `deno.json` import map (with `sloppy-imports`, since the package uses extensionless imports), so the body is checked by the same `PlaceOrderInput` as the app. The request handling lives in `handler.ts` with the RPC injected, and Deno tests cover each status; `functions.yml` runs them in CI, as Deno is not installed on the development machine.
- **`AppError` arrives** in `packages/api/src/errors.ts` as docs/04 describes. `placeOrder()` marks only network failures and 5xx as retryable, which is now safe because of the request id.
- **Cash first.** Until FC-26 the function refused card orders before anything was booked, so no unpaid card order held stock or a slot. FC-26 lifts this (ADR-038).
- **In the app** (`features/checkout/hooks/usePlaceOrder.ts`): never optimistic and not queued offline (`networkMode: 'always'`); network failures and 5xx are retried twice. The request id is made with `expo-crypto`'s `randomUUID()` (it runs in Expo Go) and kept in the checkout draft, so it survives a restart; the draft is cleared once the order is placed. Card stays disabled on the Payment step with "coming soon".
- **A refusal goes back to what can fix it:** out of stock or an empty cart to the cart, naming the products; a full slot to the Delivery step with fresh slots; a removed address to the Address step; a coupon that no longer applies is dropped, and the shopper stays to see the new total.
- **Order placed replaces checkout** (`app/order-placed.tsx`), with no back button or swipe. It shows the number, the delivery time and the cash to pay, from the place-order answer passed as route params and checked again there. "View orders" and "Keep shopping" lead on; FC-27 adds tracking.
- Shipped in two PRs: the server side, then the app.
Consequences: Deploying needs `supabase db push` and `supabase functions deploy place-order`. The deploy bundler follows the import map outside `supabase/functions` but ignores `sloppy-imports`, so each function's import map also maps the package's two extensionless imports (`src/schemas`, `src/db`) to their `.ts` files; without that the first deploy failed with "Module not found". If that ever stops working, the fallback is to copy the two schemas into `supabase/functions/_shared` with a test that they match. FC-26 removes the card refusal and returns a PaymentIntent client secret.

## ADR-038: Card payments with Stripe: repeat-safe webhook, unpaid orders released (FC-26)

Status: accepted
Context: US-32 asks for Stripe PaymentSheet in test mode. docs/02's checkout sequence places the order, creates a PaymentIntent, confirms it in the app and marks the order paid from Stripe's webhook. Stripe may deliver an event more than once, out of order, or after hours of retries. A card order that is never paid holds stock and a delivery slot.
Decision:
- **place-order makes the PaymentIntent after placing the order**, with Stripe's idempotency key `order-<order id>`: a repeated request (the FC-25 request id) gets the same intent and secret back. The intent is recorded by `attach_payment` as the service role. If Stripe cannot be reached the function answers 502 `payment_unavailable`; the order exists, unpaid, and the same request again tries the payment again.
- **The webhook is the only way an order becomes paid by card.** `stripe-webhook` checks the signature on the raw body (Web Crypto, since the runtime has no Node crypto) and applies the event through `record_payment`, which locks the payment and order rows and is safe to repeat: a duplicate success changes nothing, a failure never undoes a success. Errors answer 500 so Stripe retries.
- **Unpaid card orders are cancelled after 30 minutes** by `cancel_unpaid_orders` on `pg_cron` every 5 minutes; the status trigger releases their stock and slot. A payment that succeeds after that is reported as `late`, refunded (idempotency key `refund-<intent id>`) and recorded; `late` keeps being reported until the refund is recorded, so a refund that failed is tried again on Stripe's next delivery.
- **Secrets stay in the functions** (CLAUDE.md rule 7): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and the service-role key are read when first needed, so cash orders still work where Stripe is not set up. Shared clients live in `supabase/functions/_shared`. Currency is USD, as everywhere (ADR-033).
- **Tests:** pgTAP covers the three functions; Deno tests cover both handlers with injected calls, and signature checking against Stripe's own library with a test-signed event.
- **Cards only** (`payment_method_types: ['card']`): PaymentSheet takes them, 3-D Secure included, without methods that leave the app for another site. Stripe's return link after a bank's check is handed to Stripe in `app/+native-intent.tsx`, and the shopper stays in checkout.
- **In the app** the sheet opens as soon as the card order is placed. Paid, the Order placed screen says so. Closed or declined, the draft keeps the request id and is marked as awaiting payment (client state; no order data is copied into it): checkout stays on the payment step with Finish paying, which sends the same request again and reopens the sheet, also after a restart; an empty cart leads back to it. The order is paid when the webhook says so, never because the app does.
- **No payment for an expired order** (migration 0012): `attach_payment` refuses an order already cancelled, so Finish paying after 30 minutes gets 409 `order_expired`, and the app says the order was cancelled.
- **Card needs the publishable key** (`EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`); without it the card option is off and cash still works.
- Shipped in two PRs: the server, then the app (PaymentSheet, Finish paying, card enabled).
Consequences: Setting up needs a Stripe test account, two secrets, a webhook endpoint and `stripe-webhook` deployed with `--no-verify-jwt` (supabase/README.md). A shopper who pays on a second try within 30 minutes keeps the order; after that the order is gone and the money comes back.

## ADR-039: Order tracking: events merged by id, arrival time from the slot (FC-27)

Status: accepted
Context: US-40 asks for an ETA and a 5-step timeline that updates live. Status changes are `order_events` rows, already published to Supabase Realtime and readable only by the order's shopper or an admin (0002, 0003). Realtime may repeat an event, send one the first read already returned, or miss events while the phone is offline. There is no rider location to estimate minutes from.
Decision:
- **Read, then listen.** The screen reads the order (`fetchOrder`: lines, slot and address in one select) and its events, then listens on channel `order:{id}` for new ones (`subscribeOrderEvents`). Each event is merged into the cached list by id and kept in time order (`mergeOrderEvents`), so repeats are harmless. Each time the channel connects, first or again, the events are read again, so nothing missed while offline is lost.
- **No migration.** The tables are already in the Realtime publication, and RLS already limits them to the shopper and admins.
- **The arrival time comes from the delivery slot**: the slot window until the order leaves, "by" the slot's end once it is out for delivery, and the delivery time after. It is honest about what the store knows, unlike the prototype's minute counts.
- **Cash orders start as `paid`** (0010), so their second step reads "Order confirmed" with pay-on-delivery, not "Payment confirmed".
- **`Timeline` in `@freshcart/ui`**, as docs/05 lists it: the icon and the spoken state words are passed in, so the package stays free of icons and translations.
- Shipped in two PRs: data and component, then the screen.
Consequences: Statuses move only when an admin (FC-35) or the webhook inserts an event; until FC-35, a row added in the SQL editor moves the timeline. Delivery times are only as good as the slot.

## ADR-040: Push on status changes: database → pg_net → notify → Expo (FC-28)

Status: accepted
Context: US-41 asks for a push on each order status change, when the shopper wants them. A status change is an `order_events` insert, made by the admin app (FC-35), the Stripe webhook or the cleanup job, so the push has to start in the database. docs/04 named a "database webhook"; the dashboard setup for those is not in the migrations, and an Edge Function URL differs per project.
Decision:
- **A trigger with `pg_net`** (0013) queues the call after each insert. It never makes the insert wait, and any failure only logs a warning: a lost push is better than a lost status change.
- **URL and secret in Vault** (`notify_url`, `notify_secret`), set once per project in the SQL editor (supabase/README). Nothing project-specific is in the repo, and without them the trigger does nothing, so local databases, CI and fresh projects work unchanged.
- **`notify` checks a shared secret** (`X-Notify-Secret`, compared in constant time) and is deployed with `--no-verify-jwt`: a service-role key in Vault would give the database's caller far more than it needs.
- **What is pushed:** every status after the order is placed, in `profiles.locale` (en or bn, else English). Not the event written as the order is placed (the shopper is on the Order placed screen) and not `pending_payment`. The push carries `/orders/{id}/track`, so a tap opens tracking. Texts live in the function, since the server sends them.
- **One device per profile** (`profiles.push_token`), as in docs/03: pushes go to the phone that registered last. A device Expo reports as `DeviceNotRegistered` is forgotten, only if the profile still holds that token. Several devices per account would need a token table; not needed yet.
- **Delivery is best effort.** `pg_net` does not retry; a status the push missed is still on the tracking screen, which reads events again on every reconnect (ADR-039).
- Shipped in two PRs: the server, then the app (permission, token registration, the toggle, opening tracking on tap).
Consequences: Real pushes need a development build (Android Expo Go cannot receive them) and an EAS project for push tokens. Until then the function is checked by its tests, and by calling it with the secret.

## ADR-041: Asking for push permission, and the token at sign-out (FC-28)

Status: accepted
Context: ADR-040 sends a push to the token on the profile. The app has to get that token, which needs the system's permission, and iOS shows its prompt only once: asked at launch, before a shopper has ordered anything, it is easily refused for good. The profile holds one token, so a phone that signs out must stop getting the account's pushes without cutting off another phone that registered since.
Decision:
- **The app asks in two places only:** on Order placed, the first time (signed in, never asked, order updates on), and when the shopper turns Order updates on in Account. If the system can no longer ask, the switch shows a toast that opens Settings. Launch and sign-in never prompt.
- **Registration never prompts.** While signed in, the app saves its token at launch, on each return to the app (permission may have been given in Settings) and when the system replaces the token; once per launch unless it changes. No token without permission, an EAS project id or Expo's servers; then nothing is saved and nothing fails.
- **The token is saved whatever the switch says.** `notify` checks `notify_orders` before each push (ADR-040), so the switch is one column and turning it back on needs no new token.
- **Sign-out forgets this device's token** with `forgetPushToken`, which clears it only while the profile still holds that exact token. It runs before the session ends, waits at most 3 s and never blocks sign-out; if it fails, the next account to register on the phone replaces the token.
- **A tapped push opens tracking only for `/orders/{uuid}/track`.** Its data is checked before it routes, and it waits for the auth gate so the gate's redirect cannot replace the screen.
Consequences: Pushes reach a phone only in a development or store build with an EAS project id (`eas init`, FC-45). In Expo Go and in CI the app runs as before and saves no token. A phone that signs out offline may keep getting the last account's pushes until another account registers on it or Expo reports the token gone.

## ADR-042: Mobile E2E in CI: local Supabase, Gradle build, cash checkout (FC-29)

Status: accepted
Context: docs/07 and docs/09 planned `checkout.yaml` paying by card 4242, on an EAS `e2e` build. There is no EAS project yet (FC-45). A card payment in CI would need the Stripe secret key as a GitHub secret, the Stripe CLI forwarding webhooks to the runner, and Maestro driving Stripe's own payment sheet. Docker and an emulator cannot run on the development machine (ADR-019), so the flow only runs on GitHub.
Decision:
- **Cash for now.** The flow signs in, searches "milk", adds 12 Organic Whole milk ($21.48, over FRESH10's $20 minimum), applies FRESH10, checks out with the default address, the first free slot and cash, and expects "Order confirmed" on tracking. Card payment is covered by unit and Deno tests (ADR-038) and becomes its own flow later.
- **Local Supabase on the runner.** `supabase start` gives the migrations, the seed (riya@freshcart.test with a default address, FRESH10 unused by her), Mailpit and the Edge Functions. Cash orders need no function secrets. No test touches the hosted project.
- **The sign-in code comes from Mailpit.** `e2e/scripts/otp.js` reads the newest email to the test address through Mailpit's API. Local email templates (`supabase/templates/`) carry `{{ .Token }}`, as the hosted project's do (ADR-024).
- **Gradle, not EAS.** `expo prebuild` and `./gradlew assembleRelease` (x86_64 only) on the runner: no Expo account or token, and the bundle is inside the APK, so the emulator needs no Metro.
- **Plain HTTP only in E2E builds.** The emulator reaches the runner at `http://10.0.2.2:54321`; with `EXPO_PUBLIC_APP_ENV=e2e`, `app.config.ts` adds `expo-build-properties` with `usesCleartextTraffic`. Every other build stays HTTPS only, and a test checks it.
- **When it runs.** Pushes to `Upstream` that touch the app, the packages or `supabase/`; pull requests labelled `e2e`; and by hand. About 40 minutes, so not on every PR.
- **Notifications are allowed at launch** (`permissions: all: allow`), so Order placed shows no system prompt; without an EAS project id the app saves no push token (ADR-041).
Consequences: Each change to the flow is tested by pushing and reading the uploaded report and screenshots. Seed changes to riya, her address, FRESH10 or milk prices can break the flow. Once EAS exists (FC-45), the build step can move to the `e2e` profile.

## ADR-043: Order details and history (FC-30)

Status: accepted
Context: US-42 to US-44 ask for order history, order details at the price paid, and reorder. Tracking (FC-27) already reads one order with its lines, slot and address (`fetchOrder` → `TrackedOrder`).
Decision:
- **Details reuse tracking's query.** `/orders/[id]` reads `useOrder(id)`, the same `qk.order(id)` entry as `/orders/[id]/track`, so moving between them reads nothing twice and the cached order shows offline. `OrderGate` holds the not-found, error and loading states for both screens.
- **Prices are the order's snapshots** (`order_items.unit_price_cents`, `name_snapshot`, `unit_snapshot`) and the totals are the order's own columns, never recomputed from today's catalog.
- **Get help is a placeholder.** There is no support channel yet; the button says help is coming and gives the order number to quote. A real flow (email or chat with the order id) replaces it later.
- **Three PRs:** details, then history (infinite list linking to details and tracking), then reorder (an RPC returning what was added and what was not).
- **Reorder is one RPC** (`reorder`, migration 0014), not an Edge Function: it needs no secret, and one statement per line keeps stock checks and writes together, like `set_cart_qty`. Each line is added on top of the cart, capped at the stock left and at 99. A line with nothing left is reported by the name it was bought under, since the product may have been renamed or retired. A line the cart already holds in full is neither added nor reported.
- **The user is checked, not only RLS.** RLS lets an admin read every order; `reorder` takes only the caller's own.
- **Today's prices.** Reordered lines are cart lines, priced as now; the old order keeps what was paid.
- **Where the button is.** On a history card a live order offers Track order and a finished one Reorder: three buttons do not fit a card at 44 pt in Bangla. Details always offer Reorder (primary once the order is over).
- **What the shopper hears:** one toast. "Added N items" with View cart; the out-of-stock names appended when there are any; "None of these are available now" when nothing went in.
Consequences: Details and tracking share a cache entry and its staleness. "Get help" does not yet reach anyone. `db.ts` gained `reorder` by hand, as `gen:types` reads the hosted project; regenerate once 0014 is pushed there.

## ADR-044: Wishlist (FC-31)

Status: accepted
Context: US-20 and US-21 ask for hearts that save products optimistically, and a wishlist screen with prices, a "Price dropped" badge, Add per product and "Add all to cart". docs/04 listed `useMoveAllToCart()` as a batch upsert in one request; docs/02 put the screen at `app/wishlist.tsx`.
Decision:
- **Hearts write the table directly** (`favorites`, RLS "own favorites"): save is an upsert that ignores duplicates, so a replayed or doubled tap keeps the first saved price; remove is a delete. Both are optimistic on `qk.favorites()` and use the cart's offline pattern: `networkMode: 'online'`, one mutation scope, defaults registered at startup so a write queued before the app closed replays. The user id travels with the write, so a replay needs nothing from the screen.
- **Guests** tapping a heart sign in and come back to that product's page (US-A6), where the heart is one tap away; the tap itself is not replayed.
- **"Price dropped"** shows when today's price is below the price when saved, or the product is on offer; the higher of the two earlier prices is struck through.
- **"Add all to cart" is one RPC** (`wishlist_to_cart`, migration 0015), not a client-side batch upsert: only the server knows the stock, and RLS on `cart_items` would still need the cart id. Each saved product the cart lacks goes in at 1; a line the cart already holds is left alone, so a second tap adds nothing. It returns the reorder shape, so reorder and the wishlist share one toast (`showAddManyToast`, strings under `cart.addMany`). The wishlist is kept: shoppers buy the same things again. Renamed `useAddAllToCart` because nothing is moved.
- **The screen lives in the Account tab** (`/account/wishlist`), like Addresses (ADR-034), so the tab bar stays and back returns to Account.
Consequences: The "Syncing" banner counts queued cart writes only; queued wishlist writes replay without it. A guest's heart tap is not remembered across sign-in. `db.ts` gained `wishlist_to_cart` by hand; regenerate once 0015 is pushed.

## ADR-045: Account hub (FC-32)

Status: accepted
Context: US-50 asks for a profile, counts (orders, wishlist, saved with deals) and menus for history, wishlist, buy again, addresses, payments, notifications, language, help and sign out. Two pieces were deferred here: profile editing with `profiles.locale` (ADR-033) and address edit and delete (ADR-034).
Decision:
- **Three PRs:** the hub (header, counts, menus), then edit profile (name, phone, and the language choice written to `profiles.locale`), then address edit and delete.
- **Counts in one RPC** (`account_summary`, migration 0016) rather than paging through order history: the order count, coupon savings and the newest order not cancelled. It filters on `auth.uid()` because RLS lets an admin read every order. Its key sits under `['orders']`, so placing an order refreshes it like the Buy again rail. The wishlist count comes from `useFavorites()`, already cached.
- **"Saved with deals" is coupon savings only** (`orders.discount_cents` on orders not cancelled). Compare-at savings are not stored on order lines, so they are not counted; adding a compare-at snapshot to `order_items` would make them countable later.
- **Buy again repeats the last order** with `useReorder` (ADR-043), as the prototype's "Last order" does. Hidden before a first order.
- **Order history** switches to the Orders tab for now; FC-33 makes it a pushed screen with a back button to Account (done, ADR-047).
- **Payment methods is information, not a screen:** cards go through Stripe PaymentSheet at checkout and nothing is saved (no Stripe customer), so the row says so and does not open anything.
- **Help is a placeholder toast**, like Get help on order details (ADR-043), until there is a support channel.
- **Header:** initials (decorative, hidden from screen readers) from the name, else the email's first letter; the name as the header, or "Your account" when none is set; email and phone below. A new `avatar` size token (56 pt) sizes the circle.
- **Edit profile** (`/account/profile`, pushed in the Account tab, opened by the pencil on the header): name and phone with the sign-up rules (`FullName`, `OptionalPhone` shared with `SignUpForm`); an emptied phone is saved as null. The email is shown, not editable: it is the sign-in identity, and changing it needs a confirmation flow. Saving waits for the server, then updates the cached profile and goes back with a toast; offline it fails at once with an inline message.
- **Language on the profile:** a signed-in choice is also written to `profiles.locale` (closing ADR-033's open point), for emails and pushes. The device copy still decides the app's language, so a failed write is silent and changes nothing on screen; the next choice writes again. A profile's locale is not pulled back to a new device.
Consequences: Savings under-report deals bought at a compare-at price. Help and payments do nothing yet. `db.ts` gained `account_summary` by hand; regenerate once 0016 is pushed. `profiles.locale` can lag the device when the write fails.

## ADR-046: Editing and deleting saved addresses (FC-32)

Status: accepted
Context: ADR-034 left edit and delete for FC-32. `orders.address_id` references `addresses` with no `on delete`, and order details and tracking read the delivery address through it, so deleting a used address would fail, and editing one in place would rewrite where past orders say they went.
Decision:
- **Archive, don't rewrite.** `addresses.archived_at` marks a row kept only for its orders. `update_address` changes an unused address in place, but archives a used one and inserts the edit as a new row with its default flag; `delete_address` removes an unused address and archives a used one. The list (`fetchAddresses`) leaves archived rows out; orders still read them. Snapshotting the address onto `orders` would also work, but needs a backfill and changes every order read; archiving keeps orders as they are.
- **The default survives a delete:** the oldest address left becomes the default, so checkout still has one to preselect. An archived row is never the default (check constraint).
- **No new order to an archived address**, enforced by a trigger on `orders` rather than a third copy of `place_order`. It raises the existing `address_invalid`, which `place-order` already maps to 409. A checkout draft holding an edited or deleted id already falls back to the default, since the address step re-picks when its id is not in the list.
- **RPCs, not table writes,** for the same locking and checks as `add_address` (ADR-034). Direct table writes stay allowed by RLS as before; a direct delete of a used address still fails on the foreign key.
- **UI:** a pencil beside each card on Addresses opens `/addresses/[id]`, the add screen in edit mode: fields and pin start from the address, "make default" stays on the list, and Delete (a quieter button under Save) asks first with a native alert that says past orders keep the address. Both writes wait for the server and fail at once offline, like adding.
Consequences: An edit can change an address's id; caches holding the old id (the checkout draft) recover by re-picking. Archived rows accumulate per user; they are few and small. `db.ts` gained the column and both functions by hand; regenerate once 0017 is pushed.

## ADR-047: Back buttons for screens opened from Account (FC-33)

Status: accepted
Context: US-51 says screens opened from Account show a back button to Account, and docs/05 §3 lists "Orders when opened from Account" as a pushed screen. Wishlist, Addresses and Edit profile already push inside the Account tab (ADR-034, ADR-044, ADR-045), but Order history and the orders count switched to the Orders tab. The back label was the English constant "Back" in `pushedScreenOptions`.
Decision:
- **Orders from Account is a second route to the same screen:** `(tabs)/account/orders` renders `OrdersScreen` with the pushed header, titled "Order history". The Account tab stays selected, Back returns to Account, and pressing the Account tab pops to its root (ADR-026). The Orders tab keeps its own root. Both share `qk.orders()`, so nothing is read twice.
- **Screens opened from these stay where they are:** order details, tracking, product and the address editor are root-level pushed screens, so Back returns to whatever opened them, inside Account or not. Moving them into each tab would need one copy per tab for no visible gain.
- **The back label follows the app language.** `backTitleOptions(t('common.back'))` is set as `screenOptions` on the root stack and on every tab stack, so each pushed screen gets it and it changes with the language; `pushedScreenOptions` no longer sets it. Android shows only the arrow.
Consequences: Two URLs show order history (`/orders` and `/account/orders`); deep links use `/orders`.

## ADR-048: Admin sign-in and role check (FC-34)

Status: accepted
Context: US-63 says only `role = 'admin'` can open the admin. docs/09 rules out a service-role key in the admin: actions run as the signed-in admin under RLS. Next.js 16 renamed middleware to `proxy.ts`, and its auth guide recommends an optimistic check there plus a real check in a data access layer.
Decision:
- **Session in cookies with `@supabase/ssr`.** `lib/supabase/server.ts` makes one client per request over Next's cookie store; `lib/supabase/proxySession.ts` refreshes tokens in the proxy and writes them to both request and response, with the no-store headers Supabase asks for. The mobile client factory in `packages/api` is untouched; the admin passes the same typed client (`FreshCartClient`) to the shared api functions.
- **Two layers of checks.** `proxy.ts` only asks whether a session exists (`getClaims()`, which verifies the token): signed-out visitors go to `/sign-in?next=…`, signed-in ones away from sign in. `requireAdmin()` in `features/auth/dal.ts` verifies the user with Supabase Auth (`getUser()`), reads `profiles.role` and sends anyone else to `/no-access`. Every admin page and server action calls it first; RLS still guards every query. An unreadable profile counts as not an admin.
- **Sign in by emailed code**, the same as the app (`sendSignInCode`, `verifyEmailCode`, so no new accounts are created here), as Server Actions with `useActionState`: the cookies are written on the server, and the form works before scripts load. `next` is followed only when it is a path inside the admin. Errors are announced (`role="alert"`) and tied to their field.
- **No access** names the signed-in account and offers Sign out, so a manager can switch accounts. Sign out ends only this browser's session (`scope: 'local'`).
- **English only** in the admin; the auth messages live in `features/auth/messages.ts`.
- **Two PRs:** auth first (pages stay plain), then the sidebar layout.
- **Sidebar layout (PR 2).** The pages live in an `app/(dashboard)` route group whose `layout.tsx` calls `requireAdmin()` and draws `DashboardShell`: a skip link to `#main`, the sidebar (`nav` labelled "Admin", the current page marked with `aria-current="page"`), the signed-in email and Sign out. Pages still call `requireAdmin()` themselves, because a layout does not re-run on every navigation. The nav items live in `features/shell/nav.ts`; Orders, Inventory and Products show a "coming soon" panel until FC-35 to FC-37, and Overview waits for FC-38.
Consequences: Making someone an admin is still a database change (`profiles.role`, guarded by the role trigger, migration 0002). The proxy calls Supabase on every page request to verify or refresh the token. A Playwright sign-in flow joins with FC-39.

## ADR-049: Admin orders board moves (FC-35)

Status: accepted
Context: US-60 asks for orders in columns by status, moved forward by a manager, with the shopper's app updating live. docs/03 says the caller inserts the `order_events` row after changing the status, which from the admin would be two requests: if the second failed, the shopper would never see the move or get its push. Two managers may also move the same card at once. The diagram also lets an admin cancel a paid order with a refund, which needs Stripe's secret key.
Decision:
- **One RPC per move.** `move_order(p_order, p_from, p_to)` (migration 0018) changes the status and writes the event in one transaction, as the admin under RLS, with no service-role key. It allows only the next step forward.
- **Moves name the status they start from.** The update applies only while the order is still at `p_from`; otherwise `stale_status`, and the board refreshes instead of skipping a step or moving an order twice.
- **One RPC for the board.** `order_board()` returns the cards with the customer's name, item count and slot, so the board loads in one round trip. Columns: Paid, Picking, Out for delivery, and Delivered for the last 24 hours, so the last column does not grow for ever. Unpaid orders are not on it: they are not the shop's to act on until paid.
- **No cancel on the board yet.** Cancelling a paid card order must refund it through Stripe, so it needs an Edge Function; it is left for a later ticket, as is cancelling cash orders, so both kinds behave the same.
- **Three PRs:** database and api, then the board with move buttons and Realtime, then drag and drop with keyboard support and the Playwright flow.
- **The board (PR 2).** `/orders` renders the first cards on the server (`fetchOrderBoard` as the admin) and hands them to a client `OrderBoard` as TanStack Query `initialData` (key `qk.orderBoard()`), so the page shows orders before scripts load and server state still lives in Query (rule 2). Each card's "Move to …" button moves it at once; a refusal puts it back, says why (`stale_status`: someone moved it first) and refetches. Focus follows the moved card and a polite live region announces the move, so a keyboard or screen reader user can keep going. Realtime on `orders` refetches the board on any change, except while this tab is saving a move, which refetches when it ends. Times show on the store clock (Asia/Dhaka) in a fixed locale, so server and browser render the same text. The admin takes `formatMoney` from `@freshcart/ui/format`, since the package root pulls in React Native components.
- **Drag and drop (PR 3).** Cards use the browser's own drag events, with no library. A card with a next step and no move being saved can be picked up; only the next column takes the drop, outlined while the drag lasts, with "Drop to move … to …" in it. A drop goes through the same `useMoveOrder` as the button, so the instant move, refusal, announcement and focus are the same. The "Move to …" button stays the keyboard and single-pointer way to move a card (WCAG 2.5.7), so there is no separate keyboard drag mode: dnd-kit's would repeat the button and its own announcements would talk over the board's. The strict jsx-a11y rule against pointer handlers on non-interactive elements is switched off on the card and the column only, with the reason beside it.
- **Playwright flow (PR 3).** `e2e/orders-board.spec.ts` (docs/07 flow 1) makes its own paid cash order for riya through PostgREST as local Supabase's service role, signs in as `admin@freshcart.test` with the code read from Mailpit, checks the board with axe, drags the card to Picking, and expects `order_events` to read paid, picking and the card to stay in Picking after a reload; the order and its slot are deleted afterwards, so the flow can run again. The helpers call PostgREST with `fetch` rather than supabase-js, which Playwright's loader failed to load on Node 22.17 ("Unexpected module status 3"). `admin-e2e.yml` builds the admin against local Supabase and runs the flows; like the other Docker workflows it only runs on GitHub (ADR-019).
Consequences: `order_events` keeps one row per move, which the shopper's timeline and push already read. The admin keeps the table-wide `update` grant on `orders` from 0002; the board itself only moves orders through `move_order`.

## ADR-050: Admin inventory table and stock edits (FC-36)

Status: accepted
Context: US-61 asks for stock edited inline, validated (≥ 0) and saved optimistically. `inventory` only checks `stock_qty >= 0`, but placed orders hold units in `reserved_qty`, and delivering one takes them out of `stock_qty` (0003): stock set below what is reserved would make that delivery fail. docs/05 asks for tables with a sticky header, sortable columns and inline edit. The installed TanStack Table is v9, whose features and row models are registered explicitly.
Decision:
- **No new SQL.** `fetchInventory()` reads `inventory` with its product and category in one select (an admin's RLS also sees hidden products). `setStock()` is a plain update under the "admin update stock" policy (0004), filtered by `reserved_qty <= new stock`, so the check and the write are one statement and an order placed meanwhile cannot be left short. When no row changes, one read tells `below_reserved` (with the count now reserved), `product_not_found` and `not_admin` apart. `StockEdit` (zod) refuses anything but a whole number from 0 to `MAX_STOCK` (99,999, a typo guard) before a request is sent. `updated_at` is stamped by the browser, as there is no trigger for it.
- **Last write wins** between two managers editing the same product: stock is a count someone has just checked on the shelf, so the newer count is the right one. Reservations are never overwritten, because only `stock_qty` is written.
- **The table.** `/inventory` renders the rows on the server and hands them to `InventoryTable` as Query `initialData` (`qk.inventory()`). TanStack Table v9 sorts (every column, ascending first, so the lowest stock comes first), searches names and categories, and pages 50 rows at a time; a save does not move the manager off their page (`autoResetPageIndex: false`). The header row is sticky and each header is a button with `aria-sort` on its `th`. Columns: product (unit, and "Hidden from the shop" for inactive ones), category, price, stock, reserved, and available (stock − reserved), flagged Low from 6 down, as the shop's "Only N left".
- **The stock cell** is a labelled text field ("Stock for <name>"). Enter, or leaving the field, saves a changed valid count; Escape puts the saved one back. A wrong count stays in the field, marked invalid, with its reason tied to it, and nothing is sent. A save shows at once and is announced politely; a refusal puts the old count back, shows why in an alert and refetches. The typed count stays shown until the save settles, so the old one never flashes back in between.
- **Jest and ES modules.** v9 ships ES modules only. next/jest lets a config add ignore patterns but not drop its `node_modules` one, so `jest.config.js` replaces the resolved list with one that lets `@tanstack/react-table` and `@tanstack/table-core` through the SWC transform.
- **Playwright flow** `e2e/inventory.spec.ts` (docs/07 flow 2): signs in, checks the page with axe, refuses -5 with its reason, saves a new count for Bananas, checks the database and the value after a reload, then puts the seeded count back.
Consequences: The shop sees a new count on its next product fetch; there is no Realtime on `inventory` in the admin yet, so a second manager sees another's edit on reload or after a refused save. Sorting by stock re-sorts after a save, so an edited row can move.

## ADR-051: Products from the admin: create, edit, hide, photos (FC-37)

Status: accepted
Context: docs/01 lists product CRUD with image upload to Storage for the admin. There was no Storage bucket. `order_items` and `cart_items` reference `products` without cascade, so deleting a product that was ever ordered or carted fails, and orders must keep their products anyway. A product without an `inventory` row would drop out of the inventory table and the shop's stock reads.
Decision:
- **Hide, never delete.** "Delete" is the "Show in the shop" switch (`is_active`). Hidden products are listed in the admin, cannot be found or bought (RLS and `place_order`), and stay in past orders. Any later hard delete would need its own rules for carts and favorites.
- **One RPC to create.** `create_product` (migration 0019) inserts the product and its stock row at 0 in one transaction, as the admin under RLS, with a unique slug made from the name in SQL (`-2`, `-3` when taken). Editing is a plain update; the slug never changes, so shop links keep working.
- **Photos in a public bucket.** `product-images` is public, limited to 2 MB of JPEG, PNG or WebP by the bucket itself; only admins write to it (Storage policies on `storage.objects`). The browser uploads straight to Storage with the admin's session, not through a Server Action (whose body limit is 1 MB). Each upload gets a new name under the product's id, so caches never show a stale photo; the replaced photo is removed afterwards, best effort. The details are saved before the photo, so a failed upload never loses them: the form says the details were saved and keeps the product open to try the photo again.
- **Money typed as text.** The form takes prices as "2.49" and turns them into cents with `priceTextToCents` (no float on the way), up to 99,999.99. `ProductForm` (zod, packages/types) gives a code per field; the admin turns codes into words and focuses the first wrong field.
- **Pages.** `/products` (server rendered list with photo, price and was-price, shown or hidden, Edit links; `?saved=<id>` confirms a save in a status message), `/products/new` and `/products/[id]` (the client `ProductForm`). Saving invalidates `qk.adminProducts()` and `qk.inventory()`.
- **Optimised photos.** `next.config.ts` allows the bucket's public path of our own Supabase URL in `images.remotePatterns`. Next 16 refuses to optimise images from local IPs; that is allowed only when the Supabase URL itself is local (local Supabase in development and CI).
- **`db.ts` by hand.** `create_product` was added to `packages/types/src/db.ts` by hand, as in ADR-034; `pnpm gen:types` after `supabase db push` should leave it unchanged.
Consequences: The hosted project needs `supabase db push` (bucket, policies, function) before the admin can add products or photos there. Photos are not resized on upload; the admin and the shop rely on image optimisation. No Playwright flow for products yet (docs/07 lists two admin flows).

## ADR-052: Admin Overview: today's sales by hour (FC-38)

Status: accepted
Context: US-62 asks for today's sales and orders by hour. docs/05 asks for Recharts with `brand` for the main series and `ink-muted` for comparison. The store keeps Dhaka time (ADR-036); the admin may be opened anywhere.
Decision:
- **One RPC.** `sales_by_hour()` (migration 0020) returns all 24 hours of the store's day with today's and yesterday's orders and revenue, and the store's current hour, in one call, as the admin under RLS. An order counts once paid and not cancelled, in the hour it was placed. The store's day and hour come from the database, so the page never depends on the browser's clock or time zone.
- **What the page shows.** Three tiles: revenue, orders and average order today, each with "Yesterday by this hour", which adds yesterday only up to the end of the current hour, so a morning is never compared with a whole day. Then two charts, revenue by hour and orders by hour: orders and revenue have different scales, so they are two charts, never one chart with two axes. Then the same numbers as a table, behind "Show the numbers as a table".
- **Telling today from yesterday.** Today is bars in `brand`; yesterday is a 2px line with dots in `ink-muted`. As a pair of colours alone they are too close for colour-blind readers (the palette validator: deutan ΔE 4.6 light, 5.6 dark), so the mark type differs, the legend names both with matching marks, the tooltip names both and the table carries every value. Bars are at most 24px wide with 4px rounded tops; grid lines are horizontal hairlines in `line`; no animation.
- **Colours from tokens.** Recharts sets colours as SVG attributes, where CSS variables do not apply, so `useChartColors` reads `brand`, `ink-muted`, `line` and `surface` from `@freshcart/ui/tokens` for the colour scheme in use (`prefers-color-scheme`, with the light values on the server). Dark mode uses the tokens' own dark values.
- **Fresh enough.** Server rendered, then a Query refetch every minute (`qk.salesToday()`, under `orders`). No Realtime: the Overview is glanced at, not worked in like the board.
Consequences: The hosted project needs `supabase db push` for `sales_by_hour`. `sales_by_hour` was added to `db.ts` by hand (ADR-034). Hours are store hours; a 23-hour or 25-hour day does not occur in Dhaka (no daylight saving). The charts were checked by tests and a production build, not by eye: no local Supabase to show real data.

## ADR-053: Signature motion stays on React Native `Animated` (FC-43)

Status: accepted
Context: ADR-016 chose React Native's `Animated` and left Reanimated to be revisited for the signature animations in FC-43. docs/05 §5 names four: the cart badge bump, the stepper expanding from the + button, the timeline step fill and a push banner drop-in. Reanimated still cannot run under jest-expo without patching module resolution.
Decision:
- **Stay on `Animated`.** Every signature moment is a short scale, opacity or delay sequence that the native driver runs off the JS thread; none needs gestures or layout animation, which is where Reanimated would earn its place. ADR-016 is kept, not superseded.
- **Stepper expand.** `ExpandIn` (new, `@freshcart/ui`) scales its child from 0.6 to 1 with a fade, 250 ms ease-out, from the right edge on `ProductCard` (where the + button was) and from the centre on product detail. `useJustAdded(id, quantity)` says when to play: only when the same product goes from 0 to more, so a screen that opens with the product in the cart, or a recycled list cell showing another product, never animates. `play` is read once at mount.
- **Timeline fill.** A step finished while the screen is open fills its line top to bottom (350 ms) and pops its check in (250 ms, slight overshoot); several steps finished at once play one after another. Nothing plays on first render or when going back.
- **Badge bump.** Unchanged from before, except the way back now eases in (docs/05: ease-out to enter, ease-in to exit).
- **Reduce motion from the first frame.** `useReducedMotion` keeps the last answer from the OS for components mounted later, so a stepper mounted after an add never starts moving before it learns motion is reduced. Under reduce motion each moment shows its end state at once.
- **No push banner yet.** The app shows no in-app banner for push (the OS shows notifications), so there is nothing to drop in; the moment stays in docs/05 for when one exists.
Consequences: Motion stays testable with jest-expo: tests check what plays by `testID` (`expand-in-playing`, `timeline-line-filling`) and `Animated.timing` calls. The motion has not been checked by eye on a device yet. A move to Reanimated still needs a working Jest setup first (ADR-016).

## ADR-054: Maestro sign-in and reorder flows (FC-44)

Status: accepted
Context: docs/07 lists three mobile flows. `checkout.yaml` (ADR-042) signed in with its own steps and took the newest email to riya from Mailpit. With more flows signing in as the same seeded shopper in one run, the newest email can be the previous flow's code, which is already used. The local auth config allowed 2 emails an hour.
Decision:
- **One sign-in, shared.** `e2e/subflows/sign-in.yaml` launches a fresh app, signs in by emailed code and waits for Home; every flow starts with it. `sign-in.yaml` is that plus a check that Account shows riya's name and Sign out.
- **Only a new code.** `scripts/inbox-mark.js` notes the newest email to the address before Send code; `otp.js` refuses that one and the flow's retry asks again until a newer email arrives.
- **Reorder from the newest order.** Account → Order history → the first Details → Reorder, then the toast's View cart and a subtotal. The newest order is the seeded delivered one, or the milk order when checkout ran first; both reorder the same way, and the toast may say everything is already in the cart.
- **A fixed order on one database.** `e2e/config.yaml` runs checkout, reorder, sign-in, continuing past a failure. Checkout needs riya's cart empty and reorder fills it; resetting the database between flows would add minutes to a 40-minute job.
- **More emails locally.** `auth.rate_limit.email_sent` in `supabase/config.jsonc` is 30 rather than 2, for local Supabase and CI only.
Consequences: `run-ci.sh` runs the whole folder and `pnpm e2e:mobile` runs the same flows in the same order. The flows have not run yet: there is no Maestro or emulator on the development machine (ADR-019), so FC-44 is ticked after the first green run on GitHub. A new flow that changes riya's cart must find its place in `flowsOrder`.

## ADR-055: README and a three-command local run (FC-47)

Status: accepted
Context: FC-47 asks for a README with GIFs, an architecture diagram and a three-command run. After `supabase start`, both apps still needed the local URL and anon key copied into env files by hand, and the phone cannot reach Supabase at 127.0.0.1, which on a phone or emulator is the device itself.
Decision:
- **`pnpm local:up`** runs `supabase start`, then `scripts/local-env.ts` reads `supabase status -o env` and writes `apps/mobile/.env.local` (the computer's LAN address, or `--host`) and `apps/admin/.env.local` (127.0.0.1). The run is `pnpm install`, `pnpm local:up`, `pnpm dev:mobile` or `pnpm dev:admin`.
- **Never in the way of a hosted setup.** `.env.local` takes priority over `.env` in Expo and Next, is git-ignored, and starts with a marker line; the script refuses to overwrite a file without it. Deleting the two files goes back to `.env`.
- **Sample accounts sign in locally.** The seed's accounts have no password (ADR-019); locally their email codes land in Mailpit, so the README names `riya@freshcart.test` and `admin@freshcart.test`. On a hosted project they still cannot sign in.
- **README for visitors.** What the apps do, the run, a Mermaid diagram (GitHub renders it), the engineering choices with links to ADRs, tests and CI, the docs index and an honest status. The GIFs wait for a device; a comment marks their place.
Consequences: The local run needs Docker, so it has not been tried on the development machine (ADR-019); CI's end-to-end jobs start local Supabase the same way. Push notifications and card payments need more setup than the three commands (EAS project, Stripe keys); cash checkout works without them.

## ADR-056: CI badges and honest coverage (FC-50)

Status: accepted
Context: FC-50 asks for build, test and coverage badges. `ci.yml` already uploaded coverage to Codecov, but the two apps had no `collectCoverageFrom`, so a file no test imported did not count and the number read high, and `ui` counted its Storybook stories. Running every package's tests at once with coverage, as CI does, also failed 2 to 6 tests per run on slow screens.
Decision:
- **Badges.** One per workflow (`ci`, `db`, `functions`, `admin-e2e`, `mobile-e2e`) for its latest run on `Upstream`, plus Codecov's coverage badge. They link to the runs. No build badge of its own: `ci` is the build check until EAS builds exist (FC-45).
- **Every file counts.** `collectCoverageFrom` in `apps/mobile` and `apps/admin` covers `app`, `features` and `lib` without tests, mocks and test factories; `ui` leaves out stories. At the time of writing: types 100%, api 97%, ui 96%, mobile 89%, admin 79% of lines.
- **Report, don't block.** `codecov.yml` makes the project and patch checks informational, comments only when coverage changes, and ignores stories, e2e, `supabase/` and `scripts/`. docs/07's 80% goal for logic is not enforced yet: a threshold per folder can follow once the admin's server pages have tests.
- **Stable under load.** `apps/mobile` and `packages/ui` allow 15 s per test (the first test in a file also loads it); the addresses test waits for the optimistic update instead of checking straight after the press.
Consequences: The badges show only once the repository is public; the coverage badge needs the `CODECOV_TOKEN` secret and a push to `Upstream`. Pull requests upload coverage only for the packages they touch (`--affected`), so the badge follows `Upstream`, where every package runs. In 9 full parallel runs after the fixes, one mobile test still failed once.

## ADR-057: Android bundle budget in CI, and icons one file each (FC-42)

Status: accepted
Context: docs/10 sets the Android production JS bundle under 3.5 MB, checked with `expo export` in CI. The first export was 12.0 MB of Hermes bytecode (9.1 MB of minified JS, 5,297 modules). By package: lucide-react-native 2.3 MB, Sentry 2.4 MB (`@sentry/core` 1.0 MB, `@sentry/conventions` 0.7 MB), React Native 0.7 MB, Reanimated 0.65 MB, zod 0.5 MB, expo-router 0.5 MB; the app's own code is about 0.2 MB. Metro does not drop unused exports, so importing one icon from `lucide-react-native` bundled all of them.
Decision:
- **Icons one file each.** `apps/mobile/lib/icons.ts` re-exports the 28 icons the app uses from `lucide-react-native/icons/<name>`; screens import from `@/lib/icons`, and ESLint forbids `lucide-react-native` itself elsewhere in the app. Jest maps the per-icon paths to the CommonJS build. Result: 9.4 MB of bytecode, 6.8 MB of JS, 3,130 modules. Storybook stories in `packages/ui` still import the package directly; they are not in the app.
- **A ceiling, not the goal, fails CI.** `bundle.yml` exports the Android bundle and `pnpm bundle:check` compares the Hermes bytecode file with `apps/mobile/bundle-budget.json`: over `ceilingBytes` (10 MB) fails, and the job summary reports the size and the distance to `goalBytes` (docs/10's 3.5 MB). Failing on 3.5 MB today would fail every run; the ceiling stops growth while the goal stays visible. Raising the ceiling needs a reason in the PR.
- **No experimental tree shaking.** Expo's `EXPO_UNSTABLE_TREE_SHAKING` with `experimentalImportSupport` would drop most of Sentry's unused code, but with this SDK the Hermes compiler fails on its output. Revisit when it is stable.
Consequences: The 3.5 MB goal is not met. The next cuts, in order of size: Sentry (only through tree shaking, or by loading it lazily after start), zod (`zod/mini` in the app, a wide change to shared schemas), then Reanimated, which NativeWind needs. To see what grew: `expo export --platform android --no-bytecode --source-maps`, then sum each module's span in the sectioned source map by package. Cold start and scroll frame rate still need a device (Flashlight, Sentry), so FC-42 stays open.

## ADR-058: Long labels wrap; tab labels capped (FC-41)

Status: accepted
Context: docs/05 says text scales to 200%, layouts wrap and buttons fit Bangla text 30% longer than English. A pass over the catalogues found every English string translated, and 51 Bangla strings 30% or more longer, short labels included: "আবার অর্ডার করুন" for "Reorder" (16 characters for 7), "প্রয়োগ করুন" for "Apply", "ফিরিয়ে আনুন" for "Undo". `Button`, `StepIndicator` and `TabBar` set `numberOfLines={1}`, so a long label in a half-width button (Details and Reorder share a row on order history), or any label at a large font scale, was cut off with an ellipsis: lost text, against WCAG 1.4.4.
Decision:
- **Buttons wrap.** The label wraps and is centred; the button's height token is now a minimum (`min-h-button-md`, `min-h-button-lg`, with `py-2`), so it grows. At the default font scale nothing changes: one line still fits the minimum height.
- **Checkout step names wrap** under their bars.
- **Tab labels stay on one line and grow to 130% at most** (`maxFontSizeMultiplier`, `TAB_LABEL_MAX_SCALE`). Five labels share the bar's width, wrapping would break its height, and the platforms' own tab bars do not scale their labels with Dynamic Type either. Each tab's accessible name is its full label, so screen readers are unaffected.
- **Tests** check that button and step labels are not limited to one line and that tab labels carry the cap; a Storybook story shows two Bangla buttons sharing a row.
Consequences: Tall buttons are possible at large font scales; screens already scroll. Whether "অ্যাকাউন্ট" fits its tab at 130% on a small phone, and the whole 200% pass (docs/10), still need a device, so FC-41 stays open.

