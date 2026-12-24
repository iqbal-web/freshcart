# 02 · Architecture

One TypeScript monorepo serves iOS, Android and the web admin. Supabase provides the database, auth, realtime and server functions, so nearly all engineering effort goes into the front end.

## System diagram

```mermaid
flowchart TB
  subgraph Clients
    M["Mobile app<br/>Expo + React Native<br/>iOS + Android"]
    A["Admin dashboard<br/>Next.js on Vercel"]
    P["Shared packages<br/>ui · api · types · config"]
    M --- P
    A --- P
  end
  subgraph Supabase
    AU[Auth<br/>Email OTP, JWT]
    DB[(Postgres + RLS)]
    RT[Realtime<br/>order_events]
    ST[Storage<br/>product images]
    EF[Edge Functions<br/>checkout, webhooks, push]
  end
  subgraph Third-party
    SE[Sentry]
    MP[Maps SDK]
    PU[Expo Push<br/>APNs + FCM]
    SP[Stripe test mode]
  end
  M -- HTTPS + WebSocket --> Supabase
  A -- HTTPS + WebSocket --> Supabase
  EF -- payment intent --> SP
  SP -- webhook --> EF
  EF -- push --> PU
  M --> SE
  A --> SE
  M --> MP
```

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Mobile | Expo (latest stable SDK), React Native, TypeScript | One codebase for iOS + Android; EAS builds Android without a Mac |
| Navigation | Expo Router | File-based routes like Next.js; typed routes; deep links |
| Styling | NativeWind + shared Tailwind preset | Same tokens as admin |
| Server state | TanStack Query (+ persisted to AsyncStorage, MMKV later; ADR-032) | Cache, retries, optimistic updates, offline |
| Client state | Zustand + MMKV | Small, typed, persisted |
| Forms | React Hook Form + zod | Shared validation with Edge Functions |
| Lists / images / motion | FlashList, expo-image, Reanimated, Gesture Handler | 60 fps and polish |
| Secure storage | expo-secure-store | Auth tokens |
| i18n | i18next + expo-localization | English, Bangla |
| Admin | Next.js App Router, Tailwind, TanStack Table, Recharts | Dashboard strengths |
| Backend | Supabase (Postgres, Auth, Realtime, Storage, Edge Functions) | Real backend, little backend code |
| Payments | Stripe PaymentSheet (test mode) | Realistic checkout |
| Monitoring | Sentry | Crashes + performance |
| Monorepo | pnpm workspaces + Turborepo | Cached builds, shared packages |

## Monorepo layout

