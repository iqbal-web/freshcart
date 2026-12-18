/**
 * What adding several products at once did (reorder, US-44; "Add all to cart", US-21), for the
 * message the shopper sees. Pure, so it is tested without a screen.
 */
import type { ReorderResult } from '@freshcart/types';

/** The outcome of one batch add. */
export type AddManyOutcome =
  /** Something went into the cart; `missing` names the lines with no stock left. */
  | { kind: 'added'; count: number; missing: string[] }
  /** Nothing could be added: every product asked for is out of stock or no longer sold. */
  | { kind: 'noneAvailable'; missing: string[] }
  /** Nothing to add: the cart already holds all that can be bought. */
  | { kind: 'alreadyInCart' };

export function addManyOutcome(result: ReorderResult): AddManyOutcome {
  const count = result.added.reduce((n, line) => n + line.qty, 0);
  const missing = result.unavailable.map((line) => line.name);
  if (count > 0) return { kind: 'added', count, missing };
  return missing.length > 0 ? { kind: 'noneAvailable', missing } : { kind: 'alreadyInCart' };
}
