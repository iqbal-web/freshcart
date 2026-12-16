import {
  makeAddress,
  makeCategory,
  makeOrder,
  makeOrderEvent,
  makeProduct,
  makeProfile,
  makeSlot,
} from '../test/factories';

import { Constants } from './db';
import {
  CartLine,
  Money,
  OrderStatus,
  PlaceOrderInput,
  PlaceOrderResult,
  Product,
  ProductFilter,
} from './schemas';

const ID = '00000000-0000-4000-8000-0000000000aa';

describe('Money', () => {
  it('accepts whole cents only', () => {
    expect(Money.parse(199)).toBe(199);
    expect(Money.safeParse(1.99).success).toBe(false);
    expect(Money.safeParse(-1).success).toBe(false);
  });
});

describe('enums', () => {
  it('match the Postgres enum values from the generated types', () => {
    expect(OrderStatus.options).toEqual([...Constants.public.Enums.order_status]);
  });
});

describe('Product', () => {
  it('accepts a valid product and rejects a non-URL image', () => {
    expect(makeProduct({ compareAtCents: 249 }).compareAtCents).toBe(249);
    const bad = { ...makeProduct(), imageUrl: 'not a url' };
    expect(Product.safeParse(bad).success).toBe(false);
  });

  it('rejects a price in floats', () => {
    expect(Product.safeParse({ ...makeProduct(), priceCents: 1.99 }).success).toBe(false);
  });
});

describe('ProductFilter', () => {
  it('fills defaults and trims the query', () => {
    expect(ProductFilter.parse({ q: '  milk ' })).toEqual({
      q: 'milk',
      category: 'all',
      sort: 'popular',
      cursor: 0,
    });
  });

  it('caps the search length at 60', () => {
    expect(ProductFilter.safeParse({ q: 'x'.repeat(61) }).success).toBe(false);
  });
});

describe('CartLine', () => {
  it('keeps quantity between 1 and 99', () => {
    expect(CartLine.safeParse({ productId: ID, qty: 0 }).success).toBe(false);
    expect(CartLine.safeParse({ productId: ID, qty: 100 }).success).toBe(false);
    expect(CartLine.parse({ productId: ID, qty: 99 }).qty).toBe(99);
  });
});

describe('PlaceOrderInput', () => {
  it('normalises the coupon to trimmed upper case', () => {
    const input = PlaceOrderInput.parse({
      addressId: ID,
      slotId: ID,
      coupon: ' fresh10 ',
      payMethod: 'card',
    });
    expect(input.coupon).toBe('FRESH10');
  });

  it('allows no coupon and rejects an unknown pay method', () => {
    expect(PlaceOrderInput.parse({ addressId: ID, slotId: ID, payMethod: 'cash' }).coupon).toBe(
      undefined,
    );
    expect(
      PlaceOrderInput.safeParse({ addressId: ID, slotId: ID, payMethod: 'crypto' }).success,
    ).toBe(false);
  });
});

describe('PlaceOrderResult', () => {
  it('allows a null client secret for cash orders', () => {
    const r = PlaceOrderResult.parse({
      orderId: ID,
      orderNumber: 'FC-1007',
      totalCents: 2289,
      clientSecret: null,
    });
    expect(r.clientSecret).toBeNull();
  });
});

describe('factories', () => {
  it('produce data the schemas accept', () => {
    expect(() => {
      makeCategory();
      makeSlot();
      makeAddress();
      makeOrder();
      makeOrderEvent();
      makeProfile();
    }).not.toThrow();
  });
});
