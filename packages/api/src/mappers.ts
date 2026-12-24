/**
 * Row → schema mappers (docs/04-api-contracts.md). Each takes a snake_case PostgREST row,
 * renames it to the camelCase shape in @freshcart/types and parses it with zod, so bad data
 * fails here, at the boundary, not deep in a screen.
 *
 * Each `*_SELECT` string is the PostgREST select that produces exactly the row its mapper reads.
 * Queries must use these strings, so the select and the mapper cannot drift apart.
 */
import {
  Address,
  CartItem,
  Category,
  Favorite,
  Order,
  OrderDetail,
  OrderSummary,
  OrderEvent,
  Product,
  ProductDetail,
  Profile,
  Slot,
  TrackedOrder,
  type Database,
  type Tables,
} from '@freshcart/types';

type TableName = keyof Database['public']['Tables'];
/** The columns of table T that a select string asks for. */
type Pick2<T extends TableName, K extends keyof Tables<T>> = Pick<Tables<T>, K>;

// --- Categories ---------------------------------------------------------------------------
export const CATEGORY_SELECT = 'id, parent_id, name, slug, icon, sort_order';
export type CategoryRow = Pick2<
  'categories',
  'id' | 'parent_id' | 'name' | 'slug' | 'icon' | 'sort_order'
>;

export const mapCategory = (r: CategoryRow): Category =>
  Category.parse({
    id: r.id,
    parentId: r.parent_id,
    name: r.name,
    slug: r.slug,
    icon: r.icon,
    sortOrder: r.sort_order,
  });

// --- Products -----------------------------------------------------------------------------
export const PRODUCT_SELECT =
  'id, category_id, name, slug, unit, price_cents, compare_at_cents, image_url, ' +
  'inventory(stock_qty, reserved_qty)';
export type ProductRow = Pick2<
  'products',
  'id' | 'category_id' | 'name' | 'slug' | 'unit' | 'price_cents' | 'compare_at_cents' | 'image_url'
> & {
  /** One-to-one embed; null when a product has no inventory row yet. */
  inventory: Pick2<'inventory', 'stock_qty' | 'reserved_qty'> | null;
};

export const mapProduct = (r: ProductRow): Product =>
  Product.parse({
    id: r.id,
    categoryId: r.category_id,
    name: r.name,
    slug: r.slug,
    unit: r.unit,
    priceCents: r.price_cents,
    compareAtCents: r.compare_at_cents,
    imageUrl: r.image_url,
    // No inventory row means nothing to sell (place_order treats it the same way).
    available: r.inventory ? Math.max(0, r.inventory.stock_qty - r.inventory.reserved_qty) : 0,
  });

export const PRODUCT_DETAIL_SELECT = `${PRODUCT_SELECT}, description, category:categories(name)`;
export type ProductDetailRow = ProductRow &
  Pick2<'products', 'description'> & { category: Pick2<'categories', 'name'> | null };

export const mapProductDetail = (r: ProductDetailRow): ProductDetail =>
  ProductDetail.parse({
    ...mapProduct(r),
    description: r.description,
    categoryName: r.category?.name ?? null,
  });

// --- Cart and favorites -------------------------------------------------------------------
export const CART_ITEM_SELECT = `qty, product:products(${PRODUCT_SELECT})`;
export type CartItemRow = Pick2<'cart_items', 'qty'> & { product: ProductRow };

export const mapCartItem = (r: CartItemRow): CartItem =>
  CartItem.parse({ product: mapProduct(r.product), qty: r.qty });

export const FAVORITE_SELECT = `saved_price_cents, created_at, product:products(${PRODUCT_SELECT})`;
export type FavoriteRow = Pick2<'favorites', 'saved_price_cents' | 'created_at'> & {
  product: ProductRow;
};

export const mapFavorite = (r: FavoriteRow): Favorite =>
  Favorite.parse({
    product: mapProduct(r.product),
    savedPriceCents: r.saved_price_cents,
    createdAt: r.created_at,
  });

// --- Slots and addresses ------------------------------------------------------------------
export const SLOT_SELECT = 'id, starts_at, ends_at, zone, capacity, booked';
export type SlotRow = Pick2<
  'delivery_slots',
  'id' | 'starts_at' | 'ends_at' | 'zone' | 'capacity' | 'booked'
>;

export const mapSlot = (r: SlotRow): Slot =>
  Slot.parse({
    id: r.id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    zone: r.zone,
    remaining: Math.max(0, r.capacity - r.booked),
  });

