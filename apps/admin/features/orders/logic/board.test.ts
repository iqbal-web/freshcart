import { makeBoardOrder } from '../testing/factories';

import {
  canDrop,
  formatSlot,
  groupByStatus,
  itemCountLabel,
  moveErrorMessage,
  moveLabel,
  withMove,
} from './board';

describe('groupByStatus', () => {
  it('puts every card in its column, keeping their order', () => {
    const a = makeBoardOrder({ number: 'FC-1', status: 'paid' });
    const b = makeBoardOrder({ number: 'FC-2', status: 'delivered' });
    const c = makeBoardOrder({ number: 'FC-3', status: 'paid' });
    expect(groupByStatus([a, b, c])).toEqual({
      paid: [a, c],
      picking: [],
      out_for_delivery: [],
      delivered: [b],
    });
  });
});

describe('withMove', () => {
  it('moves the card and stamps when', () => {
    const card = makeBoardOrder({ status: 'paid' });
    const other = makeBoardOrder({ status: 'paid' });
    const moved = withMove([card, other], { orderId: card.id, from: 'paid', to: 'picking' }, 'T');
    expect(moved[0]).toEqual({ ...card, status: 'picking', movedAt: 'T' });
    expect(moved[1]).toBe(other);
  });

  it('leaves a card that has already left the status alone', () => {
    const card = makeBoardOrder({ status: 'picking' });
    expect(withMove([card], { orderId: card.id, from: 'paid', to: 'picking' }, 'T')).toEqual([
      card,
    ]);
  });
});

describe('canDrop', () => {
  it('takes a card only into the next column', () => {
    expect(canDrop('paid', 'picking')).toBe(true);
    expect(canDrop('out_for_delivery', 'delivered')).toBe(true);
    expect(canDrop('paid', 'paid')).toBe(false);
    expect(canDrop('paid', 'out_for_delivery')).toBe(false);
    expect(canDrop('picking', 'paid')).toBe(false);
    expect(canDrop('delivered', 'delivered')).toBe(false);
  });
});

describe('labels', () => {
  it('names the next column, and nothing once delivered', () => {
    expect(moveLabel('paid')).toBe('Move to Picking');
    expect(moveLabel('picking')).toBe('Move to Out for delivery');
    expect(moveLabel('out_for_delivery')).toBe('Move to Delivered');
    expect(moveLabel('delivered')).toBeNull();
  });

  it('shows the slot on the store clock, wherever the browser is', () => {
    // 04:00 UTC is 10:00 in Dhaka (UTC+6)
    expect(formatSlot('2026-12-18T04:00:00+00:00', '2026-12-18T06:00:00+00:00')).toBe(
      'Fri 18 Dec, 10:00–12:00',
    );
  });

  it('counts items', () => {
    expect(itemCountLabel(1)).toBe('1 item');
    expect(itemCountLabel(3)).toBe('3 items');
  });

  it('explains each refusal', () => {
    expect(moveErrorMessage('stale_status', 'FC-1')).toBe(
      'FC-1 had already moved. The board now shows where it is.',
    );
    expect(moveErrorMessage('unknown', 'FC-1')).toMatch(/try again/);
  });
});
