import { fakeQueryClient } from '../test/fakeQuery';

import { AddressError, fetchAddresses, setDefaultAddress } from './addresses';
import { ADDRESS_SELECT, type AddressRow } from './mappers';

const A = '00000000-0000-4000-8000-0000000000a1';
const B = '00000000-0000-4000-8000-0000000000a2';

const row = (id: string, isDefault: boolean): AddressRow => ({
  id,
  label: 'Home',
  line1: '12 Market Street',
  line2: null,
  city: 'Springfield',
  lat: null,
  lng: null,
  is_default: isDefault,
});

describe('fetchAddresses', () => {
  it('reads the default first, then oldest first', async () => {
    const { client, calls } = fakeQueryClient({ data: [row(A, true), row(B, false)], error: null });
    const addresses = await fetchAddresses(client);

    expect(calls).toEqual([
      ['from', 'addresses'],
      ['select', ADDRESS_SELECT],
      ['order', 'is_default', { ascending: false }],
      ['order', 'created_at'],
    ]);
    expect(addresses.map((a) => [a.id, a.isDefault])).toEqual([
      [A, true],
      [B, false],
    ]);
  });

  it('throws an AddressError when PostgREST fails', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'boom' } });
    await expect(fetchAddresses(client)).rejects.toBeInstanceOf(AddressError);
  });
});

describe('setDefaultAddress', () => {
  it('calls set_default_address', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await expect(setDefaultAddress(client, B)).resolves.toBeUndefined();
    expect(calls).toEqual([['rpc', 'set_default_address', { p_id: B }]]);
  });

  it.each([
    ['address_invalid', 'address_invalid'],
    ['not_authenticated', 'not_authenticated'],
    ['permission denied for function set_default_address', 'unknown'],
  ])('maps "%s" to %s', async (message, code) => {
    const { client } = fakeQueryClient({ data: null, error: { message } });
    await expect(setDefaultAddress(client, B)).rejects.toMatchObject({ code });
  });
});
