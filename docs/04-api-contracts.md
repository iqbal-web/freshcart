# 04 · API contracts

All data access goes through `packages/api`. Screens never import the Supabase client directly.

## Query keys

Defined once in `packages/api/src/keys.ts`:

```ts
export const qk = {
  categories: () => ['categories'] as const,
  products: (f: ProductFilter) => ['products', f] as const,
  product: (id: string) => ['product', id] as const,
  cart: () => ['cart'] as const,
  favorites: () => ['favorites'] as const,
  slots: (day: string) => ['slots', day] as const,
  addresses: () => ['addresses'] as const,
  orders: () => ['orders'] as const,
  order: (id: string) => ['order', id] as const,
  orderEvents: (id: string) => ['order', id, 'events'] as const,
  profile: () => ['profile'] as const,
  accountSummary: () => ['orders', 'summary'] as const,
};
```

## Shared zod schemas (`packages/types`)

```ts
export const Money = z.number().int().nonnegative();          // cents

export const Product = z.object({
  id: z.string().uuid(),
  categoryId: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  unit: z.string(),
  priceCents: Money,
  compareAtCents: Money.nullable(),
  imageUrl: z.string().url().nullable(),
  available: z.number().int(),                                 // stock - reserved
});
export type Product = z.infer<typeof Product>;

export const ProductFilter = z.object({
  q: z.string().trim().max(60).default(''),
  category: z.string().default('all'),
  sort: z.enum(['popular', 'price_asc', 'price_desc']).default('popular'),
  cursor: z.number().int().default(0),
});

export const CartLine = z.object({ productId: z.string().uuid(), qty: z.number().int().min(1).max(99) });

export const PlaceOrderInput = z.object({
  addressId: z.string().uuid(),
  slotId: z.string().uuid(),
  coupon: z.string().trim().toUpperCase().max(20).optional(),
  payMethod: z.enum(['card', 'cash']),
  requestId: z.string().uuid(), // new per attempt, reused on retry (FC-25, ADR-037)
});
export const PlaceOrderResult = z.object({
  orderId: z.string().uuid(),
  orderNumber: z.string(),
  totalCents: Money,
  clientSecret: z.string().nullable(),       // null for cash
});

export const OrderStatus = z.enum(['pending_payment','paid','picking','out_for_delivery','delivered','cancelled']);
```

DB row types are generated with `supabase gen types typescript` into `packages/types/src/db.ts`. Mappers in `packages/api/src/mappers.ts` convert snake_case rows to the camelCase schemas above and parse them with zod.

## Hooks

