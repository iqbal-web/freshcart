import { availability, parseStock, stockErrorMessage } from './stock';

describe('parseStock', () => {
  it('takes a whole number from what is reserved up', () => {
    expect(parseStock('12', 0)).toEqual({ ok: true, value: 12 });
    expect(parseStock(' 0 ', 0)).toEqual({ ok: true, value: 0 });
    expect(parseStock('5', 5)).toEqual({ ok: true, value: 5 });
  });

  it.each([
    ['', 'Enter a stock count.'],
    ['-3', 'Stock cannot be negative.'],
    ['2.5', 'Use a whole number, like 12.'],
    ['ten', 'Use a whole number, like 12.'],
    ['1e3', 'Use a whole number, like 12.'],
    ['100000', 'Stock can be at most 99,999.'],
  ])('refuses %j', (input, error) => {
    expect(parseStock(input, 0)).toEqual({ ok: false, error });
  });

  it('refuses less than placed orders hold', () => {
    expect(parseStock('3', 4)).toEqual({
      ok: false,
      error: 'Placed orders hold 4, so stock cannot go below that.',
    });
  });
});

describe('availability', () => {
  it('counts what is left to sell and flags low and empty stock', () => {
    expect(availability({ stockQty: 40, reservedQty: 3 })).toEqual({ available: 37, level: 'in' });
    expect(availability({ stockQty: 9, reservedQty: 3 })).toEqual({ available: 6, level: 'low' });
    expect(availability({ stockQty: 3, reservedQty: 3 })).toEqual({ available: 0, level: 'out' });
    expect(availability({ stockQty: 2, reservedQty: 3 })).toEqual({ available: 0, level: 'out' });
  });
});

describe('stockErrorMessage', () => {
  it('explains each refusal', () => {
    expect(stockErrorMessage('below_reserved', 'Milk', 7)).toBe(
      'Milk: Placed orders hold 7, so stock cannot go below that.',
    );
    expect(stockErrorMessage('invalid_stock', 'Milk')).toBe(
      'Milk: use a whole number from 0 to 99,999.',
    );
    expect(stockErrorMessage('product_not_found', 'Milk')).toBe(
      'Milk is no longer in the catalog.',
    );
    expect(stockErrorMessage('not_admin', 'Milk')).toMatch(/Sign in again/);
    expect(stockErrorMessage('unknown', 'Milk')).toMatch(/^Could not save stock for Milk/);
  });
});
