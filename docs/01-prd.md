# 01 · Product requirements (PRD)

FreshCart lets a shopper fill a basket and book a delivery slot in under 2 minutes, and lets a store manager see and move every order from one screen.

## 1. Problem

- Shoppers lose time re-finding staples every week.
- Carts get abandoned when stock or delivery slots surprise them late in checkout.
- Store staff juggle orders across chat apps and spreadsheets.

## 2. Goals

| # | Goal | Measured by |
| --- | --- | --- |
| G1 | Fast, offline-tolerant shopping | Returning user places an order in < 120 s |
| G2 | No late surprises | Stock and slot availability shown before payment |
| G3 | Real-time store operations | Order status visible to shopper and admin within 2 s |
| G4 | Portfolio quality | A reviewer understands the code, tests and decisions in 15 min |

## 3. Personas

| Persona | Needs | Platform |
| --- | --- | --- |
| Busy shopper (Rina, 29) | Reorder staples fast, predictable delivery time | iOS / Android |
| Family planner (Karim, 41) | Big baskets, wishlist, budget visibility | iOS / Android |
| Store manager (Nadia, 35) | Live orders, stock edits, picking status | Web admin |
| Rider (v2) | Assigned orders, route, proof of delivery | Android first |

## 4. Scope

### MVP (weeks 1–8)

| Area | Feature |
| --- | --- |
| Auth | Email OTP sign-in, guest browsing, sign-out |
| Catalog | Categories, search (debounced, full text), filters, sort, product detail |
| Cart | Add/remove with optimistic UI, stepper, stock conflict rollback, offline cart, free-delivery progress, coupons |
| Wishlist | Heart on every product card, wishlist screen, move one or all to cart |
| Checkout | Address → delivery slot → payment (Stripe test mode) → confirmation |
| Orders | Live tracking timeline (Realtime), order history, order details, reorder |
| Account | Profile, order history, wishlist, saved addresses, payment methods, settings (notifications, language), help, sign out |
| Notifications | Push on order status change |
| Admin (web) | Orders kanban, order detail, inventory table with inline stock edit, product CRUD, sales chart |
| Settings | Light/dark theme follows system, English and Bangla, Dynamic Type |

### v2 (stretch)

Apple/Google sign-in, barcode scan, shared family cart, rider app with live map, price-drop alerts, promotions builder.

### Out of scope

Real payments, real logistics, multi-store marketplace, loyalty programme.

## 5. User stories and acceptance criteria

### Onboarding and auth

- **US-A1** On first launch a Welcome screen offers Create account (primary), Sign in, and Continue as guest. No tab bar on auth screens.
- **US-A2** Sign up asks for full name (required, ≥ 2 chars), email (required, valid), phone (optional) and terms consent (required). Errors appear inline on submit and focus moves to the first invalid field.
- **US-A3** Sign in is passwordless: email → 6-digit code. Send code stays disabled until the email is valid.
- **US-A4** The code screen has 6 boxes with auto-advance, backspace to previous, paste-to-fill, and auto-submit on the 6th digit. A wrong code clears the boxes and shows an error. Resend unlocks after 30 s. "Use a different email" goes back.
- **US-A5** After verifying, the user returns to where they started (e.g. checkout); otherwise to Home. New accounts see "Welcome to FreshCart, {first name}".
- **US-A6** Guests can browse and fill a cart. Checkout, wishlist, order history and account details ask them to sign in; the cart is kept.
- **US-A7** Apple (iOS only) and Google buttons are shown as v2 placeholders.
- **US-A8** Sign out clears the session and cached data and returns to Welcome.

### Catalog

- **US-01** As a shopper I can browse categories so I find products without typing.
  - Home shows category chips, a deals rail and a "Buy again" rail.
  - Skeletons show while loading; cached data shows instantly on return and offline.
- **US-02** As a shopper I can search products.
  - Query runs 200 ms after typing stops; results show count; empty state suggests categories.
  - Filters (category) and sort (popular, price ↑, price ↓) survive back navigation.
- **US-03** As a shopper I can see product detail.
  - Shows image, name, unit, price, compare-at price, stock state ("Only N left" when ≤ 6), description, quantity stepper, wishlist heart.

### Cart

- **US-10** Adding updates the UI immediately (optimistic) and the cart badge animates.
- **US-11** If stock is lower than the requested quantity, the quantity rolls back to the stock level and a message explains why.
- **US-12** Removing an item shows Undo for 4 s.
- **US-13** Free-delivery progress shows how much more to spend (threshold $35, else $2.99 fee).
- **US-14** Coupon `FRESH10` gives 10% off orders ≥ $20; invalid codes show an inline message.
- **US-15** Cart changes made offline are queued and replayed on reconnect; a banner shows the queue count.

### Wishlist

- **US-20** Tapping a heart saves/removes the product with optimistic UI.
- **US-21** Wishlist screen lists saved items with price, "Price dropped" badge when on offer, per-item add, and "Add all to cart".

### Checkout

- **US-30** Checkout is three steps; Continue is disabled until the step is valid; Back keeps choices.
- **US-31** Full slots are disabled and announced as "Full" to screen readers.
- **US-32** Payment via Stripe PaymentSheet (test mode) or cash on delivery.
- **US-33** Placing an order is atomic: stock reserved, slot booked, order + items written, or nothing changes.
- **US-34** Checkout is blocked while offline with a clear message.
- **US-35** If the app is killed mid-checkout, reopening resumes at the same step.

### Orders and tracking

- **US-40** Tracking shows ETA, a 5-step timeline (placed, paid, picking, out for delivery, delivered) updating live.
- **US-41** Each status change triggers a push notification (when enabled).
- **US-42** Order history lists current and past orders with Details and Reorder.
- **US-43** Order details show items at the price paid, totals, address, slot, payment, Reorder and Get help.
- **US-44** Reorder adds available items and lists any that are out of stock.

### Account

- **US-50** Account shows profile, counts (orders, wishlist, saved with deals), and menus for history, wishlist, buy again, addresses, payments, notifications toggle, language, help, sign out.
- **US-51** Screens opened from Account show a back button to Account.
- **US-52** Sign-out clears secure storage and the query cache.

### Admin

- **US-60** Manager sees orders in columns by status and drags/moves them forward; the shopper's app updates live.
- **US-61** Manager edits stock inline; changes validate (≥ 0) and save optimistically.
- **US-62** Manager sees today's sales and orders by hour.
- **US-63** Only users with `role = 'admin'` can open the admin.

## 6. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Performance | Cold start < 2.5 s on a mid-range Android; 60 fps scroll on 1,000 items; admin Lighthouse ≥ 95 |
| Offline | Catalog, cart, wishlist and order history readable offline; mutations queued |
| Accessibility | WCAG 2.2 AA contrast; 44×44 pt targets; labels on all controls; Dynamic Type to 200%; reduce-motion respected |
| Security | Tokens in SecureStore; no card data on device; RLS on every table; secrets only in Edge Functions |
| Localisation | English and Bangla; all strings in i18n files; currency formatted per locale |
| Quality | 80% coverage on business logic; E2E on sign-in, checkout, reorder; zero lint/type errors |
| Observability | Sentry crash and performance on both apps |

## 7. Success metrics (demo build)

| Metric | Target |
| --- | --- |
| Open app → order placed (returning user) | < 120 s |
| Admin Lighthouse performance and accessibility | ≥ 95 |
| Crash-free sessions | ≥ 99.5% |
| E2E suite in CI | < 10 min |