| Hook | Kind | Source | Notes |
| --- | --- | --- | --- |
| `useCategories()` | query | `categories` | staleTime 1 h; top level only |
| `useDeals()` / `usePopular()` | query | `products` + `inventory` | Home rails; keys `['products', 'deals' \| 'popular']` |
| `useBuyAgain()` | query | own `orders` → `order_items` → `products` | signed in only; last 5 orders, each product once |
| `useProducts(filter)` | infinite query | `products` + `inventory` view | page size 24, offset cursor; prefix full-text `search @@ to_tsquery('simple', 'ban:* & mil:*')` (ADR-028); count on page 1 |
| `useProduct(id)` | query | `products` + `inventory` + category name | placeholderData from list caches (no description yet); `null` when gone |
| `useCart()` | query | signed in: `cart_items` join `products`; guest: device lines + `fetchProductsByIds` | key `['cart', 'account' \| 'guest']`; persisted on the device (ADR-032) |
| `useCartTotals()` | derived | `useCart` + coupon code store + RPC `validate_coupon(p_code)` | pure function `computeTotals()` in `features/cart/logic`; mirrors `place_order` (ADR-031) |
| `useApplyCoupon()` | mutation | RPC `validate_coupon` | fails with `invalid` or `network`; inline message (US-14) |
| `useSetCartQty()` | mutation | RPC `set_cart_qty(p_product, p_qty)` → stored qty | optimistic; rolls back to the returned qty when stock is short (ADR-030); guests write the device cart |
| `useFavorites()` / `useToggleFavorite()` | query / mutation | `fetchFavorites`, `addFavorite(userId, product)` (upsert, first saved price kept), `removeFavorite(productId)` on `favorites` | optimistic; offline writes queue and replay like the cart (`TOGGLE_FAVORITE` defaults) |
| `useAddAllToCart()` | mutation | `wishlistToCart()`: RPC `wishlist_to_cart()` → `ReorderResult` | one request; each saved product the cart lacks goes in at 1 (0015); not optimistic; off while offline; same toast as reorder (ADR-044) |
| `useSlots(day)` | query | RPC `slots_for_day(p_day)` → `Slot[]` | `day` is YYYY-MM-DD on the store clock (Asia/Dhaka); slots not yet started, full ones included; staleTime 30 s; refetch on focus (ADR-036) |
| `useAddresses()` | query | `addresses` where `archived_at is null` | signed in only; default first, then oldest first |
| `useSetDefaultAddress()` | mutation | RPC `set_default_address(p_id)` | optimistic; rolls back with a toast; fails at once offline (ADR-034) |
| `useAddAddress()` | mutation | RPC `add_address(...)` → stored row | `AddressInput` (form + optional pin); not optimistic; adds the stored row to the cache |
| `useUpdateAddress()` | mutation | `updateAddress(id, edit)`: RPC `update_address(...)` → stored row | `AddressEdit` (form without make default, + pin); the row may come back under a new id when an order used the old one, and replaces it in the cache; not optimistic; fails at once offline (0017, ADR-046) |
| `useDeleteAddress()` | mutation | `deleteAddress(id)`: RPC `delete_address(p_id)` | after a confirm dialog; removes it from the cache and reads the list again (the server may move the default); fails at once offline (ADR-046) |
| `usePlaceOrder()` | mutation | Edge fn `place-order` via `placeOrder()` | never optimistic; disabled offline; one `requestId` per attempt, reused on retry |
| `useOrders()` | infinite query | `fetchOrders(userId, cursor)`: `orders` + `order_items(qty)` → `OrderPage` of `OrderSummary` | signed in only; the user's orders (an admin's RLS sees all), newest first, 20 a page; cursor on `created_at`; in the saved cache, so history reads offline (ADR-043) |
| `useOrder(id)` | query | `fetchOrder()`: `orders` + `order_items` + slot + address → `TrackedOrder \| null` | null when it does not exist or is not yours (RLS); read by tracking and order details (ADR-043) |
| `useOrderEvents(id)` | query + realtime | `fetchOrderEvents()`, `subscribeOrderEvents()` | oldest first; subscribes channel `order:{id}`, merges into the cache by id (`mergeOrderEvents`), reads again on each (re)connect (ADR-039) |
| `useReorder()` | mutation | `reorder(orderId)`: RPC `reorder(p_order)` → `ReorderResult` `{ added: [{ productId, qty }], unavailable: [{ productId, name }] }` | adds on top of the cart as far as stock allows (0014); not optimistic; refreshes the cart; toast with what was added, out-of-stock names and View cart; fails at once offline (ADR-043) |
| `useProfile()` | query | `fetchProfile()`: `profiles` by the caller's id → `Profile` | signed in only |
| `useSetNotifyOrders()` | mutation | `setNotifyOrders()`: `profiles.notify_orders` | order updates switch on Account (FC-28); optimistic; rolls back with a toast; fails at once offline |
| `useAccountSummary()` | query | `fetchAccountSummary()`: RPC `account_summary()` → `AccountSummary` `{ orderCount, savedCents, lastOrderId }` | key `qk.accountSummary()` = `['orders', 'summary']`, so a new order refreshes it (0016, ADR-045) |
| `useUpdateProfile()` | mutation | `updateProfile(userId, { fullName?, phone?, locale? })` on `profiles` | Edit profile (name, phone; `ProfileForm`, an emptied phone is sent as null) and the language picker (locale, signed in only); not optimistic; fails at once offline (FC-32, ADR-045) |
| (no hook) | — | `savePushToken()`, `forgetPushToken()`: `profiles.push_token` | this device's Expo token, saved while signed in and forgotten at sign-out only if the profile still holds it (FC-28, ADR-041) |

## Edge Functions

### `POST /functions/v1/place-order`

Auth: user JWT. Body: `PlaceOrderInput`. Calls `rpc('place_order')` with the user's JWT. For a card order it then creates a Stripe PaymentIntent (idempotency key `order-<order id>`, so a repeat gets the same intent) and records it with `attach_payment` as the service role; `clientSecret` is the intent's secret, or null for cash or an intent already paid (ADR-038). The intent takes cards only. The app opens Stripe PaymentSheet with the secret; a shopper who closes it, or whose card is declined, keeps the order for 30 minutes and finishes paying by sending the same `requestId` again, which returns the same order and intent. Every error body is a `PlaceOrderError` (`packages/types`); the client is `placeOrder()` in `packages/api/src/orders.ts`.

The same `requestId` sent again returns the order it already placed, so a retry after a timeout cannot place a second order.

| Status | Body |
| --- | --- |
| 200 | `PlaceOrderResult` |
| 400 | `{ code: 'validation', issues: { path, message }[] }` |
| 401 | `{ code: 'not_authenticated' }` |
| 409 | `{ code: 'out_of_stock', items: string[] }` · `{ code: 'slot_unavailable' }` · `{ code: 'coupon_invalid' }` · `{ code: 'cart_empty' }` · `{ code: 'address_invalid' }` · `{ code: 'order_expired' }` (a card order cancelled as unpaid after 30 minutes; no payment is offered for it) |
| 500 | `{ code: 'unknown' }` (logged; safe to retry with the same `requestId`) |
| 502 | `{ code: 'payment_unavailable' }`: the card order is placed but Stripe could not be reached; the same `requestId` again returns the order and retries the payment |

### `POST /functions/v1/stripe-webhook`

