import { fakeQueryClient } from '../test/fakeQuery';

import { fetchSalesByHour } from './sales';

const hours = Array.from({ length: 24 }, (_, hour) => ({
  hour,
  orders: hour === 9 ? 2 : 0,
  revenueCents: hour === 9 ? 1500 : 0,
  ordersYesterday: 0,
  revenueCentsYesterday: 0,
}));
const sales = { day: '2026-12-24', currentHour: 10, hours };

describe('fetchSalesByHour', () => {
  it('reads the day in one call', async () => {
    const { client, calls } = fakeQueryClient({ data: sales, error: null });
    await expect(fetchSalesByHour(client)).resolves.toEqual(sales);
    expect(calls).toEqual([['rpc', 'sales_by_hour', undefined]]);
  });

  it('says when the caller is not an admin', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'not_admin' } });
    await expect(fetchSalesByHour(client)).rejects.toMatchObject({ code: 'not_admin' });
  });

  it('rejects a day without all 24 hours, or with money that is not cents', async () => {
    const short = fakeQueryClient({ data: { ...sales, hours: hours.slice(1) }, error: null });
    await expect(fetchSalesByHour(short.client)).rejects.toMatchObject({ code: 'unknown' });
    const odd = { ...sales, hours: hours.map((h) => ({ ...h, revenueCents: 1.5 })) };
    const float = fakeQueryClient({ data: odd, error: null });
    await expect(fetchSalesByHour(float.client)).rejects.toMatchObject({ code: 'unknown' });
  });
});
