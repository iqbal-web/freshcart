/**
 * Saving and removing wishlist products (FC-31, US-20, docs/04 useToggleFavorite, ADR-007). The
 * heart fills at once; a failed write puts it back and a toast says so. Writes run one at a time
 * (one mutation scope), so a fast run of taps reaches the server in order.
 *
 * Offline (US-15), a write pauses after its optimistic update and is persisted with the query
 * cache; it replays on reconnect, even after a restart, through the defaults registered at
 * startup. The user id travels with the write, so a replay needs nothing from the screen.
 */
import { addFavorite, qk, removeFavorite } from '@freshcart/api';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';

import type { Favorite, Product } from '@freshcart/types';

import { TOGGLE_FAVORITE } from '../mutationKeys';

import { useIsFavourite } from './useFavorites';

import { useSession } from '@/features/auth/session';
import { useRequireAuth } from '@/features/auth/useRequireAuth';
import { showToast } from '@/features/feedback/toastStore';
import i18n from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

export type ToggleFavorite = { userId: string; product: Product; save: boolean };

const writeFavorite = ({ userId, product, save }: ToggleFavorite) =>
  save ? addFavorite(supabase, userId, product) : removeFavorite(supabase, product.id);

/** The wishlist with one product saved (newest first, at today's price) or removed. */
export function withFavorite(
  favorites: Favorite[],
  product: Product,
  save: boolean,
  now = new Date(),
): Favorite[] {
  const rest = favorites.filter((f) => f.product.id !== product.id);
  if (!save) return rest;
  const kept = favorites.find((f) => f.product.id === product.id);
  return [
    kept ?? { product, savedPriceCents: product.priceCents, createdAt: now.toISOString() },
    ...rest,
  ];
}

/** What a queued write needs when it replays after a restart: the write, then a fresh list. */
export function registerWishlistMutationDefaults(client: QueryClient): void {
  client.setMutationDefaults(TOGGLE_FAVORITE, {
    mutationFn: writeFavorite,
    scope: { id: 'wishlist' },
    onSettled: () => client.invalidateQueries({ queryKey: qk.favorites() }),
  });
}

export function useToggleFavorite() {
  const client = useQueryClient();
  const key = qk.favorites();
  return useMutation({
    mutationKey: TOGGLE_FAVORITE,
    scope: { id: 'wishlist' },
    networkMode: 'online',
    mutationFn: writeFavorite,
    onMutate: async ({ product, save }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Favorite[]>(key);
      client.setQueryData<Favorite[]>(key, (list) => withFavorite(list ?? [], product, save));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      showToast({ message: i18n.t('wishlist.updateFailed') });
    },
    onSettled: () => {
      // Refetch once the last queued write is done, so an older answer never overwrites a
      // newer optimistic value.
      if (client.isMutating({ mutationKey: TOGGLE_FAVORITE }) === 1) {
        void client.invalidateQueries({ queryKey: key });
      }
    },
  });
}

/**
 * A product's heart: whether it is saved and a toggle. A guest is sent to sign in and comes back
 * to the product (US-A6), where the heart is one tap away.
 */
export function useFavouriteHeart(product: Product) {
  const session = useSession();
  const requireAuth = useRequireAuth();
  const isFavourite = useIsFavourite(product.id);
  const { mutate } = useToggleFavorite();
  return {
    isFavourite,
    toggle: () => {
      if (!requireAuth({ pathname: '/product/[id]', params: { id: product.id } })) return;
      if (session.status !== 'signedIn') return;
      mutate({ userId: session.session.user.id, product, save: !isFavourite });
    },
  };
}
