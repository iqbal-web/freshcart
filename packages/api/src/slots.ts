/**
 * Delivery slots (FC-24, docs/04 useSlots). `slots_for_day` returns one day on the store's
 * clock, with only the slots that have not started; full ones are included so the picker can
 * show them as Full (US-31). The slots themselves are added by a daily job (migration 0009).
 */
import { type Slot, SlotDay } from '@freshcart/types';

import { mapSlot } from './mappers';

import type { FreshCartClient } from './supabase';

export class SlotError extends Error {
  constructor(cause?: unknown) {
    super('Slot request failed', { cause });
    this.name = 'SlotError';
  }
}

/** The slots of `day` (YYYY-MM-DD in the store's time zone) still open to booking, earliest first. */
export async function fetchSlots(client: FreshCartClient, day: string): Promise<Slot[]> {
  const { data, error } = await client.rpc('slots_for_day', { p_day: SlotDay.parse(day) });
  if (error) throw new SlotError(error);
  return data.map(mapSlot);
}
