/**
 * Delivery days and slot times on the store's clock (FC-24, ADR-036). The store delivers in
 * Dhaka, so a "day" and a slot's hours are Dhaka's whatever the phone's time zone; the server
 * names the same zone in `store_time_zone()` (migration 0009). Pure, so it is unit-tested.
 */
import type { Slot } from '@freshcart/types';

export const STORE_TIME_ZONE = 'Asia/Dhaka';

/** Days offered: today and the next six, as `ensure_delivery_slots` keeps them. */
export const DELIVERY_DAYS = 7;

/** At or below this many spots, a slot says how many are left. */
export const FEW_SPOTS = 3;

/** The store's date at `now`, as YYYY-MM-DD. */
export function storeDay(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STORE_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** A calendar day `n` days after `day` (both YYYY-MM-DD). */
export function addDays(day: string, n: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + n)).toISOString().slice(0, 10);
}

/** The days the picker offers, today first. */
export const deliveryDays = (today: string): string[] =>
  Array.from({ length: DELIVERY_DAYS }, (_, i) => addDays(today, i));

/** Noon UTC on `day`, so formatting it in UTC always lands on that date. */
const noon = (day: string) => new Date(`${day}T12:00:00Z`);

/** "Today", "Tomorrow", then the date and short weekday ("20 Sun") in the shopper's language. */
export function dayLabel(
  day: string,
  today: string,
  locale: string,
  words: { today: string; tomorrow: string },
): string {
  if (day === today) return words.today;
  if (day === addDays(today, 1)) return words.tomorrow;
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(noon(day));
}

/** A slot's hours on the store's clock, e.g. "8 AM–10 AM". */
export function slotTime(slot: Pick<Slot, 'startsAt' | 'endsAt'>, locale: string): string {
  const hour = new Intl.DateTimeFormat(locale, { hour: 'numeric', timeZone: STORE_TIME_ZONE });
  return `${hour.format(new Date(slot.startsAt))}–${hour.format(new Date(slot.endsAt))}`;
}

/** Slots that have not started at `now`; a cached list may hold some that have since begun. */
export const upcoming = (slots: readonly Slot[], now: number = Date.now()): Slot[] =>
  slots.filter((s) => Date.parse(s.startsAt) > now);

/** Whether slot `id` is in `slots`, still ahead and with room. */
export const isBookable = (
  slots: readonly Slot[] | undefined,
  id: string | null,
  now: number = Date.now(),
): boolean =>
  id !== null &&
  (slots ?? []).some((s) => s.id === id && s.remaining > 0 && Date.parse(s.startsAt) > now);
