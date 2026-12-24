/**
 * Products from the admin (FC-37, migration 0019, ADR-051): the list and one product with hidden
 * ones included, create (product and its stock row in one call), edit, and the photo in the
 * public `product-images` bucket. Everything runs as the signed-in admin under RLS.
 */
import {
  AdminProduct,
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_TYPES,
  ProductInput,
} from '@freshcart/types';
import { z } from 'zod';

import type { FreshCartClient } from './supabase';

export const PRODUCT_IMAGES_BUCKET = 'product-images';

export type ProductAdminErrorCode =
  | 'invalid_product'
  | 'category_not_found'
  | 'product_not_found'
  | 'not_admin'
  /** Not JPEG, PNG or WebP; nothing was uploaded. */
  | 'image_type'
  /** Over 2 MB; nothing was uploaded. */
  | 'image_too_big'
  | 'upload_failed'
  | 'unknown';

export class ProductAdminError extends Error {
  constructor(
    readonly code: ProductAdminErrorCode,
    cause?: unknown,
  ) {
    super(`Product admin failed: ${code}`, { cause });
    this.name = 'ProductAdminError';
  }
}

const KNOWN: readonly ProductAdminErrorCode[] = [
  'invalid_product',
  'category_not_found',
  'not_admin',
];

function codeOf(error: { message: string; code?: string }): ProductAdminErrorCode {
  const known = KNOWN.find((code) => code === error.message);
  if (known) return known;
  // A check constraint (price, compare-at) the form should already have caught.
  if (error.code === '23514') return 'invalid_product';
  return 'unknown';
}

export const ADMIN_PRODUCT_SELECT =
  'id, category_id, name, slug, unit, price_cents, compare_at_cents, description, image_url, is_active, categories!inner(name)';

const AdminProductRow = z.object({
  id: z.string(),
  category_id: z.string(),
  name: z.string(),
  slug: z.string(),
  unit: z.string(),
  price_cents: z.number(),
  compare_at_cents: z.number().nullable(),
  description: z.string().nullable(),
  image_url: z.string().nullable(),
  is_active: z.boolean(),
  categories: z.object({ name: z.string() }),
});

function toAdminProduct(data: unknown): AdminProduct {
  const parsed = AdminProductRow.safeParse(data);
  if (!parsed.success) throw new ProductAdminError('unknown', parsed.error);
  const row = parsed.data;
  const product = AdminProduct.safeParse({
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.categories.name,
    name: row.name,
    slug: row.slug,
    unit: row.unit,
    priceCents: row.price_cents,
    compareAtCents: row.compare_at_cents,
    description: row.description,
    imageUrl: row.image_url,
    isActive: row.is_active,
  });
  if (!product.success) throw new ProductAdminError('unknown', product.error);
  return product.data;
}

/** Every product, hidden ones included, by name. */
export async function fetchAdminProducts(client: FreshCartClient): Promise<AdminProduct[]> {
  const { data, error } = await client.from('products').select(ADMIN_PRODUCT_SELECT).order('name');
  if (error) throw new ProductAdminError('unknown', error);
  return (data ?? []).map(toAdminProduct);
}

/** One product, or null when there is none with this id. */
export async function fetchAdminProduct(
  client: FreshCartClient,
  id: string,
): Promise<AdminProduct | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await client
    .from('products')
    .select(ADMIN_PRODUCT_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new ProductAdminError('unknown', error);
  return data ? toAdminProduct(data) : null;
}

function checked(input: ProductInput): ProductInput {
  const parsed = ProductInput.safeParse(input);
  if (!parsed.success) throw new ProductAdminError('invalid_product', parsed.error);
  return parsed.data;
}

/** Creates a product with no stock yet; returns its id. The slug comes from the name. */
export async function createProduct(client: FreshCartClient, input: ProductInput): Promise<string> {
  const p = checked(input);
  const { data, error } = await client.rpc('create_product', {
    p_category: p.categoryId,
    p_name: p.name,
    p_unit: p.unit,
    p_price_cents: p.priceCents,
    p_is_active: p.isActive,
    ...(p.compareAtCents === null ? {} : { p_compare_at_cents: p.compareAtCents }),
    ...(p.description === null ? {} : { p_description: p.description }),
  });
  if (error) throw new ProductAdminError(codeOf(error), error);
  const id = z.uuid().safeParse(data);
  if (!id.success) throw new ProductAdminError('unknown', id.error);
  return id.data;
}

/** Saves an edit. The slug stays, so links to the product keep working. */
export async function updateProduct(
  client: FreshCartClient,
  id: string,
  input: ProductInput,
): Promise<void> {
  const p = checked(input);
  const { data, error } = await client
    .from('products')
    .update({
      category_id: p.categoryId,
      name: p.name,
      unit: p.unit,
      price_cents: p.priceCents,
      compare_at_cents: p.compareAtCents,
      description: p.description,
      is_active: p.isActive,
    })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) {
    throw new ProductAdminError(
      error.code === '23503' ? 'category_not_found' : codeOf(error),
      error,
    );
  }
  // RLS hides the row from a non-admin, so "no row" covers both.
  if (!data) throw new ProductAdminError('product_not_found');
}

const EXTENSIONS: Record<(typeof PRODUCT_IMAGE_TYPES)[number], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Why a photo would be refused before it is sent, or null when it is fine. */
export function productImageProblem(file: {
  type: string;
  size: number;
}): 'image_type' | 'image_too_big' | null {
  if (!(PRODUCT_IMAGE_TYPES as readonly string[]).includes(file.type)) return 'image_type';
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) return 'image_too_big';
  return null;
}

/** A photo from a file input: what Storage uploads, with its type and size. */
export type ProductImageFile = Parameters<
  ReturnType<FreshCartClient['storage']['from']>['upload']
>[1] & { type: string; size: number };

/** The object path of a photo in our bucket, from its public URL; null for any other URL. */
export function productImagePath(url: string | null): string | null {
  const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const at = url?.indexOf(marker) ?? -1;
  return url && at >= 0 ? decodeURIComponent(url.slice(at + marker.length)) : null;
}

/**
 * Uploads a new photo for the product, points the product at it, then removes the photo it
 * replaces. A new name each time, so caches never show the old photo. Returns the public URL.
 */
export async function replaceProductImage(
  client: FreshCartClient,
  product: Pick<AdminProduct, 'id' | 'imageUrl'>,
  file: ProductImageFile,
): Promise<string> {
  const problem = productImageProblem(file);
  if (problem) throw new ProductAdminError(problem);
  const ext = EXTENSIONS[file.type as keyof typeof EXTENSIONS];
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${product.id}/${name}.${ext}`;
  const bucket = client.storage.from(PRODUCT_IMAGES_BUCKET);

  const upload = await bucket.upload(path, file, { contentType: file.type, upsert: false });
  if (upload.error) throw new ProductAdminError('upload_failed', upload.error);
  const url = bucket.getPublicUrl(path).data.publicUrl;

  const { data, error } = await client
    .from('products')
    .update({ image_url: url })
    .eq('id', product.id)
    .select('id')
    .maybeSingle();
  if (error || !data) {
    await bucket.remove([path]);
    throw new ProductAdminError(error ? 'unknown' : 'product_not_found', error);
  }

  // Best effort: a leftover old photo costs storage, not correctness.
  const old = productImagePath(product.imageUrl);
  if (old) await bucket.remove([old]);
  return url;
}
