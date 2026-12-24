import { formatMoney, isLowStock, LOW_STOCK_THRESHOLD } from './format';

describe('formatMoney', () => {
  it('formats cents as US dollars by default', () => {
    expect(formatMoney(420)).toBe('$4.20');
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(123456)).toBe('$1,234.56');
  });

  it('formats negative amounts for discounts', () => {
    expect(formatMoney(-150)).toBe('-$1.50');
  });

  it('uses the locale for digits and grouping', () => {
    // Bengali digits, no-break space (U+00A0) before the symbol.
    expect(formatMoney(420, { locale: 'bn-BD' })).toBe('৪.২০\u00A0US$');
  });

  it('rejects non-integer cents', () => {
    expect(() => formatMoney(4.2)).toThrow(RangeError);
    expect(() => formatMoney(Number.NaN)).toThrow(RangeError);
  });
});

describe('isLowStock', () => {
  it('is true from 1 up to the threshold', () => {
    expect(isLowStock(1)).toBe(true);
    expect(isLowStock(LOW_STOCK_THRESHOLD)).toBe(true);
  });

  it('is false when sold out or well stocked', () => {
    expect(isLowStock(0)).toBe(false);
    expect(isLowStock(LOW_STOCK_THRESHOLD + 1)).toBe(false);
  });
});