```
freshcart/
├─ apps/
│  ├─ mobile/
│  │  ├─ app/                    # Expo Router routes
│  │  │  ├─ _layout.tsx          # providers: Query, Theme, i18n, Auth gate
│  │  │  ├─ (auth)/welcome.tsx
│  │  ├─ (auth)/sign-in.tsx
│  │  ├─ (auth)/sign-up.tsx
│  │  ├─ (auth)/verify.tsx       # 6-digit email code
│  │  │  ├─ (tabs)/_layout.tsx   # Home, Search, Cart, Orders, Account
│  │  │  ├─ (tabs)/(home)/index.tsx   # each tab is a folder with its own stack (ADR-026)
│  │  │  ├─ (tabs)/search/index.tsx
│  │  │  ├─ (tabs)/cart/index.tsx
│  │  │  ├─ (tabs)/orders/index.tsx
│  │  │  ├─ (tabs)/account/index.tsx
│  │  │  ├─ (tabs)/account/addresses/index.tsx   # saved addresses, pushed from Account (ADR-034)
│  │  │  ├─ (tabs)/account/wishlist/index.tsx    # wishlist, pushed from Account (ADR-044)
│  │  │  ├─ (tabs)/account/profile/index.tsx     # edit profile, pushed from Account (ADR-045)
│  │  │  ├─ (tabs)/account/orders/index.tsx      # order history, pushed from Account (ADR-047)
│  │  │  ├─ addresses/new.tsx    # add with a map pin, pushed from the list or checkout
│  │  │  ├─ addresses/[id].tsx   # edit or delete, pushed from the list (ADR-046)
│  │  │  ├─ product/[id].tsx
│  │  │  ├─ orders/[id].tsx      # order details
│  │  │  ├─ orders/[id]/track.tsx
│  │  │  ├─ checkout.tsx         # all three steps; the step lives in the draft (ADR-035)
│  │  │  └─ order-placed.tsx     # replaces checkout once the order is placed (ADR-037)
│  │  ├─ features/
│  │  │  ├─ catalog/   { components/, hooks/, logic/ }
│  │  │  ├─ cart/      { components/, hooks/, logic/, store.ts }
│  │  │  ├─ wishlist/  { components/, hooks/, logic/, mutationKeys.ts }   # ADR-044
│  │  │  ├─ checkout/  { components/, hooks/, logic/machine.ts, draftStore.ts, steps/ }   # ADR-035
│  │  │  ├─ orders/
│  │  │  ├─ account/
│  │  │  ├─ addresses/ { components/, hooks/, logic/ }
│  │  │  └─ settings/  { components/, languageStore.ts }   # language choice (ADR-033)
│  │  ├─ lib/          # queryClient, offlineQueue, supabase, sentry, i18n
│  │  ├─ locales/      # en.json, bn.json (keys typed via types/i18next.d.ts)
│  │  └─ e2e/          # Maestro flows
│  └─ admin/
│     ├─ app/(dashboard)/{orders,inventory,products,page.tsx}  # layout.tsx: requireAdmin + sidebar shell
│     ├─ app/sign-in/, app/no-access/   # FC-34 (ADR-048)
│     ├─ proxy.ts      # refreshes the Supabase session cookies, redirects signed-out visitors
│     ├─ lib/supabase/ # server, proxy and browser clients (@supabase/ssr, cookies; browser one for Realtime)
│     ├─ lib/queryClient.ts # TanStack Query defaults; QueryProvider wraps the dashboard
│     ├─ features/     # auth/ (requireAdmin, server actions), shell/ (sidebar nav, DashboardShell, QueryProvider), orders/ (board: logic, hooks, components) …
│     └─ e2e/          # Playwright
├─ packages/
│  ├─ ui/              # tokens + components (RN) + web counterparts
│  ├─ api/             # supabase client factory, query keys, hooks
│  ├─ types/           # zod schemas, generated DB types
│  └─ config/          # eslint, tsconfig, tailwind preset, prettier
├─ supabase/
│  ├─ migrations/
│  ├─ functions/       # place-order, stripe-webhook, notify
│  └─ seed.sql
└─ docs/
```

## Data flow

### Read path

Screen → feature hook (`useProducts`) → `packages/api` query function → Supabase PostgREST → TanStack Query cache (persisted to MMKV) → screen.

### Write path (optimistic)

1. UI calls `useAddToCart().mutate()`.
2. `onMutate` snapshots cache, applies the change, returns rollback.
3. If offline, the mutation is paused and persisted; `onlineManager` resumes it.
4. On error (e.g. stock conflict), `onError` restores the snapshot and shows a toast.
5. `onSettled` invalidates `['cart']`.

### Checkout sequence

```mermaid
sequenceDiagram
  participant App
  participant EF as Edge fn place-order
  participant DB as Postgres
  participant Stripe
  App->>EF: POST {address_id, slot_id, coupon, pay_method}
  EF->>DB: rpc place_order() (transaction)
  DB-->>EF: order_id, total_cents
  EF->>Stripe: create PaymentIntent
  Stripe-->>EF: client_secret
  EF-->>App: {order_id, client_secret}
  App->>Stripe: PaymentSheet confirm
  Stripe->>EF: webhook payment_intent.succeeded
  EF->>DB: update order paid, insert order_events
  DB-->>App: Realtime order_events
  EF->>App: Expo push
```

## Navigation map

```mermaid
flowchart LR
  Welcome --> SignUp --> Verify
  Welcome --> SignIn --> Verify
  Welcome -->|guest| Home
  Verify --> Home
  Cart -->|guest| SignIn
  Verify -->|return to intent| Checkout
  Home --> Product
  Search --> Product
  Product --> Cart
  Cart --> Checkout --> Tracking
  Orders --> OrderDetails
  Orders --> Tracking
  Account --> Orders
  Account --> Wishlist --> Product
  Account --> Addresses
  Account --> Payments
  Account --> Settings
```

Tab roots (Home, Search, Cart, Orders, Account) have no back button. Any screen pushed onto a stack, including Orders opened from Account, shows one.

## Environments

| Env | Mobile | Admin | Supabase |
| --- | --- | --- | --- |
| local | Expo Go / dev client | localhost:3000 | `supabase start` |
| preview | EAS Update channel `preview` | Vercel preview per PR | staging project |
| production (demo) | EAS build, channel `production` | Vercel prod | prod project |
