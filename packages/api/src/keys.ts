/**
 * TanStack Query keys, defined once (docs/04-api-contracts.md). Screens and hooks use `qk`,
 * never hand-written arrays (docs/06-coding-standards.md), so invalidation always matches.
 */
import type { ProductFilter } from '@freshcart/types';

export const qk = {
  categories: () => ['categories'] as const,
  products: (f: ProductFilter) => ['products', f] as const,
  product: (id: string) => ['product', id] as const,
  cart: () => ['cart'] as const,
  favorites: () => ['favorites'] as const,
  slots: (day: string) => ['slots', day] as const,
  addresses: () => ['addresses'] as const,
  orders: () => ['orders'] as const,
  order: (id: string) => ['order', id] as const,
  orderEvents: (id: string) => ['order', id, 'events'] as const,
  profile: () => ['profile'] as const,
};
