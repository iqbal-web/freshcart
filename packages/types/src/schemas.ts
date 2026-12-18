/**
 * zod schemas for every boundary (docs/04-api-contracts.md). TypeScript types are inferred
 * from them: one name is both the schema and its type, e.g. `Product.parse(x)` / `Product`.
 * Enum values come from the generated DB types, so they cannot drift from Postgres.
 */
import { z } from 'zod';

import { Constants } from './db';

const Uuid = z.uuid();
/** Postgres timestamptz as PostgREST sends it, e.g. "2026-12-16T08:00:00+00:00". */
const Timestamp = z.iso.datetime({ offset: true });

/** Money is integer cents, never floats (CLAUDE.md rule 3). */
export const Money = z.number().int().nonnegative();

export const OrderStatus = z.enum(Constants.public.Enums.order_status);
export type OrderStatus = z.infer<typeof OrderStatus>;

export const PayMethod = z.enum(Constants.public.Enums.pay_method);
export type PayMethod = z.infer<typeof PayMethod>;

export const UserRole = z.enum(Constants.public.Enums.user_role);
export type UserRole = z.infer<typeof UserRole>;

export const Category = z.object({
  id: Uuid,
  parentId: Uuid.nullable(),
  name: z.string(),
  slug: z.string(),
  icon: z.string().nullable(),
  sortOrder: z.number().int(),
});
export type Category = z.infer<typeof Category>;

export const Product = z.object({
  id: Uuid,
  categoryId: Uuid,
  name: z.string(),
  slug: z.string(),
  unit: z.string(),
  priceCents: Money,
  compareAtCents: Money.nullable(),
  imageUrl: z.url().nullable(),
  /** stock - reserved; what a shopper can still buy. */
  available: z.number().int(),
});
export type Product = z.infer<typeof Product>;

/** Product detail screen (US-03): the card fields plus description and category name. */
export const ProductDetail = Product.extend({
  description: z.string().nullable(),
  categoryName: z.string().nullable(),
});
export type ProductDetail = z.infer<typeof ProductDetail>;

export const ProductFilter = z.object({
  q: z.string().trim().max(60).default(''),
  category: z.string().default('all'),
  sort: z.enum(['popular', 'price_asc', 'price_desc']).default('popular'),
  cursor: z.number().int().default(0),
});
/** A filter after defaults are applied (what query keys and queries use). */
export type ProductFilter = z.infer<typeof ProductFilter>;

export const CartLine = z.object({
  productId: Uuid,
  qty: z.number().int().min(1).max(99),
});
export type CartLine = z.infer<typeof CartLine>;

/** A cart row as the cart screen shows it: the live product plus the quantity. */
export const CartItem = z.object({
  product: Product,
  qty: CartLine.shape.qty,
});
export type CartItem = z.infer<typeof CartItem>;

/** A live coupon as the cart sees it (validate_coupon, US-14). */
export const Coupon = z.object({
  code: z.string(),
  type: z.enum(Constants.public.Enums.coupon_type),
  /** Percent (10) or cents (500), by type. */
  value: z.number().int().positive(),
  minOrderCents: Money,
});
export type Coupon = z.infer<typeof Coupon>;

/** A code as typed into the cart (US-14); place_order upper-cases it too. */
export const CouponCode = z.string().trim().toUpperCase().min(1).max(20);

export const Favorite = z.object({
  product: Product,
  /** Price when saved, for "price dropped". */
  savedPriceCents: Money,
  createdAt: Timestamp,
});
export type Favorite = z.infer<typeof Favorite>;

export const Slot = z.object({
  id: Uuid,
  startsAt: Timestamp,
  endsAt: Timestamp,
  zone: z.string(),
  /** capacity - booked */
  remaining: z.number().int().nonnegative(),
});
export type Slot = z.infer<typeof Slot>;

/** A local day in the store's time zone, e.g. "2026-12-18" (slots_for_day, FC-24). */
export const SlotDay = z.iso.date();
export type SlotDay = z.infer<typeof SlotDay>;

