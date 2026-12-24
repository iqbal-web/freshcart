/**
 * @packageDocumentation
 * Supabase client factory, auth calls, catalog reads, cart, the wishlist, addresses, delivery slots, placing orders, the admin orders board, inventory, products and sales, order history, the profile, errors, query keys (qk) and row → schema mappers.
 * Query hooks are added with the features that first use them.
 */
export { qk } from './keys';
export * from './mappers';
export * from './addresses';
export * from './auth';
export * from './board';
export * from './cart';
export * from './catalog';
export * from './errors';
export * from './favorites';
export * from './history';
export * from './inventory';
export * from './orders';
export * from './products';
export * from './sales';
export * from './profile';
export * from './slots';
export * from './tracking';
export { createSupabaseClient } from './supabase';
export type { AuthStorage, FreshCartClient, SupabaseConfig } from './supabase';
