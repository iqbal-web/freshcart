import { fetchAdminProduct, fetchCategories } from '@freshcart/api';
import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ProductForm } from '@/features/products/components/ProductForm';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Edit product' };

/** Edit one product (FC-37). An unknown or malformed id is a 404. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [{ id }, client] = await Promise.all([params, createServerSupabase()]);
  const [product, categories] = await Promise.all([
    fetchAdminProduct(client, id),
    fetchCategories(client),
  ]);
  if (!product) notFound();
  return <ProductForm key={product.id} product={product} categories={categories} />;
}
