import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Native colours for splash screen, icon, notification icon and root background. Expo's config loader cannot
 * import TypeScript from workspace packages, so these mirror `@freshcart/ui/tokens`;
 * app.config.test.ts fails if they drift.
 */
export const NATIVE_COLORS = {
  surface: '#FFFFFF',
  brand: '#0F7A3D',
  brandDeep: '#0B5A2D',
  darkBg: '#0B120D',
} as const;

/** Expo app config. Dark mode follows the system setting (docs/05-design-guidelines.md §1). */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'FreshCart',
  slug: 'freshcart',
  scheme: 'freshcart',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: NATIVE_COLORS.surface,
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'dev.freshcart.app',
  },
  android: {
    package: 'dev.freshcart.app',
    adaptiveIcon: {
      backgroundColor: NATIVE_COLORS.brandDeep,
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Google Maps for the address pin (FC-22, ADR-034). An API key restricted to this package
    // and signing key, set as an EAS secret; Expo Go brings its own, so local work needs none.
    ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY
      ? { config: { googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY } } }
      : {}),
  },
  web: {
    bundler: 'metro',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    // E2E builds only (FC-29, ADR-042): the emulator reaches local Supabase over plain HTTP
    // (http://10.0.2.2:54321), which Android release builds block by default. Every other build
    // keeps HTTPS only.
    ...(process.env.EXPO_PUBLIC_APP_ENV === 'e2e'
      ? [['expo-build-properties', { android: { usesCleartextTraffic: true } }] as [string, object]]
      : []),
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: NATIVE_COLORS.brandDeep,
        dark: { backgroundColor: NATIVE_COLORS.darkBg },
      },
    ],
    // Auth session storage (FC-13). Keeps SecureStore out of Android Auto Backup: a restored
    // copy could not be decrypted on the new device and would break sign-in.
    ['expo-secure-store', { configureAndroidBackup: true }],
    // "Use my location" on the add-address map (FC-22). Only while the app is open.
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'FreshCart uses your location to put the delivery pin on your door.',
        isAndroidBackgroundLocationEnabled: false,
        isIosBackgroundLocationEnabled: false,
      },
    ],
    // Order status pushes (FC-28, ADR-040). Android shows the white app mark tinted brand green;
    // pushes go to the 'orders' channel, which notify names.
    [
      'expo-notifications',
      {
        icon: './assets/android-icon-monochrome.png',
        color: NATIVE_COLORS.brand,
        defaultChannel: 'orders',
      },
    ],
    // Card payments with PaymentSheet (FC-26). No Apple Pay or Google Pay yet.
    ['@stripe/stripe-react-native', { enableGooglePay: false }],
    // Native crash reporting and source-map upload in EAS builds. The upload needs
    // SENTRY_AUTH_TOKEN (a CI/EAS secret, never in the repo); without it the build still
    // succeeds, just without readable stack traces.
    [
      '@sentry/react-native/expo',
      {
        organization: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT_MOBILE,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
});
