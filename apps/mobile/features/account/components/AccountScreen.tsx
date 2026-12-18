import { Button, IconButton, ListRow, Switch } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  CircleHelp,
  CreditCard,
  Heart,
  MapPin,
  Package,
  Pencil,
  RotateCcw,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, Text, View } from 'react-native';

import { useAccountSummary } from '../hooks/useAccountSummary';
import { useProfile, useSetNotifyOrders } from '../hooks/useProfile';
import { initials } from '../logic/initials';

import type { ReactNode } from 'react';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { useSignOut } from '@/features/auth/useSignOut';
import { showToast } from '@/features/feedback/toastStore';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { askForPush } from '@/features/notifications/push';
import { useReorder } from '@/features/orders/hooks/useReorder';
import { LanguagePicker } from '@/features/settings/components/LanguagePicker';
import { useFavorites } from '@/features/wishlist/hooks/useFavorites';
import { money } from '@/lib/money';

/**
 * Account tab (FC-32, US-50). Guests are asked to sign in (US-A6) and keep the language choice.
 * Signed in: who you are, counts (orders, wishlist, saved with deals), then menus: Shopping
 * (order history, wishlist, buy again), Saved details (addresses, payments) and Settings (order
 * updates, language, help), and Sign out (US-A8, US-52).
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
      <ProfileHeader email={session.session.user.email ?? ''} />
      <Stats />
      <Section title={t('account.shopping')}>
        <OrderHistoryRow />
        <WishlistRow />
        <BuyAgainRow />
      </Section>
      <Section title={t('account.savedDetails')}>
        <AddressesRow />
        <ListRow title={t('account.payments')} meta={t('account.paymentsNote')} icon={CreditCard} />
      </Section>
      <Section title={t('account.settings')}>
        <View className="px-gutter">
          <OrderUpdatesSwitch userId={session.session.user.id} />
        </View>
        <View className="px-gutter py-3">
          <LanguagePicker />
        </View>
        <ListRow
          title={t('account.help')}
          icon={CircleHelp}
          onPress={() => showToast({ message: t('account.helpComingSoon') })}
        />
      </Section>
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
    </TabScreen>
  );
}

/** A titled group of rows, edge to edge (ListRow brings its own gutter). */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="-mx-gutter">
      <Text
        accessibilityRole="header"
        className="px-gutter pb-1 font-sans text-caption text-ink-muted"
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Initials, name (or "Your account") and email · phone, with Edit (FC-32). */
function ProfileHeader({ email }: { email: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const profile = useProfile().data;
  const name = profile?.fullName?.trim() || null;
  const contact = profile?.phone ? `${email} · ${profile.phone}` : email;
  return (
    <View className="flex-row items-center gap-4">
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-avatar w-avatar items-center justify-center rounded-full bg-brand"
      >
        <Text className="font-sans text-title text-on-brand">
          {initials(profile?.fullName ?? null, email)}
        </Text>
      </View>
      <View className="flex-1 gap-1">
        <Text accessibilityRole="header" className="font-sans text-title text-ink">
          {name ?? t('account.noName')}
        </Text>
        <Text className="font-sans text-caption text-ink-muted">{contact}</Text>
      </View>
      <IconButton
        icon={Pencil}
        accessibilityLabel={t('account.editProfile')}
        onPress={() => router.push('/account/profile')}
      />
    </View>
  );
}

/** Orders, wishlist and saved with deals. Shown once the counts have loaded. */
function Stats() {
  const { t } = useTranslation();
  const router = useRouter();
  const summary = useAccountSummary().data;
  const saved = useFavorites().data;
  if (!summary) return null;
  return (
    <View className="flex-row gap-3">
      <Stat
        value={String(summary.orderCount)}
        label={t('account.statOrders', { count: summary.orderCount })}
        onPress={() => router.push('/account/orders')}
      />
      <Stat
        value={String(saved?.length ?? 0)}
        label={t('account.statWishlist', { count: saved?.length ?? 0 })}
        onPress={() => router.push('/account/wishlist')}
      />
      <Stat value={money(summary.savedCents)} label={t('account.statSaved')} />
    </View>
  );
}

function Stat({ value, label, onPress }: { value: string; label: string; onPress?: () => void }) {
  const body = (
    <>
      <Text className="font-sans text-title text-ink">{value}</Text>
      <Text className="font-sans text-caption text-ink-muted" numberOfLines={2}>
        {label}
      </Text>
    </>
  );
  const box = 'min-h-touch flex-1 gap-1 rounded-lg border border-line bg-surface-soft p-3';
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      onPress={onPress}
      className={box}
    >
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={`${value} ${label}`} className={box}>
      {body}
    </View>
  );
}

/** "Order history · 3 orders", pushed inside Account with a back button (FC-33, US-51). */
function OrderHistoryRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const count = useAccountSummary().data?.orderCount;
  return (
    <ListRow
      title={t('account.orderHistory')}
      {...(count === undefined ? {} : { meta: t('account.statOrders', { count }) })}
      icon={Package}
      chevron={ChevronRight}
      onPress={() => router.push('/account/orders')}
    />
  );
}

/** "Buy again": the last order back in the cart (US-44's reorder). Hidden before a first order. */
function BuyAgainRow() {
  const { t } = useTranslation();
  const lastOrderId = useAccountSummary().data?.lastOrderId ?? null;
  const reorder = useReorder();
  if (lastOrderId === null) return null;
  return (
    <ListRow
      title={t('account.buyAgain')}
      meta={t('account.buyAgainNote')}
      icon={RotateCcw}
      onPress={() => {
        if (!reorder.isPending) reorder.mutate(lastOrderId);
      }}
    />
  );
}

/** "Addresses · 2 saved", opening the saved addresses (FC-22). Signed-in only. */
function AddressesRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const count = useAddresses().data?.length;
  return (
    <ListRow
      title={t('addresses.title')}
      {...(count === undefined ? {} : { meta: t('addresses.saved', { count }) })}
      icon={MapPin}
      chevron={ChevronRight}
      onPress={() => router.push('/account/addresses')}
    />
  );
}

/** "Wishlist · 3 saved", opening the wishlist (FC-31). Signed-in only. */
function WishlistRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const count = useFavorites().data?.length;
  return (
    <ListRow
      title={t('wishlist.title')}
      {...(count === undefined ? {} : { meta: t('wishlist.saved', { count }) })}
      icon={Heart}
      chevron={ChevronRight}
      onPress={() => router.push('/account/wishlist')}
    />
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
