/**
 * Search filters live in the route params (US-02), so back navigation and links from Home
 * restore them. Params are untrusted strings: each field falls back to its default on its own,
 * so one bad value never resets the others.
 */
import { ProductFilter } from '@freshcart/types';

export type SearchFilter = Omit<ProductFilter, 'cursor'>;
export type SearchParams = {
  q?: string | string[];
  category?: string | string[];
  sort?: string | string[];
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const { q, category, sort } = ProductFilter.shape;

export function parseSearchParams(params: SearchParams): SearchFilter {
  return {
    q: q.safeParse(first(params.q)).data ?? '',
    category: category.safeParse(first(params.category)).data ?? 'all',
    sort: sort.safeParse(first(params.sort)).data ?? 'popular',
  };
}

export const SORT_OPTIONS: { value: SearchFilter['sort']; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'price_asc', label: 'Lowest price' },
  { value: 'price_desc', label: 'Highest price' },
];

export const resultCount = (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`;
