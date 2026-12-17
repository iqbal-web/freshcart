/**
 * @packageDocumentation
 * Supabase client factory, auth calls, catalog reads, cart, addresses, delivery slots, placing orders, errors, query keys (qk) and row → schema mappers.
 * Query hooks are added with the features that first use them.
 */
export { qk } from './keys';
export * from './mappers';
export * from './addresses';
export * from './auth';
export * from './cart';
export * from './catalog';
export * from './errors';
export * from './orders';
export * from './slots';
export * from './tracking';
export { createSupabaseClient } from './supabase';
export type { AuthStorage, FreshCartClient, SupabaseConfig } from './supabase';
