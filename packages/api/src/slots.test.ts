import { fakeQueryClient } from '../test/fakeQuery';

import { fetchSlots, SlotError } from './slots';

import type { SlotRow } from './mappers';

const row = (n: number, capacity: number, booked: number): SlotRow => ({
  id: `00000000-0000-4000-8000-0000000000b${n}`,
  starts_at: `2026-12-18T0${n}:00:00+00:00`,
  ends_at: `2026-12-18T0${n + 2}:00:00+00:00`,
  zone: 'central',
  capacity,
  booked,
});

describe('fetchSlots', () => {
  it('asks for one store day and keeps full slots, with nothing left', async () => {
    const { client, calls } = fakeQueryClient({ data: [row(2, 6, 2), row(4, 5, 5)], error: null });
    const slots = await fetchSlots(client, '2026-12-18');

    expect(calls).toEqual([['rpc', 'slots_for_day', { p_day: '2026-12-18' }]]);
    expect(slots.map((s) => [s.startsAt, s.remaining])).toEqual([
      ['2026-12-18T02:00:00+00:00', 4],
      ['2026-12-18T04:00:00+00:00', 0],
    ]);
  });

  it('refuses a day that is not a date, before any request', async () => {
    const { client, calls } = fakeQueryClient({ data: [], error: null });
    await expect(fetchSlots(client, '18/12/2026')).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it('throws a SlotError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchSlots(client, '2026-12-18')).rejects.toBeInstanceOf(SlotError);
  });
});
