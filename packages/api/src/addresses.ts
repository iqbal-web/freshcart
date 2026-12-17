/**
 * Saved delivery addresses (FC-22, docs/04 useAddresses). Reads go straight to the table, which
 * RLS limits to the caller's rows. The default moves only through `set_default_address`, which
 * keeps exactly one default per user (migration 0008).
 */
import type { Address } from '@freshcart/types';

import { ADDRESS_SELECT, mapAddress } from './mappers';

import type { FreshCartClient } from './supabase';

export type AddressErrorCode = 'not_authenticated' | 'address_invalid' | 'unknown';

export class AddressError extends Error {
  constructor(
    readonly code: AddressErrorCode,
    cause?: unknown,
  ) {
    super(`Address request failed: ${code}`, { cause });
    this.name = 'AddressError';
  }
}

const toAddressErrorCode = (message: string | undefined): AddressErrorCode =>
  message === 'not_authenticated' || message === 'address_invalid' ? message : 'unknown';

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
