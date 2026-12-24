'use client';

import {
  createProduct,
  ProductAdminError,
  qk,
  replaceProductImage,
  updateProduct,
} from '@freshcart/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { AdminProduct, ProductInput } from '@freshcart/types';

import { getBrowserSupabase } from '@/lib/supabase/browser';

export type SaveProduct = { input: ProductInput; image: File | null };
/** The product's id, and why its new photo did not upload if it did not. */
export type SavedProduct = { id: string; imageError: ProductAdminError | null };

function asProductError(error: unknown, fallback: ProductAdminError['code']): ProductAdminError {
  return error instanceof ProductAdminError ? error : new ProductAdminError(fallback, error);
}

/**
 * Creates or edits a product, then uploads its new photo if one was chosen (US: product CRUD,
 * ADR-051). The details are saved first, so a failed upload never loses them: it comes back as
 * `imageError` for the form to explain.
 */
export function useSaveProduct(product: AdminProduct | null) {
  const queryClient = useQueryClient();
  return useMutation<SavedProduct, ProductAdminError, SaveProduct>({
    mutationFn: async ({ input, image }) => {
      const client = getBrowserSupabase();
      let id: string;
      try {
        if (product) {
          await updateProduct(client, product.id, input);
          id = product.id;
        } else {
          id = await createProduct(client, input);
        }
      } catch (error) {
        throw asProductError(error, 'unknown');
      }
      let imageError: ProductAdminError | null = null;
      if (image) {
        try {
          await replaceProductImage(client, { id, imageUrl: product?.imageUrl ?? null }, image);
        } catch (error) {
          imageError = asProductError(error, 'upload_failed');
        }
      }
      return { id, imageError };
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.adminProducts() }),
        // A new product starts at 0 stock in the inventory table.
        queryClient.invalidateQueries({ queryKey: qk.inventory() }),
      ]);
    },
  });
}
