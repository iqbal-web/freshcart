import { LOW_STOCK_THRESHOLD } from '@freshcart/ui';

import { stockStatus } from './stock';

describe('stockStatus', () => {
  it('is out of stock at zero', () => {
    expect(stockStatus(0)).toMatchObject({ kind: 'out', label: 'Out of stock' });
  });

  it('warns at and under the threshold (US-03)', () => {
    expect(stockStatus(LOW_STOCK_THRESHOLD)).toMatchObject({
      kind: 'low',
      label: `Only ${LOW_STOCK_THRESHOLD} left in stock`,
    });
    expect(stockStatus(1).label).toBe('Only 1 left in stock');
  });

  it('is in stock above the threshold', () => {
    expect(stockStatus(LOW_STOCK_THRESHOLD + 1)).toMatchObject({ kind: 'in', label: 'In stock' });
  });
});
