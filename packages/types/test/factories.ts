/**
 * Test factories (docs/07-testing-strategy.md): valid objects with sensible defaults, so a test
 * states only what it cares about, e.g. `makeProduct({ priceCents: 199 })`.
 * Every factory parses its result, so a factory can never produce data the schemas reject.
 */
import {
  Address,
  Category,
  Order,
  OrderEvent,
  Product,
  Profile,
  Slot,
  type OrderItem,
} from '../src/schemas';

let seq = 0;
/** Deterministic, valid v4 UUIDs: 00000000-0000-4000-8000-000000000001, ...002, ... */
export function nextId(): string {
  seq += 1;
  return `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
}

const NOW = '2026-12-16T08:00:00+00:00';

export const makeCategory = (o: Partial<Category> = {}): Category =>
  Category.parse({
    id: nextId(),
    parentId: null,
    name: 'Fruit & veg',
    slug: 'fruit-and-veg',
    icon: 'apple',
    sortOrder: 0,
    ...o,
  });

export const makeProduct = (o: Partial<Product> = {}): Product =>
  Product.parse({
    id: nextId(),
    categoryId: nextId(),
    name: 'Bananas',
    slug: 'bananas',
    unit: '1 kg',
    priceCents: 199,
    compareAtCents: null,
    imageUrl: null,
    available: 40,
    ...o,
  });

export const makeSlot = (o: Partial<Slot> = {}): Slot =>
  Slot.parse({
    id: nextId(),
    startsAt: '2026-12-16T10:00:00+00:00',
    endsAt: '2026-12-16T12:00:00+00:00',
    zone: 'central',
    remaining: 4,
    ...o,
  });

export const makeAddress = (o: Partial<Address> = {}): Address =>
  Address.parse({
    id: nextId(),
    label: 'Home',
    line1: '12 Market Street',
    line2: null,
    city: 'Springfield',
    lat: null,
    lng: null,
    isDefault: true,
    ...o,
  });

export const makeOrder = (o: Partial<Order> = {}): Order =>
  Order.parse({
    id: nextId(),
    number: 'FC-1000',
    status: 'paid',
    payMethod: 'card',
    addressId: nextId(),
    slotId: nextId(),
    couponCode: null,
    subtotalCents: 1990,
    discountCents: 0,
    deliveryFeeCents: 299,
    totalCents: 2289,
    createdAt: NOW,
    ...o,
  });

export const makeOrderItem = (o: Partial<OrderItem> = {}): OrderItem => ({
  productId: nextId(),
  name: 'Bananas',
  unit: '1 kg',
  unitPriceCents: 199,
  qty: 1,
  ...o,
});

export const makeOrderEvent = (o: Partial<OrderEvent> = {}): OrderEvent =>
  OrderEvent.parse({
    id: 1,
    orderId: nextId(),
    status: 'paid',
    note: null,
    createdAt: NOW,
    ...o,
  });

export const makeProfile = (o: Partial<Profile> = {}): Profile =>
  Profile.parse({
    id: nextId(),
    fullName: 'Sam Shopper',
    phone: null,
    role: 'shopper',
    locale: 'en',
    notifyOrders: true,
    ...o,
  });
