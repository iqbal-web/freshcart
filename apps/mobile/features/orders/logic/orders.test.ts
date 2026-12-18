import { deliveryDay, isActive, lineTotalCents, placedAt, reorderOutcome } from './orders';

describe('isActive', () => {
  it.each([
    ['pending_payment', true],
    ['paid', true],
    ['picking', true],
    ['out_for_delivery', true],
    ['delivered', false],
    ['cancelled', false],
  ] as const)('%s → %s', (status, active) => {
    expect(isActive(status)).toBe(active);
  });
});

describe('lineTotalCents', () => {
  it('multiplies the price paid by the quantity', () => {
    expect(lineTotalCents({ unitPriceCents: 179, qty: 3 })).toBe(537);
  });
});

describe('dates on the store clock (Asia/Dhaka, UTC+6)', () => {
  // 21:40 UTC on 15 Dec is 03:40 on 16 Dec in Dhaka.
  const iso = '2026-12-15T21:40:00Z';

  it('shows when the order was placed', () => {
    expect(placedAt(iso, 'en-US')).toMatch(/Dec 16.*3:40\sAM/);
  });

  it('shows the delivery day with its weekday', () => {
    expect(deliveryDay(iso, 'en-US')).toMatch(/Wed.*Dec 16/);
  });
});

describe('reorderOutcome', () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000001${n}`;

  it('counts the units added and names what had no stock', () => {
    expect(
      reorderOutcome({
        added: [
          { productId: id(1), qty: 2 },
          { productId: id(2), qty: 3 },
        ],
        unavailable: [{ productId: id(3), name: 'Avocado' }],
      }),
    ).toEqual({ kind: 'added', count: 5, missing: ['Avocado'] });
  });

  it('says when nothing could be added', () => {
    expect(
      reorderOutcome({ added: [], unavailable: [{ productId: id(3), name: 'Avocado' }] }),
    ).toEqual({ kind: 'noneAvailable', missing: ['Avocado'] });
  });

  it('says when the cart already holds everything', () => {
    expect(reorderOutcome({ added: [], unavailable: [] })).toEqual({ kind: 'alreadyInCart' });
  });
});
