import type { FreshCartClient } from '../src/supabase';

/** One recorded PostgREST builder call, e.g. ['order', 'popularity', { ascending: false }]. */
export type Call = [method: string, ...args: unknown[]];

/**
 * A stand-in Supabase client whose query builder records every call and resolves to `result`.
 * Lets fetcher tests check the select, filters and ordering without a network.
 */
export function fakeQueryClient(result: { data: unknown; error: unknown; count?: number | null }) {
  const calls: Call[] = [];
  const builder: Record<string, unknown> = {
    then: (resolve: (r: typeof result) => unknown) => Promise.resolve(result).then(resolve),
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
