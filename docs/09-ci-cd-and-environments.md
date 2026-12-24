# 09 · CI/CD and environments

Every pull request is linted, type-checked and tested in under 10 minutes. `main` produces a preview admin on Vercel and an over-the-air update for testers.

## Pipelines (GitHub Actions)

| Workflow | Trigger | Jobs |
| --- | --- | --- |
| `ci.yml` | PR, push to `Upstream` | install (pnpm cache) → format check → `turbo run lint typecheck` → `turbo run test --coverage` (`--affected` on PRs) → coverage upload |
| `db.yml` | PR or push to `Upstream` touching `supabase/**` | `supabase start` (applies migrations and seed) → `supabase test db` |
| `functions.yml` | PR or push to `Upstream` touching `supabase/functions/**` or `packages/types/**` | Deno 2 → `deno lint` → `deno check` → `deno test`, for `place-order`, `stripe-webhook` and `notify` |
| `admin-e2e.yml` | PR or push to `Upstream` touching `apps/admin/**`, `packages/**` or `supabase/**`; by hand | local Supabase (seed, Mailpit) → `next build` with its URL and anon key → Playwright (Chromium) → upload report and traces on failure (ADR-049) |
| `mobile-e2e.yml` | push to `Upstream` touching the app, packages or `supabase/`; PR label `e2e`; by hand | local Supabase (seed, Mailpit, Edge Functions) → `expo prebuild` + Gradle release APK (`EXPO_PUBLIC_APP_ENV=e2e`) → emulator (API 34) → Maestro (checkout, reorder, sign-in, ADR-054) → upload report and screenshots (ADR-042) |
| `bundle.yml` | PR or push to `Upstream` touching the app, `packages/**` or the lockfile | `expo export --platform android` → `pnpm bundle:check`: fails over `apps/mobile/bundle-budget.json`'s ceiling, reports the distance to docs/10's goal in the job summary (ADR-057) |
| `lighthouse.yml` | Vercel preview deployed | Lighthouse CI against preview URL, budgets enforced |
| `release.yml` | tag `v*` | EAS Build Android + iOS (`production`) → GitHub Release with APK → EAS Update `production` |

### `ci.yml`

The real file is `.github/workflows/ci.yml` (FC-03, ADR-021). In short:

- Triggers: every pull request, and pushes to `Upstream` (the default branch). A newer push cancels the run in progress.
- Node from `.nvmrc` (22), pnpm from the `packageManager` field, pnpm store cached by `setup-node`.
- Turbo's local cache (`.turbo/cache`) is kept between runs with `actions/cache`. No remote cache.
- Steps: `pnpm format:check` → `turbo run lint typecheck` → `turbo run test -- --coverage` → Codecov upload (non-blocking; needs the `CODECOV_TOKEN` secret).
- On pull requests the turbo runs add `--affected`, so only changed packages and their dependents are checked.
- Coverage counts every source file in each package, tested or not (`collectCoverageFrom`). `codecov.yml` makes Codecov's checks report only, and the README's coverage badge reads `Upstream` (ADR-056).
- The README shows a badge per workflow (`ci`, `db`, `functions`, `admin-e2e`, `mobile-e2e`), each for its latest run on `Upstream`.

## EAS

`apps/mobile/eas.json` profiles:

| Profile | Distribution | Channel | Use |
| --- | --- | --- | --- |
| `development` | internal, dev client | `dev` | Local development on devices |
| `e2e` | APK, simulator build | `e2e` | Maestro in CI, once EAS is set up (FC-45); until then CI builds the APK with Gradle (ADR-042) |
| `preview` | internal | `preview` | Testers, PR QA |
| `production` | store / APK | `production` | Public demo |

Runtime version policy: `appVersion`. JS-only fixes ship with `eas update --channel production`.

## Vercel (Storybook)

- Project `freshcart-storybook`, a static deploy of `packages/ui/storybook-static`: https://freshcart-storybook.vercel.app
- **Deploys on push.** The project is connected to the GitHub repo: a push to `Upstream` deploys to production, and other branches get preview deploys. Its build settings are in the root `vercel.json`, not the dashboard: pnpm 12 through `npx` (Vercel's Node has no corepack), `build-storybook` for `@freshcart/ui`, output `packages/ui/storybook-static`, and a skip when a push touches neither `packages/ui`, `packages/config`, the lockfile nor `vercel.json`. The project's Root Directory stays the repo root.
- **Fallback:** `pnpm deploy:storybook` builds and deploys to production from this machine. It deploys from a temp copy outside the repo, because Vercel blocks CLI deploys whose git commit author is not a team member.

## Vercel (admin)

- Preview deployment per PR (comment with URL).
- Production on `main`.
- Env vars per environment; no service-role key in the admin. Admin actions use the signed-in admin's JWT + RLS.

## Environments and variables

| Variable | Where | local | preview | production |
| --- | --- | --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | mobile | local URL | staging | prod |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | mobile | local | staging | prod |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | mobile | test key | test key | test key |
| `EXPO_PUBLIC_SENTRY_DSN` | mobile | — | set | set |
| `EXPO_PUBLIC_APP_ENV` | mobile (Sentry environment) | `development` | `preview` | `production` |
| `NEXT_PUBLIC_SENTRY_DSN` | admin | — | set | set |
| `GOOGLE_MAPS_ANDROID_API_KEY` | EAS build env, Android only (address map, ADR-034); restricted to the app's package and signing key | — (Expo Go has its own) | set | set |
| `SENTRY_ORG` / `SENTRY_PROJECT_MOBILE` / `SENTRY_PROJECT_ADMIN` | EAS / Vercel build env (not secret) | — | set | set |
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | admin | local | staging | prod |
| `STRIPE_SECRET_KEY` | Edge Functions secret | test | test | test |
| `STRIPE_WEBHOOK_SECRET` | Edge Functions secret | CLI | set | set |
| `EXPO_ACCESS_TOKEN` | Edge Functions secret (push; optional, Expo's access token) | — | set | set |
| `NOTIFY_SECRET` | Edge Functions secret and Vault `notify_secret` (database → `notify`, ADR-040) | — | set | set |
| `SENTRY_AUTH_TOKEN` | CI, EAS and Vercel secret (source-map upload) | — | set | set |

Rules: only `EXPO_PUBLIC_*` and `NEXT_PUBLIC_*` values reach clients; everything else is a GitHub or Supabase secret. `.env*` files are git-ignored; `.env.example` files are committed.

## Branch protection

- `main` requires green `ci`, one review (self-review checklist acceptable for a solo project), linear history.
- Conventional Commits enforced by commitlint.
- Changesets or a CHANGELOG generated from commits on each tag.
