/**
 * Saved delivery addresses (FC-22, docs/04 useAddresses). Reads go straight to the table, which
 * RLS limits to the caller's rows. The default moves only through `set_default_address`, which
 * keeps exactly one default per user; new ones are added through `add_address` (migration 0008).
 */
import type { Address, AddressInput } from '@freshcart/types';

import { ADDRESS_SELECT, mapAddress } from './mappers';

import type { FreshCartClient } from './supabase';

export type AddressErrorCode =
  'not_authenticated' | 'address_invalid' | 'invalid_address' | 'unknown';

export class AddressError extends Error {
  constructor(
    readonly code: AddressErrorCode,
    cause?: unknown,
  ) {
    super(`Address request failed: ${code}`, { cause });
    this.name = 'AddressError';
  }
}

const KNOWN_CODES: readonly string[] = ['not_authenticated', 'address_invalid', 'invalid_address'];
const toAddressErrorCode = (message: string | undefined): AddressErrorCode =>
  message !== undefined && KNOWN_CODES.includes(message)
    ? (message as AddressErrorCode)
    : 'unknown';

/** The caller's addresses: the default first, then oldest first. */
export async function fetchAddresses(client: FreshCartClient): Promise<Address[]> {
  const { data, error } = await client
    .from('addresses')
    .select(ADDRESS_SELECT)
    .order('is_default', { ascending: false })
    .order('created_at');
  if (error) throw new AddressError('unknown', error);
  return (data ?? []).map(mapAddress);
}

/** Makes `id` the caller's only default address. */
export async function setDefaultAddress(client: FreshCartClient, id: string): Promise<void> {
  const { error } = await client.rpc('set_default_address', { p_id: id });
  if (error) throw new AddressError(toAddressErrorCode(error.message), error);
}

/**
 * Saves a new address and returns it as stored (trimmed; the default when asked, or when it is
 * the caller's first).
 */
export async function addAddress(client: FreshCartClient, input: AddressInput): Promise<Address> {
  const { data, error } = await client.rpc('add_address', {
    p_label: input.label,
    p_line1: input.line1,
    p_city: input.city,
    ...(input.line2 === undefined ? {} : { p_line2: input.line2 }),
    ...(input.pin === null ? {} : { p_lat: input.pin.lat, p_lng: input.pin.lng }),
    p_make_default: input.makeDefault,
  });
  if (error) throw new AddressError(toAddressErrorCode(error.message), error);
  return mapAddress(data);
}
