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
  BoardMove,
  BoardOrder,
  BoardStatus,
  AdminProduct,
  InventoryItem,
  ProductForm,
  ProductInput,
  priceTextToCents,
  MAX_STOCK,
  StockEdit,
  nextBoardStatus,
  AddressForm,
  AddressInput,
  CartLine,
  CheckoutDraft,
  Email,
  EmailForm,
  Money,
  OrderStatus,
  OtpCode,
  PlaceOrderError,
  PlaceOrderInput,
  PlaceOrderResult,
  Product,
  ProductFilter,
  ProfileForm,
  SignUpForm,
  SlotDay,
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
      requestId: ID,
    });
    expect(input.coupon).toBe('FRESH10');
  });

  const cash = { addressId: ID, slotId: ID, payMethod: 'cash', requestId: ID };

  it('allows no coupon and rejects an unknown pay method', () => {
    expect(PlaceOrderInput.parse(cash).coupon).toBe(undefined);
    expect(PlaceOrderInput.safeParse({ ...cash, payMethod: 'crypto' }).success).toBe(false);
  });

  it('needs a request id, so a retry can be recognised', () => {
    expect(PlaceOrderInput.safeParse({ ...cash, requestId: undefined }).success).toBe(false);
    expect(PlaceOrderInput.safeParse({ ...cash, requestId: 'again' }).success).toBe(false);
  });
});

