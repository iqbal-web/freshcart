import { Button, ListRow } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { ChevronRight, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { useSignOut } from '@/features/auth/useSignOut';
import { TabScreen } from '@/features/navigation/components/TabScreen';
import { LanguagePicker } from '@/features/settings/components/LanguagePicker';

/**
 * Account tab. Guests are asked to sign in (US-A6). Signed in: who you are and Sign out
 * (US-A8); profile, menus and settings arrive in FC-32. The language choice (FC-21) is here for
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
