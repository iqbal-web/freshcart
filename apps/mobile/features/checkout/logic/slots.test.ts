import type { Slot } from '@freshcart/types';

import { addDays, dayLabel, deliveryDays, isBookable, slotTime, storeDay, upcoming } from './slots';

const WORDS = { today: 'Today', tomorrow: 'Tomorrow' };

const slot = (n: number, startsAt: string, endsAt: string, remaining: number): Slot => ({
  id: `00000000-0000-4000-8000-0000000000b${n}`,
  startsAt,
  endsAt,
  zone: 'central',
  remaining,
});
// 08:00–10:00 and 18:00–20:00 in Dhaka (UTC+6).
const morning = slot(1, '2026-12-18T02:00:00Z', '2026-12-18T04:00:00Z', 5);
const evening = slot(2, '2026-12-18T12:00:00Z', '2026-12-18T14:00:00Z', 0);

describe('storeDay', () => {
  it('is the date in Dhaka, not UTC', () => {
    expect(storeDay(new Date('2026-12-17T17:59:00Z'))).toBe('2026-12-17');
    // 00:00 in Dhaka is still the previous day in UTC.
    expect(storeDay(new Date('2026-12-17T18:00:00Z'))).toBe('2026-12-18');
  });
});

describe('deliveryDays', () => {
  it('offers today and the next six days, across a month and year end', () => {
    expect(deliveryDays('2026-12-28')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('dayLabel', () => {
  it("says Today and Tomorrow, then the date and short weekday in the locale's order", () => {
    expect(dayLabel('2026-12-18', '2026-12-18', 'en-US', WORDS)).toBe('Today');
    expect(dayLabel('2026-12-19', '2026-12-18', 'en-US', WORDS)).toBe('Tomorrow');
    expect(dayLabel('2026-12-20', '2026-12-18', 'en-US', WORDS)).toBe('20 Sun');
  });

  it("writes dates in the shopper's language", () => {
    expect(dayLabel('2026-12-20', '2026-12-18', 'bn-BD', WORDS)).toBe('২০ রবি');
  });
});

describe('slotTime', () => {
  it("shows the hours in Dhaka, in the shopper's language", () => {
    expect(slotTime(morning, 'en-US')).toBe('8 AM–10 AM');
    expect(slotTime(evening, 'en-US')).toBe('6 PM–8 PM');
    expect(slotTime(morning, 'bn-BD')).toBe('৮ AM–১০ AM');
  });
});

describe('upcoming and isBookable', () => {
  const nine = Date.parse('2026-12-18T03:00:00Z');

  it('drops slots that have started', () => {
    expect(upcoming([morning, evening], nine)).toEqual([evening]);
  });

  it('books only a listed slot that is ahead and has room', () => {
    const early = Date.parse('2026-12-18T00:00:00Z');
    expect(isBookable([morning, evening], morning.id, early)).toBe(true);
    expect(isBookable([morning, evening], evening.id, early)).toBe(false);
    expect(isBookable([morning, evening], morning.id, nine)).toBe(false);
    expect(isBookable([evening], morning.id, early)).toBe(false);
    expect(isBookable(undefined, morning.id, early)).toBe(false);
    expect(isBookable([morning], null, early)).toBe(false);
  });
});
