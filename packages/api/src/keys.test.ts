import { ProductFilter } from '@freshcart/types';

import { qk } from './keys';

describe('qk', () => {
  it('nests order events under the order, so invalidating an order refreshes its events', () => {
    const order = qk.order('o1');
    const events = qk.orderEvents('o1');
    expect(events.slice(0, order.length)).toEqual(order);
  });

  it('keys products by the parsed filter, so equal filters share a cache entry', () => {
    const a = qk.products(ProductFilter.parse({ q: ' milk ' }));
    const b = qk.products(ProductFilter.parse({ q: 'milk', sort: 'popular' }));
    expect(a).toEqual(b);
  });

  it('gives every list its own root', () => {
    const roots = [
      qk.categories(),
      qk.products(ProductFilter.parse({})),
      qk.cart(),
      qk.favorites(),
      qk.slots('2026-12-16'),
      qk.addresses(),
      qk.orders(),
      qk.profile(),
    ].map((k) => k[0]);
    expect(new Set(roots).size).toBe(roots.length);
  });

  it('keeps the account counts under orders, so a new order refreshes them', () => {
    expect(qk.accountSummary().slice(0, 1)).toEqual(qk.orders());
  });

  it('keeps the orders board under orders', () => {
    expect(qk.orderBoard().slice(0, 1)).toEqual(qk.orders());
  });
});
