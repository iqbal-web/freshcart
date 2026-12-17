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
  Email,
  EmailForm,
  Money,
  OrderStatus,
  OtpCode,
  PlaceOrderInput,
  PlaceOrderResult,
  Product,
  ProductFilter,
  SignUpForm,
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

describe('Email', () => {
  it('trims and lower-cases before validating', () => {
    expect(Email.parse('  Riya@Example.COM ')).toBe('riya@example.com');
  });

  it('rejects things that are not addresses', () => {
    expect(Email.safeParse('riya@').success).toBe(false);
    expect(Email.safeParse('').success).toBe(false);
  });
});

describe('SignUpForm', () => {
  const valid = { fullName: 'Riya Sen', email: 'riya@example.com', phone: '', acceptTerms: true };

  it('accepts a complete form and drops an empty phone', () => {
    expect(SignUpForm.parse(valid)).toEqual({
      fullName: 'Riya Sen',
      email: 'riya@example.com',
      phone: undefined,
      acceptTerms: true,
    });
  });

  it('keeps a valid phone', () => {
    expect(SignUpForm.parse({ ...valid, phone: ' +880 1711-000000 ' }).phone).toBe(
      '+880 1711-000000',
    );
  });

  it('reports each invalid field with its own message', () => {
    const result = SignUpForm.safeParse({
      fullName: ' R ',
      email: 'x',
      phone: 'abc',
      acceptTerms: false,
    });
    expect(result.success).toBe(false);
    const byField = Object.fromEntries(
      (result.error?.issues ?? []).map((issue) => [issue.path[0], issue.message]),
    );
    expect(byField).toEqual({
      fullName: 'Enter your full name',
      email: 'Enter a valid email address',
      phone: 'Enter a valid phone number',
      acceptTerms: 'Accept the terms to continue',
    });
  });
});

describe('EmailForm', () => {
  it('is valid only with an email', () => {
    expect(EmailForm.safeParse({ email: 'a@b.co' }).success).toBe(true);
    expect(EmailForm.safeParse({ email: 'a@b' }).success).toBe(false);
  });
});

describe('OtpCode', () => {
  it('accepts exactly six digits', () => {
    expect(OtpCode.safeParse('012345').success).toBe(true);
    expect(OtpCode.safeParse('12345').success).toBe(false);
    expect(OtpCode.safeParse('12345a').success).toBe(false);
  });
});