Auth: Stripe signature (deployed with `--no-verify-jwt`; a body whose `Stripe-Signature` does not match `STRIPE_WEBHOOK_SECRET` gets 400). Handles `payment_intent.succeeded` (order → `paid` with its event, once) and `payment_intent.payment_failed` (payment status only) through `record_payment(intent, status)`. A success for an order already cancelled as unpaid is refunded (idempotency key `refund-<intent id>`) and recorded. Every step is safe to repeat; a failure answers 500 so Stripe retries. Other events get 200 and are ignored (ADR-038).

### `POST /functions/v1/notify`

Called by the database through `pg_net` for each new `order_events` row (migration 0013), with `X-Notify-Secret` (the Vault secret `notify_secret`, the function's `NOTIFY_SECRET`); deployed with `--no-verify-jwt`. Body: `NotifyRequest` `{ eventId }`. Sends an Expo push to `profiles.push_token`, in `profiles.locale` (en or bn), when `notify_orders` is true; tapping it opens `/orders/{id}/track`. Not pushed: the event written as the order is placed, and `pending_payment`. A token Expo reports as `DeviceNotRegistered` is cleared (ADR-040).

| Status | Body |
| --- | --- |
| 200 | `{ sent: true }` · `{ sent: false, reason }` (`placed`, `quiet_status`, `turned_off`, `no_device`, `device_gone`, `refused`, `no_event`) |
| 400 | `{ error: 'bad_request' }` |
| 401 | `{ error: 'not_authorized' }` (wrong or missing secret) |
| 500 | `{ error: 'unavailable' }` (database or Expo unreachable; logged) |

## Error handling contract

- Every API error becomes an `AppError { code, message, retryable }` in `packages/api/src/errors.ts`.
- `retryable` errors (network, 5xx) retry up to 3 times with backoff; 4xx never retry.
- UI maps `code` to a translated message key: `errors.out_of_stock`, `errors.slot_unavailable`, ...

## Realtime

```ts
supabase.channel(`order:${id}`)
  .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'order_events', filter: `order_id=eq.${id}` },
      (p) => queryClient.setQueryData(qk.orderEvents(id), (old = []) => [...old, mapEvent(p.new)]))
  .subscribe();
```

Admin subscribes to `orders` (all) to update the kanban live.

Admin orders board (FC-35, ADR-049): `fetchOrderBoard()` calls RPC `order_board()` → `BoardOrder[]`, key `qk.orderBoard()` = `['orders', 'board']`. `moveOrder({ orderId, from, to })` checks `BoardMove` (one step forward) and calls RPC `move_order`; refusals come back as `BoardError` with `code` `not_admin`, `stale_status` (refresh the board), `invalid_transition`, `order_not_found` or `unknown`. In the admin, `useOrderBoard(initialCards)` reads it, `useMoveOrder` moves a card optimistically (mutation key `["orders","board","move"]`), and `useBoardRealtime()` subscribes to `orders` (all events) on channel `admin-orders-board` and invalidates `qk.orderBoard()`.

Admin inventory (FC-36, ADR-050): `fetchInventory()` selects `inventory` with `products(name, unit, price_cents, is_active, categories(name))` → `InventoryItem[]`, key `qk.inventory()` = `['inventory']`. `setStock({ productId, stockQty })` checks `StockEdit` (whole number, 0 to `MAX_STOCK`), then updates `stock_qty` where `reserved_qty <= stockQty` and returns the saved `StockLevel`; refusals are `InventoryError` with `code` `invalid_stock`, `below_reserved` (with `reservedQty`), `product_not_found`, `not_admin` or `unknown`. In the admin, `useInventory(initialItems)` reads it and `useSetStock` saves optimistically (mutation key `["inventory","set-stock"]`).

Admin products (FC-37, ADR-051): `fetchAdminProducts()` and `fetchAdminProduct(id)` select `products` with `categories(name)` → `AdminProduct` (hidden products included; `null` for an unknown or malformed id), keys `qk.adminProducts()` = `['admin-products']` and `qk.adminProduct(id)`. `createProduct(input)` checks `ProductInput` and calls RPC `create_product` (empty optionals left out) → id. `updateProduct(id, input)` updates every field but the slug. `replaceProductImage(product, file)` checks the type and size (`productImageProblem`), uploads to `product-images/<productId>/<new name>.<ext>`, sets `image_url` to its public URL, then removes the photo it replaced. Refusals are `ProductAdminError` with `code` `invalid_product`, `category_not_found`, `product_not_found`, `not_admin`, `image_type`, `image_too_big`, `upload_failed` or `unknown`. The form reads typed values through `ProductForm` (zod: `"2.49"` → 249 cents with `priceTextToCents`, error codes per field).

Admin Overview (FC-38, ADR-052): `fetchSalesByHour()` calls RPC `sales_by_hour()` → `SalesByHour` (`day`, `currentHour`, 24 `HourSales`), key `qk.salesToday()` = `['orders', 'sales', 'today']`, under `orders` so anything that refreshes orders refreshes it. Refusals are `SalesError` with `code` `not_admin` or `unknown`. In the admin, `useSalesToday(initialSales)` refetches every minute.
