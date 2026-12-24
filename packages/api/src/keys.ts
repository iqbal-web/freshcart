/**
 * TanStack Query keys, defined once (docs/04-api-contracts.md). Screens and hooks use `qk`,
 * never hand-written arrays (docs/06-coding-standards.md), so invalidation always matches.
 */
import type { ProductFilter } from '@freshcart/types';

export const qk = {
  categories: () => ['categories'] as const,
  products: (f: ProductFilter) => ['products', f] as const,
  product: (id: string) => ['product', id] as const,
  /** Home rails. Under 'products', so invalidating ['products'] after a stock change refreshes them. */
  deals: () => ['products', 'deals'] as const,
  popular: () => ['products', 'popular'] as const,
  cart: () => ['cart'] as const,
  coupon: (code: string) => ['coupon', code] as const,
  favorites: () => ['favorites'] as const,
  slots: (day: string) => ['slots', day] as const,
  addresses: () => ['addresses'] as const,
  orders: () => ['orders'] as const,
  /** Home "Buy again" rail. Under 'orders', so a new order refreshes it. */
  buyAgain: () => ['orders', 'buy-again'] as const,
  /** Account counts. Under 'orders', so a new order refreshes them. */
  accountSummary: () => ['orders', 'summary'] as const,
  order: (id: string) => ['order', id] as const,
  orderEvents: (id: string) => ['order', id, 'events'] as const,
  profile: () => ['profile'] as const,
  /** Admin orders board (FC-35). Under 'orders', so anything that refreshes orders refreshes it. */
  orderBoard: () => ['orders', 'board'] as const,
  /** Admin inventory table (FC-36). */
  inventory: () => ['inventory'] as const,
  /** Admin Overview sales (FC-38). Under 'orders', so a new order or a move refreshes it. */
  salesToday: () => ['orders', 'sales', 'today'] as const,
  /** Admin products (FC-37). */
  adminProducts: () => ['admin-products'] as const,
  adminProduct: (id: string) => ['admin-products', id] as const,
};
