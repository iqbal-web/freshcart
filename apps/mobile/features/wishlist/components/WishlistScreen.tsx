import { Button, EmptyState } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { CloudOff, Heart, ShoppingCart } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useAddAllToCart } from '../hooks/useAddAllToCart';
import { useFavorites } from '../hooks/useFavorites';
import { useToggleFavorite } from '../hooks/useToggleFavorite';

import { WishlistRow } from './WishlistRow';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';
import { useIsOnline } from '@/features/network/useNetworkStatus';

/**
 * Wishlist (FC-31, US-21), pushed from Account: saved products newest first with today's price,
 * "Price dropped" when cheaper than when saved or on offer, Add per product, and a sticky
 * "Add all to cart". Reads from the saved cache offline (US-15); removing queues like the
 * hearts do, and Add all needs the server, so it is off while offline.
 */
export function WishlistScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const favorites = useFavorites();
  const toggle = useToggleFavorite();
  const addAll = useAddAllToCart();
  const isOnline = useIsOnline();

  if (session.status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title={t('wishlist.signInTitle')}
          body={t('wishlist.signInBody')}
          returnTo="/account/wishlist"
        />
      </TabScreen>
    );
  }
  const userId = session.session.user.id;
  const items = favorites.data;

  if (!items) {
    return (
      <TabScreen>
        {/* Offline with nothing saved yet, the query pauses: say so rather than show nothing. */}
        {favorites.isError || favorites.fetchStatus === 'paused' ? (
          <EmptyState
            icon={CloudOff}
            title={t('wishlist.loadError')}
            body={t('common.checkConnection')}
            action={{ label: t('common.tryAgain'), onPress: () => void favorites.refetch() }}
          />
        ) : null}
      </TabScreen>
    );
  }
  if (items.length === 0) {
    return (
      <TabScreen>
        <EmptyState
          icon={Heart}
          title={t('wishlist.emptyTitle')}
          body={t('wishlist.emptyBody')}
          action={{ label: t('common.startShopping'), onPress: () => router.navigate('/') }}
        />
      </TabScreen>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="gap-4 px-gutter py-6"
        refreshControl={
          <RefreshControl
            refreshing={favorites.isRefetching}
            onRefresh={() => void favorites.refetch()}
          />
        }
      >
        <NetworkBanner />
        <View>
          {items.map((favorite) => (
            <WishlistRow
              key={favorite.product.id}
              favorite={favorite}
              onOpen={() =>
                router.push({ pathname: '/product/[id]', params: { id: favorite.product.id } })
              }
              onRemove={() => toggle.mutate({ userId, product: favorite.product, save: false })}
            />
          ))}
        </View>
      </ScrollView>
      {/* Outside the scroll view, so it never covers the last row (docs/05 sticky footer). */}
      <View className="border-t border-line bg-surface px-gutter py-3">
        <Button
          label={isOnline ? t('wishlist.addAll') : t('wishlist.addAllOffline')}
          icon={ShoppingCart}
          disabled={!isOnline}
          loading={addAll.isPending}
          size="lg"
          fullWidth
          onPress={() => addAll.mutate()}
        />
      </View>
    </View>
  );
}
