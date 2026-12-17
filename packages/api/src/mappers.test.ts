import { ZodError } from 'zod';

import {
  mapAddress,
  mapCartItem,
  mapCategory,
  mapFavorite,
  mapOrder,
  mapOrderDetail,
  mapOrderEvent,
  mapProduct,
  mapProfile,
  mapSlot,
  type OrderRow,
  type ProductRow,
} from './mappers';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const AT = '2026-12-16T08:00:00+00:00';

const productRow = (o: Partial<ProductRow> = {}): ProductRow => ({
  id: id(1),
  category_id: id(2),
  name: 'Bananas',
  slug: 'bananas',
  unit: '1 kg',
  price_cents: 199,
  compare_at_cents: 249,
  image_url: null,
  inventory: { stock_qty: 40, reserved_qty: 3 },
  ...o,
});

const orderRow: OrderRow = {
  id: id(10),
  number: 'FC-1000',
  status: 'paid',
  pay_method: 'card',
  address_id: id(11),
  slot_id: id(12),
  coupon_code: 'FRESH10',
  subtotal_cents: 2490,
  discount_cents: 249,
  delivery_fee_cents: 299,
  total_cents: 2540,
  created_at: AT,
};

describe('mapProduct', () => {
  it('renames to camelCase and computes available stock', () => {
    expect(mapProduct(productRow())).toEqual({
      id: id(1),
      categoryId: id(2),
      name: 'Bananas',
      slug: 'bananas',
      unit: '1 kg',
      priceCents: 199,
      compareAtCents: 249,
      imageUrl: null,
      available: 37,
    });
  });

  it('treats a missing inventory row as nothing available', () => {
    expect(mapProduct(productRow({ inventory: null })).available).toBe(0);
  });

  it('never reports negative availability', () => {
    const row = productRow({ inventory: { stock_qty: 2, reserved_qty: 5 } });
    expect(mapProduct(row).available).toBe(0);
  });

  it('rejects bad data at the boundary', () => {
    expect(() => mapProduct(productRow({ price_cents: 1.99 }))).toThrow(ZodError);
    expect(() => mapProduct(productRow({ image_url: 'nope' }))).toThrow(ZodError);
  });
});

describe('mapCategory', () => {
  it('maps parent and sort order', () => {
    const c = mapCategory({
      id: id(2),
      parent_id: null,
      name: 'Dairy & eggs',
      slug: 'dairy-and-eggs',
      icon: 'milk',
      sort_order: 1,
    });
    expect(c).toMatchObject({ parentId: null, sortOrder: 1, slug: 'dairy-and-eggs' });
  });
});

describe('cart and favorites', () => {
  it('maps a cart line with its live product', () => {
    const item = mapCartItem({ qty: 2, product: productRow() });
    expect(item.qty).toBe(2);
    expect(item.product.available).toBe(37);
  });

  it('maps a favorite with the price it was saved at', () => {
    const f = mapFavorite({ saved_price_cents: 249, created_at: AT, product: productRow() });
    expect(f.savedPriceCents).toBe(249);
    expect(f.product.priceCents).toBe(199);
  });
});

describe('mapSlot', () => {
  it('reports remaining capacity', () => {
    const s = mapSlot({
      id: id(12),
      starts_at: '2026-12-16T10:00:00+00:00',
      ends_at: '2026-12-16T12:00:00+00:00',
      zone: 'central',
      capacity: 6,
      booked: 4,
    });
    expect(s.remaining).toBe(2);
  });
});

describe('mapAddress', () => {
  it('maps the default flag', () => {
    const a = mapAddress({
      id: id(11),
      label: 'Home',
      line1: '12 Market Street',
      line2: null,
      city: 'Springfield',
      lat: null,
      lng: null,
      is_default: true,
    });
    expect(a.isDefault).toBe(true);
  });
});

describe('orders', () => {
  it('maps an order summary', () => {
    expect(mapOrder(orderRow)).toMatchObject({
      number: 'FC-1000',
      payMethod: 'card',
      couponCode: 'FRESH10',
      totalCents: 2540,
    });
  });

  it('maps order lines from their purchase-time snapshots', () => {
    const d = mapOrderDetail({
      ...orderRow,
      order_items: [
        {
          product_id: id(1),
          name_snapshot: 'Bananas',
          unit_snapshot: '1 kg',
          unit_price_cents: 199,
          qty: 3,
        },
      ],
    });
    expect(d.items).toEqual([
      { productId: id(1), name: 'Bananas', unit: '1 kg', unitPriceCents: 199, qty: 3 },
    ]);
  });

  it('maps an order event', () => {
    const e = mapOrderEvent({
      id: 7,
      order_id: id(10),
      status: 'picking',
      note: null,
      created_at: AT,
    });
    expect(e).toEqual({ id: 7, orderId: id(10), status: 'picking', note: null, createdAt: AT });
  });
});

describe('mapProfile', () => {
  it('maps notification and role fields', () => {
    const p = mapProfile({
      id: id(20),
      full_name: 'Sam Shopper',
      phone: null,
      role: 'shopper',
      locale: 'en',
      notify_orders: false,
    });
    expect(p).toMatchObject({ fullName: 'Sam Shopper', role: 'shopper', notifyOrders: false });
  });
});
