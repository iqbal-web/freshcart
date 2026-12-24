import { makeSales } from '../testing/factories';

import { compareLine, dayLabel, dayTotals, hourLabel, hourRange, moneyTick } from './sales';

describe('dayTotals', () => {
  it('adds up today, and yesterday only up to this hour', () => {
    const sales = makeSales(
      {
        9: { orders: 2, revenueCents: 1500, ordersYesterday: 1, revenueCentsYesterday: 700 },
        12: { orders: 1, revenueCents: 501, ordersYesterday: 2, revenueCentsYesterday: 1000 },
        18: { ordersYesterday: 5, revenueCentsYesterday: 9000 },
      },
      12,
    );
    expect(dayTotals(sales)).toEqual({
      today: { orders: 3, revenueCents: 2001, averageCents: 667 },
      yesterdaySoFar: { orders: 3, revenueCents: 1700, averageCents: 567 },
    });
  });

  it('has no average before the first order', () => {
    expect(dayTotals(makeSales()).today).toEqual({
      orders: 0,
      revenueCents: 0,
      averageCents: null,
    });
  });
});

describe('labels', () => {
  it('names hours, ranges and the store day', () => {
    expect(hourLabel(9)).toBe('09:00');
    expect(hourRange(23)).toBe('23:00–24:00');
    expect(dayLabel('2026-12-24')).toBe('Thursday 24 December');
  });

  it('keeps money ticks short and whole', () => {
    expect(moneyTick(0)).toBe('$0');
    expect(moneyTick(4999)).toBe('$50');
    expect(moneyTick(123_456)).toBe('$1.2K');
  });

  it('says what yesterday had by this hour', () => {
    const yesterday = { orders: 3, revenueCents: 1700, averageCents: 567 };
    expect(compareLine('revenue', yesterday)).toBe('Yesterday by this hour: $17.00');
    expect(compareLine('orders', yesterday)).toBe('Yesterday by this hour: 3');
    expect(compareLine('average', { ...yesterday, averageCents: null })).toBe(
      'Yesterday by this hour: no orders',
    );
  });
});
