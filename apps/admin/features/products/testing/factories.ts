import type { AdminProduct } from '@freshcart/types';

let next = 1;

/** A product as the admin sees it, for tests; each call gets its own id unless given. */
export function makeAdminProduct(overrides: Partial<AdminProduct> = {}): AdminProduct {
  const n = next++;
  return {
    id: `77777777-0000-4000-8000-${String(n).padStart(12, '0')}`,
    categoryId: '77777777-0000-4000-8000-0000000000c1',
    categoryName: 'Fruit & veg',
    name: `Product ${n}`,
    slug: `product-${n}`,
    unit: '1 kg',
    priceCents: 249,
    compareAtCents: null,
    description: null,
    imageUrl: null,
    isActive: true,
    ...overrides,
  };
}