export const ADDRESS_SELECT = 'id, label, line1, line2, city, lat, lng, is_default';
export type AddressRow = Pick2<
  'addresses',
  'id' | 'label' | 'line1' | 'line2' | 'city' | 'lat' | 'lng' | 'is_default'
>;

export const mapAddress = (r: AddressRow): Address =>
  Address.parse({
    id: r.id,
    label: r.label,
    line1: r.line1,
    line2: r.line2,
    city: r.city,
    lat: r.lat,
    lng: r.lng,
    isDefault: r.is_default,
  });

// --- Orders -------------------------------------------------------------------------------
export const ORDER_SELECT =
  'id, number, status, pay_method, address_id, slot_id, coupon_code, subtotal_cents, ' +
  'discount_cents, delivery_fee_cents, total_cents, created_at';
export type OrderRow = Pick2<
  'orders',
  | 'id'
  | 'number'
  | 'status'
  | 'pay_method'
  | 'address_id'
  | 'slot_id'
  | 'coupon_code'
  | 'subtotal_cents'
  | 'discount_cents'
  | 'delivery_fee_cents'
  | 'total_cents'
  | 'created_at'
>;

const orderFields = (r: OrderRow) => ({
  id: r.id,
  number: r.number,
  status: r.status,
  payMethod: r.pay_method,
  addressId: r.address_id,
  slotId: r.slot_id,
  couponCode: r.coupon_code,
  subtotalCents: r.subtotal_cents,
  discountCents: r.discount_cents,
  deliveryFeeCents: r.delivery_fee_cents,
  totalCents: r.total_cents,
  createdAt: r.created_at,
});

export const mapOrder = (r: OrderRow): Order => Order.parse(orderFields(r));

export const ORDER_DETAIL_SELECT =
  `${ORDER_SELECT}, ` +
  'order_items(product_id, name_snapshot, unit_snapshot, unit_price_cents, qty)';
export type OrderDetailRow = OrderRow & {
  order_items: Pick2<
    'order_items',
    'product_id' | 'name_snapshot' | 'unit_snapshot' | 'unit_price_cents' | 'qty'
  >[];
};

export const mapOrderDetail = (r: OrderDetailRow): OrderDetail =>
  OrderDetail.parse({
    ...orderFields(r),
    items: r.order_items.map((i) => ({
      productId: i.product_id,
      name: i.name_snapshot,
      unit: i.unit_snapshot,
      unitPriceCents: i.unit_price_cents,
      qty: i.qty,
    })),
  });

export const ORDER_SUMMARY_SELECT = `${ORDER_SELECT}, order_items(qty)`;
export type OrderSummaryRow = OrderRow & { order_items: Pick2<'order_items', 'qty'>[] };

export const mapOrderSummary = (r: OrderSummaryRow): OrderSummary =>
  OrderSummary.parse({
    ...orderFields(r),
    itemCount: r.order_items.reduce((n, i) => n + i.qty, 0),
  });

export const TRACKED_ORDER_SELECT = `${ORDER_DETAIL_SELECT}, slot:delivery_slots(starts_at, ends_at), address:addresses(label, line1)`;
export type TrackedOrderRow = OrderDetailRow & {
  slot: Pick2<'delivery_slots', 'starts_at' | 'ends_at'>;
  address: Pick2<'addresses', 'label' | 'line1'> | null;
};

export const mapTrackedOrder = (r: TrackedOrderRow): TrackedOrder =>
  TrackedOrder.parse({
    ...mapOrderDetail(r),
    slot: { startsAt: r.slot.starts_at, endsAt: r.slot.ends_at },
    address: r.address,
  });

export const ORDER_EVENT_SELECT = 'id, order_id, status, note, created_at';
export type OrderEventRow = Pick2<
  'order_events',
  'id' | 'order_id' | 'status' | 'note' | 'created_at'
>;

export const mapOrderEvent = (r: OrderEventRow): OrderEvent =>
  OrderEvent.parse({
    id: r.id,
    orderId: r.order_id,
    status: r.status,
    note: r.note,
    createdAt: r.created_at,
  });

// --- Profile ------------------------------------------------------------------------------
export const PROFILE_SELECT = 'id, full_name, phone, role, locale, notify_orders';
export type ProfileRow = Pick2<
  'profiles',
  'id' | 'full_name' | 'phone' | 'role' | 'locale' | 'notify_orders'
>;

export const mapProfile = (r: ProfileRow): Profile =>
  Profile.parse({
    id: r.id,
    fullName: r.full_name,
    phone: r.phone,
    role: r.role,
    locale: r.locale,
    notifyOrders: r.notify_orders,
  });
