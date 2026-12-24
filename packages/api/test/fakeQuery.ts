import type { FreshCartClient } from '../src/supabase';

/** One recorded PostgREST builder call, e.g. ['order', 'popularity', { ascending: false }]. */
export type Call = [method: string, ...args: unknown[]];

type Result = { data: unknown; error: unknown; count?: number | null };

/**
 * A stand-in Supabase client whose query builder records every call and resolves to `result`.
 * Lets fetcher tests check the select, filters and ordering without a network. With `later`,
 * each awaited query takes the next result, and the last one repeats.
 */
export function fakeQueryClient(result: Result, ...later: Result[]) {
  const calls: Call[] = [];
  const queue = [result, ...later];
  const builder: Record<string, unknown> = {
    then: (resolve: (r: Result) => unknown) =>
      Promise.resolve((queue.length > 1 ? queue.shift() : queue[0]) ?? result).then(resolve),
  };
  for (const method of [
    'select',
    'is',
    'not',
    'neq',
    'eq',
    'order',
    'limit',
    'range',
    'textSearch',
    'maybeSingle',
    'in',
    'update',
    'lt',
    'lte',
    'upsert',
    'delete',
  ]) {
    builder[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  const client = {
    from: (table: string) => {
      calls.push(['from', table]);
      return builder;
    },
    rpc: (fn: string, args: unknown) => {
      calls.push(['rpc', fn, args]);
      return builder;
    },
  } as unknown as FreshCartClient;
  return { client, calls };
}
