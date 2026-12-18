import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { WishlistScreen } from '@/features/wishlist/components/WishlistScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Wishlist, pushed inside the Account tab like Addresses, so it has a back button (ADR-044). */
export default function WishlistRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('wishlist.title') }} />
      <WishlistScreen />
    </>
  );
}
