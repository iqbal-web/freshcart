import type { OrderEvent, OrderStatus, TrackedOrder } from '@freshcart/types';

import { arrivalOf, currentStatus, itemCount, progressOf } from './tracking';

const ORDER = '00000000-0000-4000-8000-0000000000d1';
const slot = { startsAt: '2099-01-01T02:00:00Z', endsAt: '2099-01-01T04:00:00Z' };

const order = (status: OrderStatus): TrackedOrder => ({
  id: ORDER,
  number: 'FC-1042',
  status,
  payMethod: 'card',
  addressId: '00000000-0000-4000-8000-0000000000a1',
  slotId: '00000000-0000-4000-8000-0000000000b1',
  couponCode: null,
  subtotalCents: 258,
  discountCents: 0,
  deliveryFeeCents: 299,
  totalCents: 557,
  createdAt: '2026-12-18T08:00:00Z',
  items: [
    {
      productId: '00000000-0000-4000-8000-000000000001',
      name: 'Milk',
      unit: '1 l',
      unitPriceCents: 129,
      qty: 2,
    },
    {
      productId: '00000000-0000-4000-8000-000000000002',
      name: 'Eggs',
      unit: '12',
      unitPriceCents: 0,
      qty: 1,
    },
  ],
  slot,
  address: { label: 'Home', line1: '12 Market Street' },
});
const event = (
  id: number,
  status: OrderStatus,
  createdAt = '2026-12-18T08:00:00Z',
): OrderEvent => ({
  id,
  orderId: ORDER,
  status,
  note: null,
  createdAt,
});

describe('progressOf (FC-27)', () => {
  it.each([
    ['pending_payment', 0, false],
    ['paid', 1, false],
    ['picking', 2, false],
    ['out_for_delivery', 3, false],
    ['delivered', 4, true],
  ] as const)('puts %s on step %i', (status, current, finished) => {
    expect(progressOf(status)).toEqual({ current, finished });
  });

  it('has no step for a cancelled order', () => {
    expect(progressOf('cancelled')).toBeNull();
  });
});

describe('currentStatus', () => {
  it('follows the newest event, which arrives live', () => {
    expect(currentStatus(order('paid'), [event(1, 'paid'), event(2, 'picking')])).toBe('picking');
  });

  it('uses the order until its events are read', () => {
    expect(currentStatus(order('paid'), [])).toBe('paid');
  });
});

describe('arrivalOf (ADR-039)', () => {
  it('is the slot window until the order leaves', () => {
    expect(arrivalOf(order('picking'), [])).toEqual({ kind: 'window', ...slot });
  });

  it('is the end of the slot once it is on its way', () => {
    expect(arrivalOf(order('out_for_delivery'), [])).toEqual({ kind: 'by', endsAt: slot.endsAt });
  });

  it('is the delivery time once delivered', () => {
    const delivered = event(5, 'delivered', '2099-01-01T03:42:00Z');
    expect(arrivalOf(order('out_for_delivery'), [event(4, 'out_for_delivery'), delivered])).toEqual(
      {
        kind: 'delivered',
        at: delivered.createdAt,
      },
    );
    expect(arrivalOf(order('delivered'), [])).toEqual({ kind: 'delivered', at: null });
  });

  it('says when an order is cancelled', () => {
    expect(arrivalOf(order('cancelled'), [])).toEqual({ kind: 'cancelled' });
  });
});

describe('itemCount', () => {
  it('counts units, not lines', () => {
    expect(itemCount(order('paid'))).toBe(3);
  });
});
