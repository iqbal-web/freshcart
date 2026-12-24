import '../global.css';

import { ColorSchemeProvider } from '@freshcart/ui';
import { StripeProvider } from '@stripe/stripe-react-native';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider, useNavigationContainerRef } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider } from '@/features/auth/session';
import { useAuthGate } from '@/features/auth/useAuthGate';
import { useGuestCartMerge } from '@/features/cart/hooks/useGuestCartMerge';
import { registerCartMutationDefaults } from '@/features/cart/hooks/useSetCartQty';
import { ToastHost } from '@/features/feedback/components/ToastHost';
import { useOpenTappedPush, usePushRegistration } from '@/features/notifications/usePush';
import { registerWishlistMutationDefaults } from '@/features/wishlist/hooks/useToggleFavorite';
import { FONT_FAMILIES } from '@/lib/fonts';
// Initialises i18n (device language) and applies a language saved on the Account tab.
import '@/features/settings/languageStore';
import { backTitleOptions } from '@/lib/navigation';
import { startNetworkListeners } from '@/lib/network';
import { configureNotifications } from '@/lib/notifications';
import { queryClient } from '@/lib/queryClient';
import { persistOptions } from '@/lib/queryPersistence';
import { initSentry, navigationIntegration, wrapRoot } from '@/lib/sentry';
import { stripePublishableKey, stripeUrlScheme } from '@/lib/stripe';
import { navigationTheme, resolveColorScheme } from '@/lib/theme';

// Route error screen that also reports the error to Sentry.
export { ErrorBoundary } from '@/lib/sentry';

initSentry();
void SplashScreen.preventAutoHideAsync();
// Order status pushes (FC-28) show as a banner while the app is open too.
configureNotifications();

// Before the cache is restored: replayed cart and wishlist writes need their defaults, and queries need to
// know whether the device is online.
startNetworkListeners();
registerCartMutationDefaults(queryClient);
registerWishlistMutationDefaults(queryClient);

/**
 * Root layout: fonts, theme, server-state cache, session and the auth gate
 * (docs/02-architecture.md). i18n joins here in FC-21.
 */
function RootLayout() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      // Cart changes queued offline before the app closed are sent once the cache is back.
      onSuccess={() => void queryClient.resumePausedMutations()}
    >
      {/* Card payments (FC-26): the publishable key only; empty leaves card switched off. */}
      <StripeProvider publishableKey={stripePublishableKey} urlScheme={stripeUrlScheme()}>
        <SessionProvider>
          <RootNavigator />
        </SessionProvider>
      </StripeProvider>
    </PersistQueryClientProvider>
  );
}

function RootNavigator() {
  const { t } = useTranslation();
  const scheme = resolveColorScheme(useColorScheme());
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  const fontsReady = fontsLoaded || fontError !== null;
  // Mount the navigator once the gate has decided; keep the splash up until the user is on
  // the right screen, so Home never flashes before a redirect to Welcome (US-A1).
  const gate = useAuthGate();
  const canMount = fontsReady && gate !== 'wait';
  const canShow = canMount && gate === 'stay';
  const navigationRef = useNavigationContainerRef();
  useGuestCartMerge();
  usePushRegistration();
  // A tapped push opens tracking once the user is on the right side of the gate (FC-28).
  useOpenTappedPush(canShow);

  // Lets Sentry name each screen transaction and time it (no-op while Sentry is off).
  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef);
  }, [navigationRef]);

  useEffect(() => {
    if (canShow) void SplashScreen.hideAsync();
  }, [canShow]);

  if (!canMount) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme(scheme)}>
        <ColorSchemeProvider scheme={scheme} className="flex-1 bg-surface">
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, ...backTitleOptions(t('common.back')) }} />
          <ToastHost />
        </ColorSchemeProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

// Sentry.wrap adds the touch-event breadcrumbs and app-start measurement.
export default wrapRoot(RootLayout);