describe('PlaceOrderError', () => {
  it('reads an out-of-stock body and refuses an unknown code', () => {
    expect(PlaceOrderError.parse({ code: 'out_of_stock', items: ['Milk'] }).items).toEqual([
      'Milk',
    ]);
    expect(PlaceOrderError.safeParse({ code: 'teapot' }).success).toBe(false);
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

describe('ProfileForm', () => {
  it('sends an emptied phone as null, so it is removed', () => {
    expect(ProfileForm.parse({ fullName: ' Riya Sen ', phone: ' ' })).toEqual({
      fullName: 'Riya Sen',
      phone: null,
    });
  });

  it('keeps a valid phone and checks it like sign up', () => {
    expect(ProfileForm.parse({ fullName: 'Riya', phone: '+880 1711-000000' }).phone).toBe(
      '+880 1711-000000',
    );
    expect(ProfileForm.safeParse({ fullName: 'Riya', phone: 'abc' }).success).toBe(false);
  });

  it('needs a name', () => {
    expect(ProfileForm.safeParse({ fullName: ' ', phone: '' }).success).toBe(false);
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

describe('AddressForm', () => {
  const valid = {
    label: ' Home ',
    line1: ' 12 Market Street ',
    line2: '  ',
    city: 'Springfield',
    makeDefault: false,
  };

  it('trims fields and drops an empty second line', () => {
    expect(AddressForm.parse(valid)).toEqual({
      label: 'Home',
      line1: '12 Market Street',
      line2: undefined,
      city: 'Springfield',
      makeDefault: false,
    });
  });

  it.each([
    ['label', 'Enter a name for this address'],
    ['line1', 'Enter the street address'],
    ['city', 'Enter the city'],
  ] as const)('requires %s', (field, message) => {
    const r = AddressForm.safeParse({ ...valid, [field]: '   ' });
    expect(r.error?.issues[0]?.message).toBe(message);
  });

  it('keeps to the database limits', () => {
    expect(AddressForm.safeParse({ ...valid, label: 'x'.repeat(30) }).success).toBe(true);
    const r = AddressForm.safeParse({ ...valid, label: 'x'.repeat(31) });
    expect(r.error?.issues[0]?.message).toBe('This is too long');
    expect(AddressForm.safeParse({ ...valid, line2: 'x'.repeat(121) }).success).toBe(false);
  });
});

describe('AddressInput', () => {
  const form = { label: 'Home', line1: '1 Road', city: 'Town', makeDefault: true };

  it('takes a pin or none', () => {
    expect(AddressInput.parse({ ...form, pin: { lat: 23.81, lng: 90.41 } }).pin).toEqual({
      lat: 23.81,
      lng: 90.41,
    });
    expect(AddressInput.parse({ ...form, pin: null }).pin).toBeNull();
  });

  it('refuses a pin off the globe', () => {
    expect(AddressInput.safeParse({ ...form, pin: { lat: 91, lng: 0 } }).success).toBe(false);
  });
});

describe('SlotDay', () => {
  it('accepts a calendar date and nothing else', () => {
    expect(SlotDay.parse('2026-12-18')).toBe('2026-12-18');
    expect(SlotDay.safeParse('2026-02-30').success).toBe(false);
    expect(SlotDay.safeParse('2026-12-18T00:00:00Z').success).toBe(false);
  });
});

describe('CheckoutDraft', () => {
  const draft = {
    userId: ID,
    savedAt: 1_800_000_000_000,
    step: 'slot',
    addressId: ID,
    slotId: null,
    payMethod: null,
  };

  it('accepts a draft in progress, one saved before slot days and request ids included', () => {
    expect(CheckoutDraft.parse(draft)).toEqual({
      ...draft,
      slotDay: null,
      requestId: null,
      awaitingPayment: false,
    });
    expect(CheckoutDraft.parse({ ...draft, slotDay: '2026-12-18' }).slotDay).toBe('2026-12-18');
  });

  it('refuses an unknown step, payment method or day', () => {
    expect(CheckoutDraft.safeParse({ ...draft, step: 'gift-wrap' }).success).toBe(false);
    expect(CheckoutDraft.safeParse({ ...draft, payMethod: 'crypto' }).success).toBe(false);
    expect(CheckoutDraft.safeParse({ ...draft, slotDay: 'Friday' }).success).toBe(false);
  });
});

describe('BoardOrder', () => {
  const card = {
    id: '99999999-0000-4000-8000-000000000001',
    number: 'FC-1043',
    status: 'paid',
    customerName: null,
    itemCount: 3,
    totalCents: 1500,
    payMethod: 'cash',
    slotStartsAt: '2026-12-18T10:00:00+00:00',
    slotEndsAt: '2026-12-18T11:00:00+00:00',
    createdAt: '2026-12-18T08:12:30.123456+00:00',
    movedAt: null,
  };

  it('accepts a card as order_board() sends it', () => {
    expect(BoardOrder.parse(card)).toEqual(card);
  });

  it('refuses statuses that are not on the board, and money that is not cents', () => {
    expect(BoardOrder.safeParse({ ...card, status: 'pending_payment' }).success).toBe(false);
    expect(BoardOrder.safeParse({ ...card, status: 'cancelled' }).success).toBe(false);
    expect(BoardOrder.safeParse({ ...card, totalCents: 15.5 }).success).toBe(false);
  });
});

describe('board moves', () => {
  it('lists the columns in the order an order moves through them', () => {
    expect(BoardStatus.options).toEqual(['paid', 'picking', 'out_for_delivery', 'delivered']);
    expect(nextBoardStatus('paid')).toBe('picking');
    expect(nextBoardStatus('picking')).toBe('out_for_delivery');
    expect(nextBoardStatus('out_for_delivery')).toBe('delivered');
    expect(nextBoardStatus('delivered')).toBeNull();
  });

  it('accepts one step forward only', () => {
    const orderId = '99999999-0000-4000-8000-000000000001';
    expect(BoardMove.safeParse({ orderId, from: 'paid', to: 'picking' }).success).toBe(true);
    expect(BoardMove.safeParse({ orderId, from: 'paid', to: 'delivered' }).success).toBe(false);
    expect(BoardMove.safeParse({ orderId, from: 'picking', to: 'paid' }).success).toBe(false);
    expect(BoardMove.safeParse({ orderId, from: 'delivered', to: 'delivered' }).success).toBe(
      false,
    );
  });
});

describe('inventory', () => {
  const productId = '99999999-0000-4000-8000-000000000001';

  it('accepts a row as the admin reads it', () => {
    const row = {
      productId,
      name: 'Organic whole milk',
      unit: '1 l',
      category: 'Dairy & eggs',
      priceCents: 349,
      isActive: true,
      stockQty: 40,
      reservedQty: 3,
      updatedAt: '2026-12-18T08:12:30.123456+00:00',
    };
    expect(InventoryItem.parse(row)).toEqual(row);
    expect(InventoryItem.safeParse({ ...row, stockQty: -1 }).success).toBe(false);
  });

  it('takes whole stock counts from 0 to the maximum', () => {
    expect(StockEdit.safeParse({ productId, stockQty: 0 }).success).toBe(true);
    expect(StockEdit.safeParse({ productId, stockQty: MAX_STOCK }).success).toBe(true);
    expect(StockEdit.safeParse({ productId, stockQty: -1 }).success).toBe(false);
    expect(StockEdit.safeParse({ productId, stockQty: 2.5 }).success).toBe(false);
    expect(StockEdit.safeParse({ productId, stockQty: MAX_STOCK + 1 }).success).toBe(false);
  });
});

describe('admin products', () => {
  const categoryId = '99999999-0000-4000-8000-000000000001';
  const form = {
    categoryId,
    name: '  Crunchy pears ',
    unit: '1 kg',
    price: '2.49',
    compareAt: '',
    description: '  ',
    isActive: true,
  };

  function issues(values: Partial<typeof form>) {
    const result = ProductForm.safeParse({ ...form, ...values });
    return result.success
      ? {}
      : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
  }

  it('reads typed prices as whole cents', () => {
    expect(priceTextToCents('2.49')).toBe(249);
    expect(priceTextToCents('2.5')).toBe(250);
    expect(priceTextToCents(' 3 ')).toBe(300);
    expect(priceTextToCents('0.07')).toBe(7);
    expect(priceTextToCents('2.499')).toBeNull();
    expect(priceTextToCents('-1')).toBeNull();
    expect(priceTextToCents('1e3')).toBeNull();
    expect(priceTextToCents('100000')).toBeNull();
  });

  it('turns the form into what is saved', () => {
    expect(ProductForm.parse(form)).toEqual({
      categoryId,
      name: 'Crunchy pears',
      unit: '1 kg',
      priceCents: 249,
      compareAtCents: null,
      description: null,
      isActive: true,
    });
    expect(ProductForm.parse({ ...form, compareAt: '2.99' }).compareAtCents).toBe(299);
  });

  it('names what is wrong with each field', () => {
    expect(issues({ name: ' ', unit: '', price: '', categoryId: '' })).toEqual({
      name: 'required',
      unit: 'required',
      price: 'required',
      categoryId: 'required',
    });
    expect(issues({ name: 'P' })).toEqual({ name: 'too_short' });
    expect(issues({ price: '2,49' })).toEqual({ price: 'price_format' });
    expect(issues({ compareAt: '2.49' })).toEqual({ compareAt: 'compare_at_not_above' });
    expect(issues({ compareAt: 'abc' })).toEqual({ compareAt: 'price_format' });
    expect(issues({ description: 'x'.repeat(1001) })).toEqual({ description: 'too_long' });
  });

  it('checks the saved shape again, compare-at included', () => {
    const input = ProductForm.parse(form);
    expect(ProductInput.safeParse({ ...input, compareAtCents: 249 }).success).toBe(false);
    expect(
      AdminProduct.safeParse({
        id: categoryId,
        categoryId,
        categoryName: 'Fruit',
        name: 'Pears',
        slug: 'pears',
        unit: '1 kg',
        priceCents: 249,
        compareAtCents: null,
        description: null,
        imageUrl: null,
        isActive: false,
      }).success,
    ).toBe(true);
  });
});