export const Address = z.object({
  id: Uuid,
  label: z.string(),
  line1: z.string(),
  line2: z.string().nullable(),
  city: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  isDefault: z.boolean(),
});
export type Address = z.infer<typeof Address>;

export const Order = z.object({
  id: Uuid,
  number: z.string(),
  status: OrderStatus,
  payMethod: PayMethod,
  addressId: Uuid,
  slotId: Uuid,
  couponCode: z.string().nullable(),
  subtotalCents: Money,
  discountCents: Money,
  deliveryFeeCents: Money,
  totalCents: Money,
  createdAt: Timestamp,
});
export type Order = z.infer<typeof Order>;

/** An order line as bought: name and price are snapshots, not the live product. */
export const OrderItem = z.object({
  productId: Uuid,
  name: z.string(),
  unit: z.string(),
  unitPriceCents: Money,
  qty: z.number().int().positive(),
});
export type OrderItem = z.infer<typeof OrderItem>;

export const OrderDetail = Order.extend({ items: z.array(OrderItem) });
export type OrderDetail = z.infer<typeof OrderDetail>;

/**
 * What reorder put in the cart (FC-30, US-44, migration 0014): `qty` is what was added to each
 * line, and `unavailable` names the lines with no stock left, as they were bought.
 */
export const ReorderResult = z.object({
  added: z.array(z.object({ productId: Uuid, qty: z.number().int().positive() })),
  unavailable: z.array(z.object({ productId: Uuid, name: z.string() })),
});
export type ReorderResult = z.infer<typeof ReorderResult>;

/** An order as order history lists it (FC-30): no lines, just how many units it held. */
export const OrderSummary = Order.extend({ itemCount: z.number().int().nonnegative() });
export type OrderSummary = z.infer<typeof OrderSummary>;

/**
 * An order as the tracking screen shows it (FC-27): its lines, its delivery window and where it
 * goes. `address` is null when the shopper can no longer read it.
 */
export const TrackedOrder = OrderDetail.extend({
  slot: z.object({ startsAt: Timestamp, endsAt: Timestamp }),
  address: z.object({ label: z.string(), line1: z.string() }).nullable(),
});
export type TrackedOrder = z.infer<typeof TrackedOrder>;

export const OrderEvent = z.object({
  id: z.number().int(),
  orderId: Uuid,
  status: OrderStatus,
  note: z.string().nullable(),
  createdAt: Timestamp,
});
export type OrderEvent = z.infer<typeof OrderEvent>;

export const Profile = z.object({
  id: Uuid,
  fullName: z.string().nullable(),
  phone: z.string().nullable(),
  role: UserRole,
  locale: z.string(),
  notifyOrders: z.boolean(),
});
export type Profile = z.infer<typeof Profile>;

/**
 * The numbers at the top of Account (FC-32, US-50, migration 0016): orders placed, coupon
 * savings on orders not cancelled, and the newest order not cancelled, for "Buy again".
 */
export const AccountSummary = z.object({
  orderCount: z.number().int().nonnegative(),
  savedCents: z.number().int().nonnegative(),
  lastOrderId: Uuid.nullable(),
});
export type AccountSummary = z.infer<typeof AccountSummary>;

/**
 * The statuses the admin orders board shows, in column order (FC-35, US-60, ADR-049). Unpaid and
 * cancelled orders are not on it; delivered shows the last 24 hours.
 */
export const BoardStatus = z.enum(['paid', 'picking', 'out_for_delivery', 'delivered']);
export type BoardStatus = z.infer<typeof BoardStatus>;

/** A card on the orders board (migration 0018 `order_board()`). */
export const BoardOrder = z.object({
  id: Uuid,
  number: z.string(),
  status: BoardStatus,
  /** Null when the shopper never gave a name. */
  customerName: z.string().nullable(),
  itemCount: z.number().int().nonnegative(),
  totalCents: Money,
  payMethod: PayMethod,
  slotStartsAt: Timestamp,
  slotEndsAt: Timestamp,
  createdAt: Timestamp,
  /** When the order last changed status; null for an order with no events. */
  movedAt: Timestamp.nullable(),
});
export type BoardOrder = z.infer<typeof BoardOrder>;

