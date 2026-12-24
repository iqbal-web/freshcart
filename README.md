# FreshCart

[![Lint, types and unit tests](https://github.com/iqbal-web/freshcart/actions/workflows/ci.yml/badge.svg?branch=Upstream)](https://github.com/iqbal-web/freshcart/actions/workflows/ci.yml?query=branch%3AUpstream)
[![Coverage](https://codecov.io/gh/iqbal-web/freshcart/branch/Upstream/graph/badge.svg)](https://codecov.io/gh/iqbal-web/freshcart)
[![Database tests](https://github.com/iqbal-web/freshcart/actions/workflows/db.yml/badge.svg?branch=Upstream)](https://github.com/iqbal-web/freshcart/actions/workflows/db.yml?query=branch%3AUpstream)
[![Edge Function tests](https://github.com/iqbal-web/freshcart/actions/workflows/functions.yml/badge.svg?branch=Upstream)](https://github.com/iqbal-web/freshcart/actions/workflows/functions.yml?query=branch%3AUpstream)
[![Dashboard end-to-end tests](https://github.com/iqbal-web/freshcart/actions/workflows/admin-e2e.yml/badge.svg?branch=Upstream)](https://github.com/iqbal-web/freshcart/actions/workflows/admin-e2e.yml?query=branch%3AUpstream)
[![App end-to-end tests](https://github.com/iqbal-web/freshcart/actions/workflows/mobile-e2e.yml/badge.svg?branch=Upstream)](https://github.com/iqbal-web/freshcart/actions/workflows/mobile-e2e.yml?query=branch%3AUpstream)

A grocery delivery app for **iOS and Android** and a **web dashboard** for the store, built as one TypeScript monorepo on Supabase. Shoppers fill a basket, book a delivery slot and follow their order live. The store manager sees every order on one board and moves it along.

FreshCart is a portfolio project: the code, the tests and the written decisions behind them matter as much as the features.

<!-- FC-47: GIFs of the shopper flow (browse → cart → checkout → tracking) and the admin board go here, recorded on a device. -->

## What it does

**Shopper app** (Expo / React Native, `apps/mobile`)

- Browse and search the catalogue, keep a wishlist, add to cart with a stepper capped at the stock left.
- Sign in by a 6-digit code sent by email: no password.
- Check out in three steps: address (picked on a map), delivery slot, then card (Stripe test mode) or cash.
- Follow the order live, get a push notification each time it moves on, reorder a past order in one tap.
- English and Bangla, light and dark. Offline, it shows the groceries it has seen and queues cart changes until the connection is back.

**Store dashboard** (Next.js, `apps/admin`)

- Live order board: drag a card, or press its button, to move an order to the next step. Shoppers see it within seconds.
- Inventory table with inline stock edits that refuse to drop below what open orders hold.
- Product editor with photo upload. Products are hidden, never deleted, so past orders keep them.
- Today's sales and orders by hour, compared with yesterday.

## Run it in 3 commands

You need Node 22.12 or newer, pnpm (`corepack enable`) and Docker running. Use the Expo Go app on a phone on the same Wi-Fi, an Android emulator or an iOS simulator.

```bash
pnpm install
pnpm local:up      # local Supabase with sample data, then points both apps at it
pnpm dev:mobile    # or: pnpm dev:admin, then open http://localhost:3000
```

Then sign in with a sample account. No email leaves your computer: the code arrives in the local inbox at http://127.0.0.1:54324.

| Account | Where | Has |
| --- | --- | --- |
| `riya@freshcart.test` | Shopper app | A saved address and a past order to reorder |
| `admin@freshcart.test` | Dashboard | Orders on the board, stock and products to edit |

`pnpm local:up` writes `apps/mobile/.env.local` and `apps/admin/.env.local`. Delete them to switch back to your own `.env`. Without Docker, use a hosted Supabase project instead: see [supabase/README.md](supabase/README.md) and the [setup guide](docs/11-setup-guide.md).

## Architecture

```mermaid
flowchart LR
  subgraph Monorepo
    M["Shopper app<br/>Expo + React Native"]
    A["Store dashboard<br/>Next.js"]
    P["Shared packages<br/>ui · api · types · config"]
    M --- P
    A --- P
  end
  subgraph Supabase
    DB[("Postgres<br/>row-level security")]
    AU["Auth<br/>email codes"]
    RT["Realtime<br/>order events"]
    ST["Storage<br/>product photos"]
    EF["Edge Functions<br/>place order, Stripe webhook, push"]
  end
  M -- "HTTPS + WebSocket" --> Supabase
  A -- "HTTPS + WebSocket" --> Supabase
  EF --> SP["Stripe<br/>test mode"]
  SP -- webhook --> EF
  EF --> PU["Expo Push<br/>APNs + FCM"]
```

| Path | What |
| --- | --- |
| `apps/mobile` | Expo Router app. Code is grouped by feature: `features/<name>/{components,hooks,logic}` |
| `apps/admin` | Next.js App Router dashboard, admin-only |
| `packages/ui` | Shared React Native components and design tokens, with Storybook |
| `packages/api` | Typed Supabase queries, RPC calls and TanStack Query keys, shared by both apps |
| `packages/types` | zod schemas at every boundary; TypeScript types are inferred from them |
| `supabase` | Migrations, row-level security, SQL functions, Edge Functions, seed and pgTAP tests |

The full picture, with data flows and the reasons behind each choice, is in [docs/02-architecture.md](docs/02-architecture.md).

## How it is built

- **The database guards itself.** Every table has row-level security. Orders are placed by one SQL function that checks stock, slot and coupon in a single transaction, so two shoppers can never buy the last item twice ([ADR-037](docs/12-decisions.md)).
- **Server state and client state kept apart.** TanStack Query owns everything from the server (with optimistic updates and rollback), Zustand only what lives on the phone. Server data is never copied into a store.
- **Money is integer cents** from the database to the screen, formatted only at the edge.
- **Validated at every boundary** with zod schemas shared by the apps and the Edge Functions.
- **Accessible by default.** Every control has a label and a 44 × 44 pt target, charts come with a table, and every animation stops under the system's reduce-motion setting ([ADR-053](docs/12-decisions.md)).
- **No secrets in the apps.** Stripe and service-role keys exist only in Edge Functions.
- **Decisions written down.** 50+ short decision records in [docs/12-decisions.md](docs/12-decisions.md), each with its context and trade-offs.

## Tests and CI

```bash
pnpm lint && pnpm typecheck && pnpm test   # must pass before every commit
```

| Layer | Tool | Where |
| --- | --- | --- |
| Unit and component | Jest, Testing Library (850+ tests); coverage counts every source file, tested or not, on Codecov | next to the code, `*.test.ts(x)` |
| Database | pgTAP: policies, SQL functions, triggers | `supabase/tests/` |
| Edge Functions | Deno tests | `supabase/functions/` |
| Dashboard end to end | Playwright with axe accessibility checks | `apps/admin/e2e/` |
| App end to end | Maestro on an Android emulator | `apps/mobile/e2e/` |

GitHub Actions runs each layer, and the badges at the top show the latest run on `Upstream`: `ci.yml` (lint, types, tests), `db.yml`, `functions.yml`, `admin-e2e.yml`, `mobile-e2e.yml` and `bundle.yml` (the app's JS bundle against its size budget). The two end-to-end jobs run against a local Supabase started on the runner. See [docs/09-ci-cd-and-environments.md](docs/09-ci-cd-and-environments.md).

The component library is published as Storybook: https://freshcart-storybook.vercel.app

## Docs

| | |
| --- | --- |
| [01 · Product requirements](docs/01-prd.md) | What each feature must do |
| [02 · Architecture](docs/02-architecture.md) | Where code goes, how the parts talk |
| [03 · Data schema](docs/03-data-schema.md) | Tables, policies, SQL functions |
| [04 · API contracts](docs/04-api-contracts.md) | Queries, RPCs, Edge Functions |
| [05 · Design guidelines](docs/05-design-guidelines.md) | Colour, type, components, motion |
| [06 · Coding standards](docs/06-coding-standards.md) | How code is written here |
| [07 · Testing strategy](docs/07-testing-strategy.md) | What is tested, and how |
| [08 · Delivery plan](docs/08-delivery-plan.md) | Tickets and progress |
| [09 · CI/CD and environments](docs/09-ci-cd-and-environments.md) | Workflows, builds, secrets |
| [10 · Quality checklists](docs/10-quality-checklists.md) | Accessibility and performance gates |
| [11 · Setup guide](docs/11-setup-guide.md) | Full setup, including a hosted Supabase |
| [12 · Decisions](docs/12-decisions.md) | Why each choice was made |

## Status

The shopper app and the dashboard are feature-complete for v1. Still to come: store builds through EAS (Android APK and TestFlight), screen-reader and large-text passes on real devices, and a performance budget in CI. Progress is tracked in [docs/08-delivery-plan.md](docs/08-delivery-plan.md).
