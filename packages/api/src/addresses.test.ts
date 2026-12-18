import { fakeQueryClient } from '../test/fakeQuery';

import {
  AddressError,
  addAddress,
  deleteAddress,
  fetchAddresses,
  setDefaultAddress,
  updateAddress,
} from './addresses';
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
  it('reads the addresses not archived, the default first, then oldest first', async () => {
    const { client, calls } = fakeQueryClient({ data: [row(A, true), row(B, false)], error: null });
    const addresses = await fetchAddresses(client);

    expect(calls).toEqual([
      ['from', 'addresses'],
      ['select', ADDRESS_SELECT],
      ['is', 'archived_at', null],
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

describe('addAddress', () => {
  const form = { label: 'Work', line1: '7 Mill Lane', city: 'Springfield', makeDefault: false };

  it('sends the pin and second line when there are some, and returns the stored row', async () => {
    const { client, calls } = fakeQueryClient({
      data: { ...row(B, false), label: 'Work', line2: 'Floor 3', lat: 23.81, lng: 90.41 },
      error: null,
    });
    const saved = await addAddress(client, {
      ...form,
      line2: 'Floor 3',
      pin: { lat: 23.81, lng: 90.41 },
    });

    expect(calls).toEqual([
      [
        'rpc',
        'add_address',
        {
          p_label: 'Work',
          p_line1: '7 Mill Lane',
          p_city: 'Springfield',
          p_line2: 'Floor 3',
          p_lat: 23.81,
          p_lng: 90.41,
          p_make_default: false,
        },
      ],
    ]);
    expect(saved).toMatchObject({ id: B, label: 'Work', lat: 23.81, isDefault: false });
  });

  it('leaves out what was not given', async () => {
    const { client, calls } = fakeQueryClient({ data: row(A, true), error: null });
    await addAddress(client, { ...form, makeDefault: true, pin: null });
    expect(calls[0]?.[2]).toEqual({
      p_label: 'Work',
      p_line1: '7 Mill Lane',
      p_city: 'Springfield',
      p_make_default: true,
    });
  });

  it('maps a refused address to invalid_address', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'invalid_address' } });
    await expect(addAddress(client, { ...form, pin: null })).rejects.toMatchObject({
      code: 'invalid_address',
    });
  });
});

describe('updateAddress', () => {
  const edit = { label: 'Work', line1: '7 Mill Lane', city: 'Springfield', pin: null };

  it('sends the edit and returns the address as stored, possibly under a new id', async () => {
    const { client, calls } = fakeQueryClient({ data: row(B, true), error: null });
    const saved = await updateAddress(client, A, {
      ...edit,
      line2: 'Floor 3',
      pin: { lat: 23.81, lng: 90.41 },
    });
    expect(calls).toEqual([
      [
        'rpc',
        'update_address',
        {
          p_id: A,
          p_label: 'Work',
          p_line1: '7 Mill Lane',
          p_city: 'Springfield',
          p_line2: 'Floor 3',
          p_lat: 23.81,
          p_lng: 90.41,
        },
      ],
    ]);
    expect(saved).toMatchObject({ id: B, isDefault: true });
  });

  it('leaves out what was not given', async () => {
    const { client, calls } = fakeQueryClient({ data: row(A, false), error: null });
    await updateAddress(client, A, edit);
    expect(calls[0]?.[2]).toEqual({
      p_id: A,
      p_label: 'Work',
      p_line1: '7 Mill Lane',
      p_city: 'Springfield',
    });
  });

  it('maps an address that is gone to address_invalid', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'address_invalid' } });
    await expect(updateAddress(client, A, edit)).rejects.toMatchObject({
      code: 'address_invalid',
    });
  });
});

describe('deleteAddress', () => {
  it('deletes through the RPC', async () => {
    const { client, calls } = fakeQueryClient({ data: null, error: null });
    await deleteAddress(client, A);
    expect(calls).toEqual([['rpc', 'delete_address', { p_id: A }]]);
  });

  it('throws an AddressError when refused', async () => {
    const { client } = fakeQueryClient({ data: null, error: { message: 'address_invalid' } });
    await expect(deleteAddress(client, A)).rejects.toBeInstanceOf(AddressError);
  });
});
