import '../global.css';

import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FONT_FAMILIES } from '@/lib/fonts';
import { navigationTheme, resolveColorScheme, themeStyle } from '@/lib/theme';

export { ErrorBoundary } from 'expo-router';

void SplashScreen.preventAutoHideAsync();

/**
 * Root layout: fonts, theme and providers. Query, i18n and the auth gate join here in
 * FC-13 / FC-18 / FC-21 (docs/02-architecture.md).
 */
export default function RootLayout() {
  const scheme = resolveColorScheme(useColorScheme());
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  const isReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme(scheme)}>
        <View style={themeStyle(scheme)} className="flex-1 bg-surface">
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
