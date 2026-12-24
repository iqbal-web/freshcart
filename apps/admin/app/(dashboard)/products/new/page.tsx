import { fetchCategories } from '@freshcart/api';

import type { Metadata } from 'next';

import { requireAdmin } from '@/features/auth/dal';
import { ProductForm } from '@/features/products/components/ProductForm';
import { createServerSupabase } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Add a product' };

export default async function Page() {
  await requireAdmin();
  const categories = await fetchCategories(await createServerSupabase());
  return <ProductForm product={null} categories={categories} />;
}
