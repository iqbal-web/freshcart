import '../global.css';

import { ColorSchemeProvider } from '@freshcart/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider, useNavigationContainerRef } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider } from '@/features/auth/session';
import { useAuthGate } from '@/features/auth/useAuthGate';
import { useGuestCartMerge } from '@/features/cart/hooks/useGuestCartMerge';
import { ToastHost } from '@/features/feedback/components/ToastHost';
import { FONT_FAMILIES } from '@/lib/fonts';
import { queryClient } from '@/lib/queryClient';
import { initSentry, navigationIntegration, wrapRoot } from '@/lib/sentry';
import { navigationTheme, resolveColorScheme } from '@/lib/theme';

// Route error screen that also reports the error to Sentry.
export { ErrorBoundary } from '@/lib/sentry';

initSentry();
void SplashScreen.preventAutoHideAsync();

/**
 * Root layout: fonts, theme, server-state cache, session and the auth gate
 * (docs/02-architecture.md). i18n joins here in FC-21.
 */
function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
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
          <Stack screenOptions={{ headerShown: false }} />
          <ToastHost />
        </ColorSchemeProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

// Sentry.wrap adds the touch-event breadcrumbs and app-start measurement.
export default wrapRoot(RootLayout);
