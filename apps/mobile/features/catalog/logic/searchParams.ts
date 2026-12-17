/**
 * Search filters live in the route params (US-02), so back navigation and links from Home
 * restore them. Params are untrusted strings: each field falls back to its default on its own,
 * so one bad value never resets the others.
 */
import { ProductFilter } from '@freshcart/types';

import i18n from '@/lib/i18n';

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

/** Sort chips in display order, with the catalogue key of each label. */
export const SORT_OPTIONS = [
  { value: 'popular', labelKey: 'search.sortPopular' },
  { value: 'price_asc', labelKey: 'search.sortPriceAsc' },
  { value: 'price_desc', labelKey: 'search.sortPriceDesc' },
] as const satisfies readonly { value: SearchFilter['sort']; labelKey: string }[];

export const resultCount = (count: number) => i18n.t('search.results', { count });