/** A step forward on the board: the status the manager saw and the next one. */
export const BoardMove = z
  .object({ orderId: Uuid, from: BoardStatus, to: BoardStatus })
  .refine(({ from, to }) => nextBoardStatus(from) === to, { message: 'invalid_transition' });
export type BoardMove = z.infer<typeof BoardMove>;

/** The column an order moves to next, or null once it is delivered (docs/03 status diagram). */
export function nextBoardStatus(status: BoardStatus): BoardStatus | null {
  const i = BoardStatus.options.indexOf(status);
  return BoardStatus.options[i + 1] ?? null;
}

export const PlaceOrderInput = z.object({
  addressId: Uuid,
  slotId: Uuid,
  coupon: z.string().trim().toUpperCase().max(20).optional(),
  payMethod: PayMethod,
  /**
   * New for each checkout attempt and reused when it is retried, so a retry after a timeout
   * returns the order already placed instead of placing a second one (FC-25, ADR-037).
   */
  requestId: Uuid,
});
export type PlaceOrderInput = z.infer<typeof PlaceOrderInput>;

/** Why place-order refused (docs/04): the HTTP status says the kind, `code` the reason. */
export const PlaceOrderErrorCode = z.enum([
  'validation',
  'not_authenticated',
  'cart_empty',
  'address_invalid',
  'out_of_stock',
  'slot_unavailable',
  'coupon_invalid',
  /** The card order was cancelled because it was not paid within 30 minutes (409). */
  'order_expired',
  /** The card order is placed but its payment could not be set up (502); retry the request. */
  'payment_unavailable',
  'unknown',
]);
export type PlaceOrderErrorCode = z.infer<typeof PlaceOrderErrorCode>;

/** The body of every place-order error response. */
export const PlaceOrderError = z.object({
  code: PlaceOrderErrorCode,
  /** out_of_stock: the names of the products short of stock. */
  items: z.array(z.string()).optional(),
  /** validation: what was wrong with the request. */
  issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});
export type PlaceOrderError = z.infer<typeof PlaceOrderError>;

export const PlaceOrderResult = z.object({
  orderId: Uuid,
  orderNumber: z.string(),
  totalCents: Money,
  /** Stripe PaymentIntent secret; null for cash. */
  clientSecret: z.string().nullable(),
});
export type PlaceOrderResult = z.infer<typeof PlaceOrderResult>;

/** The body the database sends the notify Edge Function for each new order event (FC-28). */
export const NotifyRequest = z.object({ eventId: z.number().int().positive() });
export type NotifyRequest = z.infer<typeof NotifyRequest>;

// ── Auth forms (FC-13, docs/01 US-A2 to US-A4) ─────────────────────────────────
// Messages stay English here (admin reads them as is). The mobile app looks each one up in
// VALIDATION_MESSAGES and shows its translation instead (FC-21, ADR-033).

/** Every form error the auth schemas can produce, by the i18n key the app translates it with. */
export const VALIDATION_MESSAGES = {
  email: 'Enter a valid email address',
  fullName: 'Enter your full name',
  nameTooLong: 'Name is too long',
  phone: 'Enter a valid phone number',
  acceptTerms: 'Accept the terms to continue',
  otp: 'Enter the 6-digit code',
  addressLabel: 'Enter a name for this address',
  addressLine1: 'Enter the street address',
  addressCity: 'Enter the city',
  tooLong: 'This is too long',
} as const;
export type ValidationMessageKey = keyof typeof VALIDATION_MESSAGES;

/** Same rule as the signup trigger in migration 0005, so the form never sends what the DB drops. */
const PHONE_PATTERN = /^\+?[0-9 ()-]{6,20}$/;

export const Email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: VALIDATION_MESSAGES.email }));
export type Email = z.infer<typeof Email>;

/** Sign in (US-A3): email only; "Send code" is enabled once this parses. */
export const EmailForm = z.object({ email: Email });
export type EmailFormInput = z.input<typeof EmailForm>;
export type EmailForm = z.infer<typeof EmailForm>;

