import { fetchAdminProducts } from '@freshcart/api';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ProductList } from '@/features/products/components/ProductList';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Products' };

/** Every product (FC-37); `?saved=<id>` confirms the one the form just saved. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  await requireAdmin();
  const [products, { saved }] = await Promise.all([
    fetchAdminProducts(await createServerSupabase()),
    searchParams,
  ]);
  return <ProductList products={products} savedId={typeof saved === 'string' ? saved : null} />;
}
