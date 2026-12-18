import { Button, ListRow, Switch } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ChevronRight, Heart, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Text, View } from 'react-native';

import { useProfile, useSetNotifyOrders } from '../hooks/useProfile';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { useSignOut } from '@/features/auth/useSignOut';
import { showToast } from '@/features/feedback/toastStore';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { askForPush } from '@/features/notifications/push';
import { LanguagePicker } from '@/features/settings/components/LanguagePicker';
import { useFavorites } from '@/features/wishlist/hooks/useFavorites';

/**
 * Account tab. Guests are asked to sign in (US-A6). Signed in: who you are and Sign out
 * (US-A8), saved addresses (FC-22), the wishlist (FC-31) and order updates (FC-28); profile, menus and the rest of
 * the settings arrive in FC-32. The language choice (FC-21) is here for
 * everyone, guests included.
 */
export function AccountScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const signOut = useSignOut();
  const [signingOut, setSigningOut] = useState(false);

  if (session.status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title={t('account.signInTitle')}
          body={t('account.signInBody')}
          returnTo="/account"
        />
        <LanguagePicker />
      </TabScreen>
    );
  }

  return (
    <TabScreen>
      <View className="gap-1">
        <Text className="font-sans text-caption text-ink-muted">{t('account.signedInAs')}</Text>
        <Text className="font-sans text-body text-ink">{session.session.user.email}</Text>
      </View>
      <AddressesRow />
      <WishlistRow />
      <OrderUpdatesSwitch userId={session.session.user.id} />
      <Button
        label={t('account.signOut')}
        variant="secondary"
        fullWidth
        loading={signingOut}
        onPress={() => {
          setSigningOut(true);
          // The gate takes the user to Welcome once the session is gone.
          void signOut().finally(() => setSigningOut(false));
        }}
      />
      <LanguagePicker />
    </TabScreen>
  );
}

/** "Addresses · 2 saved", opening the saved addresses (FC-22). Signed-in only. */
function AddressesRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const count = useAddresses().data?.length;
  return (
    // ListRow brings its own gutter; this cancels the screen's so the row spans the width.
    <View className="-mx-gutter">
      <ListRow
        title={t('addresses.title')}
        {...(count === undefined ? {} : { meta: t('addresses.saved', { count }) })}
        icon={MapPin}
        chevron={ChevronRight}
        onPress={() => router.push('/account/addresses')}
      />
    </View>
  );
}

/** "Wishlist · 3 saved", opening the wishlist (FC-31). Signed-in only. */
function WishlistRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const count = useFavorites().data?.length;
  return (
    <View className="-mx-gutter">
      <ListRow
        title={t('wishlist.title')}
        {...(count === undefined ? {} : { meta: t('wishlist.saved', { count }) })}
        icon={Heart}
        chevron={ChevronRight}
        onPress={() => router.push('/account/wishlist')}
      />
    </View>
  );
}

/**
 * Order status pushes on or off (US-41, ADR-040), saved on the profile, which `notify` reads.
 * Hidden until the profile has loaded, so it never shows a value it does not know. Turning it on
 * also asks for permission when the system can still show its prompt, and points to Settings
 * when it cannot (ADR-041).
 */
function OrderUpdatesSwitch({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const profile = useProfile().data;
  const setNotifyOrders = useSetNotifyOrders();
  if (!profile) return null;

  const change = (on: boolean) => {
    setNotifyOrders.mutate(on);
    if (!on) return;
    void askForPush(userId).then((permission) => {
      if (permission !== 'denied') return;
      showToast({
        message: t('account.orderUpdatesBlocked'),
        action: { label: t('account.openSettings'), onPress: () => void Linking.openSettings() },
      });
    });
  };

  return (
    <Switch
      label={t('account.orderUpdates')}
      description={t('account.orderUpdatesNote')}
      value={profile.notifyOrders}
      onChange={change}
    />
  );
}
