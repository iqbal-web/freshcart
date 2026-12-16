# 09 · CI/CD and environments

Every pull request is linted, type-checked and tested in under 10 minutes. `main` produces a preview admin on Vercel and an over-the-air update for testers.

## Pipelines (GitHub Actions)

| Workflow | Trigger | Jobs |
| --- | --- | --- |
| `ci.yml` | PR, push to `main` | install (pnpm cache) → `turbo run lint typecheck test --affected` → coverage upload |
| `db.yml` | PR touching `supabase/**` | `supabase start` → `db reset` → `supabase test db` |
| `admin-e2e.yml` | PR touching `apps/admin/**` or `packages/**` | build admin → local Supabase → Playwright → upload trace on failure |
| `mobile-e2e.yml` | push to `main`, PR label `e2e` | EAS build (Android, `e2e` profile) → emulator → Maestro → upload recordings |
| `lighthouse.yml` | Vercel preview deployed | Lighthouse CI against preview URL, budgets enforced |
| `release.yml` | tag `v*` | EAS Build Android + iOS (`production`) → GitHub Release with APK → EAS Update `production` |

### `ci.yml` (outline)

```yaml
name: ci
on: [pull_request, push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm turbo run lint typecheck test -- --coverage
      - uses: codecov/codecov-action@v4
```

## EAS

`apps/mobile/eas.json` profiles:

| Profile | Distribution | Channel | Use |
| --- | --- | --- | --- |
| `development` | internal, dev client | `dev` | Local development on devices |
| `e2e` | APK, simulator build | `e2e` | Maestro in CI |
| `preview` | internal | `preview` | Testers, PR QA |
| `production` | store / APK | `production` | Public demo |

Runtime version policy: `appVersion`. JS-only fixes ship with `eas update --channel production`.

## Vercel (Storybook)

- Project `freshcart-storybook`, a static deploy of `packages/ui/storybook-static`: https://freshcart-storybook.vercel.app
- `pnpm deploy:storybook` builds and deploys to production. It deploys from a temp copy outside the repo, because Vercel blocks deploys whose git commit author is not a team member.
- Manual for now; a CI job with a `VERCEL_TOKEN` GitHub secret can run the same command on `main`.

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
| `SENTRY_ORG` / `SENTRY_PROJECT_MOBILE` / `SENTRY_PROJECT_ADMIN` | EAS / Vercel build env (not secret) | — | set | set |
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | admin | local | staging | prod |
| `STRIPE_SECRET_KEY` | Edge Functions secret | test | test | test |
| `STRIPE_WEBHOOK_SECRET` | Edge Functions secret | CLI | set | set |
| `EXPO_ACCESS_TOKEN` | Edge Functions secret (push) | — | set | set |
| `SENTRY_AUTH_TOKEN` | CI, EAS and Vercel secret (source-map upload) | — | set | set |

Rules: only `EXPO_PUBLIC_*` and `NEXT_PUBLIC_*` values reach clients; everything else is a GitHub or Supabase secret. `.env*` files are git-ignored; `.env.example` files are committed.

## Branch protection

- `main` requires green `ci`, one review (self-review checklist acceptable for a solo project), linear history.
- Conventional Commits enforced by commitlint.
- Changesets or a CHANGELOG generated from commits on each tag.
