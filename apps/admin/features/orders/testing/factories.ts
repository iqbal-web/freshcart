import type { BoardOrder } from '@freshcart/types';

let next = 1;

/** A board card for tests; each call gets its own id and number unless given. */
export function makeBoardOrder(overrides: Partial<BoardOrder> = {}): BoardOrder {
  const n = next++;
  return {
    id: `99999999-0000-4000-8000-${String(n).padStart(12, '0')}`,
    number: `FC-${1000 + n}`,
    status: 'paid',
    customerName: 'Ayesha Rahman',
    itemCount: 3,
    totalCents: 1500,
    payMethod: 'cash',
    slotStartsAt: '2026-12-18T04:00:00+00:00',
    slotEndsAt: '2026-12-18T06:00:00+00:00',
    createdAt: '2026-12-18T02:00:00+00:00',
    movedAt: null,
    ...overrides,
  };
}
