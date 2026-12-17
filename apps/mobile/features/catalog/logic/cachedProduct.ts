/**
 * Finds a product the lists already loaded (Home rails, Search pages, Buy again), so the detail
 * screen shows name, price and stock at once while the full record loads.
 */
import { qk, type ProductPage } from '@freshcart/api';

import type { Product } from '@freshcart/types';

import type { InfiniteData, QueryClient } from '@tanstack/react-query';

type ListData = Product[] | InfiniteData<ProductPage> | undefined;

function productsIn(data: ListData): Product[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return data.pages.flatMap((page) => page.items);
}

export function findCachedProduct(client: QueryClient, id: string): Product | undefined {
  const lists = [
    ...client.getQueriesData<ListData>({ queryKey: ['products'] }),
    ...client.getQueriesData<ListData>({ queryKey: qk.buyAgain() }),
  ];
  for (const [, data] of lists) {
    const match = productsIn(data).find((p) => p.id === id);
    if (match) return match;
  }
  return undefined;
}
