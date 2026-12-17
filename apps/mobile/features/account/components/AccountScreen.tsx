import { Button } from '@freshcart/ui';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SignInPrompt } from '@/features/auth/components/SignInPrompt';
import { useSession } from '@/features/auth/session';
import { useSignOut } from '@/features/auth/useSignOut';
import { TabScreen } from '@/features/navigation/components/TabScreen';

/**
 * Account tab. Guests are asked to sign in (US-A6). Signed in: who you are and Sign out
 * (US-A8); profile, menus and settings arrive in FC-32.
 */
export function AccountScreen() {
  const session = useSession();
  const signOut = useSignOut();
  const [signingOut, setSigningOut] = useState(false);

  if (session.status !== 'signedIn') {
    return (
      <TabScreen>
        <SignInPrompt
          title="Sign in to your account"
          body="Save addresses, keep a wishlist and see your orders."
          returnTo="/account"
        />
      </TabScreen>
    );
  }

  return (
    <TabScreen>
      <View className="gap-1">
        <Text className="font-sans text-caption text-ink-muted">Signed in as</Text>
        <Text className="font-sans text-body text-ink">{session.session.user.email}</Text>
      </View>
      <Button
        label="Sign out"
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