const FullName = z
  .string()
  .trim()
  .min(2, { error: VALIDATION_MESSAGES.fullName })
  .max(80, { error: VALIDATION_MESSAGES.nameTooLong });

/** An optional phone field: empty becomes undefined. */
const OptionalPhone = z
  .string()
  .trim()
  .transform((v) => (v === '' ? undefined : v))
  .pipe(z.string().regex(PHONE_PATTERN, { error: VALIDATION_MESSAGES.phone }).optional())
  .optional();

/** Sign up (US-A2). Phone is optional: an empty field becomes undefined. */
export const SignUpForm = z.object({
  fullName: FullName,
  email: Email,
  phone: OptionalPhone,
  // A boolean, not literal(true), so the form can start unchecked; the check makes it required.
  acceptTerms: z.boolean().refine((v) => v, { error: VALIDATION_MESSAGES.acceptTerms }),
});
export type SignUpFormInput = z.input<typeof SignUpForm>;
export type SignUpForm = z.infer<typeof SignUpForm>;

/**
 * Edit profile (FC-32, US-50): the same rules as sign up. An emptied phone is sent as null, so
 * it is removed from the profile.
 */
export const ProfileForm = z.object({
  fullName: FullName,
  phone: OptionalPhone.transform((v) => v ?? null),
});
export type ProfileFormInput = z.input<typeof ProfileForm>;
export type ProfileForm = z.infer<typeof ProfileForm>;

/** The 6-digit email code (US-A4). */
export const OtpCode = z.string().regex(/^\d{6}$/, { error: VALIDATION_MESSAGES.otp });
export type OtpCode = z.infer<typeof OtpCode>;

// ── Addresses (FC-22) ─────────────────────────────────────────────────────────────
// Same limits as add_address in migration 0008, so the form never sends what the RPC refuses.

/** A map pin. */
export const Coordinates = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type Coordinates = z.infer<typeof Coordinates>;

const requiredText = (max: number, error: string) =>
  z.string().trim().min(1, { error }).max(max, { error: VALIDATION_MESSAGES.tooLong });

/** The add-address form. An empty second line becomes undefined. */
export const AddressForm = z.object({
  label: requiredText(30, VALIDATION_MESSAGES.addressLabel),
  line1: requiredText(120, VALIDATION_MESSAGES.addressLine1),
  line2: z
    .string()
    .trim()
    .max(120, { error: VALIDATION_MESSAGES.tooLong })
    .transform((v) => (v === '' ? undefined : v))
    .optional(),
  city: requiredText(60, VALIDATION_MESSAGES.addressCity),
  makeDefault: z.boolean(),
});
export type AddressFormInput = z.input<typeof AddressForm>;
export type AddressForm = z.infer<typeof AddressForm>;

/** What add_address stores: the form plus the pin, if one was placed. */
export const AddressInput = AddressForm.extend({ pin: Coordinates.nullable() });
export type AddressInput = z.infer<typeof AddressInput>;

// ── Checkout draft (FC-23) ────────────────────────────────────────────────────────

/** The checkout steps, in order (US-30). */
export const CheckoutStep = z.enum(['address', 'slot', 'payment']);
export type CheckoutStep = z.infer<typeof CheckoutStep>;

/**
 * A checkout in progress as the device keeps it (US-35): whose it is, when it was saved, the
 * step and the choices so far. Parsed on load, since device storage may hold anything.
 */
export const CheckoutDraft = z.object({
  userId: Uuid,
  savedAt: z.number().int().nonnegative(),
  step: CheckoutStep,
  addressId: Uuid.nullable(),
  slotId: Uuid.nullable(),
  /** The store day of the chosen slot, so the picker reopens on it. Absent in drafts saved before FC-24. */
  slotDay: SlotDay.nullable().default(null),
  payMethod: PayMethod.nullable(),
  /** The place-order attempt in flight, reused on retry so it cannot place a second order (FC-25). */
  requestId: Uuid.nullable().default(null),
  /** A card order is placed and waits for its payment; the same request finishes it (FC-26). */
  awaitingPayment: z.boolean().default(false),
});
export type CheckoutDraft = z.infer<typeof CheckoutDraft>;
