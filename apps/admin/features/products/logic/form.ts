/**
 * The product form's pure logic (FC-37, ADR-051): the form's starting values, what is wrong with
 * each field in words, and what the page says when a save is refused.
 */
import {
  ProductForm,
  type AdminProduct,
  type ProductFormValues,
  type ProductInput,
} from '@freshcart/types';

import type { ProductAdminErrorCode } from '@freshcart/api';

export type ProductField = keyof ProductFormValues;
export type FieldErrors = Partial<Record<ProductField, string>>;

/** Field order, so the first wrong field is the one focused. */
export const FIELDS: readonly ProductField[] = [
  'name',
  'categoryId',
  'unit',
  'price',
  'compareAt',
  'description',
  'isActive',
];

/** 249 → "2.49": how a saved price appears in its field. */
export function centsToPriceText(cents: number | null): string {
  if (cents === null) return '';
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export function formValuesFrom(product: AdminProduct | null): ProductFormValues {
  return {
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? '',
    unit: product?.unit ?? '',
    price: centsToPriceText(product?.priceCents ?? null),
    compareAt: centsToPriceText(product?.compareAtCents ?? null),
    description: product?.description ?? '',
    isActive: product?.isActive ?? true,
  };
}

const MESSAGES: Record<ProductField, Record<string, string>> = {
  name: {
    required: 'Enter the product name.',
    too_short: 'Use at least 2 characters.',
    too_long: 'Use 80 characters or fewer.',
  },
  categoryId: { required: 'Choose a category.' },
  unit: {
    required: 'Enter the unit, like 1 kg or 6 pack.',
    too_long: 'Use 30 characters or fewer.',
  },
  price: {
    required: 'Enter the price.',
    price_format: 'Enter a price like 2.49, up to 99999.99.',
  },
  compareAt: {
    price_format: 'Enter a price like 2.99, or leave it empty.',
    compare_at_not_above: 'The was-price must be higher than the price, or empty.',
  },
  description: { too_long: 'Use 1,000 characters or fewer.' },
  isActive: {},
};

export type FormResult = { ok: true; input: ProductInput } | { ok: false; errors: FieldErrors };

/** Reads the form; on a problem, one message per field, in words. */
export function readProductForm(values: ProductFormValues): FormResult {
  const parsed = ProductForm.safeParse(values);
  if (parsed.success) return { ok: true, input: parsed.data };
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as ProductField | undefined;
    if (field && !errors[field]) {
      errors[field] = MESSAGES[field][issue.message] ?? 'Check this field.';
    }
  }
  return { ok: false, errors };
}

/** What the form says when a save or photo is refused. */
export function productErrorMessage(code: ProductAdminErrorCode): string {
  switch (code) {
    case 'image_type':
      return 'Use a JPEG, PNG or WebP photo.';
    case 'image_too_big':
      return 'Use a photo of 2 MB or less.';
    case 'upload_failed':
      return 'The photo did not upload. Try again.';
    case 'category_not_found':
      return 'That category no longer exists. Choose another.';
    case 'product_not_found':
      return 'This product no longer exists, or your account can no longer edit it.';
    case 'not_admin':
      return 'Your account can no longer change products. Sign in again as an admin.';
    case 'invalid_product':
      return 'Some details were refused. Check the fields and try again.';
    case 'unknown':
      return 'Could not save the product. Check your connection and try again.';
  }
}
