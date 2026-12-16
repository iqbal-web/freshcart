# 11 · Setup guide

Step-by-step bootstrapping of the monorepo. Use the latest stable versions of each tool at the time you run these; pin them in `package.json` once installed.

## Prerequisites

- Node.js LTS (20 or newer) and pnpm (`corepack enable`)
- Git, VS Code with ESLint, Prettier, Tailwind CSS IntelliSense, Expo Tools
- Docker Desktop (for local Supabase)
- Supabase CLI, EAS CLI (`npm i -g eas-cli`)
- Android Studio with an emulator; Xcode with a simulator (macOS only)
- Maestro CLI for mobile E2E
- Expo, Supabase, Stripe (test mode), Sentry and Vercel accounts

## 1. Monorepo

```bash
mkdir freshcart && cd freshcart && git init
pnpm init
pnpm add -Dw turbo typescript prettier eslint husky lint-staged @commitlint/cli @commitlint/config-conventional
```

`pnpm-workspace.yaml`:

```yaml
packages:
  - apps/*
  - packages/*
```

`turbo.json`:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**"] },
    "lint": {},
    "typecheck": { "dependsOn": ["^build"] },
    "test": { "outputs": ["coverage/**"] },
    "dev": { "cache": false, "persistent": true }
  }
}
```

## 2. Mobile app

```bash
pnpm create expo-app apps/mobile --template tabs
cd apps/mobile
npx expo install expo-router expo-image expo-secure-store expo-font expo-haptics \
  expo-localization expo-notifications react-native-reanimated react-native-gesture-handler \
  react-native-safe-area-context react-native-screens @shopify/flash-list react-native-mmkv \
  @stripe/stripe-react-native @gorhom/bottom-sheet
pnpm add @tanstack/react-query @tanstack/query-async-storage-persister \
  @tanstack/react-query-persist-client zustand zod react-hook-form @hookform/resolvers \
  @supabase/supabase-js i18next react-i18next nativewind lucide-react-native @sentry/react-native
pnpm add -D tailwindcss jest jest-expo @testing-library/react-native msw
```

Then configure NativeWind (Babel + Metro), set `"main": "expo-router/entry"`, and create `app/_layout.tsx` with providers (see `02-architecture.md`).

## 3. Admin app

```bash
pnpm create next-app apps/admin --ts --tailwind --eslint --app --src-dir=false
cd apps/admin
pnpm add @supabase/ssr @supabase/supabase-js @tanstack/react-query @tanstack/react-table recharts zod lucide-react
pnpm add -D @playwright/test @axe-core/playwright
npx playwright install
```

## 4. Shared packages

```bash
mkdir -p packages/{ui,api,types,config}/src
```

Each gets a `package.json` named `@freshcart/<name>` with `"main": "src/index.ts"` and is added as `"@freshcart/ui": "workspace:*"` in the apps. Put the Tailwind preset and tokens in `packages/config` / `packages/ui` (see `05-design-guidelines.md`).

## 5. Supabase

```bash
supabase init
supabase start
# add migrations from docs/03-data-schema.md
supabase migration new init        # paste 0001
supabase migration new rls         # paste 0002
supabase migration new functions   # paste 0003
supabase db reset                  # runs migrations + seed.sql
supabase gen types typescript --local > packages/types/src/db.ts
supabase functions new place-order
supabase functions new stripe-webhook
supabase functions new notify
```

Root script: `"gen:types": "supabase gen types typescript --local > packages/types/src/db.ts"`.

## 6. Stripe (test mode)

```bash
stripe login
stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook
supabase secrets set STRIPE_SECRET_KEY=sk_test_... STRIPE_WEBHOOK_SECRET=whsec_...
```

Test card: `4242 4242 4242 4242`, any future date, any CVC.

## 7. Environment files

`apps/mobile/.env`:

```
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

Android emulator reaches the host at `10.0.2.2` instead of `127.0.0.1`.

## 8. Root scripts

```json
{
  "scripts": {
    "dev:mobile": "pnpm --filter mobile start",
    "dev:admin": "pnpm --filter admin dev",
    "storybook": "pnpm --filter ui storybook",
    "lint": "turbo run lint",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "e2e:admin": "pnpm --filter admin exec playwright test",
    "e2e:mobile": "maestro test apps/mobile/e2e",
    "gen:types": "supabase gen types typescript --local > packages/types/src/db.ts"
  }
}
```

## 9. Using these docs with Claude Code in VS Code

1. Unzip into the repo root so `CLAUDE.md` and `docs/` sit at the top level.
2. Open the folder in VS Code and start Claude Code; it reads `CLAUDE.md` automatically.
3. Work ticket by ticket, e.g. "Implement FC-18 from docs/08-delivery-plan.md following docs/06-coding-standards.md and docs/07-testing-strategy.md."
4. Ask it to tick the ticket and update docs when done.
