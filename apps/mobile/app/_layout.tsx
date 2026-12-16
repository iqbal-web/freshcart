import '../global.css';

import { ColorSchemeProvider } from '@freshcart/ui';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider, useNavigationContainerRef } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FONT_FAMILIES } from '@/lib/fonts';
import { initSentry, navigationIntegration, wrapRoot } from '@/lib/sentry';
import { navigationTheme, resolveColorScheme } from '@/lib/theme';

// Route error screen that also reports the error to Sentry.
export { ErrorBoundary } from '@/lib/sentry';

initSentry();
void SplashScreen.preventAutoHideAsync();

/**
 * Root layout: fonts, theme and providers. Query, i18n and the auth gate join here in
 * FC-13 / FC-18 / FC-21 (docs/02-architecture.md).
 */
function RootLayout() {
  const scheme = resolveColorScheme(useColorScheme());
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  const isReady = fontsLoaded || fontError !== null;
  const navigationRef = useNavigationContainerRef();

  // Lets Sentry name each screen transaction and time it (no-op while Sentry is off).
  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef);
  }, [navigationRef]);

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme(scheme)}>
        <ColorSchemeProvider scheme={scheme} className="flex-1 bg-surface">
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }} />
        </ColorSchemeProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

// Sentry.wrap adds the touch-event breadcrumbs and app-start measurement.
export default wrapRoot(RootLayout);
