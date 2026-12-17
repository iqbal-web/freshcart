/** Pure address helpers (FC-22), shared by the Addresses screen and checkout (FC-23). */
import type { Address } from '@freshcart/types';

/** The list with `id` as the only default; order is kept so nothing jumps under the finger. */
export const withDefault = (list: readonly Address[], id: string): Address[] =>
  list.map((a) => (a.isDefault === (a.id === id) ? a : { ...a, isDefault: a.id === id }));

/** "12 Market Street, Floor 3, Springfield": the street lines and city, for one line of text. */
export const addressSummary = (a: Pick<Address, 'line1' | 'line2' | 'city'>): string =>
  [a.line1, a.line2, a.city].filter(Boolean).join(', ');
