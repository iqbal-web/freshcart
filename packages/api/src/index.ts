/**
 * @packageDocumentation
 * Supabase client factory, auth calls, query keys (qk) and row → schema mappers. Query hooks
 * are added with the features that first use them.
 */
export { qk } from './keys';
export * from './mappers';
export * from './auth';
export { createSupabaseClient } from './supabase';
export type { AuthStorage, FreshCartClient, SupabaseConfig } from './supabase';
